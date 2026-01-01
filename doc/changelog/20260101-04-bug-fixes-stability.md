# 任务 04: 稳定性与 Bug 修复

## 变更类型
- [x] Bug Fix
- [ ] Feature
- [ ] Refactor
- [ ] Documentation

## 详细变更
1.  **修复 SyntaxError**:
    *   **错误**: `The requested module ... does not provide an export named 'Resource'`.
    *   **原因**: TypeScript 接口在运行时被错误地作为值导入。
    *   **解决**: 使用 `import type` 明确导入类型。
2.  **修复 Playwright 崩溃**:
    *   **错误**: `Target page, context or browser has been closed`.
    *   **原因**: 历史记录跳转时尝试复用已关闭的浏览器上下文。
    *   **解决**: 在 `scraper.ts` 中添加浏览器连接状态检查 (`browser.isConnected()`)，必要时重新初始化。

## 影响范围
- `client/src/utils/formatting.ts`
- `src/scraper.ts`
