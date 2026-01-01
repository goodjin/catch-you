# 任务 03: 视频功能增强

## 变更类型
- [ ] Bug Fix
- [x] Feature
- [ ] Refactor
- [ ] Documentation

## 详细变更
1.  **文件名优化**:
    *   **策略**: 优先使用链接对应的 DOM 元素名称 (aria-label, title, alt, text)。
    *   **兜底**: 若 DOM 无名称，使用页面标题。
    *   **清洗**: 去除特殊字符，保留中英文数字，截断至 20 字符。
2.  **视频排序**:
    *   **规则**: 文件大小 (Content-Length) > M3U8 资源 > 分片数量 > 其他。
    *   **目的**: 让高质量/完整的视频资源排在前面。
3.  **视频悬停预览 (Montage)**:
    *   **功能**: 鼠标悬停在视频卡片上时，自动静音播放预览片段。
    *   **实现**: 
        *   M3U8: 播放前 3 秒。
        *   长视频: 每隔 3 分钟截取 3 秒片段进行轮播预览。

## 影响范围
- `src/scraper.ts`
- `client/src/utils/formatting.ts`
- `client/src/components/media/VideoPreview.tsx` (New)
