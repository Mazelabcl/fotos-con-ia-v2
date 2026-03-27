/**
 * Background Removal Service
 *
 * Uses rembg model via Replicate to remove backgrounds from images.
 */

import { REMBG_VERSION } from './models';
import { runReplicatePrediction } from './polling';
import { saveImageFromBase64 } from '../upload';

function getReplicateToken(): string {
  const token = process.env.REPLICATE_API_TOKEN || process.env.REPLICATE_TOKEN;
  if (!token) throw Object.assign(new Error("Replicate API token not configured"), { status: 500 });
  return token;
}

/**
 * Prepare an image URL for rembg.
 * If it's a base64 data URL, save it to disk first and return a public URL.
 */
async function prepareImageForRembg(image: string): Promise<string> {
  if (image.startsWith('data:')) {
    const filename = `rembg-input-${Date.now()}.jpg`;
    const savedPath = await saveImageFromBase64(image, filename);
    const protocol = process.env.REPLIT_DOMAINS ? 'https' : 'http';
    const host = process.env.REPLIT_DOMAINS?.split(',')[0] || 'localhost:5000';
    return `${protocol}://${host}${savedPath}`;
  }
  if (image.startsWith('/uploads/')) {
    const protocol = process.env.REPLIT_DOMAINS ? 'https' : 'http';
    const host = process.env.REPLIT_DOMAINS?.split(',')[0] || 'localhost:5000';
    return `${protocol}://${host}${image}`;
  }
  return image;
}

export interface RemoveBackgroundResult {
  /** URL of the image with background removed (Replicate URL or local) */
  imageUrl: string;
  predictionId: string;
}

/**
 * Remove background from an image using rembg.
 */
export async function removeBackground(inputImage: string): Promise<RemoveBackgroundResult> {
  const token = getReplicateToken();
  const imageUrl = await prepareImageForRembg(inputImage);

  console.log("Background removal: starting...");

  const result = await runReplicatePrediction(
    "https://api.replicate.com/v1/predictions",
    {
      version: REMBG_VERSION,
      input: { image: imageUrl }
    },
    {
      token,
      maxAttempts: 30,
      intervalMs: 2000,
      label: "rembg"
    }
  );

  if (result.status !== "succeeded" || !result.output) {
    throw Object.assign(
      new Error(result.error || "Background removal failed"),
      { status: 500 }
    );
  }

  console.log("Background removal: completed successfully");
  return {
    imageUrl: result.output,
    predictionId: result.id
  };
}

/**
 * Remove background and save the result locally.
 * Returns a local /uploads/ path.
 */
export async function removeBackgroundAndSave(inputImage: string): Promise<string> {
  const { imageUrl } = await removeBackground(inputImage);

  // Download and save locally
  const response = await fetch(imageUrl);
  const buffer = Buffer.from(await response.arrayBuffer());
  const { promises: fs } = await import('fs');
  const { join } = await import('path');
  const filename = `rembg-${Date.now()}-${Math.random().toString(36).substring(2, 8)}.png`;
  const filePath = join(process.cwd(), 'public', 'uploads', filename);
  await fs.writeFile(filePath, buffer);

  return `/uploads/${filename}`;
}
