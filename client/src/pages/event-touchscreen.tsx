import { useState, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Camera, Upload, Settings, Download, ArrowLeft, Zap, Sparkles } from "lucide-react";
import { useCamera } from "@/hooks/use-camera";
import { useToast } from "@/hooks/use-toast";
import { processImage } from "@/lib/api";
import mazelabLogo from "@assets/MazeLab_Logo blanco_1751733571946.png";
import mazelabIcon from "@assets/MazeLab_Perfil 1_1751733546487.png";

type WorkflowStep = "capture" | "style" | "processing" | "result";

const STYLE_PRESETS = [
  {
    id: "anime",
    name: "Anime Style",
    prompt: "Transform into anime character with large expressive eyes, colorful hair, and anime art style",
    icon: "🎨",
    gradient: "from-purple-500 to-pink-500"
  },
  {
    id: "cyberpunk",
    name: "Cyberpunk",
    prompt: "Transform into cyberpunk character with neon elements, futuristic clothing, and digital effects",
    icon: "🤖",
    gradient: "from-cyan-500 to-blue-500"
  },
  {
    id: "fantasy",
    name: "Fantasy Hero",
    prompt: "Transform into fantasy character with magical elements, medieval clothing, and heroic appearance",
    icon: "⚔️",
    gradient: "from-emerald-500 to-teal-500"
  },
  {
    id: "superhero",
    name: "Superhero",
    prompt: "Transform into superhero with costume, cape, and powerful heroic appearance",
    icon: "🦸",
    gradient: "from-red-500 to-orange-500"
  }
];

export default function EventTouchscreen() {
  const [currentStep, setCurrentStep] = useState<WorkflowStep>("capture");
  const [capturedImage, setCapturedImage] = useState<string | null>(null);
  const [selectedStyle, setSelectedStyle] = useState<string | null>(null);
  const [processedImage, setProcessedImage] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [showConfig, setShowConfig] = useState(false);
  
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();
  
  const { stream, isActive, startCamera, stopCamera, capturePhoto } = useCamera(videoRef);

  const handleCameraCapture = () => {
    const photo = capturePhoto(canvasRef);
    if (photo) {
      setCapturedImage(photo);
      setCurrentStep("style");
      stopCamera();
    }
  };

  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      toast({
        title: "Invalid File",
        description: "Please select an image file",
        variant: "destructive",
      });
      return;
    }

    const reader = new FileReader();
    reader.onload = (e) => {
      const result = e.target?.result as string;
      setCapturedImage(result);
      setCurrentStep("style");
    };
    reader.readAsDataURL(file);
  };

  const handleStyleSelect = async (styleId: string) => {
    const style = STYLE_PRESETS.find(s => s.id === styleId);
    if (!style || !capturedImage) return;

    setSelectedStyle(styleId);
    setCurrentStep("processing");
    setIsProcessing(true);

    try {
      const result = await processImage({
        prompt: style.prompt,
        input_image: capturedImage,
        model: "openai-gpt-image-1",
        aspect_ratio: "9:16",
        safety_tolerance: 1,
        output_format: "png"
      });
      
      setProcessedImage(result.processedImageUrl);
      setCurrentStep("result");
    } catch (error) {
      console.error("Processing failed:", error);
      toast({
        title: "Processing Failed",
        description: "Something went wrong. Please try again.",
        variant: "destructive",
      });
      setCurrentStep("style");
    } finally {
      setIsProcessing(false);
    }
  };

  const handleDownload = () => {
    if (!processedImage) return;
    
    const link = document.createElement('a');
    link.href = processedImage;
    link.download = `mazelab-transform-${Date.now()}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    
    toast({
      title: "Downloaded!",
      description: "Your transformed image has been saved",
    });
  };

  const resetWorkflow = () => {
    setCurrentStep("capture");
    setCapturedImage(null);
    setSelectedStyle(null);
    setProcessedImage(null);
    setIsProcessing(false);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  return (
    <div className="min-h-screen bg-black text-white relative overflow-hidden">
      {/* Animated Background */}
      <div className="absolute inset-0 bg-gradient-to-br from-gray-900 via-black to-gray-900">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_50%,rgba(76,175,80,0.1),transparent_50%)]" />
      </div>

      {/* Header */}
      <div className="relative z-10 flex items-center justify-between p-6">
        <div className="flex items-center space-x-4">
          <img src={mazelabIcon} alt="MazeLab" className="w-12 h-12" />
          <img src={mazelabLogo} alt="MazeLab" className="h-8" />
        </div>
        
        <Button
          variant="ghost"
          size="sm"
          onClick={() => setShowConfig(!showConfig)}
          className="text-white hover:bg-white/10"
        >
          <Settings className="w-5 h-5" />
        </Button>
      </div>

      {/* Main Content */}
      <div className="relative z-10 px-6 pb-6">
        
        {/* Step 1: Capture */}
        {currentStep === "capture" && (
          <div className="space-y-8">
            <div className="text-center space-y-4">
              <h1 className="text-4xl font-bold bg-gradient-to-r from-green-400 to-emerald-300 bg-clip-text text-transparent">
                Transform Yourself
              </h1>
              <p className="text-xl text-gray-300">
                Take a photo or upload an image to begin
              </p>
            </div>

            {/* Camera Preview */}
            <Card className="bg-gray-900/50 border-gray-700 backdrop-blur-sm">
              <CardContent className="p-6">
                <div className="relative rounded-lg overflow-hidden bg-gray-800 aspect-[9/16] max-h-[600px] mx-auto">
                  {isActive ? (
                    <video
                      ref={videoRef}
                      autoPlay
                      playsInline
                      muted
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-gray-400">
                      <div className="text-center">
                        <Camera className="w-16 h-16 mx-auto mb-4" />
                        <p>Camera preview will appear here</p>
                      </div>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Action Buttons */}
            <div className="grid grid-cols-2 gap-4">
              <Button
                onClick={isActive ? handleCameraCapture : startCamera}
                size="lg"
                className="h-16 text-lg bg-gradient-to-r from-green-500 to-emerald-500 hover:from-green-600 hover:to-emerald-600"
              >
                <Camera className="w-6 h-6 mr-2" />
                {isActive ? "Capture" : "Start Camera"}
              </Button>
              
              <Button
                onClick={() => fileInputRef.current?.click()}
                variant="outline"
                size="lg"
                className="h-16 text-lg border-gray-600 hover:bg-gray-800"
              >
                <Upload className="w-6 h-6 mr-2" />
                Upload Photo
              </Button>
            </div>

            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleFileUpload}
              className="hidden"
            />
          </div>
        )}

        {/* Step 2: Style Selection */}
        {currentStep === "style" && (
          <div className="space-y-8">
            <div className="flex items-center justify-between">
              <Button
                variant="ghost"
                onClick={() => setCurrentStep("capture")}
                className="text-white hover:bg-white/10"
              >
                <ArrowLeft className="w-5 h-5 mr-2" />
                Back
              </Button>
              <h2 className="text-2xl font-bold">Choose Your Style</h2>
              <div className="w-20" />
            </div>

            {/* Preview Image */}
            {capturedImage && (
              <Card className="bg-gray-900/50 border-gray-700 backdrop-blur-sm">
                <CardContent className="p-4">
                  <img
                    src={capturedImage}
                    alt="Captured"
                    className="w-32 h-40 object-cover rounded-lg mx-auto"
                  />
                </CardContent>
              </Card>
            )}

            {/* Style Grid */}
            <div className="grid grid-cols-2 gap-4">
              {STYLE_PRESETS.map((style) => (
                <Button
                  key={style.id}
                  onClick={() => handleStyleSelect(style.id)}
                  className={`h-32 p-6 bg-gradient-to-br ${style.gradient} hover:scale-105 transition-transform duration-200 relative overflow-hidden`}
                >
                  <div className="text-center space-y-2">
                    <div className="text-3xl">{style.icon}</div>
                    <div className="font-semibold text-lg">{style.name}</div>
                  </div>
                  <div className="absolute inset-0 bg-white/10 opacity-0 hover:opacity-100 transition-opacity" />
                </Button>
              ))}
            </div>
          </div>
        )}

        {/* Step 3: Processing */}
        {currentStep === "processing" && (
          <div className="space-y-8 text-center">
            <div className="space-y-4">
              <div className="relative w-32 h-32 mx-auto">
                <div className="absolute inset-0 rounded-full bg-gradient-to-r from-green-400 to-emerald-300 animate-spin">
                  <div className="absolute inset-2 rounded-full bg-black flex items-center justify-center">
                    <Zap className="w-12 h-12 text-green-400" />
                  </div>
                </div>
              </div>
              
              <h2 className="text-3xl font-bold bg-gradient-to-r from-green-400 to-emerald-300 bg-clip-text text-transparent">
                Creating Magic...
              </h2>
              <p className="text-xl text-gray-300">
                AI is transforming your image
              </p>
              
              <div className="flex items-center justify-center space-x-2">
                <div className="flex space-x-1">
                  {[0, 1, 2].map((i) => (
                    <div
                      key={i}
                      className="w-2 h-2 bg-green-400 rounded-full animate-pulse"
                      style={{ animationDelay: `${i * 200}ms` }}
                    />
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Step 4: Result */}
        {currentStep === "result" && processedImage && (
          <div className="space-y-8">
            <div className="text-center space-y-4">
              <h2 className="text-3xl font-bold bg-gradient-to-r from-green-400 to-emerald-300 bg-clip-text text-transparent">
                Amazing Result!
              </h2>
              <p className="text-xl text-gray-300">
                Your transformation is complete
              </p>
            </div>

            {/* Result Display */}
            <Card className="bg-gray-900/50 border-gray-700 backdrop-blur-sm">
              <CardContent className="p-6">
                <div className="relative">
                  <img
                    src={processedImage}
                    alt="Transformed"
                    className="w-full max-h-[600px] object-contain rounded-lg mx-auto"
                  />
                  <div className="absolute top-4 right-4">
                    <Badge className="bg-green-500 text-white">
                      <Sparkles className="w-4 h-4 mr-1" />
                      Transformed
                    </Badge>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Action Buttons */}
            <div className="grid grid-cols-2 gap-4">
              <Button
                onClick={handleDownload}
                size="lg"
                className="h-16 text-lg bg-gradient-to-r from-green-500 to-emerald-500 hover:from-green-600 hover:to-emerald-600"
              >
                <Download className="w-6 h-6 mr-2" />
                Download
              </Button>
              
              <Button
                onClick={resetWorkflow}
                variant="outline"
                size="lg"
                className="h-16 text-lg border-gray-600 hover:bg-gray-800"
              >
                Try Again
              </Button>
            </div>
          </div>
        )}
      </div>

      {/* Hidden Canvas for Photo Capture */}
      <canvas ref={canvasRef} className="hidden" />

      {/* Config Panel Placeholder */}
      {showConfig && (
        <div className="absolute inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center">
          <Card className="w-96 bg-gray-900 border-gray-700">
            <CardContent className="p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-xl font-bold">Configuration</h3>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setShowConfig(false)}
                >
                  ×
                </Button>
              </div>
              <p className="text-gray-400">Configuration options will be implemented here</p>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}