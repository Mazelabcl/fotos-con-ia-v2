// Upload base64 image to server and get URL back
export async function uploadImage(base64Data: string, prefix: string = 'config'): Promise<string> {
  // If it's already a URL, return as-is
  if (!base64Data.startsWith('data:image/')) {
    return base64Data;
  }
  
  try {
    const response = await fetch('/api/upload-image', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ imageData: base64Data, prefix })
    });
    
    if (!response.ok) {
      throw new Error(`Upload failed: ${response.statusText}`);
    }
    
    const { imageUrl } = await response.json();
    return imageUrl;
  } catch (error) {
    console.error('Image upload failed:', error);
    throw error;
  }
}

// Convert all base64 images in config to URLs
export async function processConfigImages(config: any): Promise<any> {
  const processedConfig = { ...config };
  
  // Process background image
  if (processedConfig.uiConfig?.backgroundImage?.startsWith('data:image/')) {
    processedConfig.uiConfig.backgroundImage = await uploadImage(
      processedConfig.uiConfig.backgroundImage, 
      'background'
    );
  }
  
  // Process career box images
  if (processedConfig.careerBoxes) {
    for (const box of processedConfig.careerBoxes) {
      if (box.boxImage?.startsWith('data:image/')) {
        box.boxImage = await uploadImage(box.boxImage, `box_${box.id}`);
      }
      if (box.thumbnail?.startsWith('data:image/')) {
        box.thumbnail = await uploadImage(box.thumbnail, `thumb_${box.id}`);
      }
    }
  }
  
  return processedConfig;
}