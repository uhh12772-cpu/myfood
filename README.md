# WLSA 食堂菜品平台 Supabase 直连版

这个目录就是可部署到 GitHub Pages 的静态版本，首页文件是 `index.html`。

## 文件

- `index.html`：网页首页
- `styles.css`：页面样式
- `app.js`：直接连接 Supabase 的程序
- `report-generator.js`：管理员报表生成器。点击“报表生成”或“当月报表”后，按 `WLSA食堂菜品票选结果-2026.10-压缩版-图片修复` 的 16:9 模板生成三页 PDF：303 页面包含红榜和吐槽榜，299 页面包含红榜和吐槽榜，第三页保留食堂意见交流。
- `report-template/paperclip.png`：报表模板中的回形针装饰资源。
- `supabase-direct-setup.sql`：Supabase Storage 图片字段和公开权限补充脚本
- `supabase-feature-update.sql`：投票限制、意见调查和多菜品周菜单的数据库升级脚本
- `supabase-biweekly-ranking.sql`：按票种和时间范围生成好吃榜、踩榜的数据库函数
- `supabase-survey-fix.sql`：修复食堂评价提交函数字段名冲突
- `supabase-restaurant-forum-update.sql`：荷特宝/七立方分类、帖子意见区和管理员删除权限升级脚本
- `supabase-discussion-tags.sql`：为意见交流帖子和回复增加必选餐厅标签，并把旧帖子补为两家餐厅标签
- `supabase-admin-delete-fix.sql`：修复管理员删除，并增加管理员清除重复菜品函数
- `supabase-discussion-update.sql`：评论每日点赞限制和管理员删除意见函数
- `supabase-dish-comment-admin-delete.sql`：管理员删除菜品投票评论的安全函数，修复直接删除时的权限错误
- `supabase-analytics-update.sql`：页面点击、访问终端和管理员统计功能
- `supabase-voter-group-update.sql`：把每条投票按 G10、G11、G12 或匿名记录，并增加年级投票统计
- `supabase-dish-dislike-update.sql`：增加“踩它”不满意票、共享每日15票额度及后台分类统计
- `supabase-dish-vote-totals.sql`：分别汇总每道菜的累计普通票和累计不满意票，供投票按钮旁显示
- `supabase-admin-password-update.sql`：把当前 Supabase 中所有管理员函数的密码校验更新为新密码
- `supabase-vote-abuse-protection.sql`：拦截短时间集中刷票，并清理 AD钙奶的异常普通票
- `tessdata/chi_sim.traineddata.gz`：已下线的一周菜单 OCR 遗留模型，当前网页不再加载，部署时可不上传
- `sync-existing-data.mjs`：把当前本地已有菜品和旧版一周菜单数据同步到 Supabase

## 上线前要做

1. 在 Supabase 的 SQL Editor 里执行 `supabase-direct-setup.sql`。
2. 再执行 `supabase-feature-update.sql`。如果这两个脚本以前执行过，只需要重新执行第二个升级脚本。
3. 最后执行 `supabase-restaurant-forum-update.sql`，创建餐厅标签、意见区和新的管理员删除函数。
4. 如果第 3 个脚本以前已经执行过，再执行更新后的 `supabase-admin-delete-fix.sql`，它会移除旧的同名唯一索引，并更新管理员删除和重复菜品清理函数。
5. 再执行 `supabase-discussion-update.sql`，启用评论每天一次点赞和管理员删除意见。
6. 执行 `supabase-analytics-update.sql`，启用页面点击、访问终端和管理员统计。
7. 执行 `supabase-dish-comment-admin-delete.sql`，启用管理员删除菜品投票评论。
8. 执行 `supabase-discussion-tags.sql`，启用意见交流餐厅标签并补齐旧帖子。
9. 执行 `supabase-voter-group-update.sql`，为投票记录增加 G10/G11/G12/匿名字段，并补齐旧投票记录。
10. 执行 `supabase-dish-dislike-update.sql`，增加不满意票及其年级统计；这个脚本必须在第9步之后执行。
11. 执行 `supabase-dish-vote-totals.sql`，启用每道菜普通票和不满意票的独立累计显示。
12. 重新执行 `supabase-biweekly-ranking.sql`，启用双周/总好吃榜和双周/总踩榜；这个脚本必须在第10步之后执行。
13. 执行 `supabase-admin-password-update.sql`，把现有 Supabase 管理员函数的密码同步为当前前端密码。
14. 执行 `supabase-vote-abuse-protection.sql`，启用服务端防刷票限制，并清理 AD钙奶异常普通票。
15. 确认 Storage 里存在 `dish-images` bucket，脚本会尝试创建并设置为公开。
16. 把 `new` 目录里的文件上传到 GitHub 仓库。如果仓库根目录就是这个程序，需要把这些文件放到仓库根目录；如果放在 `/new` 子目录，需要用 `https://你的域名/new/` 访问。
17. 如果要把本地已有数据补进 Supabase，先运行 `sync-existing-data.mjs`。

## 管理员

普通访问者可以录入菜品和模糊搜索。单个删除、批量上传及一键清空菜品只在管理员登录后显示。一周菜单功能已经下线。

管理员账号：

- 账号：`admin`
- 密码：`12345679`

这里的管理员登录是静态 GitHub Pages 中的轻量操作门槛。数据库已撤销匿名用户直接删除菜品的权限，删除操作改由管理员函数完成；但管理员密码仍存在前端代码中，因此不能视为生产级身份认证。正式对外使用时应改用 Supabase Auth、微信登录或服务端接口。

补充说明：

- 每个浏览器会生成一个访客标识，用于限制同一浏览器每天最多 15 票、同一道菜每天 1 票；清除浏览器数据或更换设备会生成新的标识。
- 用户第一次投票前需要选择 G10、G11、G12 或匿名；选择保存在浏览器中，并随之后的每一票写入 `dish_vote_records.voter_group`。升级前的历史投票统一标记为匿名。
- 每道菜每天只能选择一次“投票”或“踩它”；两种操作共同占用每天15票额度，也都增加菜品累计投票数。“踩它”另外以 `vote_type = dislike` 保存，可在后台按年级查看不满意票统计；升级前的历史记录统一视为普通投票。
- 服务端要求同一浏览器两次投票至少间隔3秒；同一道菜10分钟最多60票、1小时最多200票、每个北京时间自然日最多500票，超过后数据库会直接拒绝，避免通过不断更换访客标识集中刷票。
- 菜品投票页在“投票”和“踩它”按钮旁分别显示累计普通票与累计不满意票，两个数字都以“总：”开头，不再使用混合累计数作为按钮旁统计。
- 页面菜单每打开一次会累计到总点击数；移动端和 Web 端访问按每个浏览器会话各记录一次。管理员登录后可以查看总点击数、终端访问数，以及菜品评论和意见交流的总点赞数。
- 菜品好吃榜只统计 `vote` 普通投票，踩榜只统计 `dislike` 不满意票。两个榜默认显示最近14个北京时间自然日内每家餐厅前20名；切换到总榜后每家最多显示50名。餐厅标题旁仍显示完整菜品总数。
- 菜品按 `hotbao`（303荷特宝）与 `qilifang`（299七立方）分开存储；投票、好吃榜和踩榜也按餐厅分别显示。升级前已有数据会默认归入 303 荷特宝。
- 菜品允许重复录入，管理员可以按需使用“AI清除重复菜品”。它按食堂分别检查同名菜品，优先保留投票数最高的记录；如果投票数相同，再比较评论点赞总数和评论数量，全部相同则保留较早录入的一条，删除其余菜品及相关投票、评论。清理后不会建立唯一约束，今后仍可继续上传同名菜品；两家不同食堂的同名菜品也会分别处理。
- 原“今日菜单”页面已移除，菜品投票现在是首页。
- 原“意见调查”已改成公开意见交流区，任何访问者都可以发帖、点赞和在评论下继续回复；发帖和回复必须选择303荷特宝、299七立方或两者皆有，旧帖子统一按两者皆有处理。
- 删除菜品时会同步清理对应的投票记录和评论；一键清空会清空全部菜品及其关联数据。
- 一周菜单入口、编辑和 AI 导入功能已经下线，网页不再加载 XLSX、Tesseract 或 `tessdata` OCR 模型。
- `data/dishes.json` 里那条番茄炒蛋记录会合并到同名菜品里，不会生成重复菜名。
- `data/weekly-menu.json` 目前是空的，所以同步后的一周菜单还是空表。
- 同步脚本会先处理同名旧记录，再写入本地数据，避免重复菜名堆出来。
