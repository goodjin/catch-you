import express from "express";
import cors from "cors";
import { scraperService } from "./scraper.js";
import { mediaService } from "./media.js";
import { configService } from "./config.js";
import { historyService, favoritesService } from "./storage.js";
import { NavigateRequest, NavigateResponse } from "./types.js";

export const app = express();
const PORT = 3000;

// Initialize config service
configService.init().catch(console.error);

app.use(cors());
app.use(express.json());

// --- Config Endpoints ---
app.get("/api/config", (req, res) => {
  res.json(configService.getConfig());
});

app.post("/api/config", async (req, res) => {
    try {
      const newConfig = req.body;
      const updated = await configService.saveConfig(newConfig);
      res.json(updated);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });
  
  app.post("/api/abort", async (req, res) => {
    try {
      await scraperService.abort();
      res.json({ success: true });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

// --- History Endpoints ---
app.get("/api/history", async (req, res) => {
  try {
    const date = req.query.date as string || new Date().toISOString().split('T')[0];
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 100;
    const sortBy = (req.query.sortBy as 'date' | 'frequency') || 'date';
    const search = (req.query.search as string) || '';
    const result = await historyService.getList(date, page, limit, sortBy, search);
    res.json(result);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

app.post("/api/history", async (req, res) => {
  try {
    const { info, lastTab } = req.body;
    const item = await historyService.add(info, lastTab);
    res.json(item);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

app.delete("/api/history", async (req, res) => {
  try {
    const { date, ids } = req.body;
    await historyService.delete(date, ids);
    res.json({ success: true });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// --- Favorites Endpoints ---
app.get("/api/favorites", async (req, res) => {
  try {
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 100;
    const search = (req.query.search as string) || '';
    const result = await favoritesService.getList(page, limit, search);
    res.json(result);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

app.post("/api/favorites", async (req, res) => {
  try {
    const item = req.body;
    await favoritesService.add(item);
    res.json({ success: true });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

app.delete("/api/favorites", async (req, res) => {
  try {
    const { ids } = req.body;
    await favoritesService.delete(ids);
    res.json({ success: true });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// Initialize browser
scraperService.init().catch(console.error);

app.post("/api/navigate", async (req, res) => {
  try {
    const { url, referer, headers } = req.body as NavigateRequest;
    if (!url) {
       const response: NavigateResponse = {
         success: false,
         error: { message: "URL is required" }
       };
       res.status(400).json(response);
       return;
    }
    const pageInfo = await scraperService.navigate(url, referer, headers);
    const response: NavigateResponse = {
      success: true,
      data: pageInfo
    };
    res.json(response);
  } catch (error: any) {
    console.error("Navigation error:", error);
    const response: NavigateResponse = {
      success: false,
      error: { message: error.message || "Unknown error" }
    };
    res.status(500).json(response);
  }
});

app.get("/api/m3u8-segments", async (req, res) => {
  const { url } = req.query;
  if (!url || typeof url !== 'string') {
    res.status(400).json({ error: "URL is required" });
    return;
  }

  try {
    const segments = await mediaService.getM3u8Segments(url);
    res.json({ success: true, data: segments });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

app.get("/api/proxy", async (req, res) => {
  const { url, referer } = req.query;
  if (!url || typeof url !== 'string') {
    res.status(400).send("URL is required");
    return;
  }

  try {
    const headers: Record<string, string> = {
      "User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36"
    };

    if (referer && typeof referer === 'string') {
      headers["Referer"] = referer;
    }

    console.log(`[Proxy] Requesting: ${url}`);
    console.log(`[Proxy] Headers:`, headers);

    const response = await fetch(url, { headers });
    if (!response.ok) {
      console.error(`[Proxy] Upstream error: ${response.status} ${response.statusText} for ${url}`);
      res.status(response.status).send(response.statusText);
      return;
    }
    
    // Forward content-type
    const contentType = response.headers.get("content-type");
    if (contentType) {
      res.setHeader("Content-Type", contentType);
    }

    // Simplest for binary data in Node 18+ express:
    const arrayBuffer = await response.arrayBuffer();
    res.send(Buffer.from(arrayBuffer));

  } catch (error: any) {
    console.error("Proxy error:", error);
    res.status(500).send(error.message);
  }
});

app.get("/api/download", async (req, res) => {
  const { url, filename, referer } = req.query;
  if (!url || typeof url !== 'string') {
    res.status(400).send("URL is required");
    return;
  }

  try {
    const headers: Record<string, string> = {
      "User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36"
    };

    if (referer && typeof referer === 'string') {
      headers["Referer"] = referer;
    }

    const response = await fetch(url, { headers });
    if (!response.ok) {
      res.status(response.status).send(response.statusText);
      return;
    }

    const name = (typeof filename === 'string' ? filename : 'video');
    // Detect extension or default to mp4
    // If URL has extension, use it? Or trust content-type?
    // User wants "video" usually.
    // Let's guess extension from content-type or url
    let ext = 'mp4';
    const contentType = response.headers.get("content-type");
    if (contentType?.includes('video/mp2t')) ext = 'ts';
    else if (contentType?.includes('video/webm')) ext = 'webm';
    
    // Check if url ends with extension
    const urlExt = url.split('.').pop()?.split('?')[0];
    if (urlExt && ['mp4', 'ts', 'mkv', 'webm', 'mov'].includes(urlExt)) {
      ext = urlExt;
    }

    res.setHeader('Content-Type', contentType || 'video/mp4');
    res.setHeader('Content-Disposition', `attachment; filename="${name}.${ext}"`);

    const arrayBuffer = await response.arrayBuffer();
    res.send(Buffer.from(arrayBuffer));

  } catch (error: any) {
    console.error("Download error:", error);
    res.status(500).send(error.message);
  }
});

app.get("/api/download-merge", (req, res) => {
  const { url, filename, referer } = req.query;
  if (!url || typeof url !== 'string') {
    res.status(400).send("URL is required");
    return;
  }

  const name = (typeof filename === 'string' ? filename : 'video') + '.mp4';
  
  res.setHeader('Content-Type', 'video/mp4');
  res.setHeader('Content-Disposition', `attachment; filename="${name}"`);

  mediaService.streamMergedVideo(url, res, referer as string);
});

app.post("/api/screenshot", async (req, res) => {
  try {
    const buffer = await scraperService.takeScreenshot();
    res.set("Content-Type", "image/png");
    res.send(buffer);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

if (process.env.NODE_ENV !== 'test') {
  app.listen(PORT, () => {
    console.log(`API Server running at http://localhost:${PORT}`);
  });
}
