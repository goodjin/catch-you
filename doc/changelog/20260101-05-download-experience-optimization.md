# 任务 05: 下载流程优化与代理支持

## 变更类型
- [x] Bug Fix
- [x] Feature
- [ ] Refactor
- [ ] Documentation

## 详细变更
1.  **修复重复下载弹窗**:
    *   **问题**: M3U8 下载时弹出两次保存对话框。
    *   **解决**: 使用 `AbortController` 隔离下载任务，防止 UI 重复点击触发；重构 `M3U8DownloaderModal` 将合并逻辑独立。
2.  **非 M3U8 代理下载**:
    *   **问题**: 直接下载 MP4/WebM 常因 CORS 或防盗链失败，点击无反应。
    *   **解决**: 新增后端接口 `/api/download`。
    *   **实现**: 后端代理请求目标资源（携带 User-Agent/Referer），通过流式传输返回前端。
3.  **TS 文件说明**:
    *   确认 `.ts` 文件不能直接作为 `.mp4` 播放，需转码。

## 影响范围
- `client/src/components/media/M3U8DownloaderModal.tsx`
- `client/src/components/resources/ResourceTabs.tsx`
- `src/server.ts`
