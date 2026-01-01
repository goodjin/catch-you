# 05_Task_Frontend_Components.md - 前端 UI 组件开发

## 1. 任务目标
实现具体的 UI 组件，完成界面布局、交互逻辑及样式美化。

## 2. 组件清单

### 2.1 布局组件 (`components/layout/`)
*   **Sidebar**: 左侧固定宽度的历史记录栏。
    *   Props: `history: PageInfo[]`, `onSelect: (url) => void`
*   **MainLayout**: 包含 Header (AddressBar) 和 Content Area。

### 2.2 核心交互组件
*   **AddressBar**:
    *   输入框 + "Go" 按钮。
    *   支持回车提交。
*   **FilterBar**:
    *   输入框 (Placeholder: "Filter by domain or name...")。
    *   实时回调 `onFilterChange(text)`。

### 2.3 资源展示组件 (`components/resources/`)
*   **ResourceTabs**: 切换 Link / Image / Video 面板。
*   **LinkList**: 列表展示链接，点击调用 `navigate(url)`。
*   **ImageGrid**: 网格展示图片缩略图，点击触发 `onPreview`。
*   **VideoList**: 列表展示视频，显示 "Preview" 和 "Download" 按钮。

### 2.4 媒体查看器 (`components/media/`)
*   **Lightbox**: 全屏遮罩，居中显示大图，支持 ESC 关闭。
*   **VideoPlayerModal**:
    *   集成 `hls.js`。
    *   如果 `src` 结尾是 `.m3u8` -> 使用 HLS 播放。
    *   否则 -> 使用原生 `<video src="...">`。

## 3. 样式规范
*   使用 Tailwind CSS。
*   配色：
    *   背景: `bg-slate-50`
    *   侧边栏: `bg-white border-r`
    *   主色: `blue-600` (按钮/高亮)
    *   文字: `text-slate-800`

## 4. 验证标准
*   界面响应式适配桌面端。
*   图片灯箱打开/关闭流畅。
*   视频播放器能正常播放测试流。
*   过滤功能能实时筛选列表项。
