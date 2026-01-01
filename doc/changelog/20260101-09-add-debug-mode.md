# Changelog - 20260101-09-add-debug-mode

## 任务描述
在后端 ScraperService 中添加调试模式，支持在控制台输出请求和响应详情，并允许通过前端设置面板动态开启。

## 修改内容
### server
- `src/config.ts`: 在 `AppConfig` 接口和 `DEFAULT_CONFIG` 中添加 `debug` 字段。
- `src/scraper.ts`: 
  - 添加了私有方法 `log` 用于根据配置输出调试日志。
  - 在 `getPage` 中记录浏览器上下文创建及 User-Agent 信息。
  - 在 `navigate` 中记录导航起始参数 (URL, Referer)。
  - 在 `page.on('response')` 监听器中记录每个响应的状态码、URL 和 Content-Type。
  - 记录导航完成后的标题和提取到的资源数量。

### client
- `client/src/components/common/SettingsModal.tsx`:
  - 在配置状态中添加了 `debug` 字段。
  - 在设置面板中新增了“调试模式 (Debug Mode)”开关，允许用户开启/关闭后端详细日志。

## 验证结果
- 开启调试模式后，后端控制台能够清晰显示页面加载过程中的所有请求和响应详情。
- 调试输出包含了关键的 User-Agent 和 Referer 信息，有助于排查特定页面的抓取问题。
- 关闭调试模式后，控制台不再输出相关日志，保持输出整洁。
