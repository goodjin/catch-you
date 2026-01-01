
import fs from 'fs/promises';
import path from 'path';
import { PageInfo } from './types.js';
import * as crypto from 'crypto';

const DATA_DIR = path.resolve(process.cwd(), 'data');
const HISTORY_DIR = path.resolve(DATA_DIR, 'history');
const FAVORITES_FILE = path.resolve(DATA_DIR, 'favorites.json');

export interface HistoryItem {
  id: string;
  info: PageInfo;
  timestamp: number;
  lastTab?: string;
}

export class HistoryService {
  private getFilePath(dateStr: string): string {
    return path.join(HISTORY_DIR, `${dateStr}.json`);
  }

  private getDateStr(timestamp: number): string {
    return new Date(timestamp).toISOString().split('T')[0];
  }

  async add(info: PageInfo, lastTab?: string): Promise<HistoryItem> {
    const timestamp = Date.now();
    const dateStr = this.getDateStr(timestamp);
    const filePath = this.getFilePath(dateStr);
    
    let items: HistoryItem[] = [];
    try {
      const data = await fs.readFile(filePath, 'utf-8');
      items = JSON.parse(data);
    } catch (e) {
      // File doesn't exist yet, ignore
    }

    // Check if we should update an existing recent item (same URL in last 5 minutes)
    const existingIndex = items.findIndex(item => 
      item.info.url === info.url && 
      (timestamp - item.timestamp) < 5 * 60 * 1000
    );

    if (existingIndex !== -1) {
      // Update existing item
      items[existingIndex].info = info;
      items[existingIndex].lastTab = lastTab || items[existingIndex].lastTab;
      items[existingIndex].timestamp = timestamp; // Refresh timestamp? Maybe keep original? 
      // User probably wants it at the top if it's "new" navigation, but tab switch shouldn't move it?
      // Let's move it to top if it's a significant update or just keep it.
      const item = items.splice(existingIndex, 1)[0];
      items.unshift(item);
      await fs.writeFile(filePath, JSON.stringify(items, null, 2), 'utf-8');
      return item;
    }

    const item: HistoryItem = {
      id: crypto.randomUUID(),
      info,
      timestamp,
      lastTab
    };

    // Prepend new item
    items.unshift(item);
    
    await fs.writeFile(filePath, JSON.stringify(items, null, 2), 'utf-8');
    return item;
  }

  async getList(dateStr: string, page: number = 1, limit: number = 100, sortBy: 'date' | 'frequency' = 'date', search: string = ''): Promise<{ items: HistoryItem[], total: number }> {
    const filePath = this.getFilePath(dateStr);
    try {
      const data = await fs.readFile(filePath, 'utf-8');
      let items: HistoryItem[] = JSON.parse(data);
      
      // Filter
      if (search) {
        const lowerSearch = search.toLowerCase();
        items = items.filter(item => 
          (item.info.title && item.info.title.toLowerCase().includes(lowerSearch)) || 
          item.info.url.toLowerCase().includes(lowerSearch)
        );
      }

      // Sort
      if (sortBy === 'frequency') {
        const frequencyMap = new Map<string, { count: number, item: HistoryItem }>();
        for (const item of items) {
          const url = item.info.url;
          if (!frequencyMap.has(url)) {
            frequencyMap.set(url, { count: 0, item });
          }
          const entry = frequencyMap.get(url)!;
          entry.count++;
        }
        
        const groupedItems = Array.from(frequencyMap.values());
        groupedItems.sort((a, b) => b.count - a.count);
        items = groupedItems.map(g => g.item);
      } else {
        // Default sort by date (descending)
        items.sort((a, b) => b.timestamp - a.timestamp);
      }

      const total = items.length;
      const start = (page - 1) * limit;
      const paginatedItems = items.slice(start, start + limit);
      return { items: paginatedItems, total };
    } catch (e) {
      return { items: [], total: 0 };
    }
  }

  async delete(dateStr: string, ids: string[]): Promise<void> {
    const filePath = this.getFilePath(dateStr);
    try {
      const data = await fs.readFile(filePath, 'utf-8');
      let items: HistoryItem[] = JSON.parse(data);
      items = items.filter(item => !ids.includes(item.id));
      await fs.writeFile(filePath, JSON.stringify(items, null, 2), 'utf-8');
    } catch (e) {
      // Ignore
    }
  }

  async clear(dateStr: string): Promise<void> {
    const filePath = this.getFilePath(dateStr);
    try {
      await fs.unlink(filePath);
    } catch (e) {
      // Ignore
    }
  }
}

export class FavoritesService {
  async getAll(): Promise<HistoryItem[]> {
    try {
      const data = await fs.readFile(FAVORITES_FILE, 'utf-8');
      return JSON.parse(data);
    } catch (e) {
      return [];
    }
  }

  async saveAll(items: HistoryItem[]): Promise<void> {
    await fs.writeFile(FAVORITES_FILE, JSON.stringify(items, null, 2), 'utf-8');
  }

  async add(item: HistoryItem): Promise<void> {
    const items = await this.getAll();
    // Check duplicates by URL
    if (!items.some(i => i.info.url === item.info.url)) {
      items.unshift(item);
      await this.saveAll(items);
    }
  }

  async getList(page: number = 1, limit: number = 100, search: string = ''): Promise<{ items: HistoryItem[], total: number }> {
    let items = await this.getAll();
    
    if (search) {
      const lowerSearch = search.toLowerCase();
      items = items.filter(item => 
        (item.info.title && item.info.title.toLowerCase().includes(lowerSearch)) || 
        item.info.url.toLowerCase().includes(lowerSearch)
      );
    }

    const total = items.length;
    const start = (page - 1) * limit;
    const paginatedItems = items.slice(start, start + limit);
    return { items: paginatedItems, total };
  }

  async delete(ids: string[]): Promise<void> {
    let items = await this.getAll();
    items = items.filter(item => !ids.includes(item.id));
    await this.saveAll(items);
  }
}

export const historyService = new HistoryService();
export const favoritesService = new FavoritesService();
