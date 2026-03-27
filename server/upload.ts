import fs from 'fs/promises';
import path from 'path';
import crypto from 'crypto';

const UPLOAD_DIR = 'public/uploads';

// Ensure upload directory exists
async function ensureUploadDir() {
  try {
    await fs.access(UPLOAD_DIR);
  } catch {
    await fs.mkdir(UPLOAD_DIR, { recursive: true });
  }
}

// Save base64 image to file and return URL
export async function saveImageFromBase64(base64Data: string, prefix = 'image'): Promise<string> {
  await ensureUploadDir();
  
  let extension = 'png';
  let data = base64Data;
  
  // Handle data URL format
  if (base64Data.startsWith('data:image/')) {
    const matches = base64Data.match(/^data:image\/([a-zA-Z]*);base64,(.*)$/);
    if (!matches) {
      throw new Error('Invalid data URL format');
    }
    extension = matches[1];
    data = matches[2];
  }
  // If it's already base64 data, use it as-is
  
  // Generate unique filename
  const hash = crypto.randomBytes(16).toString('hex');
  const filename = `${prefix}_${hash}.${extension}`;
  const filepath = path.join(UPLOAD_DIR, filename);
  
  // Save file
  await fs.writeFile(filepath, data, 'base64');
  
  // Return URL path
  return `/uploads/${filename}`;
}

// Save uploaded file and return URL
export async function saveUploadedFile(file: Express.Multer.File, prefix = 'image'): Promise<string> {
  await ensureUploadDir();
  
  const extension = path.extname(file.originalname);
  const hash = crypto.randomBytes(16).toString('hex');
  const filename = `${prefix}_${hash}${extension}`;
  const filepath = path.join(UPLOAD_DIR, filename);
  
  await fs.writeFile(filepath, file.buffer);
  
  return `/uploads/${filename}`;
}

// Delete image file
export async function deleteImage(imageUrl: string): Promise<void> {
  try {
    if (imageUrl.startsWith('/uploads/')) {
      const filename = imageUrl.replace('/uploads/', '');
      const filepath = path.join(UPLOAD_DIR, filename);
      await fs.unlink(filepath);
    }
  } catch (error) {
    console.warn('Failed to delete image:', imageUrl, error);
  }
}