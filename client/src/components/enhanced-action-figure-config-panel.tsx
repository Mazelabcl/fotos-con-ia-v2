import { useState, useRef } from "react";
import { Settings, Wand2, Package, Palette, Upload, X, Layers, Move, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";
import { Input } from "@/components/ui/input";
import { processImage, removeBackground } from "@/lib/api";
import { useToast } from "@/hooks/use-toast";
import ModelSelector from "@/components/model-selector";

interface EnhancedActionFigureConfigPanelProps {
  capturedImage: string | null;
  boxImage: string | null;
  onBoxImageUploaded: (imageData: string) => void;
  overlayImage: string | null;
  onOverlayImageUploaded: (imageData: string) => void;
  onProcessingStart: () => void;
  onProcessingComplete: (result: string) => void;
  onProcessingError: () => void;
  onCompositingStart: () => void;
  onCompositingComplete: (result: string) => void;
  onCompositingError: () => void;
  processedImage: string | null;
}

const ENHANCED_PRESETS = {
  "Full Body Classic": "Transform this person into a full-body classic plasticine action figure facing directly forward, centered pose, completely remove background, transparent background, no background elements, collectible toy aesthetic, detailed molded features, isolated figure",
  "Full Body Superhero": "Convert to full-body superhero action figure facing camera directly, dynamic upright pose, vibrant costume colors, completely remove background, transparent background, no background elements, comic book style toy, isolated figure",
  "Full Body Military": "Transform into full-body military action figure facing forward, upright tactical stance, realistic uniform details, completely remove background, transparent background, no background elements, detailed equipment, isolated figure",
  "Full Body Sci-Fi": "Convert to full-body futuristic sci-fi action figure facing camera, upright pose, metallic armor details, completely remove background, transparent background, no background elements, space-age aesthetic, isolated figure"
};


export default function EnhancedActionFigureConfigPanel({
  capturedImage,
  boxImage,
  onBoxImageUploaded,
  overlayImage,
  onOverlayImageUploaded,
  onProcessingStart,
  onProcessingComplete,
  onProcessingError,
  onCompositingStart,
  onCompositingComplete,
  onCompositingError,
  processedImage
}: EnhancedActionFigureConfigPanelProps) {
  const [prompt, setPrompt] = useState("Transform this person into a full-body classic plasticine action figure facing directly forward, centered pose, completely remove background, transparent background, no background elements, collectible toy aesthetic, detailed molded features, isolated figure");
  const [selectedModel, setSelectedModel] = useState("flux-kontext-pro");
  const [aspectRatio, setAspectRatio] = useState("9:16");
  const [safetyTolerance, setSafetyTolerance] = useState("1");
  const [isProcessing, setIsProcessing] = useState(false);
  const [isCompositing, setIsCompositing] = useState(false);
  
  // Positioning controls
  const [figureX, setFigureX] = useState(50); // Percentage from left
  const [figureY, setFigureY] = useState(60); // Percentage from top
  const [figureSize, setFigureSize] = useState(45); // Percentage of box height
  
  const boxFileInputRef = useRef<HTMLInputElement>(null);
  const overlayFileInputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();

  const handlePresetSelect = (presetName: string) => {
    const presetPrompt = ENHANCED_PRESETS[presetName as keyof typeof ENHANCED_PRESETS];
    if (presetPrompt) {
      setPrompt(presetPrompt);
    }
  };

  const handleBoxUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    // Validate file type
    if (!file.type.startsWith('image/')) {
      toast({
        title: "Invalid File",
        description: "Please select an image file for the box design",
        variant: "destructive",
      });
      return;
    }

    // Validate file size (10MB max)
    if (file.size > 10 * 1024 * 1024) {
      toast({
        title: "File Too Large",
        description: "Please select an image under 10MB",
        variant: "destructive",
      });
      return;
    }

    // Convert to data URL
    const reader = new FileReader();
    reader.onload = (e) => {
      const dataUrl = e.target?.result as string;
      onBoxImageUploaded(dataUrl);
      toast({
        title: "Box Design Uploaded",
        description: "Box design is ready for action figure integration",
      });
    };
    reader.readAsDataURL(file);
  };

  const handleBoxUploadClick = () => {
    boxFileInputRef.current?.click();
  };

  const clearBoxImage = () => {
    onBoxImageUploaded("");
    if (boxFileInputRef.current) {
      boxFileInputRef.current.value = '';
    }
  };

  const handleOverlayUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    // Validate file type
    if (!file.type.startsWith('image/')) {
      toast({
        title: "Invalid File",
        description: "Please select an image file for the overlay",
        variant: "destructive",
      });
      return;
    }

    // Validate file size (10MB max)
    if (file.size > 10 * 1024 * 1024) {
      toast({
        title: "File Too Large",
        description: "Please select an image under 10MB",
        variant: "destructive",
      });
      return;
    }

    // Convert to data URL
    const reader = new FileReader();
    reader.onload = (e) => {
      const dataUrl = e.target?.result as string;
      onOverlayImageUploaded(dataUrl);
      toast({
        title: "Overlay Uploaded",
        description: "Plastic shine overlay is ready for final composition",
      });
    };
    reader.readAsDataURL(file);
  };

  const handleOverlayUploadClick = () => {
    overlayFileInputRef.current?.click();
  };

  const clearOverlayImage = () => {
    onOverlayImageUploaded("");
    if (overlayFileInputRef.current) {
      overlayFileInputRef.current.value = '';
    }
  };

  const handleProcessActionFigure = async () => {
    if (!capturedImage) {
      toast({
        title: "No Image",
        description: "Please capture or upload a person's image first",
        variant: "destructive",
      });
      return;
    }

    if (!prompt.trim()) {
      toast({
        title: "No Prompt",
        description: "Please enter a transformation prompt",
        variant: "destructive",
      });
      return;
    }

    setIsProcessing(true);
    onProcessingStart();

    try {
      // Step 1: Create the action figure
      toast({
        title: "Creating Action Figure",
        description: "Generating action figure from your image...",
      });

      const transformResult = await processImage({
        prompt: prompt.trim(),
        input_image: capturedImage,
        model: selectedModel,
        aspect_ratio: aspectRatio,
        safety_tolerance: parseInt(safetyTolerance),
        output_format: "jpg"
      });

      // Step 2: Remove background
      toast({
        title: "Removing Background",
        description: "Creating transparent background for packaging...",
      });

      const backgroundRemovalResult = await removeBackground({
        input_image: transformResult.processedImageUrl
      });
      
      onProcessingComplete(backgroundRemovalResult.processedImageUrl);
      toast({
        title: "Action Figure Ready!",
        description: "Your action figure with transparent background is ready for packaging",
      });
    } catch (error: any) {
      console.error("Processing error:", error);
      onProcessingError();
      
      if (error.message?.includes("Billing required")) {
        toast({
          title: "Billing Required",
          description: "Please set up billing at replicate.com to use this AI model",
          variant: "destructive",
        });
      } else {
        toast({
          title: "Processing Failed",
          description: error.message || "Failed to process image. Please try again.",
          variant: "destructive",
        });
      }
    } finally {
      setIsProcessing(false);
    }
  };

  const handleCreateComposite = async () => {
    if (!processedImage || !boxImage) {
      toast({
        title: "Missing Components",
        description: "Please generate an action figure and upload a box design first",
        variant: "destructive",
      });
      return;
    }

    setIsCompositing(true);
    onCompositingStart();

    try {
      // Create composite using canvas
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      
      // Set canvas size to box dimensions (1200x1800)
      canvas.width = 1200;
      canvas.height = 1800;

      if (!ctx) {
        throw new Error('Canvas context not available');
      }

      // Load box image
      const boxImg = new Image();
      boxImg.crossOrigin = 'anonymous';
      
      await new Promise((resolve, reject) => {
        boxImg.onload = resolve;
        boxImg.onerror = reject;
        boxImg.src = boxImage;
      });

      // Load action figure image
      const figureImg = new Image();
      figureImg.crossOrigin = 'anonymous';
      
      await new Promise((resolve, reject) => {
        figureImg.onload = resolve;
        figureImg.onerror = reject;
        figureImg.src = processedImage;
      });

      // Draw box as background
      ctx.drawImage(boxImg, 0, 0, 1200, 1800);

      // Calculate figure dimensions and position using exact 752x1392 dimensions
      // The action figure should be exactly 752x1392 pixels when at 100% size
      const baseFigureWidth = 752;
      const baseFigureHeight = 1392;
      
      const figureWidth = baseFigureWidth * (figureSize / 100);
      const figureHeight = baseFigureHeight * (figureSize / 100);
      const figureXPos = (canvas.width * figureX) / 100 - figureWidth / 2;
      const figureYPos = (canvas.height * figureY) / 100 - figureHeight / 2;

      // Draw action figure on top with exact dimensions
      ctx.drawImage(figureImg, figureXPos, figureYPos, figureWidth, figureHeight);

      // Load and draw overlay if available
      if (overlayImage) {
        const overlayImg = new Image();
        overlayImg.crossOrigin = 'anonymous';
        
        await new Promise((resolve, reject) => {
          overlayImg.onload = resolve;
          overlayImg.onerror = reject;
          overlayImg.src = overlayImage;
        });

        // Draw overlay covering the entire canvas (1200x1800)
        ctx.drawImage(overlayImg, 0, 0, 1200, 1800);
      }

      // Convert to data URL
      const compositeDataUrl = canvas.toDataURL('image/png');
      
      onCompositingComplete(compositeDataUrl);

      // Save composite to server and database for gallery
      try {
        const saveResponse = await fetch('/api/save-image', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ imageData: compositeDataUrl })
        });
        
        if (saveResponse.ok) {
          const { imageUrl } = await saveResponse.json();
          // Save transformation to database
          await fetch('/api/save-event-transformation', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              originalImageUrl: capturedImage,
              processedImageUrl: processedImage,
              compositeImageUrl: imageUrl,
              prompt: prompt,
              model: selectedModel,
              aspectRatio: aspectRatio,
              safetyTolerance: safetyTolerance,
              configType: "action-figure-enhanced"
            })
          });
          console.log("💾 Action Figure Enhanced transformation saved to database");
        }
      } catch (dbError) {
        console.log("💾 Database save failed (non-critical):", dbError);
      }

      toast({
        title: "Packaging Complete!",
        description: "Your action figure has been integrated with the box design",
      });
    } catch (error: any) {
      console.error("Compositing error:", error);
      onCompositingError();
      toast({
        title: "Compositing Failed",
        description: error.message || "Failed to create composite. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsCompositing(false);
    }
  };

  const resetPositioning = () => {
    setFigureX(50);
    setFigureY(60);
    setFigureSize(45);
  };

  return (
    <Card className="h-fit">
      <CardHeader className="border-b border-neutral-200">
        <CardTitle className="flex items-center">
          <Layers className="mr-2 text-purple-500" size={20} />
          Enhanced Action Figure Configuration
        </CardTitle>
        <p className="text-neutral-500 text-sm">Create action figures with custom packaging integration</p>
      </CardHeader>
      
      <CardContent className="space-y-6 pt-6">
        
        {/* Box Upload Section */}
        <div>
          <Label className="text-sm font-medium text-secondary mb-2 block">
            Box Design Upload (1200x1800px recommended)
          </Label>
          <div className="border-2 border-dashed border-neutral-300 rounded-lg p-4">
            {boxImage ? (
              <div className="relative">
                <img 
                  src={boxImage} 
                  alt="Box design" 
                  className="w-full h-32 object-cover rounded"
                />
                <Button
                  onClick={clearBoxImage}
                  className="absolute top-2 right-2 bg-red-500 text-white p-1 rounded-full shadow-lg hover:bg-red-600"
                  size="sm"
                >
                  <X size={12} />
                </Button>
              </div>
            ) : (
              <div className="text-center">
                <Package className="mx-auto mb-2 text-neutral-400" size={32} />
                <p className="text-neutral-600 text-sm mb-2">Upload box design</p>
                <Button
                  onClick={handleBoxUploadClick}
                  variant="outline"
                  size="sm"
                >
                  <Upload className="mr-2" size={14} />
                  Choose Box File
                </Button>
              </div>
            )}
            <input
              ref={boxFileInputRef}
              type="file"
              accept="image/*"
              onChange={handleBoxUpload}
              className="hidden"
            />
          </div>
        </div>

        {/* Overlay Upload Section */}
        <div>
          <Label className="text-sm font-medium text-secondary mb-2 block">
            Plastic Overlay (Optional - 1200x1800px)
          </Label>
          <div className="border-2 border-dashed border-neutral-300 rounded-lg p-4">
            {overlayImage ? (
              <div className="relative">
                <img 
                  src={overlayImage} 
                  alt="Plastic overlay" 
                  className="w-full h-32 object-cover rounded"
                />
                <Button
                  onClick={clearOverlayImage}
                  className="absolute top-2 right-2 bg-red-500 text-white p-1 rounded-full shadow-lg hover:bg-red-600"
                  size="sm"
                >
                  <X size={12} />
                </Button>
              </div>
            ) : (
              <div className="text-center">
                <Layers className="mx-auto mb-2 text-neutral-400" size={32} />
                <p className="text-neutral-600 text-sm mb-2">Upload plastic shine overlay</p>
                <Button
                  onClick={handleOverlayUploadClick}
                  variant="outline"
                  size="sm"
                >
                  <Upload className="mr-2" size={14} />
                  Choose Overlay File
                </Button>
              </div>
            )}
            <input
              ref={overlayFileInputRef}
              type="file"
              accept="image/*"
              onChange={handleOverlayUpload}
              className="hidden"
            />
          </div>
          <p className="text-xs text-neutral-500 mt-2">
            Add a transparent plastic overlay effect to give your action figure that premium collectible shine
          </p>
        </div>

        {/* Prompt Section */}
        <div>
          <Label htmlFor="prompt" className="text-sm font-medium text-secondary mb-2 block">
            Action Figure Prompt
          </Label>
          <Textarea
            id="prompt"
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder="Describe the action figure transformation..."
            className="min-h-[100px] resize-none"
          />
        </div>

        {/* Enhanced Presets */}
        <div>
          <Label className="text-sm font-medium text-secondary mb-2 block">
            Full-Body Action Figure Presets
          </Label>
          <div className="grid grid-cols-1 gap-2">
            {Object.keys(ENHANCED_PRESETS).map((preset) => (
              <Button
                key={preset}
                variant="outline"
                size="sm"
                onClick={() => handlePresetSelect(preset)}
                className="text-xs text-left justify-start h-auto py-2 px-3 hover:bg-purple-50 hover:border-purple-300"
              >
                {preset}
              </Button>
            ))}
          </div>
        </div>

        {/* Model selection */}
        <ModelSelector value={selectedModel} onChange={setSelectedModel} />

        {/* Positioning Controls */}
        {processedImage && boxImage && (
          <div className="bg-purple-50 border border-purple-200 rounded-lg p-4">
            <div className="flex items-center justify-between mb-3">
              <Label className="text-sm font-medium text-secondary">
                Figure Positioning
              </Label>
              <Button
                onClick={resetPositioning}
                variant="outline"
                size="sm"
                className="text-xs"
              >
                <RotateCcw className="mr-1" size={12} />
                Reset
              </Button>
            </div>
            
            <div className="space-y-3">
              <div>
                <Label className="text-xs text-neutral-600 mb-1 block">
                  Horizontal Position: {figureX}%
                </Label>
                <Slider
                  value={[figureX]}
                  onValueChange={(value) => setFigureX(value[0])}
                  max={100}
                  min={0}
                  step={1}
                  className="w-full"
                />
              </div>
              
              <div>
                <Label className="text-xs text-neutral-600 mb-1 block">
                  Vertical Position: {figureY}%
                </Label>
                <Slider
                  value={[figureY]}
                  onValueChange={(value) => setFigureY(value[0])}
                  max={100}
                  min={0}
                  step={1}
                  className="w-full"
                />
              </div>
              
              <div>
                <Label className="text-xs text-neutral-600 mb-1 block">
                  Figure Size: {figureSize}%
                </Label>
                <Slider
                  value={[figureSize]}
                  onValueChange={(value) => setFigureSize(value[0])}
                  max={80}
                  min={20}
                  step={1}
                  className="w-full"
                />
              </div>
            </div>
          </div>
        )}

        {/* Action Buttons */}
        <div className="space-y-3">
          {/* Step 1: Create Action Figure */}
          <Button 
            onClick={handleProcessActionFigure}
            disabled={!capturedImage || isProcessing}
            className="w-full bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 text-white"
            size="lg"
          >
            {isProcessing ? (
              <>
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                Creating & Removing Background...
              </>
            ) : (
              <>
                <Wand2 className="mr-2" size={18} />
                Step 1: Create Action Figure
              </>
            )}
          </Button>

          {/* Step 2: Create Composite */}
          {processedImage && (
            <Button 
              onClick={handleCreateComposite}
              disabled={!boxImage || isCompositing}
              className="w-full bg-gradient-to-r from-orange-500 to-red-500 hover:from-orange-600 hover:to-red-600 text-white"
              size="lg"
            >
              {isCompositing ? (
                <>
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                  Creating Packaging...
                </>
              ) : (
                <>
                  <Layers className="mr-2" size={18} />
                  Step 2: Create Final Packaging
                </>
              )}
            </Button>
          )}
        </div>

        {/* Enhanced Tips */}
        <div className="bg-purple-50 border border-purple-200 rounded-lg p-4">
          <h4 className="text-sm font-medium text-purple-800 mb-2 flex items-center">
            <Move className="mr-2" size={14} />
            Enhanced Mode Tips
          </h4>
          <ul className="text-xs text-purple-700 space-y-1">
            <li>• Upload vertical box designs (1200x1800px) for best results</li>
            <li>• Two-step process: action figure creation + automatic background removal</li>
            <li>• Use positioning controls to fine-tune figure placement</li>
            <li>• Full-body poses work best for packaging integration</li>
          </ul>
        </div>
      </CardContent>
    </Card>
  );
}