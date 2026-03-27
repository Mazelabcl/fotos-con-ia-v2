/**
 * Image utility functions shared across the application.
 */

import { promises as fs } from 'fs';
import { join } from 'path';

/**
 * Convert a remote image URL to a base64 data URL for permanent storage.
 */
export async function convertUrlToBase64(urlOrArray: string | string[]): Promise<string> {
  const url = Array.isArray(urlOrArray) ? urlOrArray[0] : urlOrArray;

  if (!url) return "";
  if (typeof url !== 'string') return "";
  if (url.startsWith('data:')) return url;
  if (url.startsWith('/uploads/')) return url;

  try {
    console.log(`Converting URL to base64: ${url.substring(0, 60)}...`);
    const response = await fetch(url);
    if (!response.ok) {
      console.error(`Failed to fetch image: ${response.status}`);
      return url;
    }
    const buffer = await response.arrayBuffer();
    const base64 = Buffer.from(buffer).toString('base64');
    const contentType = response.headers.get('content-type') || 'image/jpeg';
    const dataUrl = `data:${contentType};base64,${base64}`;
    console.log(`Converted to base64 (${Math.round(base64.length / 1024)}KB)`);
    return dataUrl;
  } catch (error) {
    console.error('Error converting URL to base64:', error);
    return typeof url === 'string' ? url : "";
  }
}

/**
 * Get a Buffer from an image URL (data URL, local path, or HTTP).
 * Useful for ZIP creation and other operations.
 */
export async function getImageBuffer(imageUrl: string): Promise<Buffer | null> {
  try {
    if (!imageUrl) return null;

    if (imageUrl.startsWith('data:')) {
      return Buffer.from(imageUrl.split(',')[1], 'base64');
    }

    if (imageUrl.startsWith('/uploads/')) {
      const filePath = join(process.cwd(), 'public', imageUrl);
      try {
        return await fs.readFile(filePath);
      } catch {
        console.error(`Local file not found: ${filePath}`);
        return null;
      }
    }

    if (imageUrl.startsWith('http://') || imageUrl.startsWith('https://')) {
      const response = await fetch(imageUrl);
      if (!response.ok) return null;
      return Buffer.from(await response.arrayBuffer());
    }

    return null;
  } catch (error) {
    console.error(`Error getting image buffer: ${error}`);
    return null;
  }
}
