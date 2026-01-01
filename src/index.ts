import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
} from "@modelcontextprotocol/sdk/types.js";
import { chromium, Browser, Page } from "playwright";
import { z } from "zod";

class WebScraperServer {
  private server: Server;
  private browser: Browser | null = null;
  private page: Page | null = null;

  constructor() {
    this.server = new Server(
      {
        name: "web-scraper",
        version: "0.1.0",
      },
      {
        capabilities: {
          tools: {},
        },
      }
    );

    this.setupTools();
    
    // Error handling
    this.server.onerror = (error) => console.error("[MCP Error]", error);
    process.on("SIGINT", async () => {
      await this.cleanup();
      process.exit(0);
    });
  }

  private async getBrowser() {
    if (!this.browser) {
      this.browser = await chromium.launch({ headless: true });
    }
    return this.browser;
  }

  private async getPage() {
    const browser = await this.getBrowser();
    if (!this.page) {
      this.page = await browser.newPage();
    }
    return this.page;
  }

  private async cleanup() {
    if (this.browser) {
      await this.browser.close();
      this.browser = null;
      this.page = null;
    }
  }

  private setupTools() {
    this.server.setRequestHandler(ListToolsRequestSchema, async () => ({
      tools: [
        {
          name: "navigate",
          description: "Navigate to a URL",
          inputSchema: {
            type: "object",
            properties: {
              url: { type: "string", description: "The URL to navigate to" },
            },
            required: ["url"],
          },
        },
        {
          name: "extract_resources",
          description: "Extract links, images, and videos from the current page",
          inputSchema: {
            type: "object",
            properties: {
              types: {
                type: "array",
                items: { enum: ["links", "images", "videos"] },
                description: "Types of resources to extract",
              },
            },
          },
        },
        {
          name: "get_dom_elements",
          description: "Extract DOM elements using CSS selectors",
          inputSchema: {
            type: "object",
            properties: {
              selector: { type: "string", description: "CSS selector" },
              attributes: {
                type: "array",
                items: { type: "string" },
                description: "List of attributes to extract from each element",
              },
            },
            required: ["selector"],
          },
        },
        {
          name: "take_screenshot",
          description: "Take a screenshot of the current page",
          inputSchema: {
            type: "object",
            properties: {
              name: { type: "string", description: "Name of the screenshot file" },
            },
          },
        },
      ],
    }));

    this.server.setRequestHandler(CallToolRequestSchema, async (request) => {
      const { name, arguments: args } = request.params;

      try {
        switch (name) {
          case "navigate": {
            const { url } = z.object({ url: z.string() }).parse(args);
            const page = await this.getPage();
            await page.goto(url, { waitUntil: "networkidle" });
            return {
              content: [{ type: "text", text: `Successfully navigated to ${url}` }],
            };
          }

          case "extract_resources": {
            const { types } = z
              .object({
                types: z.array(z.enum(["links", "images", "videos"])).optional(),
              })
              .parse(args || {});
            
            const page = await this.getPage();
            const result: any = {};
            const requestedTypes = types || ["links", "images", "videos"];

            if (requestedTypes.includes("links")) {
              result.links = await page.$$eval("a", (els) =>
                els.map((el) => ({
                  text: (el as HTMLElement).innerText?.trim() || "",
                  href: el.href,
                })).filter(l => l.href)
              );
            }

            if (requestedTypes.includes("images")) {
              result.images = await page.$$eval("img", (els) =>
                els.map((el) => ({
                  alt: el.alt,
                  src: el.src,
                })).filter(i => i.src)
              );
            }

            if (requestedTypes.includes("videos")) {
              result.videos = await page.$$eval("video, source", (els) =>
                els.map((el) => ({
                  src: (el as HTMLVideoElement | HTMLSourceElement).src,
                  type: (el as HTMLVideoElement | HTMLSourceElement).getAttribute("type") || "unknown",
                })).filter(v => v.src)
              );
            }

            return {
              content: [{ type: "text", text: JSON.stringify(result, null, 2) }],
            };
          }

          case "get_dom_elements": {
            const { selector, attributes } = z
              .object({
                selector: z.string(),
                attributes: z.array(z.string()).optional(),
              })
              .parse(args);

            const page = await this.getPage();
            const elements = await page.$$eval(
              selector,
              (els, attrs) =>
                els.map((el) => {
                  const data: any = {
                    tag: el.tagName.toLowerCase(),
                    text: (el as HTMLElement).innerText?.trim() || el.textContent?.trim() || "",
                  };
                  if (attrs) {
                    attrs.forEach((attr) => {
                      data[attr] = el.getAttribute(attr);
                    });
                  }
                  return data;
                }),
              attributes
            );

            return {
              content: [{ type: "text", text: JSON.stringify(elements, null, 2) }],
            };
          }

          case "take_screenshot": {
            const { name: fileName } = z
              .object({ name: z.string().optional() })
              .parse(args || {});
            
            const page = await this.getPage();
            const screenshotName = fileName || `screenshot-${Date.now()}.png`;
            const buffer = await page.screenshot({ fullPage: true });
            
            return {
              content: [
                {
                  type: "text",
                  text: `Screenshot saved as ${screenshotName} (base64 encoded below)`,
                },
                {
                  type: "image",
                  data: buffer.toString("base64"),
                  mimeType: "image/png",
                },
              ],
            };
          }

          default:
            throw new Error(`Unknown tool: ${name}`);
        }
      } catch (error: any) {
        return {
          content: [{ type: "text", text: `Error: ${error.message}` }],
          isError: true,
        };
      }
    });
  }

  async run() {
    const transport = new StdioServerTransport();
    await this.server.connect(transport);
    console.error("Web Scraper MCP server running on stdio");
  }
}

const server = new WebScraperServer();
server.run().catch(console.error);
