import { useState, useEffect, useRef } from "react";
import { Settings, Upload, Zap, Info, Eye, Move, ZoomIn, TestTube, Image } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { Slider } from "@/components/ui/slider";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { processImage } from "@/lib/api";
import ModelSelector from "@/components/model-selector";

interface IrisBoothConfigPanelProps {
  capturedImage: string | null;
  frameImage: string | null;
  onFrameImageUploaded: (image: string | null) => void;
  backgroundImage: string | null;
  onBackgroundImageUploaded: (image: string | null) => void;
  onProcessingStart: () => void;
  onProcessingComplete: (result: string) => void;
  onProcessingError: () => void;
  onCompositingStart: () => void;
  onCompositingComplete: (result: string) => void;
  onCompositingError: () => void;
  processedImage: string | null;
  compositeSettings: { x: number; y: number; scale: number };
  onCompositeSettingsChange: (settings: { x: number; y: number; scale: number }) => void;
}


export default function IrisBoothConfigPanel(props: IrisBoothConfigPanelProps) {
  const { toast } = useToast();
  const [activeTab, setActiveTab] = useState("basic");
  
  // AI Configuration State
  const [prompt, setPrompt] = useState("Using only the IRIS of the referente image, improve this quality. Make it look like macro HDR studio photography, with black background, enhancing all the details, strokes, patterns, and colors of the iris");
  const [selectedModel, setSelectedModel] = useState("gemini-nano-banana");
  const [temperature, setTemperature] = useState(1);
  const [topP, setTopP] = useState(0.95);
  const [maxTokens, setMaxTokens] = useState(8192);
  const [systemInstruction, setSystemInstruction] = useState("Create a stunning, detailed macro photograph of a human iris with exceptional clarity and color depth.");
  const [stopSequences, setStopSequences] = useState("");
  
  // Frame and Positioning State
  const [testImage, setTestImage] = useState<string | null>(null);
  const [previewMode, setPreviewMode] = useState(false);
  const [localCompositeSettings, setLocalCompositeSettings] = useState(props.compositeSettings);
  
  const fileInputRef = useRef<HTMLInputElement>(null);
  const frameInputRef = useRef<HTMLInputElement>(null);
  const bgInputRef = useRef<HTMLInputElement>(null);
  const testInputRef = useRef<HTMLInputElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  // Update local settings when props change
  useEffect(() => {
    setLocalCompositeSettings(props.compositeSettings);
  }, [props.compositeSettings]);

  // Preview canvas update
  useEffect(() => {
    if (previewMode && canvasRef.current && props.frameImage && testImage) {
      const canvas = canvasRef.current;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      canvas.width = 400; // Preview size
      canvas.height = 600; // Maintain aspect ratio
      
      // Clear canvas
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      
      // Load and draw test image with positioning
      const bgImg = document.createElement('img');
      bgImg.onload = () => {
        const scale = localCompositeSettings.scale;
        const x = (localCompositeSettings.x / 1200) * canvas.width;
        const y = (localCompositeSettings.y / 1800) * canvas.height;
        const width = (bgImg.width * scale * canvas.width) / 1200;
        const height = (bgImg.height * scale * canvas.height) / 1800;
        
        ctx.save();
        ctx.drawImage(bgImg, x - width/2, y - height/2, width, height);
        ctx.restore();
        
        // Draw frame on top
        const frameImg = document.createElement('img');
        frameImg.onload = () => {
          ctx.drawImage(frameImg, 0, 0, canvas.width, canvas.height);
        };
        frameImg.src = props.frameImage || '';
      };
      bgImg.src = testImage || '';
    }
  }, [previewMode, props.frameImage, testImage, localCompositeSettings]);

  const handleFrameUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file && file.type === "image/png") {
      const reader = new FileReader();
      reader.onload = (event) => {
        props.onFrameImageUploaded(event.target?.result as string);
        toast({
          title: "Frame uploaded",
          description: "PNG frame with transparency loaded successfully",
        });
      };
      reader.readAsDataURL(file);
    } else {
      toast({
        title: "Invalid file",
        description: "Please upload a PNG image with transparency",
        variant: "destructive",
      });
    }
  };

  const handleBackgroundUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file && file.type.startsWith("image/")) {
      const reader = new FileReader();
      reader.onload = (event) => {
        props.onBackgroundImageUploaded(event.target?.result as string);
        toast({
          title: "Background uploaded",
          description: "App background image set successfully",
        });
      };
      reader.readAsDataURL(file);
    }
  };

  const handleTestImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file && file.type.startsWith("image/")) {
      const reader = new FileReader();
      reader.onload = (event) => {
        setTestImage(event.target?.result as string);
        setPreviewMode(true);
      };
      reader.readAsDataURL(file);
    }
  };

  const applySettings = () => {
    props.onCompositeSettingsChange(localCompositeSettings);
    toast({
      title: "Settings applied",
      description: "Position and scale settings updated",
    });
  };

  const handleTransform = async () => {
    if (!props.capturedImage) {
      toast({
        title: "No image",
        description: "Please capture or upload an image first",
        variant: "destructive",
      });
      return;
    }

    if (!props.frameImage) {
      toast({
        title: "No frame",
        description: "Please upload a PNG frame in the advanced settings",
        variant: "destructive",
      });
      return;
    }

    props.onProcessingStart();

    try {
      const result = await processImage({
        input_image: props.capturedImage,
        prompt,
        model: selectedModel,
        aspect_ratio: "3:4", // For 1200x1800 output
        reference_images: [],
        safety_tolerance: 1,
        output_format: "jpg",
        systemInstruction: selectedModel.includes("nano-banana") ? systemInstruction : undefined,
        temperature: selectedModel.includes("nano-banana") ? temperature : undefined,
        topP: selectedModel.includes("nano-banana") ? topP : undefined,
        maxOutputTokens: selectedModel.includes("nano-banana") ? maxTokens : undefined,
        stopSequences: selectedModel.includes("nano-banana") && stopSequences ? 
          stopSequences.split(',').map(s => s.trim()) : undefined
      });

      const imageUrl = 'processedImageUrl' in result ? 
        result.processedImageUrl : '';
      props.onProcessingComplete(imageUrl);

      // Auto-composite after processing
      if (imageUrl) {
        setTimeout(() => {
          handleComposite(imageUrl);
        }, 500);
      }
    } catch (error) {
      console.error("Error:", error);
      toast({
        title: "Transformation failed",
        description: "Please try again or use a different model",
        variant: "destructive",
      });
      props.onProcessingError();
    }
  };

  const handleComposite = async (processedImg?: string) => {
    const imageToComposite = processedImg || props.processedImage;
    
    if (!imageToComposite || !props.frameImage) {
      toast({
        title: "Missing components",
        description: "Need both processed image and frame for compositing",
        variant: "destructive",
      });
      return;
    }

    props.onCompositingStart();

    try {
      // Use Canvas for client-side compositing (like action-figure-enhanced)
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      
      // Set canvas size to frame dimensions (1200x1800)
      canvas.width = 1200;
      canvas.height = 1800;

      if (!ctx) {
        throw new Error('Canvas context not available');
      }

      // Load iris/processed image (this goes BEHIND the frame)
      const irisImg = document.createElement('img');
      irisImg.crossOrigin = 'anonymous';
      
      await new Promise((resolve, reject) => {
        irisImg.onload = resolve;
        irisImg.onerror = reject;
        irisImg.src = imageToComposite;
      });

      // Load frame image (this goes ON TOP with transparency)
      const frameImg = document.createElement('img');
      frameImg.crossOrigin = 'anonymous';
      
      await new Promise((resolve, reject) => {
        frameImg.onload = resolve;
        frameImg.onerror = reject;
        frameImg.src = props.frameImage || '';
      });

      // Clear canvas with transparent background
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      // Calculate iris dimensions and position
      const { x = 630, y = 710, scale = 3.25 } = localCompositeSettings;
      
      // Calculate scaled dimensions - using iris original aspect ratio
      const irisAspectRatio = irisImg.width / irisImg.height;
      let irisWidth = 800 * scale;
      let irisHeight = irisWidth / irisAspectRatio;
      
      // If height is too large, scale based on height instead
      if (irisHeight > 1200 * scale) {
        irisHeight = 1200 * scale;
        irisWidth = irisHeight * irisAspectRatio;
      }
      
      const irisXPos = x - irisWidth / 2;
      const irisYPos = y - irisHeight / 2;

      // Draw iris image FIRST (behind)
      ctx.drawImage(irisImg, irisXPos, irisYPos, irisWidth, irisHeight);

      // Draw frame ON TOP (with transparency preserved)
      ctx.drawImage(frameImg, 0, 0, 1200, 1800);

      // Convert to data URL
      const compositeDataUrl = canvas.toDataURL('image/png');
      
      props.onCompositingComplete(compositeDataUrl);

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
              originalImageUrl: props.capturedImage,
              processedImageUrl: props.processedImage,
              compositeImageUrl: imageUrl,
              prompt: prompt,
              model: selectedModel,
              aspectRatio: "9:16",
              safetyTolerance: "1",
              configType: "iris-booth"
            })
          });
          console.log("💾 Iris Booth transformation saved to database");
        }
      } catch (dbError) {
        console.log("💾 Database save failed (non-critical):", dbError);
      }
      
      toast({
        title: "Composite created!",
        description: "Iris perfectly positioned in frame",
      });
    } catch (error) {
      console.error("Compositing error:", error);
      toast({
        title: "Compositing failed",
        description: "Please try adjusting settings and try again",
        variant: "destructive",
      });
      props.onCompositingError();
    }
  };

  return (
    <div className="bg-white rounded-xl shadow-sm border border-neutral-200">
      <div className="p-6">
        <div className="flex items-center mb-4">
          <Settings className="text-teal-500 mr-2" size={20} />
          <h2 className="text-lg font-semibold text-secondary">Iris Configuration</h2>
        </div>

        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="basic">Basic</TabsTrigger>
            <TabsTrigger value="advanced">Advanced</TabsTrigger>
            <TabsTrigger value="positioning">Positioning</TabsTrigger>
          </TabsList>

          {/* Basic Settings */}
          <TabsContent value="basic" className="space-y-4 mt-4">
            <div>
              <Label>Transformation Prompt</Label>
              <Textarea
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                rows={4}
                placeholder="Describe the iris transformation..."
                className="mt-2"
              />
              <p className="text-xs text-neutral-500 mt-1">
                Describe how you want the iris to be transformed
              </p>
            </div>

            <ModelSelector value={selectedModel} onChange={setSelectedModel} label="AI Model" />
          </TabsContent>

          {/* Advanced AI Settings */}
          <TabsContent value="advanced" className="space-y-4 mt-4">
            {/* Frame Upload */}
            <div>
              <Label className="flex items-center gap-2">
                <Image size={16} />
                PNG Frame (1200x1800 with transparency)
              </Label>
              <div className="mt-2 space-y-2">
                <input
                  ref={frameInputRef}
                  type="file"
                  accept="image/png"
                  onChange={handleFrameUpload}
                  className="hidden"
                />
                <Button
                  onClick={() => frameInputRef.current?.click()}
                  variant="outline"
                  className="w-full"
                >
                  <Upload className="mr-2" size={16} />
                  {props.frameImage ? "Change Frame" : "Upload Frame"}
                </Button>
                {props.frameImage && (
                  <img
                    src={props.frameImage}
                    alt="Frame preview"
                    className="w-full h-32 object-contain border rounded"
                  />
                )}
              </div>
            </div>

            {/* Background Image */}
            <div>
              <Label>App Background Image</Label>
              <div className="mt-2">
                <input
                  ref={bgInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleBackgroundUpload}
                  className="hidden"
                />
                <Button
                  onClick={() => bgInputRef.current?.click()}
                  variant="outline"
                  className="w-full"
                >
                  <Upload className="mr-2" size={16} />
                  {props.backgroundImage ? "Change Background" : "Upload Background"}
                </Button>
              </div>
            </div>

            {/* Nano Banana Advanced Settings */}
            {selectedModel.includes("nano-banana") && (
              <div className="space-y-4 p-4 border rounded-lg bg-gradient-to-r from-purple-50 to-amber-50">
                <h3 className="text-sm font-semibold flex items-center gap-2">
                  <Info size={16} />
                  Advanced AI Settings
                </h3>
                
                <div>
                  <Label>System Instructions</Label>
                  <Textarea
                    value={systemInstruction}
                    onChange={(e) => setSystemInstruction(e.target.value)}
                    rows={3}
                    className="mt-2"
                    placeholder="Additional guidance for the AI..."
                  />
                </div>

                <div>
                  <Label>Temperature: {temperature.toFixed(2)}</Label>
                  <Slider
                    value={[temperature]}
                    onValueChange={(value) => setTemperature(value[0])}
                    max={2}
                    min={0}
                    step={0.1}
                    className="mt-2"
                  />
                </div>

                <div>
                  <Label>Top P: {topP.toFixed(2)}</Label>
                  <Slider
                    value={[topP]}
                    onValueChange={(value) => setTopP(value[0])}
                    max={1}
                    min={0}
                    step={0.05}
                    className="mt-2"
                  />
                </div>

                <div>
                  <Label>Max Output Tokens: {maxTokens}</Label>
                  <Slider
                    value={[maxTokens]}
                    onValueChange={(value) => setMaxTokens(value[0])}
                    max={8192}
                    min={256}
                    step={256}
                    className="mt-2"
                  />
                </div>

                <div>
                  <Label>Stop Sequences</Label>
                  <Input
                    value={stopSequences}
                    onChange={(e) => setStopSequences(e.target.value)}
                    placeholder="Comma-separated stop sequences"
                    className="mt-2"
                  />
                </div>
              </div>
            )}
          </TabsContent>

          {/* Positioning Settings */}
          <TabsContent value="positioning" className="space-y-4 mt-4">
            <div className="p-4 border rounded-lg bg-gradient-to-r from-teal-50 to-cyan-50">
              <h3 className="text-sm font-semibold flex items-center gap-2 mb-3">
                <Move size={16} />
                Position & Scale Configuration
              </h3>

              {/* Test with Example Photo */}
              <div className="mb-4">
                <Label className="flex items-center gap-2">
                  <TestTube size={16} />
                  Test with Example Photo
                </Label>
                <div className="mt-2 space-y-2">
                  <input
                    ref={testInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleTestImageUpload}
                    className="hidden"
                  />
                  <Button
                    onClick={() => testInputRef.current?.click()}
                    variant="outline"
                    className="w-full"
                  >
                    <Upload className="mr-2" size={16} />
                    {testImage ? "Change Test Photo" : "Upload Test Photo"}
                  </Button>
                </div>
              </div>

              {/* Position Controls */}
              <div className="space-y-3">
                <div>
                  <Label>X Position: {localCompositeSettings.x}px</Label>
                  <Slider
                    value={[localCompositeSettings.x]}
                    onValueChange={(value) => setLocalCompositeSettings(prev => ({...prev, x: value[0]}))}
                    max={1200}
                    min={0}
                    step={10}
                    className="mt-2"
                  />
                </div>

                <div>
                  <Label>Y Position: {localCompositeSettings.y}px</Label>
                  <Slider
                    value={[localCompositeSettings.y]}
                    onValueChange={(value) => setLocalCompositeSettings(prev => ({...prev, y: value[0]}))}
                    max={1800}
                    min={0}
                    step={10}
                    className="mt-2"
                  />
                </div>

                <div>
                  <Label>Scale: {localCompositeSettings.scale.toFixed(2)}x</Label>
                  <Slider
                    value={[localCompositeSettings.scale]}
                    onValueChange={(value) => setLocalCompositeSettings(prev => ({...prev, scale: value[0]}))}
                    max={10}
                    min={0.1}
                    step={0.05}
                    className="mt-2"
                  />
                </div>
              </div>

              {/* Preview Canvas */}
              {previewMode && props.frameImage && testImage && (
                <div className="mt-4">
                  <Label className="flex items-center gap-2 mb-2">
                    <Eye size={16} />
                    Live Preview
                  </Label>
                  <canvas
                    ref={canvasRef}
                    className="w-full border rounded bg-neutral-50"
                    style={{ maxHeight: '400px' }}
                  />
                </div>
              )}

              <Button onClick={applySettings} className="w-full mt-3">
                Apply Position Settings
              </Button>
            </div>
          </TabsContent>
        </Tabs>

        {/* Transform Button */}
        <Button
          onClick={handleTransform}
          disabled={!props.capturedImage || !props.frameImage}
          className="w-full mt-6 bg-gradient-to-r from-teal-500 to-cyan-500 hover:from-teal-600 hover:to-cyan-600 text-white"
        >
          <Zap className="mr-2" size={16} />
          Transform with AI
        </Button>
      </div>
    </div>
  );
}