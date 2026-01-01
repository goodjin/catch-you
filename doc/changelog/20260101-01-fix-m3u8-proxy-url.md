# 任务 01: M3U8 下载修复与基础体验优化

## 变更类型
- [x] Bug Fix
- [x] Feature
- [ ] Refactor
- [ ] Documentation

## 详细变更
1.  **M3U8 下载修复**:
    *   **问题**: 下载 M3U8 时报错 "Failed to fetch segment 0"。
    *   **原因**: M3U8 文件中的分片路径为相对路径，未正确解析为绝对路径。
    *   **解决**: 在 `media.ts` 中实现 URL 解析逻辑，基于 M3U8 文件的 Base URL 解析分片地址。
2.  **代理设置优化**:
    *   **变更**: 将默认代理模式从 `undefined` 修改为 `'auto'`。
    *   **效果**: 默认使用系统代理设置，确保抓取请求与用户网络环境一致。
3.  **地址栏体验优化**:
    *   **自动补全**: 输入 URL 时若缺少协议头，自动添加 `https://`。
    *   **编辑功能**: 允许地址栏文本进行全选、复制、粘贴操作。

## 影响范围
- `src/media.ts`
- `src/config.ts`
- `client/src/components/layout/AddressBar.tsx`
