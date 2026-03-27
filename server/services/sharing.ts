/**
 * Sharing Service
 *
 * Handles QR code generation and shareable image creation.
 */

import QRCode from 'qrcode';
import { promises as fs } from 'fs';
import { join } from 'path';
import { compositeBranded, imageToBuffer } from './compositor';
import { PolaroidComposer } from '../polaroidComposer';

const TEMP_DIR = join(process.cwd(), 'temp');

async function ensureTempDir() {
  await fs.mkdir(TEMP_DIR, { recursive: true });
}

export interface ShareResult {
  shareableUrl: string;
  qrCode: string;       // data URL
  filename: string;
}

/**
 * Generate a QR code data URL for a given URL.
 */
export async function generateQRCode(url: string): Promise<string> {
  return QRCode.toDataURL(url, {
    width: 300,
    margin: 2,
    color: { dark: '#000000', light: '#FFFFFF' }
  });
}

/**
 * Save a buffer as a shareable image and return its URL + QR code.
 */
export async function createShareableFromBuffer(
  buffer: Buffer,
  filename: string,
  req: { protocol: string; get: (name: string) => string | undefined }
): Promise<ShareResult> {
  await ensureTempDir();
  const tempPath = join(TEMP_DIR, filename);
  await fs.writeFile(tempPath, buffer);

  const shareableUrl = `${req.protocol}://${req.get('host')}/shared/${filename}`;
  const qrCode = await generateQRCode(shareableUrl);

  return { shareableUrl, qrCode, filename };
}

/**
 * Create a shareable Polaroid-style image with QR code.
 */
export async function createShareablePolaroid(
  aiImageUrl: string,
  req: { protocol: string; get: (name: string) => string | undefined },
  options?: { backgroundImage?: string; yPosition?: number }
): Promise<ShareResult> {
  let yPos: number | undefined;
  if (options?.yPosition !== undefined) {
    yPos = Math.max(0, Math.min(400, options.yPosition));
  }

  const composer = new PolaroidComposer(options?.backgroundImage, yPos);
  const { buffer, filename } = await composer.createShareableImage(aiImageUrl);

  return createShareableFromBuffer(buffer, filename, req);
}

/**
 * Create a shareable branded image (Aidentiy style: bg + AI + overlay).
 */
export async function createShareableBranded(
  aiImageUrl: string,
  config: {
    brandShares: boolean;
    shareBackgroundImage?: string | null;
    shareOverlayImage?: string | null;
    positionX: number;
    positionY: number;
    imageSize: number;
  },
  req: { protocol: string; get: (name: string) => string | undefined }
): Promise<ShareResult> {
  let composedBuffer: Buffer;
  const filename = `share-${Date.now()}.jpg`;

  if (config.brandShares && (config.shareBackgroundImage || config.shareOverlayImage)) {
    composedBuffer = await compositeBranded({
      aiImage: aiImageUrl,
      background: config.shareBackgroundImage || undefined,
      overlay: config.shareOverlayImage || undefined,
      positionX: config.positionX,
      positionY: config.positionY,
      imageSize: config.imageSize,
    });
  } else {
    composedBuffer = await imageToBuffer(aiImageUrl);
  }

  return createShareableFromBuffer(composedBuffer, filename, req);
}
