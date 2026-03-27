import { useState, useEffect } from "react";
import { Download, RefreshCw, ZoomIn, Eye, EyeOff, Clock, CheckCircle, X, Share2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogTrigger, DialogClose } from "@/components/ui/dialog";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { useAidentiyConfig } from "@/hooks/use-aidentiy-config";
import { AidentiyShareModal } from "@/components/aidentiy-share-modal";

interface AidentiyResultsSectionProps {
  originalImage: string | null;
  processedImages: string[];
  isProcessing: boolean;
  processingProgress: { [key: number]: boolean };
  processingError: string | null;
  onTryAgain: () => void;
}

export default function AidentiyResultsSection({
  originalImage,
  processedImages,
  isProcessing,
  processingProgress,
  processingError,
  onTryAgain
}: AidentiyResultsSectionProps) {
  const { config } = useAidentiyConfig();
  const { toast } = useToast();
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [showBrandedPreview, setShowBrandedPreview] = useState(true);
  const [compositedPreviews, setCompositedPreviews] = useState<{ [key: number]: string }>({});
  const [shareModalOpen, setShareModalOpen] = useState(false);
  const [imageToShare, setImageToShare] = useState<string | null>(null);

  // Generate composited previews when images or config changes
  useEffect(() => {
    if (!showBrandedPreview || processedImages.length === 0) {
      setCompositedPreviews({});
      return;
    }

    const generatePreviews = async () => {
      const newPreviews: { [key: number]: string } = {};
      
      for (let i = 0; i < processedImages.length; i++) {
        try {
          // Use share branding for preview (background + overlay)
          if (config.shareBackgroundImage || config.shareOverlayImage) {
            const composited = await composeImage(
              processedImages[i],
              config.shareBackgroundImage,
              config.shareOverlayImage,
              config.positionX,
              config.positionY,
              config.imageSize
            );
            newPreviews[i] = composited;
          }
        } catch (error) {
          console.error(`Failed to compose preview ${i}:`, error);
        }
      }
      
      setCompositedPreviews(newPreviews);
    };

    generatePreviews();
  }, [processedImages, showBrandedPreview, config.positionX, config.positionY, config.imageSize, config.shareBackgroundImage, config.shareOverlayImage]);

  const composeImage = async (
    aiImageUrl: string,
    backgroundImage: string | null,
    overlayImage: string | null,
    positionX: number,
    positionY: number,
    imageSize: number,
    canvasWidth: number = 1200,
    canvasHeight: number = 1800,
    quality: number = 0.95
  ): Promise<string> => {
    return new Promise((resolve, reject) => {
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        reject(new Error('Canvas not supported'));
        return;
      }

      // Set canvas size
      canvas.width = canvasWidth;
      canvas.height = canvasHeight;

      const loadImage = (src: string): Promise<HTMLImageElement> => {
        return new Promise((res, rej) => {
          const img = new Image();
          img.crossOrigin = 'anonymous';
          img.onload = () => res(img);
          img.onerror = () => rej(new Error(`Failed to load image: ${src}`));
          img.src = src;
        });
      };

      const compose = async () => {
        try {
          // Load background if provided
          if (backgroundImage) {
            const bgImg = await loadImage(backgroundImage);
            ctx.drawImage(bgImg, 0, 0, canvasWidth, canvasHeight);
          } else {
            // Fill with white if no background
            ctx.fillStyle = 'white';
            ctx.fillRect(0, 0, canvasWidth, canvasHeight);
          }

          // Load and position AI image
          const aiImg = await loadImage(aiImageUrl);
          
          // Maintain aspect ratio - use actual image dimensions
          const aspectRatio = aiImg.width / aiImg.height;
          
          // Base size for scaling - proportional to canvas width (1000 for 1200px canvas)
          const baseSize = (canvasWidth / 1200) * 1000;
          let scaledWidth: number;
          let scaledHeight: number;
          
          if (aspectRatio >= 1) {
            // Landscape or square - width is limiting factor
            scaledWidth = (baseSize * imageSize) / 100;
            scaledHeight = scaledWidth / aspectRatio;
          } else {
            // Portrait - height is limiting factor
            scaledHeight = (baseSize * imageSize) / 100;
            scaledWidth = scaledHeight * aspectRatio;
          }
          
          // Calculate position (percentage-based, centered on position)
          const xPos = (canvasWidth * positionX) / 100 - scaledWidth / 2;
          const yPos = (canvasHeight * positionY) / 100 - scaledHeight / 2;
          
          // Draw AI image maintaining aspect ratio
          ctx.drawImage(aiImg, xPos, yPos, scaledWidth, scaledHeight);

          // Load and draw overlay if provided
          if (overlayImage) {
            const overlayImg = await loadImage(overlayImage);
            ctx.drawImage(overlayImg, 0, 0, canvasWidth, canvasHeight);
          }

          resolve(canvas.toDataURL('image/jpeg', quality));
        } catch (error) {
          reject(error);
        }
      };

      compose();
    });
  };

  const handleImageClick = async (imageUrl: string) => {
    try {
      let finalImage = imageUrl;
      
      // Apply share branding if enabled and preview is on
      if (showBrandedPreview && config.brandShares && 
          (config.shareBackgroundImage || config.shareOverlayImage)) {
        finalImage = await composeImage(
          imageUrl,
          config.shareBackgroundImage,
          config.shareOverlayImage,
          config.positionX,
          config.positionY,
          config.imageSize
        );
      }
      
      setSelectedImage(finalImage);
    } catch (error) {
      console.error('Failed to compose image for preview:', error);
      setSelectedImage(imageUrl);
    }
  };

  const downloadImage = async (imageUrl: string, index: number) => {
    console.log('🔽 Download button clicked for image:', imageUrl);
    
    try {
      let finalImage = imageUrl;
      
      // Apply download branding if enabled
      if (config.brandDownloads && 
          (config.downloadBackgroundImage || config.downloadOverlayImage)) {
        console.log('📦 Applying branding to download...');
        toast({
          title: "Componiendo Imagen",
          description: "Agregando marca a la descarga...",
        });
        
        finalImage = await composeImage(
          imageUrl,
          config.downloadBackgroundImage,
          config.downloadOverlayImage,
          config.positionX,
          config.positionY,
          config.imageSize,
          2400,
          3600,
          0.98
        );
        console.log('✅ Branding applied, final image ready');
      }
      
      console.log('⬇️ Starting download process...');
      
      // Fetch and convert to blob
      console.log('📡 Fetching image...');
      const response = await fetch(finalImage);
      if (!response.ok) {
        throw new Error(`Failed to fetch image: ${response.status}`);
      }
      
      console.log('📦 Converting to blob...');
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      
      console.log('💾 Creating download link...');
      const a = document.createElement('a');
      a.style.display = 'none';
      a.href = url;
      a.download = `aidentiy-${index + 1}-${Date.now()}.jpg`;
      
      console.log('🔗 Appending link to body...');
      document.body.appendChild(a);
      
      console.log('🖱️ Triggering click...');
      a.click();
      
      console.log('🧹 Cleaning up...');
      setTimeout(() => {
        window.URL.revokeObjectURL(url);
        document.body.removeChild(a);
        console.log('✅ Download complete and cleanup done');
      }, 100);
      
      toast({
        title: "¡Descargado!",
        description: "Tu imagen ha sido guardada",
      });
    } catch (error) {
      console.error('❌ Download failed with error:', error);
      toast({
        title: "Error de Descarga",
        description: error instanceof Error ? error.message : "No se pudo descargar la imagen",
        variant: "destructive",
      });
    }
  };

  const shareImage = (imageUrl: string) => {
    setImageToShare(imageUrl);
    setShareModalOpen(true);
  };

  // NUEVA FUNCIÓN DE DESCARGA SIMPLE
  const simpleDownload = async (imageUrl: string, index: number) => {
    console.log('🆕 SIMPLE DOWNLOAD STARTED for:', imageUrl);
    try {
      console.log('Step 1: Fetching image...');
      const response = await fetch(imageUrl);
      console.log('Step 2: Response received:', response.status);
      
      const blob = await response.blob();
      console.log('Step 3: Blob created, size:', blob.size);
      
      const url = URL.createObjectURL(blob);
      console.log('Step 4: Object URL created');
      
      const link = document.createElement('a');
      link.href = url;
      link.download = `imagen-${index + 1}.jpg`;
      console.log('Step 5: Link created with download name:', link.download);
      
      document.body.appendChild(link);
      link.click();
      console.log('Step 6: Link clicked');
      
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      console.log('✅ SIMPLE DOWNLOAD COMPLETE');
    } catch (err) {
      console.error('❌ SIMPLE DOWNLOAD ERROR:', err);
      alert('Error al descargar: ' + (err instanceof Error ? err.message : 'Error desconocido'));
    }
  };

  if (!originalImage && !isProcessing && processedImages.length === 0) {
    return null;
  }

  return (
    <div className="space-y-6">
      {/* Processing Status */}
      {isProcessing && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Clock className="animate-spin" size={20} />
              Processing Images...
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {Object.keys(processingProgress).length > 0 && (
                <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                  {Array.from({ length: config.prompts.length }).map((_, index) => (
                    <div
                      key={index}
                      className={`p-3 rounded-lg border flex items-center justify-center gap-2 ${
                        processingProgress[index]
                          ? 'bg-green-50 border-green-300'
                          : 'bg-neutral-50 border-neutral-300'
                      }`}
                    >
                      {processingProgress[index] ? (
                        <CheckCircle size={16} className="text-green-600" />
                      ) : (
                        <Clock size={16} className="animate-spin text-neutral-600" />
                      )}
                      <span className="text-sm font-medium">Image {index + 1}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Error */}
      {processingError && (
        <Card className="border-red-300 bg-red-50">
          <CardHeader>
            <CardTitle className="text-red-700">Processing Failed</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-red-600 mb-4">{processingError}</p>
            <Button onClick={onTryAgain} variant="outline" data-testid="button-try-again">
              <RefreshCw size={16} className="mr-2" />
              Try Again
            </Button>
          </CardContent>
        </Card>
      )}

      {/* Results */}
      {processedImages.length > 0 && (
        <Card>
          <CardHeader>
            <div className="flex justify-between items-center">
              <CardTitle>Generated Images ({processedImages.length})</CardTitle>
              <div className="flex items-center gap-3">
                <div className="flex items-center gap-2">
                  {showBrandedPreview ? <Eye size={16} /> : <EyeOff size={16} />}
                  <Label htmlFor="brandedPreview" className="text-sm">
                    {showBrandedPreview ? 'Branded Preview' : 'Plain Preview'}
                  </Label>
                  <Switch
                    id="brandedPreview"
                    checked={showBrandedPreview}
                    onCheckedChange={setShowBrandedPreview}
                    data-testid="switch-branded-preview"
                  />
                </div>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {processedImages.map((imageUrl, index) => {
                const displayImage = showBrandedPreview && compositedPreviews[index] 
                  ? compositedPreviews[index] 
                  : imageUrl;
                
                return (
                  <div key={index} className="space-y-2">
                    <div className="relative group rounded-lg overflow-hidden border border-neutral-200 hover:border-blue-400 transition-colors">
                      <div 
                        className="cursor-pointer"
                        onClick={() => handleImageClick(imageUrl)}
                      >
                        <img
                          src={displayImage}
                          alt={`Result ${index + 1}`}
                          className="w-full h-64 object-contain bg-neutral-100"
                          data-testid={`img-result-${index}`}
                        />
                      </div>
                      <div className="absolute top-2 left-2 bg-black bg-opacity-60 text-white px-2 py-1 rounded text-xs pointer-events-none">
                        #{index + 1}
                      </div>
                    </div>
                    <div className="flex gap-2 justify-center flex-wrap">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleImageClick(imageUrl)}
                        data-testid={`button-zoom-${index}`}
                      >
                        <ZoomIn size={16} className="mr-1" />
                        Zoom
                      </Button>
                      <Button
                        size="sm"
                        variant="default"
                        onClick={() => downloadImage(imageUrl, index)}
                        data-testid={`button-download-${index}`}
                      >
                        <Download size={16} className="mr-1" />
                        Download
                      </Button>
                      <Button
                        size="sm"
                        className="bg-green-600 hover:bg-green-700 text-white"
                        onClick={() => simpleDownload(imageUrl, index)}
                        data-testid={`button-simple-download-${index}`}
                      >
                        <Download size={16} className="mr-1" />
                        Descargar Imagen
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => shareImage(imageUrl)}
                        data-testid={`button-share-${index}`}
                      >
                        <Share2 size={16} className="mr-1" />
                        Share
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
            <div className="mt-4 p-3 bg-blue-50 rounded-lg">
              <p className="text-sm text-blue-800">
                <strong>Branding Status:</strong> 
                {config.brandDownloads && ' Downloads: Branded ✓'}
                {!config.brandDownloads && ' Downloads: Plain'}
                {config.brandShares && ' | Shares: Branded ✓'}
                {!config.brandShares && ' | Shares: Plain'}
              </p>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Zoom Dialog */}
      <Dialog open={!!selectedImage} onOpenChange={() => setSelectedImage(null)}>
        <DialogContent className="max-w-4xl">
          <DialogClose className="absolute right-4 top-4 z-10">
            <Button variant="outline" size="icon" data-testid="button-close-zoom">
              <X size={16} />
            </Button>
          </DialogClose>
          {selectedImage && (
            <img
              src={selectedImage}
              alt="Full size"
              className="w-full h-auto"
              data-testid="img-zoom-preview"
            />
          )}
        </DialogContent>
      </Dialog>

      {/* Share Modal */}
      {imageToShare && (
        <AidentiyShareModal
          isOpen={shareModalOpen}
          onClose={() => setShareModalOpen(false)}
          aiImageUrl={imageToShare}
        />
      )}
    </div>
  );
}
