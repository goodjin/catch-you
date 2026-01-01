import { chromium, Browser, BrowserContext, Page, Response, Request } from 'playwright';
import { ScraperService } from '../scraper.js'; // Note: Adjust import if needed

// Mock playwright
jest.mock('playwright', () => {
  const mockPage = {
    on: jest.fn(),
    goto: jest.fn(),
    waitForLoadState: jest.fn(),
    url: jest.fn().mockReturnValue('http://test.com'),
    title: jest.fn().mockResolvedValue('Test Title'),
    $$eval: jest.fn(),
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

describe('ScraperService', () => {
  let scraper: ScraperService;
  // Get reference to the mocked objects to assert on them
  const mockedChromium = chromium as jest.Mocked<typeof chromium>;
  
  beforeEach(() => {
    scraper = new ScraperService();
    jest.clearAllMocks();
  });

  it('should initialize browser', async () => {
    await scraper.init();
    expect(mockedChromium.launch).toHaveBeenCalled();
  });

  it('should navigate and extract resources', async () => {
    // Setup specific mock returns for this test
    const mockPage = (await (await (await mockedChromium.launch()).newContext()).newPage());
    
    // Mock extractResources implementation indirectly by mocking $$eval
    // The scraper uses $$eval for links, images, videos
    (mockPage.$$eval as jest.Mock).mockImplementation((selector, fn) => {
      if (selector === 'a') return [{ text: 'Link', href: 'http://link.com' }];
      if (selector === 'img') return [{ src: 'http://img.com', width: 100, height: 100, alt: 'Img' }];
      if (selector === 'video') return [{ src: 'http://vid.com' }];
      return [];
    });

    const result = await scraper.navigate('http://test.com');

    expect(mockPage.goto).toHaveBeenCalledWith('http://test.com', expect.anything());
    expect(result.title).toBe('Test Title');
    expect(result.resources).toHaveLength(3); // Link, Img, Vid
  });

  it('should capture m3u8 from network responses', async () => {
    const mockPage = (await (await (await mockedChromium.launch()).newContext()).newPage());
    
    await scraper.navigate('http://test.com');
    expect(mockPage.on).toHaveBeenCalledWith('response', expect.any(Function));
  });

  it('should deduplicate resources', async () => {
    const mockPage = (await (await (await mockedChromium.launch()).newContext()).newPage());
    
    (mockPage.$$eval as jest.Mock).mockImplementation((selector, fn) => {
      if (selector === 'a') return [
        { text: 'Link 1', href: 'http://link.com' },
        { text: 'Link 1 Duplicate', href: 'http://link.com' } // Duplicate URL
      ];
      return [];
    });

    const result = await scraper.navigate('http://test.com');
    expect(result.resources).toHaveLength(1);
    expect(result.resources[0].url).toBe('http://link.com');
  });
});
