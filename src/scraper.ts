import { chromium, Browser, Page } from "playwright";
import * as crypto from "crypto";
import { PageInfo, Resource, ResourceType } from "./types.js";
import { configService } from "./config.js";

export class ScraperService {
  private browser: Browser | null = null;
  private page: Page | null = null;
  private currentUrl: string = "";
  private m3u8Candidates: Set<string> = new Set();
  private resourceMeta: Map<string, { size?: number, segmentCount?: number }> = new Map();

  private log(message: string, ...args: any[]) {
    const config = configService.getConfig();
    if (config.debug) {
      // Use process.stdout.write or similar to ensure better formatting if needed, 
      // but console.log is usually fine for most terminal environments.
      console.log(`[DEBUG] [${new Date().toLocaleTimeString()}] ${message}`, ...args);
    }
  }

  async init() {
    // If browser is already running, close it to apply new settings (e.g. proxy)
    if (this.browser) {
      await this.cleanup();
    }
    
    const config = configService.getConfig();
    const launchOptions: any = { 
      headless: config.headless,
      args: [
        '--disable-blink-features=AutomationControlled',
        '--disable-features=UserAgentClientHint', // Disable Client Hints (sec-ch-ua)
        '--no-sandbox',
        '--disable-setuid-sandbox',
        '--window-position=-10000,-10000', // Move window out of view if headed
        '--disable-infobars',
        '--hide-scrollbars'
      ]
    };
    
    if (config.proxy.mode === 'manual' && config.proxy.url) {
      launchOptions.proxy = { server: config.proxy.url };
    }
    // For 'auto', we rely on Playwright's default behavior (using env vars)
    // For 'none', we don't set proxy (or could explicitly set empty, but default is usually none if no env vars)

    this.browser = await chromium.launch(launchOptions);
  }

  async getPage() {
    if (!this.browser || !this.browser.isConnected()) {
      await this.init();
    }
    
    if (!this.page && this.browser) {
      try {
        const config = configService.getConfig();
        // Check both direct key and potentially lowercased keys
        const customUA = config.headers["User-Agent"] || config.headers["user-agent"];
        
        // Use a clean chrome UA as default, avoid Playwright's default "HeadlessChrome"
        const defaultUA = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36";
        const userAgent = customUA || defaultUA;
        
        const contextOptions: any = {
          userAgent,
          userAgentData: {
            brands: [
              { brand: 'Google Chrome', version: '120' },
              { brand: 'Chromium', version: '120' },
              { brand: 'Not A(Brand', version: '24' }
            ],
            mobile: false,
            platform: 'macOS'
          },
          viewport: { width: 1280, height: 800 },
          extraHTTPHeaders: config.headers // Apply default headers from config
        };
        
        const context = await this.browser.newContext(contextOptions);
        
        this.page = await context.newPage();

        // Anti-headless scripts: Overwrite navigator properties to hide headless status
        await this.page.addInitScript(() => {
          // 1. Overwrite navigator.webdriver
          Object.defineProperty(navigator, 'webdriver', { get: () => false });

          // 2. Overwrite navigator.languages
          Object.defineProperty(navigator, 'languages', { get: () => ['zh-CN', 'zh', 'en'] });

          // 3. Overwrite chrome property
          (window as any).chrome = {
            runtime: {},
            loadTimes: function() {},
            csi: function() {},
            app: {}
          };

          // 4. Overwrite navigator.plugins
          Object.defineProperty(navigator, 'plugins', { get: () => [1, 2, 3, 4, 5] });
        });

        // Anti-headless: Intercept and modify headers to remove sec-ch-ua leaks
        await this.page.route('**/*', async (route) => {
          const request = route.request();
          const headers = { ...request.headers() };
          
          // Remove or override Client Hints that leak headless status
          const clientHintsToRemove = [
            'sec-ch-ua',
            'sec-ch-ua-mobile',
            'sec-ch-ua-platform',
            'sec-ch-ua-platform-version',
            'sec-ch-ua-arch',
            'sec-ch-ua-model',
            'sec-ch-ua-full-version',
            'sec-ch-ua-full-version-list'
          ];

          let modified = false;
          for (const header of clientHintsToRemove) {
            const foundKey = Object.keys(headers).find(k => k.toLowerCase() === header.toLowerCase());
            if (foundKey) {
              delete headers[foundKey];
              modified = true;
            }
          }

          if (modified) {
            this.log(`>>> [Request Modified] ${request.method()} ${request.url()}`);
            this.log(`    Original Headers had Client Hints, removed them.`);
            await route.continue({ headers });
          } else {
            await route.continue();
          }
        });

        this.log(`New page context created with User-Agent: ${userAgent}`);
        this.log(`Default headers applied: ${JSON.stringify(config.headers)}`);

        // Listen for requests to log detailed headers (after potential routing)
        this.page.on('request', (request) => {
          // Note: request.headers() might still show original headers in some Playwright versions
          // even after route.continue({headers}). We rely on the log inside route for confirmation.
          this.log(`>>> [Request] ${request.method()} ${request.url()}`);
          this.log(`    Headers: ${JSON.stringify(request.headers(), null, 2)}`);
        });

        // Listen for responses and gather metadata
        this.page.on('response', async (response) => {
          try {
            const url = response.url();
            const status = response.status();
            const contentType = response.headers()['content-type'] || '';
            const headers = response.headers();
            
            this.log(`<<< [Response] ${status} ${url}`);
            this.log(`    Type: ${contentType}`);
            this.log(`    Headers: ${JSON.stringify(headers, null, 2)}`);
          
            // Capture size for any response
          if (headers['content-length']) {
            const size = parseInt(headers['content-length']);
            if (!isNaN(size)) {
              const existing = this.resourceMeta.get(url) || {};
              this.resourceMeta.set(url, { ...existing, size });
            }
          }

          // Stricter check logic
          let isM3u8 = false;

          // 1. Check content type (most reliable)
          if (contentType.includes('application/vnd.apple.mpegurl') || 
              contentType.includes('application/x-mpegURL')) {
            isM3u8 = true;
          }
          
          // 2. Check extension in pathname (ignore query params)
          if (!isM3u8) {
            try {
              const u = new URL(url);
              if (u.pathname.endsWith('.m3u8')) {
                isM3u8 = true;
              }
            } catch (e) {
              // Invalid URL, ignore
            }
          }

          // 3. Filter out suspicious domains using dynamic blacklist
          if (isM3u8) {
            const config = configService.getConfig();
            const lowerUrl = url.toLowerCase();
            
            for (const domain of config.blacklist) {
               if (lowerUrl.includes(domain.toLowerCase())) {
                 isM3u8 = false;
                 break;
               }
            }
          }

          if (isM3u8) {
            this.m3u8Candidates.add(url);
            
            // Try to count segments
            try {
              // We only parse small manifests to avoid perf issues
              // Playwright buffers body, so be careful with large files, but m3u8 is text
              const text = await response.text();
              // Count non-empty lines that don't start with #
              const segmentCount = text.split('\n')
                .filter(line => line.trim() && !line.trim().startsWith('#'))
                .length;
              
              const existing = this.resourceMeta.get(url) || {};
              this.resourceMeta.set(url, { ...existing, segmentCount });
            } catch (e) {
              // Ignore body read errors
            }
          }
        } catch (err) {
            // Ignore errors in response handler to prevent server crash
          }
        });
      } catch (error) {
        console.error("Failed to create page context, retrying init...", error);
        await this.cleanup();
        await this.init();
        // Retry once recursively (but be careful of infinite loop, better to just return new page)
        // For simplicity, just retry the logic locally or let next call handle it.
        // But getPage is expected to return a page.
        // Let's assume init fixed it.
        if (this.browser) {
            const context = await this.browser.newContext({
                userAgent: "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
                viewport: { width: 1280, height: 800 },
            });
            this.page = await context.newPage();
        }
      }
    }
    return this.page!;
  }

  async cleanup() {
    if (this.browser) {
      await this.browser.close();
      this.browser = null;
      this.page = null;
    }
  }

  async abort() {
    this.log("Aborting current navigation...");
    if (this.page) {
      try {
        // Navigating to about:blank effectively stops current navigation
        await this.page.goto('about:blank').catch(() => {});
      } catch (e) {
        this.log("Error during abort:", e);
      }
    }
  }

  async navigate(url: string, referer?: string, extraHeaders?: Record<string, string>): Promise<PageInfo> {
    const page = await this.getPage();
    this.m3u8Candidates.clear();
    this.resourceMeta.clear();
    
    // Default clean UA to prevent headless detection
    const defaultUA = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36";

    // Set extra headers if provided
    if (extraHeaders) {
      this.log('--- Applying Extra Headers to Page ---');
      
      // Ensure we have a non-headless UA if none provided
      const hasUA = Object.keys(extraHeaders).some(k => k.toLowerCase() === 'user-agent');
      const headersToApply = { ...extraHeaders };
      if (!hasUA) {
        headersToApply['User-Agent'] = defaultUA;
      }
      
      // Force remove sec-ch-ua if present in extraHeaders (user might have passed it)
      Object.keys(headersToApply).forEach(k => {
        if (k.toLowerCase().startsWith('sec-ch-ua')) {
          delete headersToApply[k];
        }
      });
      
      this.log(JSON.stringify(headersToApply, null, 2));
      await page.setExtraHTTPHeaders(headersToApply);
    } else {
      // Clear extra headers from previous session but keep default clean UA
      await page.setExtraHTTPHeaders({ 'User-Agent': defaultUA });
    }

    this.log(`Navigating to: ${url}, Referer: ${referer || 'none'}`);
    const config = configService.getConfig();
    const timeout = (config.timeout || 30) * 1000;

    try {
      await page.goto(url, { waitUntil: "domcontentloaded", timeout });
      // Wait a bit for dynamic content and network requests
      try {
        await page.waitForLoadState('networkidle', { timeout: 5000 }).catch(() => {});
      } catch (e) {}

      this.currentUrl = page.url();
      const title = await page.title();
      const resources = await this.extractResources();

      this.log(`Navigation finished: ${title} (${this.currentUrl})`);
      this.log(`Extracted ${resources.length} resources`);

      // Merge metadata into resources
      resources.forEach(r => {
        const meta = this.resourceMeta.get(r.url);
        if (meta) {
          r.meta = { ...r.meta, ...meta };
        }
      });

      return { title, url: this.currentUrl, resources };
    } catch (error) {
      console.warn("Navigation warning:", error);
      const title = await page.title().catch(() => "Unknown Title");
      return { title, url: page.url(), resources: [] };
    }
  }

  private generateId(url: string): string {
    return crypto.createHash('md5').update(url).digest('hex');
  }

  async extractResources(): Promise<Resource[]> {
    const page = await this.getPage();
    const resources: Resource[] = [];
    const seenUrls = new Set<string>();

    const addResource = (res: Resource) => {
      if (!res.url || seenUrls.has(res.url)) return;
      seenUrls.add(res.url);
      resources.push(res);
    };

    // Add m3u8 candidates from network traffic first
    for (const url of this.m3u8Candidates) {
      const meta = this.resourceMeta.get(url);
      addResource({
        id: this.generateId(url),
        type: 'video',
        url,
        title: 'M3U8 Stream', // Default title, might be updated if found in DOM
        meta: { isM3u8: true, ...meta }
      });
    }

    // 1. Links
    const links = await page.$$eval("a", (els) =>
      els.map((el) => {
        // Try to find the best title: innerText > title attr > img alt inside > "Link"
        let text = (el as HTMLElement).innerText?.trim();
        if (!text) text = el.title;
        if (!text) {
          const img = el.querySelector('img');
          if (img) text = img.alt || img.title;
        }
        return {
          text: text || "",
          href: el.href,
        };
      }).filter(l => l.href && !l.href.startsWith("javascript:") && !l.href.startsWith("mailto:"))
    );

    const videoExtensions = ['.mp4', '.webm', '.mkv', '.avi', '.mov', '.flv', '.wmv', '.m4v', '.ts'];

    links.forEach(l => {
      // Check if this link matches an existing resource
      const existing = resources.find(r => r.url === l.href);
      if (existing) {
        if (!existing.title || existing.title === 'M3U8 Stream' || existing.title === 'Embedded Video') {
          existing.title = l.text;
        }
      } else {
        // Check for video extension
        const lowerHref = l.href.toLowerCase().split('?')[0]; // Ignore query params
        const isVideo = videoExtensions.some(ext => lowerHref.endsWith(ext));

        if (isVideo) {
           addResource({
            id: this.generateId(l.href),
            type: 'video',
            url: l.href,
            title: l.text || 'Video File',
            meta: { isM3u8: false }
          });
        } else {
          addResource({
            id: this.generateId(l.href),
            type: 'link',
            url: l.href,
            title: l.text
          });
        }
      }
    });

    // 2. Images
    const images = await page.$$eval("img", (els) =>
      els.map((el) => ({
        alt: el.alt || el.title || "",
        src: el.src || el.getAttribute('data-src') || "",
        width: el.naturalWidth,
        height: el.naturalHeight
      })).filter(i => i.src && !i.src.startsWith('data:'))
    );

    images.forEach(img => {
      addResource({
        id: this.generateId(img.src),
        type: 'image',
        url: img.src,
        title: img.alt,
        meta: {
          width: img.width,
          height: img.height
        }
      });
    });

    // 3. Videos (DOM)
    const videos = await page.$$eval("video", (els) =>
      els.map((el) => {
        const src = el.src || el.querySelector("source")?.src;
        return {
          src: src || "",
          poster: el.poster
        };
      }).filter(v => v.src)
    );

    videos.forEach(v => {
      addResource({
        id: this.generateId(v.src),
        type: 'video',
        url: v.src,
        title: 'Embedded Video',
        meta: {
          isM3u8: v.src.includes('.m3u8')
        }
      });
    });

    // 4. Sniffed M3U8s (Already added at the beginning, but ensure logic is consistent)
    // We already added these in the beginning loop using this.m3u8Candidates
    // Removing the redundant loop at the end to avoid duplication logic issues if any.
    
    return resources;
  }

  async takeScreenshot() {
    const page = await this.getPage();
    return await page.screenshot({ fullPage: false });
  }
}

export const scraperService = new ScraperService();
