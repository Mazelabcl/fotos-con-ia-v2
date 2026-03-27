import { useState, useRef } from "react";
import { Settings, Sparkles, Upload, X, Image, Info } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { processImage } from "@/lib/api";
import ModelSelector from "@/components/model-selector";

interface ConfigurationPanelProps {
  capturedImage: string | null;
  onProcessingStart: () => void;
  onProcessingComplete: (result: string) => void;
  onProcessingError: () => void;
}

const PRESETS = {
  "Cartoon Style": "Transform this into a vibrant 90s cartoon style with bold colors and cel-shading effects",
  "Oil Painting": "Convert this to a classical oil painting with visible brushstrokes and rich, blended colors", 
  "Cyberpunk": "Transform this into a cyberpunk style with neon lighting, dark atmosphere, and futuristic elements",
  "Vintage": "Apply a vintage filter with sepia tones, film grain, and retro color processing"
};


export default function ConfigurationPanel({
  capturedImage,
  onProcessingStart,
  onProcessingComplete,
  onProcessingError
}: ConfigurationPanelProps) {
  const [prompt, setPrompt] = useState("Make this a 90s cartoon style with vibrant colors");
  const [selectedModel, setSelectedModel] = useState("flux-kontext-pro");
  const [aspectRatio, setAspectRatio] = useState("match_input_image");
  const [safetyTolerance, setSafetyTolerance] = useState("1");
  const [isProcessing, setIsProcessing] = useState(false);
  const [referenceImages, setReferenceImages] = useState<string[]>([]);
  // Advanced Nano Banana parameters
  const [systemInstruction, setSystemInstruction] = useState("");
  const [temperature, setTemperature] = useState(1.0);
  const [topP, setTopP] = useState(0.95);
  const [maxOutputTokens, setMaxOutputTokens] = useState(8192);
  const [stopSequences, setStopSequences] = useState("");
  const referenceFileInputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();

  const handleProcessImage = async () => {
    if (!capturedImage) {
      toast({
        title: "No Image",
        description: "Please capture a photo first",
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
      // Build request with advanced parameters for Nano Banana models
      const processRequest: any = {
        prompt: prompt.trim(),
        input_image: capturedImage,
        reference_images: referenceImages.length > 0 ? referenceImages : undefined,
        model: selectedModel,
        aspect_ratio: aspectRatio,
        safety_tolerance: parseInt(safetyTolerance),
        output_format: "jpg"
      };
      
      // Add advanced parameters for Nano Banana models
      if (selectedModel === "gemini-nano-banana" || selectedModel === "replicate-nano-banana") {
        if (systemInstruction.trim()) {
          processRequest.systemInstruction = systemInstruction.trim();
        }
        processRequest.temperature = temperature;
        processRequest.topP = topP;
        processRequest.maxOutputTokens = maxOutputTokens;
        if (stopSequences.trim()) {
          processRequest.stopSequences = stopSequences.split(',').map(s => s.trim()).filter(s => s);
        }
      }
      
      const result = await processImage(processRequest);

      onProcessingComplete(result.processedImageUrl);
      toast({
        title: "Success!",
        description: "Your image has been transformed",
      });
    } catch (error) {
      console.error("Processing error:", error);
      onProcessingError();
      toast({
        title: "Processing Failed",
        description: error instanceof Error ? error.message : "Failed to process image. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsProcessing(false);
    }
  };

  const applyPreset = (presetName: string) => {
    const presetPrompt = PRESETS[presetName as keyof typeof PRESETS];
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
            title: "Reference Images Uploaded",
            description: `${newImages.length} reference image${newImages.length !== 1 ? 's' : ''} added`,
          });
        }
      };
      reader.readAsDataURL(file);
    });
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

  return (
    <Card className="overflow-hidden">
      <CardHeader className="border-b border-neutral-200">
        <CardTitle className="flex items-center">
          <Settings className="mr-2 text-primary" size={20} />
          AI Configuration
        </CardTitle>
        <p className="text-neutral-500 text-sm">Customize how AI transforms your photo</p>
      </CardHeader>
      
      <CardContent className="p-6 space-y-6">
        {/* Prompt input */}
        <div>
          <Label htmlFor="edit-prompt" className="text-sm font-medium text-secondary mb-2 block">
            Transformation Prompt
          </Label>
          <Textarea
            id="edit-prompt"
            rows={4}
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            className="resize-none"
            placeholder="Describe how you want to transform the image..."
          />
          <p className="text-xs text-neutral-500 mt-1">Be specific about colors, styles, and what to preserve</p>
        </div>

        {/* Preset prompts */}
        <div>
          <Label className="text-sm font-medium text-secondary mb-2 block">Quick Presets</Label>
          <div className="grid grid-cols-2 gap-2">
            {Object.keys(PRESETS).map((presetName) => (
              <Button
                key={presetName}
                variant="outline"
                className="text-left p-3 h-auto hover:border-primary hover:bg-blue-50"
                onClick={() => applyPreset(presetName)}
              >
                <div>
                  <div className="font-medium text-sm">{presetName}</div>
                  <div className="text-xs text-neutral-500">
                    {presetName === "Cartoon Style" && "90s animated look"}
                    {presetName === "Oil Painting" && "Classic art style"}
                    {presetName === "Cyberpunk" && "Futuristic neon"}
                    {presetName === "Vintage" && "Retro filter effect"}
                  </div>
                </div>
              </Button>
            ))}
          </div>
        </div>

        {/* Model selection */}
        <ModelSelector value={selectedModel} onChange={setSelectedModel} />

        {/* Reference Images for Replicate Nano Banana */}
        {selectedModel === "replicate-nano-banana" && (
          <div>
            <Label className="text-sm font-medium text-secondary mb-2 block">
              Reference Images
              <span className="ml-2 text-xs text-neutral-500">(Multi-image fusion & style transfer)</span>
            </Label>
            
            {/* Upload button */}
            <div className="space-y-3">
              <Button
                type="button"
                variant="outline"
                onClick={() => referenceFileInputRef.current?.click()}
                className="w-full"
              >
                <Upload className="mr-2" size={16} />
                Upload Reference Images
              </Button>
              
              <input
                ref={referenceFileInputRef}
                type="file"
                multiple
                accept="image/*"
                className="hidden"
                onChange={handleReferenceUpload}
              />
              
              {/* Reference image previews */}
              {referenceImages.length > 0 && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-neutral-600">
                      {referenceImages.length} reference image{referenceImages.length !== 1 ? 's' : ''}
                    </span>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={clearReferenceImages}
                      className="text-xs text-red-500 hover:text-red-700"
                    >
                      Clear All
                    </Button>
                  </div>
                  
                  <div className="grid grid-cols-3 gap-2">
                    {referenceImages.map((img, index) => (
                      <div key={index} className="relative group">
                        <img
                          src={img}
                          alt={`Reference ${index + 1}`}
                          className="w-full h-20 object-cover rounded border"
                        />
                        <button
                          onClick={() => removeReferenceImage(index)}
                          className="absolute top-1 right-1 bg-red-500 text-white rounded-full p-1 opacity-0 group-hover:opacity-100 transition-opacity"
                        >
                          <X size={12} />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
              
              <p className="text-xs text-neutral-500">
                Upload multiple images for the AI to use as style references or to combine elements
              </p>
            </div>
          </div>
        )}

        {/* Advanced Nano Banana Settings */}
        {(selectedModel === "gemini-nano-banana" || selectedModel === "replicate-nano-banana") && (
          <div className="space-y-4 p-4 border rounded-lg bg-gradient-to-r from-purple-50 to-amber-50">
            <h3 className="text-sm font-semibold text-secondary flex items-center gap-2">
              <Info size={16} />
              Advanced Nano Banana Settings
            </h3>
            
            {/* System Instructions */}
            <div>
              <Label className="text-sm font-medium text-secondary mb-2 block">
                System Instructions
                <span className="ml-2 text-xs text-neutral-500">(Optional tone and style guidance)</span>
              </Label>
              <Textarea
                rows={3}
                value={systemInstruction}
                onChange={(e) => setSystemInstruction(e.target.value)}
                placeholder="e.g., Create artistic, dreamy imagery with soft colors and ethereal qualities"
                className="resize-none"
              />
            </div>
            
            {/* Temperature Slider */}
            <div>
              <Label className="text-sm font-medium text-secondary mb-2 block">
                Temperature: {temperature.toFixed(2)}
                <span className="ml-2 text-xs text-neutral-500">(Creativity level)</span>
              </Label>
              <Slider
                value={[temperature]}
                onValueChange={(value) => setTemperature(value[0])}
                max={2}
                min={0}
                step={0.1}
                className="w-full"
              />
              <div className="flex justify-between text-xs text-neutral-500 mt-1">
                <span>Precise (0)</span>
                <span>Balanced (1)</span>
                <span>Creative (2)</span>
              </div>
            </div>
            
            {/* Top P Slider */}
            <div>
              <Label className="text-sm font-medium text-secondary mb-2 block">
                Top P: {topP.toFixed(2)}
                <span className="ml-2 text-xs text-neutral-500">(Focus vs diversity)</span>
              </Label>
              <Slider
                value={[topP]}
                onValueChange={(value) => setTopP(value[0])}
                max={1}
                min={0}
                step={0.05}
                className="w-full"
              />
              <div className="flex justify-between text-xs text-neutral-500 mt-1">
                <span>Focused (0)</span>
                <span>Balanced (0.95)</span>
                <span>Diverse (1)</span>
              </div>
            </div>
            
            {/* Output Length */}
            <div>
              <Label className="text-sm font-medium text-secondary mb-2 block">
                Max Output Tokens: {maxOutputTokens}
              </Label>
              <Slider
                value={[maxOutputTokens]}
                onValueChange={(value) => setMaxOutputTokens(value[0])}
                max={8192}
                min={256}
                step={256}
                className="w-full"
              />
              <div className="flex justify-between text-xs text-neutral-500 mt-1">
                <span>Short (256)</span>
                <span>Medium (4096)</span>
                <span>Long (8192)</span>
              </div>
            </div>
            
            {/* Stop Sequences */}
            <div>
              <Label className="text-sm font-medium text-secondary mb-2 block">
                Stop Sequences
                <span className="ml-2 text-xs text-neutral-500">(Comma-separated, optional)</span>
              </Label>
              <Input
                value={stopSequences}
                onChange={(e) => setStopSequences(e.target.value)}
                placeholder="e.g., END, STOP, ###"
                className="w-full"
              />
            </div>
          </div>
        )}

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
                <SelectItem value="match_input_image">Match Original</SelectItem>
                <SelectItem value="1:1">Square (1:1)</SelectItem>
                <SelectItem value="16:9">Widescreen (16:9)</SelectItem>
                <SelectItem value="4:3">Standard (4:3)</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div>
            <Label htmlFor="safety-tolerance" className="text-sm font-medium text-secondary mb-2 block">
              Safety Level
            </Label>
            <Select value={safetyTolerance} onValueChange={setSafetyTolerance}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="0">Most Strict</SelectItem>
                <SelectItem value="1">Conservative</SelectItem>
                <SelectItem value="2">Permissive</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* Process button */}
        <Button
          onClick={handleProcessImage}
          disabled={!capturedImage || !prompt.trim() || isProcessing}
          className="w-full gradient-primary text-white py-3 px-4 font-medium hover:opacity-90"
        >
          <Sparkles className="mr-2" size={16} />
          {isProcessing ? "Processing..." : "Transform Image"}
        </Button>
      </CardContent>
    </Card>
  );
}
