# Changelog - 20260101-15-deep-anti-headless-fix

## 任务描述
彻底解决 Playwright/Chromium 在无头模式下通过 `sec-ch-ua` (Client Hints) 泄露 `HeadlessChrome` 标识的问题。

## 修改内容
### server
- `src/scraper.ts`:
  - **启动参数优化**：在 `launchOptions` 中添加了 `--disable-features=UserAgentClientHint` 启动参数。这是从底层禁用 Chromium 生成 `sec-ch-ua` 相关头部的最有效方法。
  - **增强路由拦截**：细化了 `page.route` 拦截逻辑，使用不区分大小写的匹配方式确保所有 `sec-ch-ua` 变体都被删除。
  - **调试日志增强**：在拦截并修改请求头时增加专门的 `[Request Modified]` 日志，方便观察拦截是否生效。
  - **安全性提升**：添加了 `--disable-blink-features=AutomationControlled` 等参数以进一步降低被反爬识别的风险。

## 验证建议
- 请重启后端服务以确保新的浏览器启动参数生效。
- 开启 Debug 模式后，观察日志中是否出现 `[Request Modified]` 字样。
- 最终的 `Headers` 输出中不应再包含任何 `sec-ch-ua` 字段。
