# 测试计划与用例设计 (Test Plan & Design)

## 1. 概述
本测试计划旨在验证 `catch-you` 应用的后端 API 服务、核心业务逻辑（爬虫与媒体处理）以及前端 UI 交互的正确性。测试将分为“后端单元/集成测试”和“前端组件/集成测试”两部分。

## 2. 测试策略
- **后端测试**: 使用 `Jest` + `Supertest`。
    - 重点验证 API 接口的输入输出契约。
    - Mock `scraperService` 和 `mediaService` 以隔离外部依赖（Playwright/FFmpeg）。
- **前端测试**: 使用 `Vitest` + `React Testing Library`。
    - Mock 后端 API (`global.fetch` 或 `msw`) 验证前端状态更新。
    - 验证组件渲染、交互事件（点击、输入）。
- **MCP 验证 (E2E)**:
    - 编写自动化脚本模拟完整用户流程：输入 URL -> 导航 -> 验证结果 -> 历史记录。

---

## 3. 测试用例设计

### 3.1 任务一：API 契约与后端服务 (Backend Tests)

**测试文件**: `src/__tests__/server.test.ts`

| 用例 ID | 接口/功能 | 测试场景 | 预期结果 |
| :--- | :--- | :--- | :--- |
| BE-001 | `POST /api/navigate` | 请求体为空 | 返回 400, error message "URL is required" |
| BE-002 | `POST /api/navigate` | 有效 URL (Mock Scraper 成功) | 返回 200, success: true, data 包含 PageInfo |
| BE-003 | `POST /api/navigate` | Scraper 抛出异常 | 返回 500, success: false, error message |
| BE-004 | `GET /api/download-merge` | 缺少 URL 参数 | 返回 400 |
| BE-005 | `GET /api/download-merge` | 有效 URL (Mock Media Service) | 返回 200, Content-Type: video/mp4, 响应流正常 |

### 3.2 任务二：爬虫服务逻辑 (Scraper Logic Tests)

**测试文件**: `src/__tests__/scraper.test.ts`

| 用例 ID | 功能 | 测试场景 | 预期结果 |
| :--- | :--- | :--- | :--- |
| SC-001 | 资源去重 | 添加相同的 URL | `resources` 列表不增加重复项 |
| SC-002 | M3U8 识别 | URL 包含 `.m3u8` | 识别为 Video 类型 |
| SC-003 | 页面信息解析 | Mock Playwright page.title() | 正确返回 title 和 url |

### 3.3 任务三：前端组件与交互 (Frontend Tests)

**测试文件**: `client/src/__tests__/App.test.tsx`

| 用例 ID | 组件/功能 | 测试场景 | 预期结果 |
| :--- | :--- | :--- | :--- |
| FE-001 | `App` 渲染 | 初始加载 | 显示 Sidebar, AddressBar, ResourceTabs (Empty) |
| FE-002 | `AddressBar` 交互 | 输入 URL 并回车 | 调用 API，进入 Loading 状态 |
| FE-003 | API 集成 | API 返回成功数据 | 页面展示资源列表，History 增加一条记录 |
| FE-004 | `ResourceTabs` 过滤 | 点击 "Images" Tab | 仅显示 type='image' 的资源 |
| FE-005 | `Sidebar` 历史 | 点击历史记录项 | 恢复该记录的 PageInfo 状态 |

### 3.4 任务四：MCP E2E 验证 (MCP Verification)

**测试文件**: `e2e/app.spec.ts`

| 用例 ID | 功能 | 测试场景 | 预期结果 |
| :--- | :--- | :--- | :--- |
| MCP-001 | 完整流程 | 用户输入 URL -> 点击 Go -> 展示结果 -> 切换 Tab | 页面无错误，元素正确显示，交互流畅 |
| MCP-002 | 历史记录 | 再次访问 -> 点击 Sidebar 历史项 | 页面状态恢复，API 未重复调用（如果做了缓存）或重新调用 |

---

## 4. 执行计划

1.  **环境准备**: 安装 Jest, Vitest, Testing Library, Playwright Test 等依赖。
2.  **后端实现**: 编写并运行 `src/__tests__/*.test.ts`。
3.  **前端实现**: 编写并运行 `client/src/__tests__/*.test.tsx`。
4.  **E2E 实现**: 编写并运行 `e2e/app.spec.ts` (使用 Playwright 拦截 API 请求以保证稳定性)。
5.  **结果验证**: 输出测试报告。
