# 01_Task_API_Contract.md - 接口定义与数据模型

## 1. 任务目标
定义前后端交互的数据结构（TypeScript Interfaces）和 API 接口规范。此文档作为前后端开发的共同标准。

## 2. 核心数据模型 (Domain Models)

### 2.1 Resource Type
```typescript
export type ResourceType = 'link' | 'image' | 'video';

export interface Resource {
  id: string;          // 唯一标识 (MD5 of url)
  type: ResourceType;
  url: string;         // 资源链接 (href/src)
  title?: string;      // 链接文本 / 图片 alt / 视频标题
  meta?: {             // 额外元数据
    width?: number;
    height?: number;
    size?: string;
    duration?: string;
    isM3u8?: boolean;  // 标记是否为流媒体
  };
}
```

### 2.2 Page Info
```typescript
export interface PageInfo {
  title: string;
  url: string;
  resources: Resource[];
}
```

## 3. API 接口定义

### 3.1 导航与提取 (Navigate & Extract)
*   **Endpoint**: `POST /api/navigate`
*   **Description**: 导航到指定 URL 并提取资源。
*   **Request Body**:
    ```typescript
    interface NavigateRequest {
      url: string;
      referer?: string; // 可选，用于模拟 Referer 头
    }
    ```
*   **Response**:
    ```typescript
    interface NavigateResponse {
      success: true;
      data: PageInfo;
    }
    ```
*   **Error Response**:
    ```json
    { "success": false, "error": { "message": "Navigation failed: Timeout" } }
    ```

### 3.2 视频合并下载 (Video Merge Download)
*   **Endpoint**: `GET /api/download-merge`
*   **Description**: 将 M3U8 流转换为 MP4 并下载。
*   **Query Params**:
    *   `url`: string (M3U8 文件的完整 URL)
    *   `filename`: string (可选，下载文件名)
*   **Response**: Binary Stream (`Content-Type: video/mp4`, `Content-Disposition: attachment`)

## 4. 验证标准
*   创建一个 `types.ts` 文件包含上述 Interface。
*   提供一个简单的 Mock Server 或 JSON 样例数据，供前端提前 mock 开发。
