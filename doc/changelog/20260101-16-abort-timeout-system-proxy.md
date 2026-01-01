# 20260101-16-abort-timeout-system-proxy

## 任务背景
用户需要更强的抓取过程控制能力，包括在加载过程中手动中止、自定义抓取超时时间，以及默认使用系统代理以确保与常规浏览器访问行为一致。

## 修改内容

### 后端 (Server)
1.  **配置扩展 (`src/config.ts`)**:
    *   在 `AppConfig` 接口中增加了 `timeout` 字段（秒）。
    *   设置 `DEFAULT_CONFIG` 中的 `timeout` 为 30 秒。
    *   确认 `proxy.mode` 默认为 `'auto'`（即使用系统/环境变量代理）。
2.  **抓取引擎增强 (`src/scraper.ts`)**:
    *   新增 `abort()` 方法：通过导航至 `about:blank` 强行中止当前页面的所有网络活动和脚本执行。
    *   动态超时：在 `navigate()` 中调用 `page.goto()` 时，读取并应用配置中的 `timeout` 参数。
3.  **API 接口新增 (`src/server.ts`)**:
    *   新增 `POST /api/abort` 接口，用于触发后端中止逻辑。

## 修改内容

### 后端 (Server)
...
### 前端 (Client)
1.  **API 客户端 (`client/src/api/client.ts`)**:
    *   新增 `api.abort()` 方法，对接后端中止接口。
2.  **设置面板 (`client/src/components/common/SettingsModal.tsx`)**:
    *   增加了 **Scraping Timeout** (抓取超时) 输入项。
    *   增加了 **Headless Mode** (无头模式) 切换开关。
    *   优化了设置界面的布局。
3.  **地址栏组件 (`client/src/components/layout/AddressBar.tsx`)**:
    *   **复用 Go 按钮**：在加载状态下，Go 按钮会自动变为红色背景的 **Stop** 按钮。
    *   点击 Stop 按钮直接触发中止逻辑，无需额外 UI。
4.  **主界面 (`client/src/App.tsx`)**:
    *   移除了之前添加的独立中止按钮，使界面更简洁。
    *   将 `handleAbort` 传递给 `AddressBar` 组件。

## 验证建议
1.  **中止测试**：输入 URL 点击 Go，加载过程中观察 Go 按钮变为红色 Stop 按钮。点击 Stop，确认加载停止。
2.  **超时测试**：在设置中将超时时间改为 5 秒，访问一个加载必然超过 5 秒的页面，确认系统在 5 秒后自动报错中止。
3.  **代理验证**：检查后端启动日志，确认在 `auto` 模式下 Playwright 正常初始化。
