# 小鱼入海 · GitHub + Cloudflare Pages 云端版

这是一套待部署的网站源码，不是已经上线的网址。部署后：希沃打开网站，老师创建课堂，手机扫码拍照、去背景并上传，海洋画面自动加入新小鱼。两台设备各自能访问网站即可，不要求同一个 Wi-Fi。

## 免费方案范围

使用 GitHub 免费账号、Cloudflare Pages + Pages Functions + D1 Free；不使用 R2、付费 AI、付费域名或 Workers Paid。照片压缩后以小型 PNG 数据存入 D1，适合短期课堂，不适合长期相册。

- 每场最多 60 条小鱼；每条压缩后的数据不超过 380,000 字符。
- 最多同时保留 4 场课堂；每场有效 24 小时。
- 过期立即禁止 API 访问；过期记录在下一次成功通过口令校验的课堂创建时清理。没有后台定时删除服务。
- 老师可主动“结束课堂并删除作品”，立即清除本站数据库中的作品；Cloudflare 自身备份按平台政策处理。
- 观看页每 3 秒取一次作品列表，后台页降为每 15 秒；只在出现新作品时加载新图片。
- Free 额度不是无限。达到平台限额可能停止服务，勿为排查问题自动升级。若已有付费 Cloudflare 账号，应先核实账号账单方案。

官方依据（核对于 2026-10-16）：
- https://developers.cloudflare.com/pages/functions/pricing/ ：Pages Functions 计入 Workers Free 的每日请求额度。
- https://developers.cloudflare.com/d1/platform/pricing/ ：D1 Free 有读写和存储上限，超出会拒绝查询或写入。
- https://developers.cloudflare.com/pages/configuration/git-integration/ ：GitHub 集成自动构建部署。
- https://developers.cloudflare.com/pages/functions/bindings/ ：D1 绑定配置。

GitHub + Cloudflare、pages.dev 和 HTTPS 都不能保证中国大陆每个校园网络可达。正式上课前必须用学校网络访问部署后的完整网址测试；HTTPS 解决传输加密，不解决网络封锁。

## 一次性部署：不用在希沃安装开发软件

建议在你自己的较新电脑上完成配置；部署后老师只用浏览器。

### 1. 创建账号与 GitHub 仓库

1. 自己注册 https://github.com/ 和 https://dash.cloudflare.com/ 的免费账号，完成邮箱验证；密码、验证码不需要发给别人。
2. 在 GitHub 新建仓库，例如 `little-fish-classroom`。建议 Private（私有）。
3. 解压项目包，把文件夹里的内容上传到仓库根目录。根目录应直接看到 `package.json`、`public`、`functions`、`migrations`，不要再套一层中文文件夹。
4. `wrangler.example.jsonc` 只是命令行配置示例，控制台部署不必改名。不要上传任何真实口令、`.dev.vars`、账号令牌或测试照片。

### 2. Cloudflare 连接 GitHub 并创建 Pages

1. Cloudflare 控制台进入 Workers & Pages，选择创建 Pages 项目并连接 Git（不是只上传静态文件）。
2. 登录并授权 GitHub，仅选择上面这个仓库。授权涉及账号，必须由账号持有人确认。
3. 选择仓库和 `main` 分支。配置：

| 项目 | 值 |
|---|---|
| 框架预设 | None |
| 构建命令 | `npm run build` |
| 构建输出目录 | `public` |
| 根目录 | 留空 / 仓库根目录 |
| Node 版本 | 22 或更新；可设置 `NODE_VERSION=22` |

4. 保持 Free。首次部署后会有一个 `https://你的项目名.pages.dev` 地址，平台负责 HTTPS，不必自行购买证书。
5. 此时数据库还未配置，创建课堂会提示未完成配置，这是预期状态。

### 3. 创建并初始化 D1 数据库

1. Cloudflare 的存储与数据库区域创建 D1 数据库，命名 `little-fish`，选择 Free 支持的默认配置。
2. 打开数据库的 Console（控制台）。复制 `migrations/0001_initial.sql` 的 SQL 并执行；若控制台只接收单条语句，按分号逐条执行。
3. 回到 Pages 项目 → Settings → Bindings → 添加 D1 database 绑定：
   - 变量名必须是 `DB`（大写）。
   - 选择刚建的 `little-fish` 数据库。
4. 只给正式生产环境绑定课堂数据库。预览部署如需测试，请使用单独测试数据库，避免预览链接访问正式作品。

### 4. 设置老师创建口令并重新部署

1. Pages 项目设置中的 Variables and Secrets（变量与机密）添加 Secret：
   - 名称：`CLASSROOM_PASSWORD`
   - 值：你自己选的随机长口令，至少 12 个字符，建议 20 个以上。
2. 不要把口令写进 GitHub 文件，也不要用 GitHub / Cloudflare 登录密码。
3. 确认 DB 绑定和口令用于 Production。重新部署最新提交，让绑定和变量生效。
4. 打开正式 HTTPS 网址，输入这条创建口令，创建课堂。

### 5. 课堂彩排

1. 希沃打开正式网址，填课堂名字和创建口令，点击“开启今天的海洋”。
2. 点击“手机拍照”，手机扫码；手机可以用移动数据，希沃用学校网。
3. 拍一条真实手工鱼，去背景、检查眼睛和尾巴，再点“放入大海”。
4. 连续上传 3–5 条，确认大屏出现、图片可识别，检查网络延迟。
5. 测试刷新大屏能恢复本场作品。点击“管理鱼群”验证删除功能。
6. 测试完成后结束课堂。正式上课重新创建一场。

## 日常使用说明

- 推荐从正上方单独拍一条鱼，使用与鱼身、鱼尾颜色明显不同的纯色底板。
- 点击照片中空白底板的位置去背景，先调程度，再用擦除/恢复修正；再次调节会覆盖手动修正。
- 确认鱼头朝向再入海。照片不转换成三维模型，保留作品原样移动、转向、轻摇。
- 上传压缩在手机里完成，服务只接收压缩后的透明 PNG。
- 老师管理链接保存在本机浏览器“继续上次课堂”里。清除浏览器数据会失去管理入口，请妥善保存老师页面完整链接。
- 拍照二维码可以读取并添加作品，但不能删除；只读播放链接只能观看；老师链接能管理和结束课堂。
- 课堂链接就是访问凭证，不要放到公开群；只拍作品，避免孩子脸部、姓名等个人信息。
- 只有部署者需有 GitHub / Cloudflare 账号，老师上课不必登录这些平台。

## Windows 7 与浏览器

网页不使用 Windows 启动脚本，不需要在希沃安装 Python、Node 或 PowerShell 更新。采用普通 HTML/CSS/Canvas。

但 Win7 不等于任意浏览器都可运行：IE 不支持。请用具备 fetch、Promise、Canvas、dialog、replaceChildren 的 Chromium 浏览器（例如 Chromium 86+ 所需功能集）。实际 Win7 系统证书、TLS、浏览器性能需现场验证；此项目未在 Win7 真机上验收，也不提供旧浏览器下载安装包。

## 开发者命令（老师无需执行）

需要 Node 22+。先 `npm ci`。

控制台部署可不创建 wrangler.jsonc。若要用命令行：复制 `wrangler.example.jsonc` 为 `wrangler.jsonc`，填入真实 D1 数据库 ID；`database_id` 不是账号密码。将 `.dev.vars.example` 复制为 `.dev.vars` 并设置仅本地使用的口令。

```sh
npm run check
npm test
npm run db:local
npm run dev
```

`npm run deploy` 需要已授权 Cloudflare 账号并正确配置。对 GitHub 集成项目推荐推送提交，让 Pages 自动发布。新增数据库迁移需先审核并应用，不能只更新网页。

## 验证范围

- 网页 JavaScript 语法检查通过。
- Cloudflare Wrangler Pages Functions 编译通过。
- Miniflare + D1 模拟环境通过课堂创建、口令校验、课堂隔离、角色限制、PNG 上传、重复提交去重、图片读取、60条上限、删除、清空、结束、过期和最多4场课堂的测试。
- 本地浏览器已跑通：首页 → 创建课堂 → 二维码/拍照链接 → 选择测试图片 → 点击底色去背景 → 上传 → 海洋自动出现小鱼。测试使用本地 Cloudflare 模拟环境，不代表已经部署到公网。
- 真实云端部署、HTTPS 证书实际状态、大陆可达性、Win7 真机兼容性仍待账号注册和部署后验证。

## 文件结构

- `public/`：首页、海洋、拍照页和离线打包的二维码库。
- `functions/api/classroom.js`：Cloudflare Pages Function。
- `migrations/`：D1 建表 SQL。
- `tests/`：Cloudflare 模拟环境测试。
- `wrangler.example.jsonc`：可选命令行配置模板。
- `THIRD-PARTY.txt`：二维码组件 MIT 许可。

不要将这份云端源码 ZIP 当成原来的 Windows 启动包。必须部署并配置数据库后，才有能供手机和希沃使用的线上服务。
