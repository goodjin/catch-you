export type ResourceType = 'link' | 'image' | 'video';

export interface Resource {
  id: string;          // 唯一标识 (MD5 of url)
  type: ResourceType;
  url: string;         // 资源链接 (href/src)
  title?: string;      // 链接文本 / 图片 alt / 视频标题
  meta?: {             // 额外元数据
    width?: number;
    height?: number;
    size?: number;     // Changed to number for sorting (bytes)
    duration?: string;
    isM3u8?: boolean;  // 标记是否为流媒体
    segmentCount?: number; // 分片数量
  };
}

export interface PageInfo {
  title: string;
  url: string;
  resources: Resource[];
}

export interface NavigateRequest {
  url: string;
  referer?: string;
}

export interface NavigateResponse {
  success: boolean;
  data?: PageInfo;
  error?: {
    code?: string;
    message: string;
  };
}

export interface HistoryItem {
  id: string;
  info: PageInfo;
  timestamp: number;
  lastTab?: string;
}

