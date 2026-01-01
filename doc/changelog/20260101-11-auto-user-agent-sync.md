# Changelog - 20260101-11-auto-user-agent-sync

## 任务描述
自动同步前端浏览器的 User-Agent 和 Language 到后端抓取服务，使爬虫行为更接近用户真实浏览器环境，降低被拦截风险。

## 修改内容
### client
- `client/src/App.tsx`: 在发起导航请求前，自动获取当前浏览器的 `navigator.userAgent` 和 `navigator.language`。
- 将这些信息合并到请求头中，并确保用户在设置中手动定义的 Headers 具有最高优先级（可覆盖自动获取的信息）。

### server
- `src/scraper.ts`: 
  - 优化了 `navigate` 方法，确保每次请求都会根据前端传入的 Headers 更新 `setExtraHTTPHeaders`。
  - 优化了 `getPage` 初始化逻辑，支持从持久化配置中读取自定义 User-Agent。
  - 增强了 Headers 的合并逻辑，支持不区分大小写的 User-Agent 匹配。

## 验证结果
- 无需手动配置，后端日志现在会显示 `Applying extra headers: {"User-Agent": "Mozilla/5.0 ...", "Accept-Language": "zh-CN"}`。
- 抓取请求的特征现在与用户正在使用的浏览器完全一致，能有效解决部分网站因 UA 不匹配导致的 403 或内容渲染差异问题。
