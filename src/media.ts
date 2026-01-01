import ffmpeg from 'fluent-ffmpeg';
import { createRequire } from 'module';
import { Writable } from 'stream';

const require = createRequire(import.meta.url);
const ffmpegPath = require('ffmpeg-static');

if (ffmpegPath) {
  ffmpeg.setFfmpegPath(ffmpegPath);
}

export class MediaService {
  /**
   * Stream a merged video from an M3U8 URL to a writable stream (e.g., HTTP response).
   * @param m3u8Url The URL of the M3U8 playlist.
   * @param outputStream The writable stream to pipe the MP4 output to.
   */
  streamMergedVideo(m3u8Url: string, outputStream: Writable, referer?: string): void {
    console.log(`Starting stream merge for: ${m3u8Url}`);
    
    let command = ffmpeg(m3u8Url);

    // Prepare headers (User-Agent is always good practice, Referer if provided)
    const userAgent = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36";
    let headers = `User-Agent: ${userAgent}`;
    if (referer) {
      headers += `\r\nReferer: ${referer}`;
    }
    
    // -headers option for http/https protocols in ffmpeg
    command.inputOptions(['-headers', headers]);

    command
      .outputOptions('-c copy') // Try to copy stream first (fastest)
      .outputOptions('-bsf:a aac_adtstoasc') // Fix audio bitstream for MP4 container
      .outputOptions('-movflags frag_keyframe+empty_moov') // Essential for streaming MP4
      .format('mp4')
      .on('start', (commandLine) => {
        console.log('Spawned Ffmpeg with command: ' + commandLine);
      })
      .on('error', (err) => {
        console.error('An error occurred: ' + err.message);
        // If headers are already sent, we can't send a 500. 
        // The stream will just end abruptly.
      })
      .on('end', () => {
        console.log('Processing finished !');
      })
      .pipe(outputStream, { end: true });
  }

  /**
   * Parse an M3U8 file and return a list of TS segment URLs.
   * @param m3u8Url The URL of the M3U8 playlist.
   * @returns A promise that resolves to an array of segment URLs.
   */
  async getM3u8Segments(m3u8Url: string): Promise<string[]> {
    try {
      const response = await fetch(m3u8Url);
      if (!response.ok) {
        throw new Error(`Failed to fetch m3u8: ${response.statusText}`);
      }
      const text = await response.text();
      const lines = text.split('\n');
      const segments: string[] = [];

      for (let line of lines) {
        line = line.trim();
        if (line && !line.startsWith('#')) {
          try {
            // Resolve relative URLs
            const segmentUrl = new URL(line, m3u8Url).href;
            segments.push(segmentUrl);
          } catch (e) {
            console.warn(`Invalid URL in m3u8: ${line}`);
          }
        }
      }
      return segments;
    } catch (error) {
      console.error("Error parsing m3u8:", error);
      throw error;
    }
  }
}

export const mediaService = new MediaService();
