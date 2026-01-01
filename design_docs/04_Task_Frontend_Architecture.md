# 04_Task_Frontend_Architecture.md - 前端架构与状态管理

## 1. 任务目标
搭建前端基础架构，配置路由、API 客户端及全局状态管理，为 UI 组件开发提供地基。

## 2. 模块设计

### 2.1 目录结构
```
client/src/
  ├── api/           # API 客户端封装
  ├── hooks/         # 自定义 Hooks
  ├── types/         # TypeScript 类型定义 (复用 Task 01)
  ├── store/         # 状态管理 (Context/Zustand)
  └── utils/         # 工具函数
```

### 2.2 核心模块

#### A. API Client (`api/client.ts`)
*   使用 `fetch` 或 `axios` 封装。
*   统一处理 baseURL (`http://localhost:3000/api`)。
*   统一处理响应拦截与错误提示。

#### B. 状态管理 (`hooks/useAppStore.ts`)
使用 React Context 或 simple Hook 维护全局状态：
*   `currentUrl`: string
*   `history`: Array<{ title, url, timestamp }>
*   `resources`: { links: [], images: [], videos: [] }
*   `isLoading`: boolean
*   `error`: string | null

#### C. 历史记录管理 (`hooks/useHistory.ts`)
*   自动将访问成功的 URL + Title 存入 `localStorage`。
*   提供 `addToHistory(item)` 和 `clearHistory()` 方法。

## 3. 依赖项
*   `axios` (可选，或原生 fetch)
*   `react-router-dom` (如果计划做多页面，目前单页可能不需要)
*   `lucide-react` (图标库)

## 4. 验证标准
*   API Client 能成功发送请求并处理 Mock 数据。
*   History 功能在页面刷新后依然保留数据。
