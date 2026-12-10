# 西雅图访客打卡

## 接通 Supabase

1. 在 Supabase 创建项目。在该项目的 SQL Editor 中，复制并运行本仓库的 `supabase/seattle-checkin.sql`。
2. 在 Authentication 中启用匿名登录（Anonymous Sign-ins）。如果已有项目，请确认其原有访问策略适用于匿名账号。公开开放时可以在 Authentication 的 CAPTCHA 设置中接入 Cloudflare Turnstile，允许 GitHub Pages 域名 `linna1023.github.io`。Turnstile 的 secret 填在 Supabase 控制台。
3. 在 `seattle-checkin-config.json` 中填写 Project URL 和 `sb_publishable_...` publishable key。如果启用 Turnstile，同时填入公开的 site key。私密密钥仅留在控制台。
4. 打开 Stamps 邮戳页，在邮戳收藏下方找到「西雅图打卡」，提交一张测试照片并保存邮戳。在另一个未登录的窗口检查照片尚未出现。批准测试照片后刷新，检查照片墙和图片链接。驳回或撤回后，新加载的页面应立即排除该照片，已签发的图片链接将在五分钟内过期。

## 审核照片

在 Table Editor 打开 `seattle_checkins`，筛选 `status = pending`。复制该行的 `photo_path`，在 Storage 的私有桶 `seattle-checkins` 中按路径查看照片。

- 同意公开：把 `status` 改为 `approved`。
- 不公开或撤回：把 `status` 改为 `rejected`。

每个匿名会话只能提交一张 Seattle 照片。邮戳在上传成功后即可保存，日期采用西雅图当地的提交日。匿名会话存在访客浏览器里，换设备或清除站点数据后可以通过已下载的 PNG 保留邮戳。
