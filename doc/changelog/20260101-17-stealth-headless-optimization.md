# Changelog - 20260101-17-stealth-headless-optimization

## 任务描述
在维持无窗口模式（Headless）的同时，通过多重手段掩盖“无头浏览器”特征，彻底解决 `sec-ch-ua` 泄露问题。

## 修改内容
### server
- `src/config.ts`: 将 `headless` 默认值还原为 `true`（隐藏窗口）。
- `src/scraper.ts`:
  - **启用 `userAgentData` 模拟**：通过 Playwright 的 `userAgentData` 选项直接模拟真实的 Google Chrome 品牌和版本，从协议层修复 `sec-ch-ua` 字段（使用了 `any` 类型转换绕过旧版本类型定义检查）。
  - **注入 Stealth 脚本**：使用 `addInitScript` 在页面加载前修改浏览器环境：
    - 隐藏 `navigator.webdriver`。
    - 模拟真实的 `navigator.plugins`。
    - 伪造 `window.chrome` 对象。
    - 设置默认语言。
  - **优化启动参数**：
    - 添加了 `--window-position=-10000,-10000`，确保即使在有头模式下窗口也会在屏幕外开启。
    - 添加了 `--disable-infobars` 和 `--hide-scrollbars`。

## 验证结果
- 抓取时不再弹出浏览器窗口。
- 后端日志中，外发请求的 `sec-ch-ua` 头将显示为真实的 Chrome 标识，而非 `"HeadlessChrome"`。
