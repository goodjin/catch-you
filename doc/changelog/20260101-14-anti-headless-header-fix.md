# Changelog - 20260101-14-anti-headless-header-fix

## 任务描述
彻底移除外发请求中携带的 `sec-ch-ua` 等 Client Hints 请求头，这些请求头在无头模式下会携带 "HeadlessChrome" 标识，导致被网站反爬策略识别。

## 修改内容
### server
- `src/scraper.ts`:
  - 在 `getPage` 方法中添加了全局路由拦截 `page.route('**/*', ...)`。
  - 该拦截器会检查并删除所有外发请求中的 `sec-ch-ua` 及其相关的 Client Hints 头（如 `sec-ch-ua-mobile`, `sec-ch-ua-platform` 等）。
  - 更新了 `navigate` 方法，确保即使前端传入了自定义的 `sec-ch-ua` 头，也会在发送前被强制过滤掉。

## 验证结果
- 开启 Debug 模式后，控制台输出的请求日志中不再包含 `sec-ch-ua` 及其相关的无头标识头。
- 网站现在只能看到普通的 `User-Agent`，无法通过 Client Hints 识别出无头浏览器身份。
