# 项目依赖文档 (Dependencies)

## 前端 (Frontend)

### 核心框架
*   **react**: UI 库。
*   **vite**: 构建工具。
*   **typescript**: 类型支持。

### UI 组件与样式
*   **tailwindcss**: 实用优先 CSS 框架。
*   **lucide-react**: 图标库，提供轻量级 SVG 图标。
*   **clsx / tailwind-merge**: CSS 类名合并工具，解决 Tailwind 类名冲突。

### 功能库
*   **hls.js**: HLS 协议客户端播放库，用于 M3U8 视频预览。
*   **date-fns**: (可选) 日期处理。

## 后端 (Backend)

### 核心服务
*   **express**: Web 服务器框架。
*   **playwright**: 浏览器自动化工具，用于页面渲染和资源抓取。

### 工具库
*   **cors**: 处理跨域请求。
*   **uuid**: 生成唯一 ID (用于历史记录和收藏项)。
*   **fluent-ffmpeg** (可选): FFmpeg 的 Node.js 封装，用于复杂的视频处理（目前主要依赖二进制合并）。
