# 任务 02: 历史记录持久化与收藏功能

## 变更类型
- [x] Bug Fix
- [x] Feature
- [ ] Refactor
- [ ] Documentation

## 详细变更
1.  **历史记录持久化**:
    *   **后端**: 创建 `StorageService` (`src/storage.ts`)。
    *   **存储**: 采用 JSON 文件存储，按日期切分 (`data/history/YYYY-MM-DD.json`)。
    *   **分页**: 实现分页读取接口，每页 100 条。
    *   **缓存命中**: 点击历史记录时，若已缓存则直接跳转，跳过网络请求。
2.  **收藏功能**:
    *   **后端**: 新增收藏夹 API 及持久化存储 (`data/favorites.json`)。
    *   **前端**: 在历史记录和资源列表中添加收藏/取消收藏按钮。
3.  **批量操作**:
    *   支持历史记录和收藏列表的多选 (Checkboxes)。
    *   实现批量删除和批量收藏功能。

## 影响范围
- `src/storage.ts` (New)
- `src/server.ts`
- `client/src/components/layout/Sidebar.tsx`
- `client/src/App.tsx`
