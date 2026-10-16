'use strict';
(function(){
 const $=s=>document.querySelector(s);
 try{const saved=JSON.parse(localStorage.getItem('little-fish-room')||'null');if(saved&&saved.expires>Date.now()){$('#resume').href=saved.url;$('#resume').hidden=false}}catch{}
 $('#createForm').onsubmit=async function(e){e.preventDefault();$('#create').disabled=true;$('#feedback').textContent='正在打开今天的海洋…';const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),15000);try{const r=await fetch('/api/classroom?action=create',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({title:$('#classTitle').value,password:$('#password').value}),signal:controller.signal});const d=await r.json();if(!r.ok)throw Error(d.error||'创建失败');const url='/aquarium.html#room='+d.id+'&key='+d.admin+'&role=teacher';try{localStorage.setItem('little-fish-room',JSON.stringify({url,expires:d.expires}))}catch{}location.href=url}catch(e){$('#feedback').textContent=e.name==='AbortError'?'连接超时，请检查网络能否访问本站。':e.message;$('#create').disabled=false}finally{clearTimeout(timeout)}};
 $('#compat').hidden=true;
})();
