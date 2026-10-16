const JSON_HEADERS = { 'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','Referrer-Policy':'no-referrer','X-Content-Type-Options':'nosniff' };
const reply=(body,status=200)=>new Response(JSON.stringify(body),{status,headers:JSON_HEADERS});
const random=()=>crypto.randomUUID().replaceAll('-','');
async function hash(s){return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s)))).map(b=>b.toString(16).padStart(2,'0')).join('')}
async function readBody(request){if(Number(request.headers.get('content-length'))>420000)throw Error('照片过大，请重新拍摄');const text=await request.text();if(text.length>420000)throw Error('照片过大，请重新拍摄');return JSON.parse(text)}
export async function onRequest({request,env}) {
 try {
  if(!env.DB)return reply({error:'网站尚未完成数据库配置，请联系部署者。'},503);
  const url=new URL(request.url), action=url.searchParams.get('action')||'',roomId=url.searchParams.get('room')||'',key=url.searchParams.get('key')||'',now=Date.now();
  if(!['GET','POST'].includes(request.method))return reply({error:'请求方式不支持'},405);
  if(request.method==='POST' && request.headers.get('Origin') && request.headers.get('Origin')!==url.origin)return reply({error:'请从本网站操作'},403);
  if(action==='create') {
   if(request.method!=='POST')return reply({error:'请点击创建课堂'},405);
   if(!env.CLASSROOM_PASSWORD || env.CLASSROOM_PASSWORD.length<12)return reply({error:'部署者尚未设置课堂创建口令（至少12位）。'},503);
   const body=await readBody(request);
   if(await hash(String(body.password||''))!==await hash(env.CLASSROOM_PASSWORD))return reply({error:'课堂创建口令不正确'},403);
   // Expired work is inaccessible immediately; physical deletion occurs on the next authorized creation.
   await env.DB.batch([env.DB.prepare('DELETE FROM fish WHERE room_id IN (SELECT id FROM rooms WHERE expires <= ?)').bind(now),env.DB.prepare('DELETE FROM rooms WHERE expires <= ?').bind(now)]);
   const id=random(),admin=random(),view=random(),upload=random(),expires=now+86400000;
   const result=await env.DB.prepare('INSERT INTO rooms(id, admin_hash, view_key, upload_key, created, expires, title) SELECT ?,?,?,?,?,?,? WHERE (SELECT COUNT(*) FROM rooms)<4').bind(id,await hash(admin),view,upload,now,expires,String(body.title||'我们的海洋').slice(0,30)).run();
   if(!result.meta.changes)return reply({error:'最多同时保留4场课堂，请先结束旧课堂或等待24小时。'},409);
   return reply({id,admin,view,upload,expires,title:String(body.title||'我们的海洋').slice(0,30)});
  }
  if(!/^[a-f0-9]{32}$/.test(roomId)||!/^[a-f0-9]{32}$/.test(key))return reply({error:'连接不完整，请重新扫描本次课堂二维码。'},403);
  const room=await env.DB.prepare('SELECT * FROM rooms WHERE id=?').bind(roomId).first();
  if(!room||room.expires<=now)return reply({error:'课堂已结束或超过24小时，请重新创建课堂。'},410);
  const admin=await hash(key)===room.admin_hash;
  const upload=key===room.upload_key,view=key===room.view_key;
  if(!admin&&!upload&&!view)return reply({error:'连接码不正确，请重新扫码。'},403);
  if(action==='config' && request.method==='GET') {
   if(!admin)return reply({error:'此操作需要老师管理链接'},403);
   return reply({title:room.title,expires:room.expires,urls:[url.origin+'/phone.html#room='+roomId+'&key='+room.upload_key],viewUrl:url.origin+'/aquarium.html#room='+roomId+'&key='+room.view_key});
  }
  if(action==='fish' && request.method==='GET') {
   const {results}=await env.DB.prepare('SELECT id,name,facing FROM fish WHERE room_id=? ORDER BY created,id').bind(roomId).all();
   return reply(results.map(f=>({...f,image:'/api/classroom?action=image&room='+roomId+'&key='+key+'&id='+f.id})));
  }
  if(action==='image' && request.method==='GET') {
   const f=await env.DB.prepare('SELECT image FROM fish WHERE room_id=? AND id=?').bind(roomId,url.searchParams.get('id')||'').first();
   if(!f)return reply({error:'小鱼已被删除'},404);
   const b64=f.image.slice(22),binary=atob(b64),bytes=Uint8Array.from(binary,c=>c.charCodeAt(0));
   return new Response(bytes,{headers:{'Content-Type':'image/png','Cache-Control':'private, max-age=120','Referrer-Policy':'no-referrer','X-Content-Type-Options':'nosniff'}});
  }
  if(action==='fish' && request.method==='POST') {
   if(!admin&&!upload)return reply({error:'请扫描拍照二维码上传'},403);
   const b=await readBody(request),image=b.image;
   if(typeof image!=='string'||image.length>380000||!/^data:image\/png;base64,[A-Za-z0-9+/]+={0,2}$/.test(image))return reply({error:'请上传压缩后的 PNG 小鱼图片'},400);
   let raw;try{raw=atob(image.slice(22))}catch{return reply({error:'图片格式不正确'},400)}
   if(raw.length<24||[137,80,78,71,13,10,26,10].some((v,i)=>raw.charCodeAt(i)!==v))return reply({error:'图片格式不正确'},400);
   const dimension=offset=>((raw.charCodeAt(offset)*16777216)+(raw.charCodeAt(offset+1)<<16)+(raw.charCodeAt(offset+2)<<8)+raw.charCodeAt(offset+3));
   if(dimension(16)>640||dimension(20)>640||!dimension(16)||!dimension(20))return reply({error:'图片尺寸过大'},400);
   const id=typeof b.id==='string'&&/^[a-f0-9]{32}$/.test(b.id)?b.id:random();
   const existing=await env.DB.prepare('SELECT id FROM fish WHERE room_id=? AND id=?').bind(roomId,id).first();if(existing)return reply({ok:true,id});
   const result=await env.DB.prepare('INSERT OR IGNORE INTO fish(id,room_id,name,facing,image,created) SELECT ?,?,?,?,?,? WHERE (SELECT COUNT(*) FROM fish WHERE room_id=?)<60 AND EXISTS(SELECT 1 FROM rooms WHERE id=? AND expires>?)').bind(id,roomId,String(b.name||'').slice(0,20),b.facing==='left'?'left':'right',image,now,roomId,roomId,now).run();
   if(!result.meta.changes)return reply({error:'本场最多60条小鱼，或课堂已结束。请检查海洋画面。'},409);
   return reply({ok:true,id});
  }
  if(['delete','clear','end'].includes(action) && request.method==='POST') {
   if(!admin)return reply({error:'只有老师管理页面可以删除作品'},403);
   if(action==='delete'){const b=await readBody(request);await env.DB.prepare('DELETE FROM fish WHERE room_id=? AND id=?').bind(roomId,String(b.id||'')).run()}
   else if(action==='clear')await env.DB.prepare('DELETE FROM fish WHERE room_id=?').bind(roomId).run();
   else await env.DB.batch([env.DB.prepare('DELETE FROM fish WHERE room_id=?').bind(roomId),env.DB.prepare('DELETE FROM rooms WHERE id=?').bind(roomId)]);
   return reply({ok:true});
  }
  return reply({error:'找不到这个操作'},404);
 }catch(e){console.error('Classroom request failed',e?.message);return reply({error:'服务暂时无法完成请求，请稍后重试；如果首次部署，请检查数据库初始化。'},500)}
}
