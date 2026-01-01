# 03_Task_Backend_Media_Service.md - 媒体服务模块

## 1. 任务目标
实现 `MediaService` 类，专注于处理视频下载与转码，特别是将 M3U8 流媒体合并为 MP4 文件。

## 2. 模块设计

### 2.1 类结构
```typescript
class MediaService {
  // 合并并流式传输视频
  streamMergedVideo(m3u8Url: string, outputStream: Writable): void;
}
```

### 2.2 实现方案

#### FFmpeg 集成
*   使用 `fluent-ffmpeg` 库作为 API 包装器。
*   使用 `ffmpeg-static` 提供的二进制路径，确保跨平台无需手动安装 FFmpeg。

#### 流式处理 (Streaming)
*   **输入**: M3U8 URL (HTTP/HTTPS).
*   **输出**: MP4 Format (Pipe to Response).
*   **命令构建**:
    ```javascript
    ffmpeg(m3u8Url)
      .outputOptions('-c copy') // 尝试直接复制流以提高速度（如果编码兼容）
      .outputOptions('-bsf:a aac_adtstoasc') // 修复音频流格式
      .format('mp4')
      .on('error', (err) => console.error('FFmpeg error:', err))
      .pipe(res, { end: true });
    ```
    *注*: 如果 `-c copy` 导致兼容性问题，可能需要移除该选项进行转码（CPU 消耗较高）。

## 3. 依赖项
*   `fluent-ffmpeg`
*   `ffmpeg-static`

## 4. 验证标准
*   编写测试脚本：
    *   输入一个公开的测试 M3U8 URL。
    *   将输出流写入本地 `test.mp4` 文件。
    *   验证生成的 MP4 文件可播放且时长正确。
