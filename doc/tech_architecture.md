# Catch You - Technical Architecture Document

## 1. 技术栈概览 (Tech Stack)

### 1.1 前端 (Frontend)
*   **框架**: React 18 (TypeScript) - 提供组件化 UI 开发能力。
*   **构建工具**: Vite - 快速开发与构建。
*   **样式库**: Tailwind CSS - 实用优先的 CSS 框架，快速构建响应式界面。
*   **组件/图标**: Lucide React - 现代化图标库。
*   **多媒体处理**: hls.js - 在浏览器端播放 HLS (m3u8) 视频流。

### 1.2 后端 (Backend)
*   **运行时**: Node.js - 服务端运行环境。
*   **Web 框架**: Express - 提供 RESTful API 接口，处理前端请求。
*   **核心引擎**: Playwright - 无头浏览器自动化工具，负责页面渲染、交互与资源拦截。
*   **数据存储**: 本地文件系统 (JSON) - 轻量级数据持久化。
*   **视频处理**: 
    *   `fluent-ffmpeg`: FFmpeg 的 Node.js 封装库 (可选)。
    *   `ffmpeg-static`: 提供静态 FFmpeg 二进制文件。
*   **语言**: TypeScript - 保证前后端类型安全。

## 2. 系统架构 (System Architecture)

系统采用 **C/S (Client-Server)** 架构，前后端分离，新增数据持久化层。

```mermaid
graph TD
    User[用户] --> Client[前端 React App]
    Client -- HTTP API (JSON) --> Server[后端 Express Server]
    Server -- Control --> PW[Playwright 引擎]
    PW -- Request/Render --> Web[目标网页]
    Server -- Read/Write --> FS[文件系统 (JSON Storage)]
    Server -- Stream/Proxy --> Client
```

### 2.1 目录结构
```
catch-you/
├── doc/                  # 文档目录 (PRD, Arch, Changelog)
├── src/                  # 后端源码
│   ├── server.ts         # API 路由定义
│   ├── scraper.ts        # ScraperService (Playwright 逻辑)
│   ├── storage.ts        # StorageService (History/Favorites 持久化)
│   ├── media.ts          # M3U8 解析与处理
│   └── config.ts         # 配置管理
├── client/               # 前端源码
│   ├── src/
│   │   ├── api/          # API 客户端封装
│   │   ├── components/   # UI 组件 (Media, Layout, Resources)
│   │   ├── utils/        # 工具函数 (formatting, etc.)
│   │   └── App.tsx       # 主应用
└── data/                 # 数据存储目录
    ├── history/          # 历史记录 (按日期分片: YYYY-MM-DD.json)
    └── favorites.json    # 收藏记录
```

## 3. 关键功能技术方案

### 3.1 资源提取与去重
*   **实现**: `ScraperService` 使用 Playwright 执行 JS 查询 DOM (`a`, `img`, `video`)。
*   **增强**: 
    *   **Metadata**: 提取 `Content-Length` (大小), 页面标题, DOM 属性 (`aria-label`, `alt`) 用于优化文件名。
    *   **去重**: 基于 URL 进行去重。

### 3.2 数据持久化 (Persistence)
*   **StorageService**:
    *   **History**: 按天存储为 JSON 文件 (`data/history/YYYY-MM-DD.json`)。支持分页读取 (limit/offset)。
    *   **Favorites**: 存储在 `data/favorites.json`。
    *   **ID 生成**: 使用 `uuid` 为每条记录生成唯一标识，方便前端 Key 绑定和操作。

### 3.3 M3U8 视频支持与下载
*   **解析**: 后端 `media.ts` 解析 `.m3u8` 内容，处理**相对路径** (Relative URL Resolution)，将其转换为绝对路径，解决 "Failed to fetch segment" 问题。
*   **客户端合并 (Client-side Merge)**:
    *   前端获取所有分片 URL。
    *   并发下载分片 (通过后端代理)。
    *   使用 `Blob` 在内存中合并为 `.ts` 文件。
    *   **并发控制**: 使用 `AbortController` 隔离每次下载请求，防止 UI 重复点击导致的冲突。

### 3.4 代理下载 (Proxy Download)
*   **场景**: 非 M3U8 视频 (MP4/WebM) 直接下载常因 CORS 或防盗链 (Referer) 失败。
*   **方案**:
    *   后端提供 `/api/download` 接口。
    *   接收 `url`, `filename`, `referer` 参数。
    *   后端发起 HTTP 请求 (携带 `User-Agent` 和 `Referer`)。
    *   将响应流 Pipe 回前端，并设置 `Content-Disposition: attachment` 触发下载。

### 3.5 交互体验优化
*   **地址栏同步 (Address Bar Sync)**: 在 `handleNavigate` 开始时立即更新 `currentUrl` 状态，确保用户点击链接后地址栏立即显示新 URL，无需等待网络请求。
*   **历史记录缓存与预加载**: 前端启动时预加载当天历史记录；点击历史记录或已访问链接时，若 URL 匹配直接跳转并使用缓存的 `PageInfo`，跳过网络请求并避免显示加载状态。
*   **健壮导航**: 导航逻辑封装在 `handleNavigate` 中，包含 `try-catch` 错误处理，确保即使请求失败也能恢复 UI 状态（取消加载动画并展示错误提示）。
*   **调试模式 (Debug Mode)**: 
    *   **实现**: 后端 `ScraperService` 提供详细的控制台日志输出。
    *   **内容**: 包括导航起始参数 (URL, Referer, User-Agent, Extra Headers)、所有网络响应 (Status, URL, Content-Type) 以及资源提取结果。
    *   **控制**: 可在前端“设置”界面中动态开启/关闭，配置持久化 in `config.json`。
*   **中止功能 (Abort Mechanism)**:
    *   **后端**: `ScraperService` 维护当前的 `page` 对象，`abort()` 接口调用 `page.goto('about:blank')` 强行终止当前网络活动和脚本执行。
    *   **前端**: 在加载状态 (`loading && !pageInfo`) 下展示中止按钮，点击触发 `/api/abort` 调用。
*   **超时控制 (Timeout Management)**:
    *   **配置**: 在 `config.ts` 中新增 `timeout` 字段（单位：秒）。
    *   **应用**: `ScraperService` 在调用 `page.goto()` 时，动态读取配置中的超时时间并应用于 Playwright。
*   **自定义 HTTP 头 (Custom Headers)**:
    *   **功能**: 支持用户在设置中自定义 HTTP 请求头（如 `Cookie`, `User-Agent`, `Accept-Language` 等）。
    *   **作用**: 解决因缺少身份认证（Cookie）或被反爬虫机制拦截（403 Forbidden）的问题。
    *   **优先级**: 自定义头会覆盖默认配置，并随每次导航请求发送给后端 Playwright 实例。
*   **视频预览 (Montage)**: 
    *   **M3U8**: 利用 `hls.js` 加载分片。
    *   **逻辑**: 截取特定时间点 (每3分钟取3秒) 进行静音播放，模拟“蒙太奇”效果。

### 3.6 性能优化
*   **分页加载**: 历史记录后端支持分页，前端按需加载。
*   **浏览器管理**: `ScraperService` 维护 Playwright 实例，添加连接状态检查，防止 `browser.newContext` 崩溃。
