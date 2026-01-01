# 知识库 (Knowledge Base)

## 1. M3U8 与 HLS 协议
*   **M3U8**: 一种播放列表文件格式，本质是文本文件，包含媒体分片（Segment）的 URL 列表。
*   **HLS (HTTP Live Streaming)**: Apple 提出的流媒体传输协议。
*   **处理难点**:
    *   **相对路径**: M3U8 中的分片往往是相对路径，需结合 Base URL 解析为绝对路径。
    *   **合并**: 下载的 `.ts` 分片需按顺序合并。直接二进制拼接 (`Blob` concat) 通常可行，但不仅限于简单的文件追加，需确保时间戳连续性（本项目目前采用二进制拼接）。

## 2. Playwright 自动化
*   **无头浏览器**: Playwright 控制 Chromium/Firefox/WebKit 进行页面渲染。
*   **资源拦截**: 通过 `page.on('response')` 可以捕获网络请求，获取 M3U8 链接等隐藏资源。
*   **上下文管理**: `browser.newContext()` 创建独立的会话。需注意浏览器实例的生命周期，防止 "Target closed" 错误。

## 3. 代理下载与 CORS
*   **CORS (跨域资源共享)**: 浏览器安全策略，限制前端直接请求不同源的资源。
*   **防盗链 (Referer Check)**: 许多服务器检查 `Referer` 头，非浏览器请求或空 Referer 会被拒绝。
*   **解决方案**: 使用后端代理 (`/api/download`)。
    *   后端不受 CORS 限制。
    *   后端可以伪造 `User-Agent` 和 `Referer` 头模拟合法请求。
    *   通过 `Stream` 管道 (`pipe`) 将数据透传给前端，减少内存占用。

## 4. 前端下载技术
*   **Blob URL**: `URL.createObjectURL(blob)` 生成临时 URL 用于下载。
*   **AbortController**: 用于取消正在进行的 fetch 请求，也可用于防止按钮重复点击导致的并发请求冲突。
