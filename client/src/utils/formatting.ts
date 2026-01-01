
import type { Resource } from "../types";

export const formatFilename = (resource: Resource, pageTitle: string): string => {
  // 1. Determine base name
  let name = resource.title || pageTitle || "video";
  
  // 2. Remove special characters (keep alphanumerics, Chinese, spaces, dashes, underscores)
  // \u4e00-\u9fa5 covers common Chinese characters
  name = name.replace(/[^\w\s\u4e00-\u9fa5\-_]/g, "");
  
  // 3. Trim and collapse spaces
  name = name.trim().replace(/\s+/g, "_");
  
  // 4. Truncate to 20 chars
  if (name.length > 20) {
    name = name.substring(0, 20);
  }

  // 5. Ensure it's not empty
  if (!name) name = "video";
  
  return name;
};

export const formatSize = (bytes?: number): string => {
  if (typeof bytes !== 'number') return '';
  if (bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
};
