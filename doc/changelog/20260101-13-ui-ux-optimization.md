# Changelog - 20260101-13-ui-ux-optimization

## 任务描述
优化导航逻辑支持强制重新抓取，简化历史记录列表，并实现资源分类标签状态的持久化记录。

## 修改内容
### client
- `client/src/App.tsx`:
  - `handleNavigate` 新增 `forceRefetch` 参数，当设为 true 时跳过缓存直接调用后端 API。
  - 新增 `activeTab` 状态管理，并将其传递给 `ResourceTabs`，实现标签状态在不同页面切换间的“记忆”效果（在会话内保持）。
- `client/src/components/layout/AddressBar.tsx`:
  - 点击 "Go" 按钮或在输入框回车现在会显式触发 `forceRefetch: true`，解决已抓取页面无法更新的问题。
- `client/src/components/layout/Sidebar.tsx`:
  - 移除了历史记录项中的“复制链接”按钮，使界面更清爽（用户仍可通过点击进入页面）。
- `client/src/components/resources/ResourceTabs.tsx`:
  - 支持受控模式的 `activeTab`，将标签切换状态同步到父组件 `App.tsx`。

## 验证结果
- 在地址栏输入已存在的 URL 并点击 Go，系统会显示“Analyzing...”并重新从后端获取资源，而不是直接显示旧缓存。
- 历史记录列表中不再显示复制图标。
- 切换到“Videos”标签后，点击历史记录中的另一个页面，系统会自动保持在“Videos”标签（如果该页面有视频资源），提升了连续分析相同类型资源的效率。
