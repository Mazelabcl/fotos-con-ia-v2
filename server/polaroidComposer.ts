import sharp from 'sharp';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export class PolaroidComposer {
  private backgroundPath: string;
  private logoPath: string;
  private yPosition: number;

  constructor(customBackground?: string, customYPosition?: number) {
    // HARDCODED: Always use the IA background and overlay logo
    this.backgroundPath = path.join(__dirname, '../attached_assets/qr-background-default.png');
    this.logoPath = path.join(__dirname, '../attached_assets/overlay-logo-default.png');
    // Use custom Y position if provided, otherwise default to 100
    this.yPosition = customYPosition !== undefined ? customYPosition : 100;
  }

  /**
   * Composes an AI-generated image with the polaroid template
   * @param aiImageBuffer - Buffer of the AI-generated image
   * @returns Buffer of the final composed image (1200x1800)
   */
  async composeImage(aiImageBuffer: Buffer): Promise<Buffer> {
    try {
      // Load background image - handle both file paths and base64 data
      let background;
      if (this.backgroundPath.startsWith('data:')) {
        // Base64 data - extract and convert to buffer
        const base64Data = this.backgroundPath.split(',')[1];
        const backgroundBuffer = Buffer.from(base64Data, 'base64');
        background = sharp(backgroundBuffer).resize(1200, 1800);
      } else {
        // File path
        background = sharp(this.backgroundPath).resize(1200, 1800);
      }

      // Process AI image: resize to 1000x1000 and ensure it's properly centered
      const processedAiImage = await sharp(aiImageBuffer)
        .resize(1000, 1000, {
          fit: 'cover', // This will crop to fit perfectly in 1000x1000
          position: 'center'
        })
        .toBuffer();

      // Load logo
      const logo = sharp(this.logoPath).resize(1200, 1800);

      // Compose: background + AI image + logo
      const composed = await background
        .composite([
          {
            input: processedAiImage,
            top: this.yPosition, // Configurable Y position
            left: 100, // 100px from left
          },
          {
            input: await logo.toBuffer(),
            top: 0,
            left: 0,
          }
        ])
        .jpeg({ quality: 90 })
        .toBuffer();

      return composed;
    } catch (error) {
      console.error('Error composing polaroid image:', error);
      throw new Error('Failed to compose polaroid image');
    }
  }

  /**
   * Creates a shareable URL for the composed image
   * @param aiImageUrl - URL of the AI-generated image
   * @returns Object with composed image buffer and suggested filename
   */
  async createShareableImage(aiImageUrl: string): Promise<{
    buffer: Buffer;
    filename: string;
  }> {
    try {
      // Fetch the AI image
      const response = await fetch(aiImageUrl);
      if (!response.ok) {
        throw new Error('Failed to fetch AI image');
      }

      const aiImageBuffer = Buffer.from(await response.arrayBuffer());
      
      // Compose with polaroid template
      const composedBuffer = await this.composeImage(aiImageBuffer);
      
      // Generate filename with timestamp
      const timestamp = Date.now();
      const filename = `legendarios_${timestamp}.jpg`;

      return {
        buffer: composedBuffer,
        filename
      };
    } catch (error) {
      console.error('Error creating shareable image:', error);
      throw new Error('Failed to create shareable image');
    }
  }
}