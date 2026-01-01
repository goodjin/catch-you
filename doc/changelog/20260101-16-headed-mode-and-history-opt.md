# Changelog - 20260101-16-headed-mode-and-history-opt

## 任务描述
启用有头模式浏览器以提升抓取成功率，优化历史记录管理（移除复制按钮，记录并还原分类标签状态）。

## 修改内容
### server
- `src/config.ts`: 在配置中增加了 `headless` 选项，默认设置为 `false`（有头模式）。
- `src/scraper.ts`: 浏览器启动时读取 `config.headless` 配置。
- `src/storage.ts`: 
  - `HistoryItem` 增加 `lastTab` 字段。
  - 优化了 `add` 方法：如果 5 分钟内对同一 URL 进行操作，则更新现有记录而非创建新记录，这主要用于更新 `lastTab` 状态。
- `src/server.ts`: 更新 `/api/history` 接口以支持接收 `lastTab` 参数。

### client
- `src/api/client.ts`: 更新 `addHistory` 方法以支持发送 `lastTab`。
- `src/components/layout/Sidebar.tsx`: 
  - 移除了历史记录列表中的复制按钮及相关逻辑。
  - 点击历史记录时传递整个 `item` 对象。
- `src/App.tsx`: 
  - `handleNavigate` 支持根据历史记录中的 `lastTab` 还原分类标签状态。
  - 当用户在页面内切换标签（Links/Images/Videos）时，异步更新后端历史记录的 `lastTab` 状态。

## 验证结果
- 启动服务后，进行抓取时会弹出 Chromium 浏览器窗口（有头模式）。
- 侧边栏历史记录中不再显示复制图标。
- 切换不同资源的 Tab 后，点击其他历史记录再点回当前记录，Tab 状态能够正确还原。
