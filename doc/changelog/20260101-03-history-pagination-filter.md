# 任务 03: 历史记录分页与筛选排序

## 变更类型
- [x] Feature
- [ ] Bug Fix
- [ ] Refactor
- [ ] Documentation

## 详细变更
1.  **历史记录分页**:
    *   **前端**: 侧边栏历史记录列表改为每页 10 条。
    *   **交互**: 底部增加 "上一页" / "下一页" 按钮及页码显示。
2.  **筛选与排序**:
    *   **后端**: `getHistory` 和 `getFavorites` API 支持 `search` (关键词) 和 `sortBy` (排序方式) 参数。
    *   **存储层**: `HistoryService` 支持按关键词过滤 (`title` 或 `url`)，以及按访问频率 (`frequency`) 排序（基于 URL 去重计数）。
    *   **前端**: 侧边栏增加搜索输入框和排序按钮（下拉菜单：按日期、按频率）。

## 影响范围
- `src/server.ts` (API 更新)
- `src/storage.ts` (逻辑更新)
- `client/src/api/client.ts` (API 调用更新)
- `client/src/components/layout/Sidebar.tsx` (UI 更新)
