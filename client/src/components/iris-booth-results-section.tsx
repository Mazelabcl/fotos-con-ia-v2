import { useState, useRef, useEffect } from "react";
import { Download, RefreshCw, Eye, Move, ZoomIn, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { Card } from "@/components/ui/card";

interface IrisBoothResultsSectionProps {
  originalImage: string | null;
  frameImage: string | null;
  processedImage: string | null;
  finalComposite: string | null;
  isProcessing: boolean;
  isCompositing: boolean;
  compositeSettings: { x: number; y: number; scale: number };
  onCompositeSettingsChange: (settings: { x: number; y: number; scale: number }) => void;
  onCompositingComplete: (result: string) => void;
  onTryAgain: () => void;
  onRecomposite: (settings: { x: number; y: number; scale: number }) => void;
}

export default function IrisBoothResultsSection({
  originalImage,
  frameImage,
  processedImage,
  finalComposite,
  isProcessing,
  isCompositing,
  compositeSettings,
  onCompositeSettingsChange,
  onCompositingComplete,
  onTryAgain,
  onRecomposite,
}: IrisBoothResultsSectionProps) {
  const [adjustmentSettings, setAdjustmentSettings] = useState(compositeSettings);
  const [showAdjustments, setShowAdjustments] = useState(false);
  const [isApplying, setIsApplying] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  // Update adjustment settings when parent settings change
  useEffect(() => {
    setAdjustmentSettings(compositeSettings);
  }, [compositeSettings]);

  // Real-time preview update when adjusting settings
  useEffect(() => {
    if (!canvasRef.current || !processedImage || !frameImage || !showAdjustments) return;

    const updatePreview = async () => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      // Set canvas size for preview
      canvas.width = 400;
      canvas.height = 600;

      try {
        // Load images
        const irisImg = document.createElement('img');
        irisImg.crossOrigin = 'anonymous';
        
        const frameImg = document.createElement('img');
        frameImg.crossOrigin = 'anonymous';

        await Promise.all([
          new Promise((resolve) => {
            irisImg.onload = resolve;
            irisImg.src = processedImage;
          }),
          new Promise((resolve) => {
            frameImg.onload = resolve;
            frameImg.src = frameImage;
          })
        ]);

        // Clear canvas
        ctx.clearRect(0, 0, canvas.width, canvas.height);

        // Calculate scaled positions for preview
        const { x = 630, y = 710, scale = 3.25 } = adjustmentSettings;
        
        // Scale positions to preview size
        const previewScale = canvas.width / 1200;
        
        const irisAspectRatio = irisImg.width / irisImg.height;
        let irisWidth = 800 * scale * previewScale;
        let irisHeight = irisWidth / irisAspectRatio;
        
        if (irisHeight > 1200 * scale * previewScale) {
          irisHeight = 1200 * scale * previewScale;
          irisWidth = irisHeight * irisAspectRatio;
        }
        
        const irisXPos = (x * previewScale) - irisWidth / 2;
        const irisYPos = (y * previewScale) - irisHeight / 2;

        // Draw iris FIRST (behind)
        ctx.drawImage(irisImg, irisXPos, irisYPos, irisWidth, irisHeight);

        // Draw frame ON TOP
        ctx.drawImage(frameImg, 0, 0, canvas.width, canvas.height);
      } catch (error) {
        console.error("Preview update error:", error);
      }
    };

    updatePreview();
  }, [adjustmentSettings, processedImage, frameImage, showAdjustments]);

  const handleDownload = (imageUrl: string, filename: string) => {
    const link = document.createElement('a');
    link.href = imageUrl;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const applyAdjustments = async () => {
    if (!processedImage || !frameImage) return;

    setIsApplying(true);
    
    try {
      // Use Canvas for client-side compositing (same as config panel)
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      
      canvas.width = 1200;
      canvas.height = 1800;

      if (!ctx) {
        throw new Error('Canvas context not available');
      }

      // Load iris image (behind)
      const irisImg = document.createElement('img');
      irisImg.crossOrigin = 'anonymous';
      
      await new Promise((resolve, reject) => {
        irisImg.onload = resolve;
        irisImg.onerror = reject;
        irisImg.src = processedImage;
      });

      // Load frame image (on top)
      const frameImg = document.createElement('img');
      frameImg.crossOrigin = 'anonymous';
      
      await new Promise((resolve, reject) => {
        frameImg.onload = resolve;
        frameImg.onerror = reject;
        frameImg.src = frameImage;
      });

      // Clear canvas
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      // Calculate iris dimensions and position with adjustment settings
      const { x = 630, y = 710, scale = 3.25 } = adjustmentSettings;
      
      const irisAspectRatio = irisImg.width / irisImg.height;
      let irisWidth = 800 * scale;
      let irisHeight = irisWidth / irisAspectRatio;
      
      if (irisHeight > 1200 * scale) {
        irisHeight = 1200 * scale;
        irisWidth = irisHeight * irisAspectRatio;
      }
      
      const irisXPos = x - irisWidth / 2;
      const irisYPos = y - irisHeight / 2;

      // Draw iris FIRST (behind)
      ctx.drawImage(irisImg, irisXPos, irisYPos, irisWidth, irisHeight);

      // Draw frame ON TOP
      ctx.drawImage(frameImg, 0, 0, 1200, 1800);

      // Convert to data URL
      const compositeDataUrl = canvas.toDataURL('image/png');
      
      // Update both the parent state and the composite
      onCompositeSettingsChange(adjustmentSettings);
      onCompositingComplete(compositeDataUrl);
      setShowAdjustments(false);
      
    } catch (error) {
      console.error("Error applying adjustments:", error);
    } finally {
      setIsApplying(false);
    }
  };

  return (
    <div className="bg-white rounded-xl p-6 shadow-sm border border-neutral-200">
      <div className="flex items-center mb-4">
        <Eye className="text-teal-500 mr-2" size={20} />
        <h2 className="text-lg font-semibold text-secondary">Results</h2>
      </div>

      {/* Image Grid */}
      <div className="grid md:grid-cols-3 gap-4 mb-4">
        {/* Original Photo */}
        <div>
          <Label className="text-sm font-medium text-neutral-700 mb-2 block">Original Photo</Label>
          <Card className="p-2 bg-neutral-50">
            {originalImage ? (
              <img
                src={originalImage}
                alt="Original"
                className="w-full h-64 object-contain rounded"
              />
            ) : (
              <div className="w-full h-64 flex items-center justify-center text-neutral-400">
                No image captured
              </div>
            )}
          </Card>
        </div>

        {/* AI Transformed */}
        <div>
          <Label className="text-sm font-medium text-neutral-700 mb-2 block">AI Transformed</Label>
          <Card className="p-2 bg-neutral-50">
            {isProcessing ? (
              <div className="w-full h-64 flex items-center justify-center">
                <div className="text-center">
                  <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-teal-500 mx-auto mb-2" />
                  <p className="text-sm text-neutral-500">Processing...</p>
                </div>
              </div>
            ) : processedImage ? (
              <img
                src={processedImage}
                alt="Transformed"
                className="w-full h-64 object-contain rounded"
              />
            ) : (
              <div className="w-full h-64 flex items-center justify-center text-neutral-400">
                Awaiting transformation
              </div>
            )}
          </Card>
        </div>

        {/* Final Composite */}
        <div>
          <Label className="text-sm font-medium text-neutral-700 mb-2 block">Final Composite</Label>
          <Card className="p-2 bg-neutral-50">
            {isCompositing ? (
              <div className="w-full h-64 flex items-center justify-center">
                <div className="text-center">
                  <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-cyan-500 mx-auto mb-2" />
                  <p className="text-sm text-neutral-500">Compositing...</p>
                </div>
              </div>
            ) : finalComposite ? (
              <img
                src={finalComposite}
                alt="Final"
                className="w-full h-64 object-contain rounded"
              />
            ) : (
              <div className="w-full h-64 flex items-center justify-center text-neutral-400">
                Awaiting composite
              </div>
            )}
          </Card>
        </div>
      </div>

      {/* Post-Generation Adjustment Panel */}
      {processedImage && !isProcessing && !isCompositing && (
        <div className="border-t pt-4">
          <Button
            onClick={() => setShowAdjustments(!showAdjustments)}
            variant="outline"
            className="mb-3"
          >
            <Move className="mr-2" size={16} />
            {showAdjustments ? "Hide" : "Show"} Fine-Tune Adjustments
          </Button>

          {showAdjustments && (
            <div className="p-4 border rounded-lg bg-gradient-to-r from-teal-50/50 to-cyan-50/50">
              <h3 className="text-sm font-semibold mb-3 flex items-center gap-2">
                <ZoomIn size={16} />
                Fine-Tune Iris Position (Real-time Preview)
              </h3>
              
              <div className="grid md:grid-cols-2 gap-4">
                {/* Real-time Preview */}
                <div>
                  <Label className="text-sm mb-2 block">Live Preview</Label>
                  <div className="bg-white rounded-lg p-2 border">
                    <canvas
                      ref={canvasRef}
                      className="w-full h-auto border rounded"
                      style={{ maxWidth: '400px', aspectRatio: '2/3' }}
                    />
                  </div>
                </div>

                {/* Adjustment Controls */}
                <div className="space-y-3">
                <div>
                  <Label className="text-sm">X Position: {adjustmentSettings.x}px</Label>
                  <Slider
                    value={[adjustmentSettings.x]}
                    onValueChange={(value) => setAdjustmentSettings(prev => ({...prev, x: value[0]}))}
                    max={1200}
                    min={0}
                    step={5}
                    className="mt-1"
                  />
                  <div className="flex justify-between text-xs text-neutral-500 mt-1">
                    <span>Left (0)</span>
                    <span>Center (600)</span>
                    <span>Right (1200)</span>
                  </div>
                </div>

                <div>
                  <Label className="text-sm">Y Position: {adjustmentSettings.y}px</Label>
                  <Slider
                    value={[adjustmentSettings.y]}
                    onValueChange={(value) => setAdjustmentSettings(prev => ({...prev, y: value[0]}))}
                    max={1800}
                    min={0}
                    step={5}
                    className="mt-1"
                  />
                  <div className="flex justify-between text-xs text-neutral-500 mt-1">
                    <span>Top (0)</span>
                    <span>Middle (900)</span>
                    <span>Bottom (1800)</span>
                  </div>
                </div>

                <div>
                  <Label className="text-sm">Scale: {adjustmentSettings.scale.toFixed(2)}x</Label>
                  <Slider
                    value={[adjustmentSettings.scale]}
                    onValueChange={(value) => setAdjustmentSettings(prev => ({...prev, scale: value[0]}))}
                    max={10}
                    min={0.1}
                    step={0.05}
                    className="mt-1"
                  />
                  <div className="flex justify-between text-xs text-neutral-500 mt-1">
                    <span>Small (0.1)</span>
                    <span>Normal (1.0)</span>
                    <span>Large (10.0)</span>
                  </div>
                </div>
                </div>
              </div>

              <div className="flex gap-2 mt-4">
                <Button onClick={applyAdjustments} disabled={isApplying} className="flex-1">
                  {isApplying ? (
                    <>
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2" />
                      Applying...
                    </>
                  ) : (
                    <>
                      <Check className="mr-2" size={16} />
                      Apply & Recomposite
                    </>
                  )}
                </Button>
                <Button 
                  onClick={() => {
                    setAdjustmentSettings(compositeSettings);
                    setShowAdjustments(false);
                  }} 
                  variant="outline"
                  className="flex-1"
                >
                  Cancel
                </Button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Action Buttons */}
      <div className="flex gap-2 mt-4">
        {finalComposite && (
          <Button
            onClick={() => handleDownload(finalComposite, 'iris-composition.png')}
            className="flex-1"
          >
            <Download className="mr-2" size={16} />
            Download Result
          </Button>
        )}
        <Button onClick={onTryAgain} variant="outline" className="flex-1">
          <RefreshCw className="mr-2" size={16} />
          Try Again
        </Button>
      </div>
    </div>
  );
}