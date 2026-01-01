
import { chromium } from 'playwright';
import { ScraperService } from '../scraper.js';

// Mock playwright
jest.mock('playwright', () => {
  const mockPage = {
    on: jest.fn(),
    goto: jest.fn(),
    waitForLoadState: jest.fn(),
    url: jest.fn().mockReturnValue('http://test.com'),
    title: jest.fn().mockResolvedValue('Test Title'),
    $$eval: jest.fn().mockResolvedValue([]),
    setExtraHTTPHeaders: jest.fn(),
  };
  const mockContext = {
    newPage: jest.fn().mockResolvedValue(mockPage),
  };
  const mockBrowser = {
    newContext: jest.fn().mockResolvedValue(mockContext),
    close: jest.fn(),
  };
  return {
    chromium: {
      launch: jest.fn().mockResolvedValue(mockBrowser),
    },
  };
});

describe('ScraperService Filtering', () => {
  let scraper: ScraperService;
  let mockPage: any;

  beforeEach(async () => {
    scraper = new ScraperService();
    jest.clearAllMocks();
    
    // Initialize to get access to page mock
    const browser = await (chromium.launch as jest.Mock)();
    const context = await browser.newContext();
    mockPage = await context.newPage();
  });

  const triggerResponse = (url: string, contentType: string = '') => {
    // Find the 'response' listener
    const calls = mockPage.on.mock.calls;
    const responseCall = calls.find((call: any[]) => call[0] === 'response');
    if (responseCall && responseCall[1]) {
      const handler = responseCall[1];
      handler({
        url: () => url,
        headers: () => ({ 'content-type': contentType })
      });
    }
  };

  it('should filter out suspicious mmstat URL with m3u8 in query param', async () => {
    mockPage.goto.mockImplementation(async () => {
      // Simulate the suspicious request mentioned by user
      triggerResponse(
        'https://gm.mmstat.com/yt/youkuplayer.fdl.ykplayer_process?m3u8URL=%23EXTM3U...', 
        'image/gif'
      );
    });

    const result = await scraper.navigate('http://test.com');
    const m3u8Resources = result.resources.filter(r => r.meta?.isM3u8);
    expect(m3u8Resources).toHaveLength(0);
  });

  it('should accept valid m3u8 by extension', async () => {
    mockPage.goto.mockImplementation(async () => {
      triggerResponse('https://example.com/video.m3u8', 'application/octet-stream');
    });

    const result = await scraper.navigate('http://test.com');
    const m3u8Resources = result.resources.filter(r => r.meta?.isM3u8);
    expect(m3u8Resources).toHaveLength(1);
    expect(m3u8Resources[0].url).toBe('https://example.com/video.m3u8');
  });

  it('should accept valid m3u8 by content-type even without extension', async () => {
    mockPage.goto.mockImplementation(async () => {
      triggerResponse('https://example.com/stream/master', 'application/vnd.apple.mpegurl');
    });

    const result = await scraper.navigate('http://test.com');
    const m3u8Resources = result.resources.filter(r => r.meta?.isM3u8);
    expect(m3u8Resources).toHaveLength(1);
    expect(m3u8Resources[0].url).toBe('https://example.com/stream/master');
  });

  it('should filter out google analytics', async () => {
    mockPage.goto.mockImplementation(async () => {
      triggerResponse('https://www.google-analytics.com/collect?v=1&...m3u8...', 'image/gif');
    });

    const result = await scraper.navigate('http://test.com');
    const m3u8Resources = result.resources.filter(r => r.meta?.isM3u8);
    expect(m3u8Resources).toHaveLength(0);
  });
});
