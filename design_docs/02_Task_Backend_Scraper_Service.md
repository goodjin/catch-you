# 02_Task_Backend_Scraper_Service.md - 爬虫服务模块

## 1. 任务目标
实现 `ScraperService` 类，封装 Playwright 操作，负责浏览器生命周期管理、页面导航、资源提取和去重。

## 2. 模块设计

### 2.1 类结构
```typescript
class ScraperService {
  private browser: Browser;
  private context: BrowserContext;
  private page: Page;

  // 初始化浏览器实例
  async init(): Promise<void>;
  
  // 核心方法：导航并提取
  async navigate(url: string, referer?: string): Promise<PageInfo>;
  
  // 内部方法：资源提取逻辑
  private async extractResources(): Promise<Resource[]>;
  
  // 内部方法：去重
  private deduplicate(resources: Resource[]): Resource[];
  
  // 销毁资源
  async close(): Promise<void>;
}
```

### 2.2 关键逻辑实现细节

#### A. 导航与 Referer 模拟
*   使用 `page.setExtraHTTPHeaders({ 'Referer': referer })` 在导航前设置 Header。
*   使用 `page.goto(url, { waitUntil: 'networkidle' })` 确保页面加载充分（或设置合理的超时 fallback）。

#### B. M3U8 嗅探 (Network Sniffing)
*   监听 `page.on('response')` 事件。
*   检查 `response.url()` 是否以 `.m3u8` 结尾，或 `content-type` 包含 `application/vnd.apple.mpegurl`。
*   将捕获到的流媒体链接加入资源列表。

#### C. DOM 资源提取
*   在 `page.evaluate()` 中执行：
    *   `a` 标签 -> Links
    *   `img` 标签 -> Images (处理懒加载 `data-src` 属性优先)
    *   `video` 标签 -> Videos
*   **去重策略**: 使用 `Map<string, Resource>`，以 URL 为 Key 进行去重。

## 3. 依赖项
*   `playwright`
*   `crypto` (用于生成 Resource ID)

## 4. 验证标准
*   编写单元测试 (Unit Test) 或集成脚本：
    *   Test 1: 访问 `example.com`，断言返回 title 和 links。
    *   Test 2: 访问含重复图片的页面，断言返回列表无重复 URL。
    *   Test 3: 访问视频站，断言能捕获到 m3u8 链接。
