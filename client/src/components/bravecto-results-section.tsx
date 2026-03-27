import { useState } from "react";
import { Download, RefreshCw, ZoomIn, Layers, Clock, CheckCircle, X, Share2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogTrigger, DialogClose } from "@/components/ui/dialog";
import { PolaroidShareModal } from "./polaroid-share-modal";

interface BravectoResultsSectionProps {
  originalImage: string | null;
  processedImages: string[];
  isProcessing: boolean;
  processingProgress: { [key: number]: boolean };
  processingError: string | null;
  overlayImage?: string | null;
  onTryAgain: () => void;
}

export default function BravectoResultsSection({
  originalImage,
  processedImages,
  isProcessing,
  processingProgress,
  processingError,
  overlayImage,
  onTryAgain
}: BravectoResultsSectionProps) {
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [shareModalOpen, setShareModalOpen] = useState(false);
  const [imageToShare, setImageToShare] = useState<string | null>(null);

  // Debug: Log overlay image status
  console.log('🖼️ BravectoResultsSection overlay status:', overlayImage ? 'HAS OVERLAY' : 'NO OVERLAY');

  const handleImageClick = async (imageUrl: string) => {
    let finalImageUrl = imageUrl;
    
    // Apply overlay if it exists
    if (overlayImage) {
      try {
        finalImageUrl = await applyOverlayToImage(imageUrl, overlayImage);
        console.log('✅ Overlay applied for zoom view');
      } catch (error) {
        console.error('❌ Failed to apply overlay for zoom:', error);
        // Continue with original image if overlay fails
      }
    }
    
    setSelectedImage(finalImageUrl);
  };

  const applyOverlayToImage = async (imageUrl: string, overlayUrl: string): Promise<string> => {
    return new Promise((resolve, reject) => {
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        reject(new Error('Canvas not supported'));
        return;
      }

      const baseImage = new Image();
      const overlayImageElement = new Image();
      
      baseImage.crossOrigin = 'anonymous';
      overlayImageElement.crossOrigin = 'anonymous';
      
      // Load both images first
      Promise.all([
        new Promise<void>((res, rej) => {
          baseImage.onload = () => res();
          baseImage.onerror = () => rej(new Error('Failed to load base image'));
          baseImage.src = imageUrl;
        }),
        new Promise<void>((res, rej) => {
          overlayImageElement.onload = () => res();
          overlayImageElement.onerror = () => rej(new Error('Failed to load overlay'));
          overlayImageElement.src = overlayUrl;
        })
      ]).then(() => {
        // Set canvas to overlay dimensions (2:3 aspect ratio)
        canvas.width = overlayImageElement.width;
        canvas.height = overlayImageElement.height;
        
        // Calculate scaling to fit base image (1:1) within canvas, maintaining aspect ratio
        const baseAspectRatio = baseImage.width / baseImage.height;
        let drawWidth = canvas.width;
        let drawHeight = drawWidth / baseAspectRatio;
        
        // If height exceeds canvas, scale by height instead
        if (drawHeight > canvas.height) {
          drawHeight = canvas.height;
          drawWidth = drawHeight * baseAspectRatio;
        }
        
        // Center the base image
        const xPos = (canvas.width - drawWidth) / 2;
        const yPos = (canvas.height - drawHeight) / 2;
        
        // Draw base image centered and scaled
        ctx.drawImage(baseImage, xPos, yPos, drawWidth, drawHeight);
        
        // Draw overlay at full canvas size on top
        ctx.drawImage(overlayImageElement, 0, 0, canvas.width, canvas.height);
        
        resolve(canvas.toDataURL('image/png'));
      }).catch(reject);
    });
  };

  const downloadImage = async (imageUrl: string, index: number) => {
    try {
      const response = await fetch(imageUrl);
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.style.display = 'none';
      a.href = url;
      a.download = `bravecto-variation-${index + 1}.jpg`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    } catch (error) {
      console.error('Download failed:', error);
    }
  };

  const downloadWithOverlay = async (imageUrl: string, index: number) => {
    // Create file input to let user select overlay
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/png';
    
    input.onchange = async (e) => {
      const file = (e.target as HTMLInputElement).files?.[0];
      if (!file) return;
      
      try {
        // Read the overlay file
        const overlayDataUrl = await new Promise<string>((resolve) => {
          const reader = new FileReader();
          reader.onload = (e) => resolve(e.target?.result as string);
          reader.readAsDataURL(file);
        });
        
        // Merge 1:1 AI image with 2:3 overlay
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        
        // Load overlay image (2:3 aspect ratio)
        const overlayImg = new Image();
        overlayImg.crossOrigin = 'anonymous';
        await new Promise((resolve) => {
          overlayImg.onload = resolve;
          overlayImg.src = overlayDataUrl;
        });
        
        // Set canvas to overlay size (2:3)
        canvas.width = overlayImg.width;
        canvas.height = overlayImg.height;
        
        // Load AI image (1:1)
        const aiImg = new Image();
        aiImg.crossOrigin = 'anonymous';
        await new Promise((resolve) => {
          aiImg.onload = resolve;
          aiImg.src = imageUrl;
        });
        
        // Calculate positioning to center 1:1 image in 2:3 space
        // The AI image should be centered horizontally and vertically
        const targetSize = Math.min(canvas.width, canvas.height);
        const x = (canvas.width - targetSize) / 2;
        const y = (canvas.height - targetSize) / 2;
        
        // Draw AI image first (behind)
        ctx.drawImage(aiImg, x, y, targetSize, targetSize);
        
        // Draw overlay on top
        ctx.drawImage(overlayImg, 0, 0);
        
        // Download the merged image
        canvas.toBlob((blob) => {
          if (!blob) return;
          const url = window.URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = `bravecto-variation-${index + 1}-with-overlay.png`;
          document.body.appendChild(a);
          a.click();
          window.URL.revokeObjectURL(url);
          document.body.removeChild(a);
        }, 'image/png');
        
      } catch (error) {
        console.error('Overlay merge failed:', error);
      }
    };
    
    input.click();
  };

  const handleShare = async (imageUrl: string) => {
    setImageToShare(imageUrl);
    setShareModalOpen(true);
  };

  const downloadAllImages = async () => {
    for (let i = 0; i < processedImages.length; i++) {
      await downloadImage(processedImages[i], i);
      // Small delay between downloads
      if (i < processedImages.length - 1) {
        await new Promise(resolve => setTimeout(resolve, 500));
      }
    }
  };

  // Show results only when processing is done or in progress
  if (!isProcessing && processedImages.length === 0 && !originalImage) {
    return null;
  }

  return (
    <div className="space-y-6">
      {/* Original Image */}
      {originalImage && (
        <Card className="bg-gradient-to-br from-slate-900/40 to-slate-800/40 border border-cyan-500/20 backdrop-blur-md shadow-2xl shadow-cyan-500/10">
          <CardHeader className="border-b border-cyan-500/20">
            <CardTitle className="flex items-center text-white">
              <div className="relative mr-3">
                <Layers className="text-cyan-400" size={20} />
                <div className="absolute inset-0 text-cyan-400 animate-pulse opacity-50">
                  <Layers size={20} />
                </div>
              </div>
              <span className="font-bold tracking-wide">Source Neural Pattern</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="p-6">
            <div className="flex justify-center">
              <div className="relative rounded-lg overflow-hidden border border-cyan-500/30 shadow-2xl shadow-cyan-500/20">
                <img
                  src={originalImage}
                  alt="Original Neural Pattern"
                  className="max-w-full h-auto max-h-96 bg-black/20"
                />
                {/* Corner brackets */}
                <div className="absolute top-2 left-2 w-4 h-4 border-t-2 border-l-2 border-cyan-400/60"></div>
                <div className="absolute top-2 right-2 w-4 h-4 border-t-2 border-r-2 border-cyan-400/60"></div>
                <div className="absolute bottom-2 left-2 w-4 h-4 border-b-2 border-l-2 border-cyan-400/60"></div>
                <div className="absolute bottom-2 right-2 w-4 h-4 border-b-2 border-r-2 border-cyan-400/60"></div>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Results Grid */}
      <Card className="bg-gradient-to-br from-slate-900/40 to-slate-800/40 border border-cyan-500/20 backdrop-blur-md shadow-2xl shadow-cyan-500/10">
        <CardHeader className="flex flex-row items-center justify-between border-b border-cyan-500/20">
          <CardTitle className="flex items-center text-white">
            <div className="relative mr-3">
              <Layers className="text-cyan-400" size={20} />
              <div className="absolute inset-0 text-cyan-400 animate-pulse opacity-50">
                <Layers size={20} />
              </div>
            </div>
            <span className="font-bold tracking-wide">🎨 AI Transformation Matrix</span>
            {processedImages.length > 0 && (
              <span className="ml-3 px-3 py-1 bg-gradient-to-r from-cyan-600/20 to-blue-600/20 border border-cyan-400/30 rounded-full text-sm text-cyan-300 font-medium">
                {processedImages.length} Variations Active
              </span>
            )}
          </CardTitle>
          {processedImages.length > 0 && (
            <div className="flex gap-3">
              <Button
                onClick={downloadAllImages}
                className="bg-gradient-to-r from-emerald-600/90 to-green-600/90 hover:from-emerald-500 hover:to-green-500 text-white border border-emerald-400/30 transition-all duration-300 shadow-lg shadow-emerald-500/25"
              >
                <Download className="mr-2" size={16} />
                Download All
              </Button>
              <Button
                onClick={onTryAgain}
                className="bg-gradient-to-r from-purple-600/90 to-violet-600/90 hover:from-purple-500 hover:to-violet-500 text-white border border-purple-400/30 transition-all duration-300 shadow-lg shadow-purple-500/25"
              >
                <RefreshCw className="mr-2" size={16} />
                Regenerate Results
              </Button>
            </div>
          )}
        </CardHeader>
        
        <CardContent>
          {isProcessing ? (
            <div className="space-y-6">
              {/* Processing Status */}
              <div className="text-center py-8">
                <div className="relative inline-flex items-center justify-center w-20 h-20 mb-6">
                  <div className="absolute inset-0 bg-gradient-to-r from-cyan-500/20 to-blue-500/20 rounded-full animate-pulse"></div>
                  <div className="absolute inset-2 bg-gradient-to-r from-cyan-600/30 to-blue-600/30 rounded-full animate-ping"></div>
                  <Layers className="relative text-cyan-400 animate-pulse z-10" size={28} />
                </div>
                <h3 className="text-xl font-bold text-white mb-3 tracking-wide">
                  ⚙️ AI Processing in Progress
                </h3>
                <p className="text-cyan-200/80 text-lg mb-6 font-medium">
                  Parallel generation active • AI processing in progress
                </p>
                <div className="w-32 h-1 bg-slate-700 rounded-full mx-auto overflow-hidden">
                  <div className="w-full h-full bg-gradient-to-r from-cyan-500 to-blue-500 animate-pulse"></div>
                </div>
              </div>

              {/* Progress Grid */}
              <div className="grid grid-cols-2 md:grid-cols-3 gap-6">
                {Array.from({ length: 6 }, (_, index) => (
                  <div
                    key={index}
                    className="aspect-square bg-gradient-to-br from-slate-800/60 to-slate-700/60 rounded-xl border border-cyan-500/30 backdrop-blur-sm flex flex-col items-center justify-center relative overflow-hidden"
                  >
                    {processingProgress[index] ? (
                      <>
                        <div className="relative">
                          <CheckCircle className="text-emerald-400 mb-3" size={32} />
                          <div className="absolute inset-0 text-emerald-400 animate-pulse opacity-50">
                            <CheckCircle size={32} />
                          </div>
                        </div>
                        <span className="text-sm text-emerald-300 font-bold tracking-wide">COMPLETE</span>
                      </>
                    ) : (
                      <>
                        <div className="relative">
                          <Clock className="text-cyan-400 mb-3 animate-pulse" size={32} />
                          <div className="absolute inset-0 text-cyan-400 animate-ping opacity-30">
                            <Clock size={32} />
                          </div>
                        </div>
                        <span className="text-sm text-cyan-300 font-bold tracking-wide">PROCESSING</span>
                      </>
                    )}
                    <span className="text-xs text-gray-400 mt-2 font-medium">Neural Node {index + 1}</span>
                    
                    {/* Scanning line */}
                    <div className="absolute inset-0 overflow-hidden rounded-xl">
                      <div className="absolute w-full h-0.5 bg-gradient-to-r from-transparent via-cyan-400 to-transparent opacity-40 scanning-line"></div>
                    </div>
                    
                    {/* Corner brackets */}
                    <div className="absolute top-2 left-2 w-3 h-3 border-t border-l border-cyan-400/40"></div>
                    <div className="absolute top-2 right-2 w-3 h-3 border-t border-r border-cyan-400/40"></div>
                    <div className="absolute bottom-2 left-2 w-3 h-3 border-b border-l border-cyan-400/40"></div>
                    <div className="absolute bottom-2 right-2 w-3 h-3 border-b border-r border-cyan-400/40"></div>
                  </div>
                ))}
              </div>
            </div>
          ) : processedImages.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {processedImages.map((imageUrl, index) => (
                <div key={index} className="group relative">
                  <div className="aspect-square overflow-hidden rounded-xl border border-cyan-500/30 shadow-2xl shadow-cyan-500/20 hover:shadow-cyan-500/40 transition-all duration-500 bg-gradient-to-br from-slate-800/40 to-slate-700/40 backdrop-blur-sm">
                    <img
                      src={imageUrl}
                      alt={`Neural Enhancement ${index + 1}`}
                      className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                    />
                    
                    {/* Overlay with actions */}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent group-hover:from-black/80 transition-all duration-300 flex items-center justify-center opacity-0 group-hover:opacity-100">
                      <div className="flex gap-3">
                        <Dialog>
                          <DialogTrigger asChild>
                            <Button
                              size="sm"
                              className="bg-gradient-to-r from-cyan-600/90 to-blue-600/90 hover:from-cyan-500 hover:to-blue-500 text-white border border-cyan-400/30 backdrop-blur-sm shadow-lg shadow-cyan-500/25 transition-all duration-300"
                              onClick={() => handleImageClick(imageUrl)}
                            >
                              <ZoomIn size={16} className="drop-shadow-sm" />
                            </Button>
                          </DialogTrigger>
                          <DialogContent className="max-w-5xl max-h-[95vh] p-0 border-0 bg-gradient-to-br from-slate-900/95 to-slate-800/95 backdrop-blur-xl shadow-2xl">
                            {/* Futuristic Header */}
                            <div className="relative p-6 border-b border-cyan-500/20 bg-gradient-to-r from-slate-800/50 to-slate-700/50">
                              <div className="flex items-center justify-between">
                                <div className="flex items-center gap-3">
                                  <div className="w-3 h-3 rounded-full bg-cyan-400 animate-pulse shadow-lg shadow-cyan-400/50"></div>
                                  <h3 className="text-xl font-bold text-white tracking-wide">
                                    Neural Enhancement Preview
                                  </h3>
                                  <div className="px-3 py-1 bg-gradient-to-r from-cyan-600/20 to-blue-600/20 border border-cyan-400/30 rounded-full">
                                    <span className="text-sm text-cyan-300 font-medium">Variation {index + 1}</span>
                                  </div>
                                </div>
                                <DialogClose asChild>
                                  <Button 
                                    size="sm"
                                    className="bg-gradient-to-r from-red-600/20 to-red-500/20 hover:from-red-500/30 hover:to-red-400/30 text-red-300 border border-red-400/30 transition-all duration-300"
                                  >
                                    <X size={16} />
                                  </Button>
                                </DialogClose>
                              </div>
                              {/* Scanning line */}
                              <div className="absolute bottom-0 left-0 w-full h-0.5 bg-gradient-to-r from-transparent via-cyan-400 to-transparent opacity-60 scanning-line"></div>
                            </div>
                            
                            {/* Image Container */}
                            <div className="relative p-6 bg-gradient-to-b from-slate-900/50 to-slate-800/50">
                              <div className="relative rounded-lg overflow-hidden border border-cyan-500/20 shadow-2xl shadow-cyan-500/10">
                                <img
                                  src={selectedImage || imageUrl}
                                  alt={`Neural Enhancement ${index + 1} - Full Spectrum Analysis`}
                                  className="w-full h-auto max-h-[75vh] object-contain bg-black/20"
                                />
                                {/* Corner brackets */}
                                <div className="absolute top-4 left-4 w-6 h-6 border-t-2 border-l-2 border-cyan-400/60"></div>
                                <div className="absolute top-4 right-4 w-6 h-6 border-t-2 border-r-2 border-cyan-400/60"></div>
                                <div className="absolute bottom-4 left-4 w-6 h-6 border-b-2 border-l-2 border-cyan-400/60"></div>
                                <div className="absolute bottom-4 right-4 w-6 h-6 border-b-2 border-r-2 border-cyan-400/60"></div>
                              </div>
                              
                              {/* Download Button */}
                              <div className="mt-6 text-center">
                                <Button
                                  onClick={() => downloadImage(imageUrl, index)}
                                  className="bg-gradient-to-r from-emerald-600/90 to-green-600/90 hover:from-emerald-500 hover:to-green-500 text-white border border-emerald-400/30 px-8 py-3 font-medium transition-all duration-300 shadow-lg shadow-emerald-500/25"
                                >
                                  <Download size={18} className="mr-2 drop-shadow-sm" />
                                  Download Neural Enhancement
                                </Button>
                              </div>
                            </div>
                          </DialogContent>
                        </Dialog>
                        
                        <Button
                          size="sm"
                          className="bg-gradient-to-r from-emerald-600/90 to-green-600/90 hover:from-emerald-500 hover:to-green-500 text-white border border-emerald-400/30 backdrop-blur-sm shadow-lg shadow-emerald-500/25 transition-all duration-300"
                          onClick={() => downloadImage(imageUrl, index)}
                        >
                          <Download size={16} className="drop-shadow-sm" />
                        </Button>

                        <Button
                          size="sm"
                          className="bg-gradient-to-r from-purple-600/90 to-pink-600/90 hover:from-purple-500 hover:to-pink-500 text-white border border-purple-400/30 backdrop-blur-sm shadow-lg shadow-purple-500/25 transition-all duration-300"
                          onClick={() => downloadWithOverlay(imageUrl, index)}
                          title="Select overlay PNG and download merged image"
                          data-testid={`button-download-overlay-${index}`}
                        >
                          <Layers size={16} className="drop-shadow-sm" />
                        </Button>
                        
                        <Button
                          size="sm"
                          className="bg-gradient-to-r from-amber-600/90 to-orange-600/90 hover:from-amber-500 hover:to-orange-500 text-white border border-amber-400/30 backdrop-blur-sm shadow-lg shadow-amber-500/25 transition-all duration-300"
                          onClick={() => handleShare(imageUrl)}
                        >
                          <Share2 size={16} className="drop-shadow-sm" />
                        </Button>
                      </div>
                    </div>
                  </div>
                  
                  {/* Image label */}
                  <div className="mt-4 text-center">
                    <div className="inline-flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-slate-800/60 to-slate-700/60 border border-cyan-500/30 rounded-full backdrop-blur-sm">
                      <div className="w-2 h-2 rounded-full bg-cyan-400 animate-pulse"></div>
                      <span className="text-sm font-bold text-white tracking-wide">
                        Result {index + 1}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : processingError ? (
            <div className="text-center py-16">
              <div className="relative inline-flex items-center justify-center w-20 h-20 mb-6">
                <div className="absolute inset-0 bg-gradient-to-r from-red-700/40 to-red-600/40 rounded-full"></div>
                <div className="absolute inset-3 bg-gradient-to-r from-red-800/60 to-red-700/60 rounded-full border border-red-500/20"></div>
                <X className="relative text-red-400 z-10" size={28} />
              </div>
              <h3 className="text-xl font-bold text-white mb-4 tracking-wide">
                ⚠️ Error en la Transformación
              </h3>
              <p className="text-red-200/80 text-lg font-medium max-w-md mx-auto mb-6">
                {processingError}
              </p>
              <Button
                onClick={onTryAgain}
                className="bg-amber-600 hover:bg-amber-700 text-white px-8 py-3 text-lg font-bold rounded-xl border-2 border-amber-500/50"
              >
                <RefreshCw className="mr-2" size={20} />
                Intentar de Nuevo
              </Button>
            </div>
          ) : (
            <div className="text-center py-16">
              <div className="relative inline-flex items-center justify-center w-20 h-20 mb-6">
                <div className="absolute inset-0 bg-gradient-to-r from-slate-700/40 to-slate-600/40 rounded-full"></div>
                <div className="absolute inset-3 bg-gradient-to-r from-slate-800/60 to-slate-700/60 rounded-full border border-cyan-500/20"></div>
                <Layers className="relative text-cyan-400/60 z-10" size={28} />
              </div>
              <h3 className="text-xl font-bold text-white mb-4 tracking-wide">
                🎨 AI Transformation Complete
              </h3>
              <p className="text-cyan-200/60 text-lg font-medium max-w-md mx-auto">
                Initialize image processing and configure transformation parameters to start parallel generation
              </p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Polaroid Share Modal */}
      {imageToShare && (
        <PolaroidShareModal
          isOpen={shareModalOpen}
          onClose={() => {
            setShareModalOpen(false);
            setImageToShare(null);
          }}
          aiImageUrl={imageToShare}
        />
      )}
    </div>
  );
}