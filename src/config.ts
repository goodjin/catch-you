
import fs from 'fs/promises';
import path from 'path';

export interface AppConfig {
  debug: boolean;
  headless: boolean;
  blacklist: string[];
  headers: Record<string, string>;
  timeout: number; // in seconds
  proxy: {
    mode: 'none' | 'manual' | 'auto'; // 'auto' uses system/env vars
    url?: string;
  };
}

const DEFAULT_CONFIG: AppConfig = {
  debug: false,
  headless: true,
  blacklist: [
    'mmstat.com',
    'google-analytics.com',
    'doubleclick.net',
    'stats.',
    'beacon.',
    'pixel.',
    'hm.baidu.com',
    'cnzz.com'
  ],
  headers: {
    "User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
    "Accept-Language": "zh-CN,zh;q=0.9,en;q=0.8"
  },
  timeout: 30,
  proxy: {
    mode: 'auto',
    url: ''
  }
};

const CONFIG_FILE = path.resolve(process.cwd(), 'config.json');

export class ConfigService {
  private config: AppConfig;

  constructor() {
    this.config = { ...DEFAULT_CONFIG };
  }

  async init() {
    try {
      const data = await fs.readFile(CONFIG_FILE, 'utf-8');
      const savedConfig = JSON.parse(data);
      this.config = { 
        ...DEFAULT_CONFIG, 
        ...savedConfig,
        // Ensure nested objects are merged correctly
        proxy: { ...DEFAULT_CONFIG.proxy, ...savedConfig.proxy }
      };
    } catch (error) {
      // If file doesn't exist or is invalid, write default
      await this.saveConfig(this.config);
    }
  }

  getConfig(): AppConfig {
    return this.config;
  }

  async saveConfig(newConfig: Partial<AppConfig>): Promise<AppConfig> {
    this.config = {
      ...this.config,
      ...newConfig,
      // Handle nested proxy updates if provided
      proxy: newConfig.proxy ? { ...this.config.proxy, ...newConfig.proxy } : this.config.proxy
    };

    await fs.writeFile(CONFIG_FILE, JSON.stringify(this.config, null, 2), 'utf-8');
    return this.config;
  }
}

export const configService = new ConfigService();
