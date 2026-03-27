import { useState, useRef } from "react";
import { Settings, Wand2, Heart, Sparkles, Palette, Upload, X, Image } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";
import { processImage } from "@/lib/api";
import { useToast } from "@/hooks/use-toast";
import ModelSelector from "@/components/model-selector";

interface LabubuConfigPanelProps {
  capturedImage: string | null;
  onProcessingStart: () => void;
  onProcessingComplete: (result: string) => void;
  onProcessingError: () => void;
}

const LABUBU_PRESETS = {
  "Labubu Character Transform": "Transform this person into a Labubu monster character by Kasing Lung. Apply the distinctive Labubu features: large protruding vampire fangs, pointed elf ears, pale monster skin, big innocent round eyes, soft plush toy texture, mischievous cute expression. Maintain the original pose, clothing style, and background setting while converting the person into this beloved monster elf character",
  "Plush Toy Aesthetic": "Convert this person into a Labubu plush monster with the signature soft toy appearance. Transform facial features to include oversized vampire fangs, pointed elf ears, pale skin, large expressive eyes, and fluffy texture. Keep the original pose and background while applying the characteristic Labubu monster elf aesthetic by artist Kasing Lung",
  "Monster Elf Style": "Metamorphose this person into a Labubu monster elf character, preserving their pose and setting. Apply Labubu's iconic features: prominent protruding fangs, pointed ears, pale monster complexion, innocent round eyes, soft plush-like texture, and mischievous personality. Transform into the beloved character while maintaining the original composition",
  "Style Transfer Multi-Image": "Transform the person in image 1 into a Labubu monster character using the exact visual style shown in image 2. Convert facial features to match the plush toy aesthetic: soft fabric texture, oversized vampire fangs, pointed elf ears, pale monster skin, large round innocent eyes, fluffy appearance. Keep the original pose and background from image 1"
};


export default function LabubuConfigPanel({
  capturedImage,
  onProcessingStart,
  onProcessingComplete,
  onProcessingError
}: LabubuConfigPanelProps) {
  const [prompt, setPrompt] = useState("Transform this person into a Labubu toy. Inspire in the labubu-style images. Note how each one is customize to a specific person. With this in mind, create a customize labubu for the person in the picture.");
  const [selectedModel, setSelectedModel] = useState("openai-gpt-image-1");
  const [aspectRatio, setAspectRatio] = useState("match_input_image");
  const [safetyTolerance, setSafetyTolerance] = useState("1");
  const [referenceImages, setReferenceImages] = useState<string[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const referenceFileInputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();

  const handlePresetSelect = (presetName: string) => {
    const presetPrompt = LABUBU_PRESETS[presetName as keyof typeof LABUBU_PRESETS];
    if (presetPrompt) {
      setPrompt(presetPrompt);
    }
  };

  const handleReferenceUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files;
    if (!files || files.length === 0) return;

    const newImages: string[] = [];
    let filesProcessed = 0;
    const totalFiles = files.length;

    Array.from(files).forEach((file) => {
      // Validate file type
      if (!file.type.startsWith('image/')) {
        toast({
          title: "Invalid File",
          description: `${file.name} is not an image file`,
          variant: "destructive",
        });
        filesProcessed++;
        if (filesProcessed === totalFiles && newImages.length > 0) {
          setReferenceImages(prev => [...prev, ...newImages]);
        }
        return;
      }

      // Validate file size (10MB max)
      if (file.size > 10 * 1024 * 1024) {
        toast({
          title: "File Too Large",
          description: `${file.name} is over 10MB`,
          variant: "destructive",
        });
        filesProcessed++;
        if (filesProcessed === totalFiles && newImages.length > 0) {
          setReferenceImages(prev => [...prev, ...newImages]);
        }
        return;
      }

      // Convert to data URL
      const reader = new FileReader();
      reader.onload = (e) => {
        const dataUrl = e.target?.result as string;
        newImages.push(dataUrl);
        filesProcessed++;
        
        if (filesProcessed === totalFiles) {
          setReferenceImages(prev => [...prev, ...newImages]);
          toast({
            title: "Labubu References Uploaded",
            description: `${newImages.length} reference image${newImages.length !== 1 ? 's' : ''} added`,
          });
        }
      };
      reader.readAsDataURL(file);
    });
  };

  const handleReferenceUploadClick = () => {
    referenceFileInputRef.current?.click();
  };

  const removeReferenceImage = (index: number) => {
    setReferenceImages(prev => prev.filter((_, i) => i !== index));
  };

  const clearReferenceImages = () => {
    setReferenceImages([]);
    if (referenceFileInputRef.current) {
      referenceFileInputRef.current.value = '';
    }
  };

  const handleProcess = async () => {
    if (!capturedImage) {
      toast({
        title: "No Image",
        description: "Please capture or upload an image first",
        variant: "destructive",
      });
      return;
    }

    if (selectedModel === "multi-image-kontext-max" && referenceImages.length === 0) {
      toast({
        title: "No Reference Images",
        description: "Please upload Labubu reference images for multi-image transformation",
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
      const result = await processImage({
        prompt: prompt.trim(),
        input_image: capturedImage,
        reference_images: referenceImages.length > 0 ? referenceImages : undefined,
        model: selectedModel,
        aspect_ratio: aspectRatio,
        safety_tolerance: parseInt(safetyTolerance),
        output_format: "jpg"
      });
      
      onProcessingComplete(result.processedImageUrl);
      toast({
        title: "Labubu Transformation Complete!",
        description: "Your cute Labubu character is ready",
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

  return (
    <Card className="h-fit">
      <CardHeader className="border-b border-neutral-200">
        <CardTitle className="flex items-center">
          <Heart className="mr-2 text-pink-500" size={20} />
          Simple Labubu Transform
        </CardTitle>
        <p className="text-neutral-500 text-sm">Transform while preserving pose and background</p>
      </CardHeader>
      
      <CardContent className="space-y-6 pt-6">
        
        {/* Reference Image Upload Section */}
        <div>
          <Label className="text-sm font-medium text-secondary mb-2 block">
            Labubu Reference Image (for Multi-Image Model)
          </Label>
          <div className="border-2 border-dashed border-neutral-300 rounded-lg p-4">
            {referenceImages.length > 0 ? (
              <div className="grid grid-cols-3 gap-2">
                {referenceImages.map((image, index) => (
                  <div key={index} className="relative">
                    <img 
                      src={image} 
                      alt={`Reference ${index + 1}`} 
                      className="w-20 h-20 object-cover rounded-lg border border-rose-200"
                    />
                    <button
                      onClick={() => removeReferenceImage(index)}
                      className="absolute -top-1 -right-1 bg-red-500 text-white rounded-full w-5 h-5 flex items-center justify-center text-xs hover:bg-red-600"
                    >
                      ×
                    </button>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center">
                <Image className="mx-auto mb-2 text-neutral-400" size={32} />
                <p className="text-neutral-600 text-sm mb-2">Upload Labubu reference image</p>
                <Button
                  onClick={handleReferenceUploadClick}
                  variant="outline"
                  size="sm"
                >
                  <Upload className="mr-2" size={14} />
                  Choose Reference Image
                </Button>
              </div>
            )}
            <input
              ref={referenceFileInputRef}
              type="file"
              accept="image/*"
              multiple
              onChange={handleReferenceUpload}
              className="hidden"
            />
          </div>
          <p className="text-xs text-neutral-500 mt-1">
            Upload an image of Labubu character for accurate feature matching (required for Multi-Image model)
          </p>
        </div>

        {/* Prompt Section */}
        <div>
          <Label htmlFor="prompt" className="text-sm font-medium text-secondary mb-2 block">
            Transformation Prompt
          </Label>
          <Textarea
            id="prompt"
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder="Describe how you want to transform into Labubu..."
            className="min-h-[100px] resize-none"
          />
        </div>

        {/* Labubu Presets */}
        <div>
          <Label className="text-sm font-medium text-secondary mb-2 block">
            Labubu Style Presets
          </Label>
          <div className="grid grid-cols-1 gap-2">
            {Object.keys(LABUBU_PRESETS).map((preset) => (
              <Button
                key={preset}
                variant="outline"
                size="sm"
                onClick={() => handlePresetSelect(preset)}
                className="text-xs text-left justify-start h-auto py-2 px-3 hover:bg-pink-50 hover:border-pink-300"
              >
                {preset}
              </Button>
            ))}
          </div>
        </div>

        {/* Model selection */}
        <ModelSelector value={selectedModel} onChange={setSelectedModel} />

        {/* Advanced settings */}
        <div className="space-y-4">
          <div>
            <Label htmlFor="aspect-ratio" className="text-sm font-medium text-secondary mb-2 block">
              Aspect Ratio
            </Label>
            <Select value={aspectRatio} onValueChange={setAspectRatio}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="match_input_image">Match Input</SelectItem>
                <SelectItem value="1:1">Square (1:1)</SelectItem>
                <SelectItem value="16:9">Widescreen (16:9)</SelectItem>
                <SelectItem value="9:16">Portrait (9:16)</SelectItem>
                <SelectItem value="4:3">Standard (4:3)</SelectItem>
                <SelectItem value="3:4">Portrait (3:4)</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div>
            <Label className="text-sm font-medium text-secondary mb-2 block">
              Safety Tolerance: {safetyTolerance}
            </Label>
            <Slider
              value={[parseInt(safetyTolerance)]}
              onValueChange={(value) => setSafetyTolerance(value[0].toString())}
              max={2}
              min={0}
              step={1}
              className="w-full"
            />
            <div className="flex justify-between text-xs text-neutral-500 mt-1">
              <span>Strict</span>
              <span>Moderate</span>
              <span>Permissive</span>
            </div>
          </div>
        </div>

        {/* Process Button */}
        <Button 
          onClick={handleProcess}
          disabled={!capturedImage || isProcessing || (selectedModel === "multi-image-kontext-max" && referenceImages.length === 0)}
          className="w-full bg-gradient-to-r from-pink-500 to-rose-500 hover:from-pink-600 hover:to-rose-600 text-white"
          size="lg"
        >
          {isProcessing ? (
            <>
              <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
              Creating Labubu...
            </>
          ) : (
            <>
              <Wand2 className="mr-2" size={18} />
              Transform to Labubu
            </>
          )}
        </Button>

        {/* Labubu Tips */}
        <div className="bg-pink-50 border border-pink-200 rounded-lg p-4">
          <h4 className="text-sm font-medium text-pink-800 mb-2 flex items-center">
            <Sparkles className="mr-2" size={14} />
            Labubu Character Features
          </h4>
          <ul className="text-xs text-pink-700 space-y-1">
            <li>• OpenAI GPT-Image-1: Uses your photo as input for Labubu transformation</li>
            <li>• Multi-Image: Uses reference image for style transfer</li>
            <li>• Character transformation, not photo composition</li>
            <li>• Converts to plush toy aesthetic with monster features</li>
            <li>• Preserves original pose and background</li>
            <li>• Applies vampire fangs, elf ears, innocent eyes</li>
          </ul>
        </div>
      </CardContent>
    </Card>
  );
}