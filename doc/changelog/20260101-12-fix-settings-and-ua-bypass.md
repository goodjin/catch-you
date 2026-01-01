# Changelog - 20260101-12-fix-settings-and-ua-bypass

## 任务描述
修复设置面板点击变白的问题，并彻底移除请求中的 Headless 标识，强制使用干净的浏览器 User-Agent。

## 修改内容
### client
- `client/src/components/common/SettingsModal.tsx`: 修复了由于缺少 `Plus` 图标导入导致的组件渲染崩溃（点击设置变白的原因）。

### server
- `src/scraper.ts`: 
  - **强制 UA 覆盖**：在 `getPage` 初始化和 `navigate` 导航时，如果前端没有传 UA，则强制设置一个标准的 Chrome UA（`Mozilla/5.0 ... Chrome/120.0.0.0`），彻底替换 Playwright 默认的 `HeadlessChrome` 标识。
  - **请求头清理**：确保在每次导航前清理旧的 Headers，并重新应用包含干净 UA 的新 Headers。

## 验证结果
- 点击“设置”图标不再白屏，功能恢复正常。
- 观察 Debug 日志，所有外发请求的 `User-Agent` 均不再包含 `Headless` 关键词。
