# 任务 06: 历史记录高亮与视频识别增强

## 变更类型
- [ ] Bug Fix
- [x] Feature
- [ ] Refactor
- [ ] Documentation

## 详细变更
1.  **历史记录选中高亮**:
    *   **需求**: 历史记录作为导航栏，需对当前选中的条目进行高亮显示，且地址栏需自动更新。
    *   **实现**:
        *   `Sidebar` 组件新增 `currentUrl` 属性。
        *   在渲染历史记录列表时，对比条目的 URL 与 `currentUrl`。
        *   若匹配，应用高亮样式 (蓝色背景 + 左侧边框)，区别于普通的悬停样式。
        *   `App` 组件将状态中的 `currentUrl` 传递给 `Sidebar`，确保同步。
2.  **视频链接识别增强**:
    *   **需求**: 识别普通链接中的视频文件 (如 .mp4)，不仅限于 `<video>` 标签或 m3u8。
    *   **实现**:
        *   在 `ScraperService` 提取链接 (`<a>`) 后，增加后缀名检查。
        *   支持的扩展名: `.mp4`, `.webm`, `.mkv`, `.avi`, `.mov`, `.flv`, `.wmv`, `.m4v`, `.ts`。
        *   若链接匹配视频后缀，将其归类为 `video` 资源而非 `link`，并设定默认标题。

## 影响范围
- `client/src/components/layout/Sidebar.tsx`
- `client/src/App.tsx`
- `src/scraper.ts`
