# Catch You - 网页资源抓取与媒体分析工具

Catch You 是一个功能强大的网页资源提取与分析工具，能够自动识别网页中的链接、图片和视频资源。它内置了高级的反爬伪装技术，支持 M3U8 视频流解析与片段预览。

## 核心功能

- **多维资源提取**：自动分类抓取网页中的所有链接、图片和视频资源。
- **高级反爬伪装**：
  - **Stealth 模式**：深度伪装浏览器特征（Webdriver、Plugins、Chrome Object 等）。
  - **Client Hints 模拟**：通过 `userAgentData` 自动模拟真实浏览器的 `sec-ch-ua` 请求头。
  - **请求头自定义**：支持用户自定义 User-Agent、Cookie 及其他 HTTP 请求头。
- **媒体分析增强**：
  - **视频预览**：支持直接在应用内预览视频资源。
  - **M3U8 解析**：自动识别 M3U8 视频流，并支持查看分片列表（Segments）。
  - **图片灯箱**：内置图片查看器，支持缩放与旋转。
- **历史与收藏**：
  - **状态持久化**：记录每个页面的最后访问分类标签（Links/Images/Videos）。
  - **历史检索**：支持按日期、搜索关键词管理历史抓取记录。
  - **资源收藏**：支持将重要资源一键加入收藏夹。

## 技术架构

- **前端 (Client)**: React + TypeScript + Vite + TailwindCSS + Lucide Icons
- **后端 (Server)**: Node.js + Express + Playwright
- **存储**: 基于文件系统的轻量级 JSON 存储

## 快速开始

### 1. 安装依赖

在项目根目录下执行：

```bash
# 安装后端依赖
npm install

# 安装前端依赖
cd client
npm install
```

### 2. 启动项目

建议开启两个终端窗口：

**终端 1 (后端服务)**:
```bash
# 默认端口 3000
npm run server
```

**终端 2 (前端界面)**:
```bash
cd client
npm run dev
```

启动后访问前端提供的本地地址（通常是 `http://localhost:5173`）即可。

## 配置说明

在应用内的“设置”面板中，您可以：

- **Debug 模式**：开启后可在后端控制台查看详细的请求/响应日志。
- **自定义请求头**：设置全局 User-Agent 或 Cookie，用于绕过特定网站的访问限制。
- **黑名单管理**：配置域名黑名单，过滤掉广告或统计类的资源请求。

## 注意事项

- **Playwright 依赖**：首次运行可能需要安装 Playwright 浏览器内核，执行 `npx playwright install chromium`。
- **系统要求**：支持 macOS、Windows 和 Linux。

## 许可证

ISC
