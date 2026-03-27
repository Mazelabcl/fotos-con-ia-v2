import { Download, Share, RotateCcw, Loader } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";

interface ResultsSectionProps {
  originalImage: string | null;
  processedImage: string | null;
  isProcessing: boolean;
  onTryAgain: () => void;
}

export default function ResultsSection({
  originalImage,
  processedImage,
  isProcessing,
  onTryAgain
}: ResultsSectionProps) {
  const { toast } = useToast();

  const handleDownload = () => {
    if (!processedImage) return;

    const link = document.createElement('a');
    link.href = processedImage;
    link.download = `flux-transformed-${Date.now()}.jpg`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    toast({
      title: "Downloaded",
      description: "Image saved to your device",
    });
  };

  const handleShare = async () => {
    if (!processedImage) return;

    try {
      if (navigator.share) {
        await navigator.share({
          title: 'AI Transformed Photo',
          text: 'Check out this AI-transformed photo!',
          url: processedImage,
        });
      } else {
        await navigator.clipboard.writeText(processedImage);
        toast({
          title: "Copied",
          description: "Image URL copied to clipboard",
        });
      }
    } catch (error) {
      toast({
        title: "Share Failed",
        description: "Could not share the image",
        variant: "destructive",
      });
    }
  };

  return (
    <Card className="overflow-hidden">
      <CardHeader className="border-b border-neutral-200">
        <CardTitle className="flex items-center">
          <Download className="mr-2 text-primary" size={20} />
          Results
        </CardTitle>
        <p className="text-neutral-500 text-sm">Compare original and AI-transformed images</p>
      </CardHeader>
      
      <CardContent className="p-6">
        <div className="grid md:grid-cols-2 gap-6">
          {/* Original image */}
          <div className="space-y-3">
            <h3 className="font-medium text-secondary">Original Photo</h3>
            <div className="aspect-video bg-neutral-100 rounded-lg border-2 border-dashed border-neutral-300 flex items-center justify-center overflow-hidden">
              {originalImage ? (
                <img 
                  src={originalImage} 
                  alt="Original photo" 
                  className="w-full h-full object-cover rounded-lg" 
                />
              ) : (
                <div className="text-center text-neutral-500">
                  <Download className="mx-auto mb-3" size={48} />
                  <p className="font-medium">Capture a photo to start</p>
                  <p className="text-sm">Use the camera above to take a photo</p>
                </div>
              )}
            </div>
          </div>

          {/* Processed image */}
          <div className="space-y-3">
            <h3 className="font-medium text-secondary">AI Transformed</h3>
            <div className="aspect-video bg-neutral-100 rounded-lg border-2 border-dashed border-neutral-300 flex items-center justify-center relative overflow-hidden">
              {!originalImage ? (
                <div className="text-center text-neutral-500">
                  <Share className="mx-auto mb-3" size={48} />
                  <p className="font-medium">AI transformation will appear here</p>
                  <p className="text-sm">Configure settings and click Transform</p>
                </div>
              ) : isProcessing ? (
                <div className="absolute inset-0 bg-white bg-opacity-90 flex items-center justify-center">
                  <div className="text-center">
                    <div className="inline-flex items-center justify-center w-12 h-12 bg-primary rounded-full mb-4">
                      <Loader className="text-white animate-spin" size={20} />
                    </div>
                    <p className="font-medium text-secondary">Processing with AI...</p>
                    <p className="text-sm text-neutral-500">This may take 30-60 seconds</p>
                  </div>
                </div>
              ) : processedImage ? (
                <img 
                  src={processedImage} 
                  alt="AI transformed photo" 
                  className="w-full h-full object-cover rounded-lg" 
                />
              ) : (
                <div className="text-center text-neutral-500">
                  <Share className="mx-auto mb-3" size={48} />
                  <p className="font-medium">Ready for transformation</p>
                  <p className="text-sm">Click Transform Image to begin</p>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Action buttons */}
        {processedImage && !isProcessing && (
          <div className="flex flex-wrap gap-3 mt-6 justify-center">
            <Button
              variant="outline"
              onClick={handleDownload}
              className="flex items-center space-x-2"
            >
              <Download size={16} />
              <span>Download</span>
            </Button>
            <Button
              variant="outline"
              onClick={handleShare}
              className="flex items-center space-x-2"
            >
              <Share size={16} />
              <span>Share</span>
            </Button>
            <Button
              onClick={onTryAgain}
              className="flex items-center space-x-2 bg-primary text-white hover:bg-blue-600"
            >
              <RotateCcw size={16} />
              <span>Try Again</span>
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
