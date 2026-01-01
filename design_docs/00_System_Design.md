# 00_System_Design.md - 系统总体架构设计

## 1. 架构概述 (Overview)
本项目采用 **B/S (Browser/Server)** 架构，前端为单页应用 (SPA)，后端为基于 Node.js 的 RESTful API 服务。系统设计强调模块化、单一职责原则和松耦合，确保各模块可独立开发与测试。

### 1.1 分层架构 (Layered Architecture)
系统自上而下分为四层：

1.  **表现层 (Presentation Layer)**:
    *   **技术**: React, Tailwind CSS, Vite.
    *   **职责**: 用户交互、状态展示、路由管理。
    *   **模块**: UI 组件库、页面布局、前端业务逻辑 (Hooks)。

2.  **接口层 (Interface Layer / API Controller)**:
    *   **技术**: Express.js.
    *   **职责**: 请求路由分发、参数校验、HTTP 响应封装。
    *   **模块**: `Router`, `Controllers`.

3.  **业务逻辑层 (Service Layer)**:
    *   **技术**: TypeScript Classes.
    *   **职责**: 核心业务处理、状态流转、异常处理。
    *   **模块**: `ScraperService` (爬虫/提取), `MediaService` (视频处理).

4.  **基础设施层 (Infrastructure Layer)**:
    *   **技术**: Playwright, FFmpeg, File System.
    *   **职责**: 底层资源操作、外部系统交互。
    *   **模块**: Browser Instance, FFmpeg Process.

## 2. 模块交互与数据流 (Data Flow)

```mermaid
sequenceDiagram
    participant User as 用户
    participant FE as 前端 (React)
    participant API as 后端 API (Express)
    participant Scraper as 爬虫服务 (ScraperService)
    participant Browser as 浏览器引擎 (Playwright)
    participant Media as 媒体服务 (MediaService)

    User->>FE: 输入 URL / 点击链接
    FE->>API: POST /api/navigate {url, referer}
    API->>Scraper: navigate(url, referer)
    Scraper->>Browser: page.goto(url) (注入 Headers)
    Browser-->>Scraper: 页面加载完成 (DOM Ready)
    Scraper->>Browser: evaluate() 提取 DOM 资源
    Scraper-->>API: 返回 { title, resources[] }
    API-->>FE: JSON 响应
    FE->>User: 渲染资源列表

    User->>FE: 点击 "合并下载" (M3U8)
    FE->>API: GET /api/download-merge?url=...
    API->>Media: streamMergedVideo(url)
    Media->>FFmpeg: 启动转码进程
    FFmpeg-->>API: Pipe Stream (MP4)
    API-->>User: 文件下载流
```

## 3. 关键技术决策

### 3.1 接口标准化 (API Standardization)
*   所有 API 请求使用 JSON 格式。
*   响应结构统一：
    ```typescript
    interface ApiResponse<T> {
      success: boolean;
      data?: T;
      error?: { code: string; message: string };
    }
    ```

### 3.2 依赖注入与单例模式
*   `ScraperService` 和 `MediaService` 采用单例模式或依赖注入，确保 Playwright 浏览器实例的复用，减少资源消耗。

### 3.3 异常处理策略
*   后端统一捕获 Service 层抛出的异常，转化为标准 HTTP 错误码 (4xx/5xx)。
*   前端设置全局 Error Boundary 和 Toast 提示。

## 4. 开发计划与任务划分
系统被划分为 5 个独立的开发子任务，可并行执行：

1.  **Task 01: API Contract Definition** - 定义前后端交互契约。
2.  **Task 02: Backend - Scraper Service** - 实现核心爬虫逻辑。
3.  **Task 03: Backend - Media Service** - 实现视频处理逻辑。
4.  **Task 04: Frontend - Architecture & State** - 搭建前端框架与状态管理。
5.  **Task 05: Frontend - UI Components** - 实现具体界面与交互。
