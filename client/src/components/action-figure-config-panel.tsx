import { useState } from "react";
import { Settings, Wand2, Package, Palette } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";
import { processImage } from "@/lib/api";
import { useToast } from "@/hooks/use-toast";
import ModelSelector from "@/components/model-selector";

interface ActionFigureConfigPanelProps {
  capturedImage: string | null;
  onProcessingStart: () => void;
  onProcessingComplete: (result: string) => void;
  onProcessingError: () => void;
}

const ACTION_FIGURE_PRESETS = {
  "Classic Action Figure": "Transform this person into a classic plasticine action figure with bright colors, clean chroma key green background, collectible toy aesthetic, detailed molded features",
  "Superhero Figure": "Convert to superhero action figure style with vibrant costume colors, dynamic pose, plastic toy texture, green screen background, comic book aesthetic",
  "Military Figure": "Transform into military action figure with realistic camouflage uniform, tactical gear, matte plastic finish, chroma key background, detailed accessories",
  "Sci-Fi Character": "Convert to futuristic sci-fi action figure with metallic armor, glowing accents, space-age weapons, green background, collectible toy quality"
};


export default function ActionFigureConfigPanel({
  capturedImage,
  onProcessingStart,
  onProcessingComplete,
  onProcessingError
}: ActionFigureConfigPanelProps) {
  const [prompt, setPrompt] = useState("Transform this person into a classic plasticine action figure with bright colors, clean chroma key green background, collectible toy aesthetic, detailed molded features");
  const [selectedModel, setSelectedModel] = useState("flux-kontext-pro");
  const [aspectRatio, setAspectRatio] = useState("match_input_image");
  const [safetyTolerance, setSafetyTolerance] = useState("1");
  const [isProcessing, setIsProcessing] = useState(false);
  const { toast } = useToast();

  const handlePresetSelect = (presetName: string) => {
    const presetPrompt = ACTION_FIGURE_PRESETS[presetName as keyof typeof ACTION_FIGURE_PRESETS];
    if (presetPrompt) {
      setPrompt(presetPrompt);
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
        model: selectedModel,
        aspect_ratio: aspectRatio,
        safety_tolerance: parseInt(safetyTolerance),
        output_format: "jpg"
      });
      
      onProcessingComplete(result.processedImageUrl);
      toast({
        title: "Action Figure Created!",
        description: "Your action figure transformation is complete",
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
          <Package className="mr-2 text-orange-500" size={20} />
          Action Figure Configuration
        </CardTitle>
        <p className="text-neutral-500 text-sm">Configure your action figure transformation</p>
      </CardHeader>
      
      <CardContent className="space-y-6 pt-6">
        
        {/* Prompt Section */}
        <div>
          <Label htmlFor="prompt" className="text-sm font-medium text-secondary mb-2 block">
            Transformation Prompt
          </Label>
          <Textarea
            id="prompt"
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder="Describe how you want to transform the image..."
            className="min-h-[100px] resize-none"
          />
        </div>

        {/* Action Figure Presets */}
        <div>
          <Label className="text-sm font-medium text-secondary mb-2 block">
            Action Figure Presets
          </Label>
          <div className="grid grid-cols-2 gap-2">
            {Object.keys(ACTION_FIGURE_PRESETS).map((preset) => (
              <Button
                key={preset}
                variant="outline"
                size="sm"
                onClick={() => handlePresetSelect(preset)}
                className="text-xs text-left justify-start h-auto py-2 px-3 hover:bg-orange-50 hover:border-orange-300"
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
          disabled={!capturedImage || isProcessing}
          className="w-full bg-gradient-to-r from-orange-500 to-red-500 hover:from-orange-600 hover:to-red-600 text-white"
          size="lg"
        >
          {isProcessing ? (
            <>
              <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
              Creating Action Figure...
            </>
          ) : (
            <>
              <Wand2 className="mr-2" size={18} />
              Transform to Action Figure
            </>
          )}
        </Button>

        {/* Action Figure Tips */}
        <div className="bg-orange-50 border border-orange-200 rounded-lg p-4">
          <h4 className="text-sm font-medium text-orange-800 mb-2 flex items-center">
            <Palette className="mr-2" size={14} />
            Action Figure Tips
          </h4>
          <ul className="text-xs text-orange-700 space-y-1">
            <li>• Clear, well-lit photos work best for detailed figures</li>
            <li>• Full body shots create better proportioned action figures</li>
            <li>• The chroma key background enables easy packaging insertion</li>
            <li>• Try different presets for various action figure styles</li>
          </ul>
        </div>
      </CardContent>
    </Card>
  );
}