/**
 * Image Compositor Service
 *
 * Handles all image compositing operations:
 * - Subject on background at x,y,scale (for action-figure, iris, etc.)
 * - Polaroid-style compositions with QR codes
 * - Branded share/download images with overlays
 */

import sharp from 'sharp';
import { promises as fs } from 'fs';
import { join } from 'path';

/** Resolve any image source (data URL, local path, HTTP URL, raw base64) to a Buffer */
export async function imageToBuffer(src: string): Promise<Buffer> {
  if (src.startsWith('data:')) {
    return Buffer.from(src.split(',')[1], 'base64');
  }
  if (src.startsWith('/uploads/') || src.startsWith('/')) {
    return await fs.readFile(join(process.cwd(), 'public', src));
  }
  if (src.startsWith('http')) {
    return Buffer.from(await (await fetch(src)).arrayBuffer());
  }
  return Buffer.from(src, 'base64');
}

// ─── Percentage-based compositing (Action Figure, Aidentiy, FPV style) ────

export interface CompositePercentageInput {
  /** Foreground image (subject, usually with bg removed) */
  foreground: string;
  /** Background image */
  background: string;
  /** Horizontal position as percentage (0-100), 50 = centered */
  positionX?: number;
  /** Vertical position as percentage (0-100), 50 = centered */
  positionY?: number;
  /** Size as percentage of canvas height (0-100) */
  imageSize?: number;
  /** Optional overlay image (goes on top of everything) */
  overlay?: string;
  /** Canvas width (default 1200) */
  canvasWidth?: number;
  /** Canvas height (default 1800) */
  canvasHeight?: number;
  /** Output format */
  format?: 'jpeg' | 'png';
  /** Output quality (default 95) */
  quality?: number;
}

/**
 * Composite a foreground image onto a background using percentage-based positioning.
 * Returns base64 data URL.
 */
export async function compositePercentage(input: CompositePercentageInput): Promise<string> {
  const {
    positionX = 50,
    positionY = 50,
    imageSize = 80,
    canvasWidth = 1200,
    canvasHeight = 1800,
    format = 'jpeg',
    quality = 95,
  } = input;

  const subjectBuffer = await imageToBuffer(input.foreground);
  const bgBuffer = await imageToBuffer(input.background);

  // Resize background to canvas
  const resizedBg = await sharp(bgBuffer)
    .resize(canvasWidth, canvasHeight, { fit: 'cover' })
    .png()
    .toBuffer();

  // Get subject dimensions and scale
  const subjectMeta = await sharp(subjectBuffer).metadata();
  const subjectW = subjectMeta.width || 800;
  const subjectH = subjectMeta.height || 800;

  const sizePercent = (imageSize || 80) / 100;
  const scaledH = Math.round(canvasHeight * sizePercent);
  const scaledW = Math.round((subjectW / subjectH) * scaledH);

  const finalW = Math.min(scaledW, canvasWidth);
  const finalH = Math.min(scaledH, canvasHeight);

  const resizedSubject = await sharp(subjectBuffer)
    .resize(finalW, finalH, { fit: 'inside', withoutEnlargement: false })
    .png()
    .toBuffer();

  const resizedMeta = await sharp(resizedSubject).metadata();
  const actualW = resizedMeta.width || finalW;
  const actualH = resizedMeta.height || finalH;

  // Position
  const pxPercent = (positionX ?? 50) / 100;
  const pyPercent = (positionY ?? 50) / 100;
  const left = Math.max(0, Math.min(Math.round((canvasWidth - actualW) * pxPercent), canvasWidth - actualW));
  const top = Math.max(0, Math.min(Math.round((canvasHeight - actualH) * pyPercent), canvasHeight - actualH));

  const layers: sharp.OverlayOptions[] = [
    { input: resizedSubject, left, top, blend: 'over' as const }
  ];

  // Add overlay if provided
  if (input.overlay) {
    const overlayBuffer = await imageToBuffer(input.overlay);
    const resizedOverlay = await sharp(overlayBuffer)
      .resize(canvasWidth, canvasHeight)
      .toBuffer();
    layers.push({ input: resizedOverlay, top: 0, left: 0 });
  }

  const result = await sharp(resizedBg).composite(layers);

  const outputBuffer = format === 'png'
    ? await result.png().toBuffer()
    : await result.jpeg({ quality }).toBuffer();

  const mimeType = format === 'png' ? 'image/png' : 'image/jpeg';
  return `data:${mimeType};base64,${outputBuffer.toString('base64')}`;
}

// ─── Pixel-based compositing (Iris style: x,y are pixel coords, scale is multiplier) ────

export interface CompositePixelInput {
  /** Foreground image (e.g., AI-processed iris) */
  foreground: string;
  /** Frame/overlay image that goes ON TOP */
  frame: string;
  /** X center position in pixels */
  x?: number;
  /** Y center position in pixels */
  y?: number;
  /** Scale multiplier (1.0 = original) */
  scale?: number;
  /** Canvas width (default 1200) */
  canvasWidth?: number;
  /** Canvas height (default 1800) */
  canvasHeight?: number;
}

/**
 * Composite for Iris-style: foreground placed at pixel position, frame overlaid on top.
 * Returns base64 data URL.
 */
export async function compositePixel(input: CompositePixelInput): Promise<string> {
  const {
    x = 600, y = 900, scale = 1.0,
    canvasWidth = 1200, canvasHeight = 1800
  } = input;

  const processedBuffer = await imageToBuffer(input.foreground);
  const frameBuffer = await imageToBuffer(input.frame);

  const processedMeta = await sharp(processedBuffer).metadata();
  const scaledWidth = Math.round((processedMeta.width || 800) * scale);
  const scaledHeight = Math.round((processedMeta.height || 800) * scale);

  const scaledProcessed = await sharp(processedBuffer)
    .resize(scaledWidth, scaledHeight, {
      fit: 'contain',
      background: { r: 0, g: 0, b: 0, alpha: 0 }
    })
    .toBuffer();

  const leftPos = Math.max(0, Math.min(canvasWidth - scaledWidth, Math.round(x - scaledWidth / 2)));
  const topPos = Math.max(0, Math.min(canvasHeight - scaledHeight, Math.round(y - scaledHeight / 2)));

  const composite = await sharp({
    create: {
      width: canvasWidth,
      height: canvasHeight,
      channels: 4,
      background: { r: 0, g: 0, b: 0, alpha: 0 }
    }
  })
    .composite([
      { input: scaledProcessed, left: leftPos, top: topPos, blend: 'over' as const },
      { input: frameBuffer, top: 0, left: 0, blend: 'over' as const }
    ])
    .png()
    .toBuffer();

  return `data:image/png;base64,${composite.toString('base64')}`;
}

// ─── Branded image compositing (for share/download with background + overlay) ────

export interface CompositeBrandedInput {
  /** The AI-generated image */
  aiImage: string;
  /** Background image (optional) */
  background?: string;
  /** Overlay image (optional, goes on top) */
  overlay?: string;
  /** Position X as percentage */
  positionX?: number;
  /** Position Y as percentage */
  positionY?: number;
  /** Image size as percentage */
  imageSize?: number;
  /** Canvas dimensions */
  canvasWidth?: number;
  canvasHeight?: number;
}

/**
 * Create a branded composite (for share/download images).
 * Background → AI image at position → Overlay on top.
 */
export async function compositeBranded(input: CompositeBrandedInput): Promise<Buffer> {
  const {
    positionX = 50, positionY = 50, imageSize = 80,
    canvasWidth = 1200, canvasHeight = 1800
  } = input;

  const aiBuffer = await imageToBuffer(input.aiImage);
  const aiMeta = await sharp(aiBuffer).metadata();
  const aspectRatio = (aiMeta.width || 1) / (aiMeta.height || 1);

  const baseSize = 1000;
  let scaledWidth: number, scaledHeight: number;
  if (aspectRatio >= 1) {
    scaledWidth = Math.round((baseSize * imageSize) / 100);
    scaledHeight = Math.round(scaledWidth / aspectRatio);
  } else {
    scaledHeight = Math.round((baseSize * imageSize) / 100);
    scaledWidth = Math.round(scaledHeight * aspectRatio);
  }

  const finalWidth = Math.min(scaledWidth, canvasWidth);
  const finalHeight = Math.min(scaledHeight, canvasHeight);

  const resizedAi = await sharp(aiBuffer).resize(finalWidth, finalHeight).toBuffer();

  let xPos = Math.round((canvasWidth * positionX) / 100 - finalWidth / 2);
  let yPos = Math.round((canvasHeight * positionY) / 100 - finalHeight / 2);
  xPos = Math.max(0, Math.min(xPos, canvasWidth - finalWidth));
  yPos = Math.max(0, Math.min(yPos, canvasHeight - finalHeight));

  const layers: sharp.OverlayOptions[] = [];

  if (input.background) {
    const bgBuffer = await imageToBuffer(input.background);
    layers.push({
      input: await sharp(bgBuffer).resize(canvasWidth, canvasHeight).toBuffer(),
      top: 0, left: 0
    });
  }

  layers.push({ input: resizedAi, top: yPos, left: xPos });

  if (input.overlay) {
    const overlayBuffer = await imageToBuffer(input.overlay);
    layers.push({
      input: await sharp(overlayBuffer).resize(canvasWidth, canvasHeight).toBuffer(),
      top: 0, left: 0
    });
  }

  return sharp({
    create: {
      width: canvasWidth,
      height: canvasHeight,
      channels: 3,
      background: { r: 255, g: 255, b: 255 }
    }
  })
    .composite(layers)
    .jpeg({ quality: 95 })
    .toBuffer();
}

// ─── Direct composite (subject centered on background at 80% height) ────

/**
 * Simple composite: center subject on background, scaled to 80% of bg height.
 * Used for Bravecto background replacements.
 */
export async function compositeDirectCenter(
  subjectImage: string,
  backgroundImage: string
): Promise<string | null> {
  try {
    const subjectBuffer = await imageToBuffer(subjectImage);
    const backgroundBuffer = await imageToBuffer(backgroundImage);

    const bgMeta = await sharp(backgroundBuffer).metadata();
    const targetWidth = 1200;
    const targetHeight = Math.round((bgMeta.height || 800) * (targetWidth / (bgMeta.width || 1200)));

    const resizedBg = await sharp(backgroundBuffer)
      .resize(targetWidth, targetHeight, { fit: 'cover' })
      .png()
      .toBuffer();

    const subMeta = await sharp(subjectBuffer).metadata();
    const scaleFactor = (targetHeight * 0.8) / (subMeta.height || 800);
    const scaledW = Math.round((subMeta.width || 600) * scaleFactor);
    const scaledH = Math.round((subMeta.height || 800) * scaleFactor);

    const resizedSubject = await sharp(subjectBuffer)
      .resize(Math.min(scaledW, targetWidth), Math.min(scaledH, targetHeight), { fit: 'inside', withoutEnlargement: true })
      .png()
      .toBuffer();

    const resMeta = await sharp(resizedSubject).metadata();
    const finalW = resMeta.width || scaledW;
    const finalH = resMeta.height || scaledH;

    const composite = await sharp(resizedBg)
      .composite([{
        input: resizedSubject,
        left: Math.max(0, Math.round((targetWidth - finalW) / 2)),
        top: Math.max(0, Math.round((targetHeight - finalH) / 2)),
        blend: 'over' as const
      }])
      .png()
      .toBuffer();

    const filename = `composite-${Date.now()}-${Math.random().toString(36).substring(2, 9)}.png`;
    const filePath = join(process.cwd(), 'public', 'uploads', filename);
    await fs.writeFile(filePath, composite);

    return `/uploads/${filename}`;
  } catch (error) {
    console.error('Direct composite creation failed:', error);
    return null;
  }
}

// ─── Batch composite for operator downloads ────

export interface BatchCompositeInput {
  aiImageBuffer: Buffer;
  frameBuffer: Buffer;
  /** If true, use pixel positioning; otherwise use percentage */
  usePixelPositioning: boolean;
  /** For pixel mode: center x,y and scale multiplier. For % mode: positionX, positionY, scale as fraction */
  x: number;
  y: number;
  scale: number;
  canvasWidth?: number;
  canvasHeight?: number;
}

/**
 * Create a composite for operator ZIP downloads.
 * Handles both pixel-based (Iris) and percentage-based (Events) positioning.
 */
export async function compositeBatch(input: BatchCompositeInput): Promise<Buffer | null> {
  try {
    const canvasWidth = input.canvasWidth || 1200;
    const canvasHeight = input.canvasHeight || 1800;

    const aiMeta = await sharp(input.aiImageBuffer).metadata();
    const aspectRatio = (aiMeta.width || 1) / (aiMeta.height || 1);

    let scaledWidth: number, scaledHeight: number, xPos: number, yPos: number;

    if (input.usePixelPositioning) {
      scaledWidth = Math.round(800 * input.scale);
      scaledHeight = Math.round(scaledWidth / aspectRatio);
      const maxH = 1200 * input.scale;
      if (scaledHeight > maxH) {
        scaledHeight = Math.round(maxH);
        scaledWidth = Math.round(scaledHeight * aspectRatio);
      }
      xPos = Math.round(input.x - scaledWidth / 2);
      yPos = Math.round(input.y - scaledHeight / 2);
    } else {
      const baseSize = 1000;
      if (aspectRatio >= 1) {
        scaledWidth = Math.round(baseSize * input.scale);
        scaledHeight = Math.round(scaledWidth / aspectRatio);
      } else {
        scaledHeight = Math.round(baseSize * input.scale);
        scaledWidth = Math.round(scaledHeight * aspectRatio);
      }
      xPos = Math.round((canvasWidth * input.x) / 100 - scaledWidth / 2);
      yPos = Math.round((canvasHeight * input.y) / 100 - scaledHeight / 2);
    }

    const finalW = Math.max(1, scaledWidth);
    const finalH = Math.max(1, scaledHeight);

    const resizedAi = await sharp(input.aiImageBuffer)
      .resize(finalW, finalH)
      .ensureAlpha()
      .toBuffer();

    const resizedFrame = await sharp(input.frameBuffer)
      .resize(canvasWidth, canvasHeight)
      .ensureAlpha()
      .toBuffer();

    // Handle negative offsets via oversized canvas
    const padding = Math.max(0, -xPos, -yPos,
      (xPos + finalW) - canvasWidth,
      (yPos + finalH) - canvasHeight) + 100;

    const workW = canvasWidth + padding * 2;
    const workH = canvasHeight + padding * 2;

    const working = await sharp({
      create: { width: workW, height: workH, channels: 4, background: { r: 255, g: 255, b: 255, alpha: 1 } }
    })
      .composite([
        { input: resizedAi, top: yPos + padding, left: xPos + padding },
        { input: resizedFrame, top: padding, left: padding }
      ])
      .toBuffer();

    return sharp(working)
      .extract({ left: padding, top: padding, width: canvasWidth, height: canvasHeight })
      .jpeg({ quality: 95 })
      .toBuffer();
  } catch (error) {
    console.error('Batch composite failed:', error);
    return null;
  }
}
