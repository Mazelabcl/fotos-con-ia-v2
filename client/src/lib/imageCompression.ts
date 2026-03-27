// Compress image to reduce file size dramatically
export function compressImage(base64Data: string, quality: number = 0.3, maxWidth: number = 800): Promise<string> {
  return new Promise((resolve, reject) => {
    // If it's not base64, return as-is
    if (!base64Data.startsWith('data:image/')) {
      resolve(base64Data);
      return;
    }

    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      
      if (!ctx) {
        reject(new Error('Failed to get canvas context'));
        return;
      }

      // Calculate new dimensions while maintaining aspect ratio
      let { width, height } = img;
      if (width > maxWidth) {
        height = (height * maxWidth) / width;
        width = maxWidth;
      }

      canvas.width = width;
      canvas.height = height;

      // Draw and compress
      ctx.drawImage(img, 0, 0, width, height);
      
      // Convert to compressed base64 (quality 0.3 = 70% compression)
      const compressedData = canvas.toDataURL('image/jpeg', quality);
      resolve(compressedData);
    };

    img.onerror = () => reject(new Error('Failed to load image'));
    img.src = base64Data;
  });
}

// Compress all images in a configuration
export async function compressConfigImages(config: any): Promise<any> {
  const compressedConfig = { ...config };

  // Compress background image
  if (compressedConfig.uiConfig?.backgroundImage?.startsWith('data:image/')) {
    console.log('Compressing background image...');
    compressedConfig.uiConfig.backgroundImage = await compressImage(
      compressedConfig.uiConfig.backgroundImage,
      0.5, // Better quality for background
      1200 // Larger size for background
    );
  }

  // Compress career box images
  if (compressedConfig.careerBoxes) {
    for (const box of compressedConfig.careerBoxes) {
      if (box.boxImage?.startsWith('data:image/')) {
        console.log(`Compressing box image for ${box.name}...`);
        box.boxImage = await compressImage(
          box.boxImage,
          0.3, // More compression for boxes
          600  // Smaller size for boxes
        );
      }
      if (box.thumbnail?.startsWith('data:image/')) {
        console.log(`Compressing thumbnail for ${box.name}...`);
        box.thumbnail = await compressImage(
          box.thumbnail,
          0.3, // More compression for thumbnails
          300  // Small size for thumbnails
        );
      }
    }
  }

  return compressedConfig;
}