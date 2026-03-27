import { Download, RefreshCw, Layers, Package, Camera } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

interface EnhancedResultsSectionProps {
  originalImage: string | null;
  boxImage: string | null;
  processedImage: string | null;
  finalComposite: string | null;
  isProcessing: boolean;
  isCompositing: boolean;
  onTryAgain: () => void;
}

export default function EnhancedResultsSection({
  originalImage,
  boxImage,
  processedImage,
  finalComposite,
  isProcessing,
  isCompositing,
  onTryAgain
}: EnhancedResultsSectionProps) {
  
  const downloadImage = (imageUrl: string, filename: string) => {
    const link = document.createElement('a');
    link.href = imageUrl;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <Card>
      <CardHeader className="border-b border-neutral-200">
        <CardTitle className="flex items-center">
          <Layers className="mr-2 text-purple-500" size={20} />
          Enhanced Action Figure Results
        </CardTitle>
        <p className="text-neutral-500 text-sm">Your action figure transformation and packaging integration process</p>
      </CardHeader>
      
      <CardContent className="pt-6">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          
          {/* Original Image */}
          <div className="space-y-2">
            <h4 className="text-sm font-medium text-secondary flex items-center">
              <Camera className="mr-1" size={14} />
              Original Photo
            </h4>
            <div className="aspect-[3/4] rounded-lg overflow-hidden bg-neutral-100 border">
              {originalImage ? (
                <img 
                  src={originalImage} 
                  alt="Original" 
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-neutral-400">
                  <Camera size={32} />
                </div>
              )}
            </div>
          </div>

          {/* Box Design */}
          <div className="space-y-2">
            <h4 className="text-sm font-medium text-secondary flex items-center">
              <Package className="mr-1" size={14} />
              Box Design
            </h4>
            <div className="aspect-[3/4] rounded-lg overflow-hidden bg-neutral-100 border">
              {boxImage ? (
                <img 
                  src={boxImage} 
                  alt="Box Design" 
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-neutral-400">
                  <Package size={32} />
                </div>
              )}
            </div>
          </div>

          {/* Action Figure */}
          <div className="space-y-2">
            <h4 className="text-sm font-medium text-secondary flex items-center">
              <RefreshCw className="mr-1" size={14} />
              Action Figure
            </h4>
            <div className="aspect-[3/4] rounded-lg overflow-hidden bg-neutral-100 border">
              {isProcessing ? (
                <div className="w-full h-full flex flex-col items-center justify-center text-purple-500">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-purple-500 mb-2"></div>
                  <span className="text-xs">Creating...</span>
                </div>
              ) : processedImage ? (
                <img 
                  src={processedImage} 
                  alt="Action Figure" 
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-neutral-400">
                  <RefreshCw size={32} />
                </div>
              )}
            </div>
            {processedImage && (
              <Button
                onClick={() => downloadImage(processedImage, 'action-figure.png')}
                variant="outline"
                size="sm"
                className="w-full text-xs"
              >
                <Download className="mr-1" size={12} />
                Download
              </Button>
            )}
          </div>

          {/* Final Composite */}
          <div className="space-y-2">
            <h4 className="text-sm font-medium text-secondary flex items-center">
              <Layers className="mr-1" size={14} />
              Final Packaging
            </h4>
            <div className="aspect-[3/4] rounded-lg overflow-hidden bg-neutral-100 border">
              {isCompositing ? (
                <div className="w-full h-full flex flex-col items-center justify-center text-orange-500">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-orange-500 mb-2"></div>
                  <span className="text-xs">Compositing...</span>
                </div>
              ) : finalComposite ? (
                <img 
                  src={finalComposite} 
                  alt="Final Packaging" 
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-neutral-400">
                  <Layers size={32} />
                </div>
              )}
            </div>
            {finalComposite && (
              <Button
                onClick={() => downloadImage(finalComposite, 'action-figure-packaging.png')}
                variant="outline"
                size="sm"
                className="w-full text-xs"
              >
                <Download className="mr-1" size={12} />
                Download
              </Button>
            )}
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex justify-center mt-6 space-x-4">
          <Button
            onClick={onTryAgain}
            variant="outline"
            disabled={isProcessing || isCompositing}
          >
            <RefreshCw className="mr-2" size={16} />
            Start Over
          </Button>
          
          {finalComposite && (
            <Button
              onClick={() => downloadImage(finalComposite, 'action-figure-packaging.png')}
              className="bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 text-white"
            >
              <Download className="mr-2" size={16} />
              Download Final Package
            </Button>
          )}
        </div>

        {/* Process Steps */}
        <div className="mt-6 bg-gradient-to-r from-purple-50 to-pink-50 rounded-lg p-4 border border-purple-200">
          <h4 className="text-sm font-medium text-secondary mb-3">Process Steps</h4>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs text-neutral-600">
            <div className={`flex items-center ${processedImage ? 'text-green-600' : 'text-neutral-500'}`}>
              <div className={`w-4 h-4 rounded-full mr-2 flex items-center justify-center ${
                processedImage ? 'bg-green-500 text-white' : 'bg-neutral-300'
              }`}>
                {processedImage ? '✓' : '1'}
              </div>
              <span>Create transparent action figure</span>
            </div>
            <div className={`flex items-center ${finalComposite ? 'text-green-600' : 'text-neutral-500'}`}>
              <div className={`w-4 h-4 rounded-full mr-2 flex items-center justify-center ${
                finalComposite ? 'bg-green-500 text-white' : 'bg-neutral-300'
              }`}>
                {finalComposite ? '✓' : '2'}
              </div>
              <span>Composite with box design</span>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}