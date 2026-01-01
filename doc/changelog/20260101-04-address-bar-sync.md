# 任务 04: 导航地址栏实时同步

## 变更类型
- [x] Feature
- [ ] Bug Fix
- [ ] Refactor
- [ ] Documentation

## 详细变更
1.  **导航逻辑优化**:
    *   在 `handleNavigate` 函数中，将 `setCurrentUrl` 的调用时机提前到函数开始处。
    *   确保点击资源列表中的链接、历史记录条目或收藏条目时，地址栏能够立即反映目标 URL，提升用户交互反馈。
    *   保留 API 返回后的 `setCurrentUrl` 调用，以正确处理可能的 URL 重定向。

## 影响范围
- `client/src/App.tsx` (导航状态管理)
- `doc/prd.md` (需求文档同步)
