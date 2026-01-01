import type { NavigateRequest, NavigateResponse } from '../types';

const API_BASE = "http://localhost:3000/api";

export const api = {
  navigate: async (req: NavigateRequest): Promise<NavigateResponse> => {
    try {
      const res = await fetch(`${API_BASE}/navigate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...req,
          headers: req.headers
        })
      });
      return await res.json();
    } catch (error) {
      return {
        success: false,
        error: { message: error instanceof Error ? error.message : "Network error" }
      };
    }
  },
  
  getDownloadUrl: (videoUrl: string, filename?: string) => {
    const params = new URLSearchParams({ url: videoUrl });
    if (filename) params.append('filename', filename);
    return `${API_BASE}/download-merge?${params.toString()}`;
  },

  getM3u8Segments: async (url: string): Promise<{ success: boolean; data?: string[]; error?: string }> => {
    try {
      const res = await fetch(`${API_BASE}/m3u8-segments?url=${encodeURIComponent(url)}`);
      return await res.json();
    } catch (error) {
       return {
        success: false,
        error: error instanceof Error ? error.message : "Network error"
      };
    }
  },

  getProxyUrl: (url: string, referer?: string) => {
    let proxyUrl = `${API_BASE}/proxy?url=${encodeURIComponent(url)}`;
    if (referer) {
      proxyUrl += `&referer=${encodeURIComponent(referer)}`;
    }
    return proxyUrl;
  },

  getConfig: async (): Promise<any> => {
    const res = await fetch(`${API_BASE}/config`);
    return await res.json();
  },

  saveConfig: async (config: any): Promise<any> => {
    const res = await fetch(`${API_BASE}/config`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(config)
    });
    return await res.json();
  },

  abort: async (): Promise<any> => {
    const res = await fetch(`${API_BASE}/abort`, {
      method: 'POST'
    });
    return await res.json();
  },

  // History API
  getHistory: async (date: string, page: number = 1, limit: number = 100, sortBy: 'date' | 'frequency' = 'date', search: string = '') => {
    const res = await fetch(`${API_BASE}/history?date=${date}&page=${page}&limit=${limit}&sortBy=${sortBy}&search=${encodeURIComponent(search)}`);
    return await res.json();
  },

  addHistory: async (info: any, lastTab?: string) => {
    const res = await fetch(`${API_BASE}/history`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ info, lastTab })
    });
    return await res.json();
  },

  deleteHistory: async (date: string, ids: string[]) => {
    const res = await fetch(`${API_BASE}/history`, {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ date, ids })
    });
    return await res.json();
  },

  // Favorites API
  getFavorites: async (page: number = 1, limit: number = 100, search: string = '') => {
    const res = await fetch(`${API_BASE}/favorites?page=${page}&limit=${limit}&search=${encodeURIComponent(search)}`);
    return await res.json();
  },

  addFavorite: async (item: any) => {
    const res = await fetch(`${API_BASE}/favorites`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(item)
    });
    return await res.json();
  },

  deleteFavorites: async (ids: string[]) => {
    const res = await fetch(`${API_BASE}/favorites`, {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ids })
    });
    return await res.json();
  }
};
