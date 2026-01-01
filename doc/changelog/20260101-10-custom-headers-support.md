# Changelog - 20260101-10-custom-headers-support

## 任务描述
解决 403 Forbidden 错误，支持通过前端设置自定义 HTTP 请求头（如 Cookie, User-Agent），并将其传递给后端 ScraperService。

## 修改内容
### server
- `src/types.ts`: `NavigateRequest` 接口新增 `headers` 字段。
- `src/config.ts`: `AppConfig` 新增 `headers` 存储，并设置了默认的 `User-Agent` 和 `Accept-Language`。
- `src/scraper.ts`: 
  - `getPage` 现在从配置中读取 `User-Agent` 和默认头信息。
  - `navigate` 方法支持接收 `extraHeaders`，并使用 `page.setExtraHTTPHeaders` 应用到当前页面。
  - 调试日志现在会输出正在应用的自定义头信息。
- `src/server.ts`: `/api/navigate` 路由现在接收并转发 `headers` 到 ScraperService。

### client
- `client/src/api/client.ts`: `navigate` 方法更新，支持发送 `headers` 参数。
- `client/src/components/common/SettingsModal.tsx`:
  - 新增“自定义 HTTP 头 (Custom HTTP Headers)”配置区域。
  - 支持动态添加和删除 Header 键值对（如 `Cookie`）。
- `client/src/App.tsx`: 导航逻辑现在会自动获取最新的配置头信息并随请求发送。

## 验证结果
- 用户可以在设置面板手动输入 `Cookie` 或修改 `User-Agent`。
- 开启调试模式后，控制台会显示 `Applying extra headers: {"Cookie": "...", "User-Agent": "..."}`。
- 解决了由于缺少有效会话（Cookie）导致的 403 抓取失败问题。
