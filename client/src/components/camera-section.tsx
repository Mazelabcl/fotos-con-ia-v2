import { useRef, useEffect, useState } from "react";
import { Camera, Video, VideoOff, Upload, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useCamera } from "@/hooks/use-camera";
import { useToast } from "@/hooks/use-toast";

interface CameraSectionProps {
  onImageCaptured: (imageData: string) => void;
  capturedImage: string | null;
}

export default function CameraSection({ onImageCaptured, capturedImage }: CameraSectionProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [uploadedFile, setUploadedFile] = useState<File | null>(null);
  const [activeTab, setActiveTab] = useState("camera");
  const { toast } = useToast();
  
  const {
    stream,
    isActive,
    startCamera,
    stopCamera,
    capturePhoto,
    error
  } = useCamera(videoRef);

  // Auto-start camera when component mounts
  useEffect(() => {
    startCamera();
    
    // Cleanup on unmount
    return () => {
      stopCamera();
    };
  }, []);

  useEffect(() => {
    if (error) {
      toast({
        title: "Camera Error",
        description: error,
        variant: "destructive",
      });
    }
  }, [error, toast]);

  const handleCapture = () => {
    const imageData = capturePhoto(canvasRef);
    if (imageData) {
      onImageCaptured(imageData);
      toast({
        title: "Photo Captured",
        description: "Your photo is ready for AI transformation",
      });
    }
  };

  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    // Validate file type
    if (!file.type.startsWith('image/')) {
      toast({
        title: "Invalid File",
        description: "Please select an image file (JPG, PNG, GIF, or WebP)",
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

    setUploadedFile(file);

    // Convert to data URL
    const reader = new FileReader();
    reader.onload = (e) => {
      const dataUrl = e.target?.result as string;
      onImageCaptured(dataUrl);
      toast({
        title: "Photo Uploaded",
        description: "Your photo is ready for AI transformation",
      });
    };
    reader.readAsDataURL(file);
  };

  const handleUploadClick = () => {
    fileInputRef.current?.click();
  };

  const clearUploadedFile = () => {
    setUploadedFile(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  return (
    <Card className="overflow-hidden border-0 bg-gradient-to-br from-slate-900/60 to-slate-800/60 backdrop-blur-xl shadow-2xl">
      <CardHeader className="border-b border-white/10 bg-gradient-to-r from-blue-900/20 to-purple-900/20">
        <CardTitle className="flex items-center text-white">
          <div className="relative mr-3">
            <div className="absolute inset-0 bg-blue-500/30 rounded-lg blur-sm"></div>
            <Camera className="relative text-blue-300" size={24} />
          </div>
          <span className="font-bold tracking-wide">Neural Interface</span>
        </CardTitle>
        <p className="text-blue-200/80 text-sm font-medium">Advanced biometric capture and data input system</p>
      </CardHeader>
      
      <CardContent className="p-0 bg-gradient-to-b from-slate-900/40 to-slate-800/40">
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="grid w-full grid-cols-2 m-6 mb-0 bg-slate-800/50 border border-white/10 rounded-xl backdrop-blur-sm">
            <TabsTrigger value="camera" className="flex items-center gap-2 data-[state=active]:bg-blue-500/30 data-[state=active]:text-blue-100 text-slate-300 font-semibold transition-all duration-300">
              <Camera size={16} />
              Camera
            </TabsTrigger>
            <TabsTrigger value="upload" className="flex items-center gap-2 data-[state=active]:bg-purple-500/30 data-[state=active]:text-purple-100 text-slate-300 font-semibold transition-all duration-300">
              <Upload size={16} />
              Data Input
            </TabsTrigger>
          </TabsList>
          
          <TabsContent value="camera" className="mt-0">
            <div className="relative bg-gradient-to-br from-slate-900 to-slate-800 aspect-video m-6 rounded-2xl overflow-hidden border border-blue-500/20 shadow-2xl">
              <video
                ref={videoRef}
                className="w-full h-full object-cover rounded-2xl"
                autoPlay
                playsInline
                muted
              />
              
              {/* Futuristic camera overlay */}
              <div className="absolute inset-0">
                {/* Corner brackets */}
                <div className="absolute top-4 left-4 w-8 h-8 border-t-2 border-l-2 border-blue-400/80"></div>
                <div className="absolute top-4 right-4 w-8 h-8 border-t-2 border-r-2 border-blue-400/80"></div>
                <div className="absolute bottom-4 left-4 w-8 h-8 border-b-2 border-l-2 border-blue-400/80"></div>
                <div className="absolute bottom-4 right-4 w-8 h-8 border-b-2 border-r-2 border-blue-400/80"></div>
                
                {/* Scanning line effect */}
                {isActive && (
                  <div className="absolute inset-0 overflow-hidden">
                    <div className="absolute w-full h-0.5 bg-gradient-to-r from-transparent via-blue-400 to-transparent animate-pulse opacity-60" 
                         style={{ top: '50%', animation: 'scanning 3s linear infinite' }}></div>
                  </div>
                )}
              </div>
              
              {/* Camera controls */}
              <div className="absolute bottom-6 left-1/2 transform -translate-x-1/2 flex items-center space-x-6">
                {!isActive ? (
                  <Button
                    onClick={startCamera}
                    className="relative bg-gradient-to-r from-blue-600 to-blue-500 text-white p-4 rounded-full shadow-2xl hover:from-blue-500 hover:to-blue-400 transition-all duration-300 border border-blue-400/30"
                    size="icon"
                  >
                    <div className="absolute inset-0 bg-blue-400/20 rounded-full blur animate-pulse"></div>
                    <Video className="relative" size={24} />
                  </Button>
                ) : (
                  <>
                    <Button
                      onClick={handleCapture}
                      className="relative bg-gradient-to-r from-white to-gray-100 text-blue-600 p-5 rounded-full shadow-2xl hover:from-gray-100 hover:to-white transition-all duration-300 border-2 border-blue-400/50"
                      size="icon"
                      disabled={!isActive}
                    >
                      <div className="absolute inset-0 bg-blue-400/20 rounded-full blur-lg animate-pulse"></div>
                      <Camera className="relative" size={28} />
                    </Button>
                    <Button
                      onClick={stopCamera}
                      className="relative bg-gradient-to-r from-red-600 to-red-500 text-white p-3 rounded-full shadow-2xl hover:from-red-500 hover:to-red-400 transition-all duration-300 border border-red-400/30"
                      size="icon"
                    >
                      <div className="absolute inset-0 bg-red-400/20 rounded-full blur animate-pulse"></div>
                      <VideoOff className="relative" size={20} />
                    </Button>
                  </>
                )}
              </div>
              
              {/* Live indicator */}
              {isActive && (
                <div className="absolute top-6 left-6 flex items-center space-x-3 bg-red-500/20 backdrop-blur-sm rounded-full px-4 py-2 border border-red-400/30">
                  <div className="w-3 h-3 bg-red-400 rounded-full animate-pulse shadow-lg shadow-red-400/50"></div>
                  <span className="text-red-100 text-sm font-bold tracking-wide">LIVE FEED</span>
                </div>
              )}
              
              {/* Error state */}
              {error && (
                <div className="absolute inset-0 bg-red-900/50 backdrop-blur-sm flex items-center justify-center rounded-2xl">
                  <div className="text-center text-white">
                    <VideoOff className="mx-auto mb-4 text-red-400" size={48} />
                    <p className="font-semibold text-lg mb-2">Camera Access Error</p>
                    <p className="text-red-200 text-sm">{error}</p>
                  </div>
                </div>
              )}
            </div>
          </TabsContent>
          
          <TabsContent value="upload" className="mt-0">
            <div className="relative bg-gradient-to-br from-slate-900/50 to-purple-900/50 aspect-video m-6 rounded-2xl overflow-hidden border border-purple-500/20 shadow-2xl flex items-center justify-center backdrop-blur-sm">
              {uploadedFile ? (
                <div className="relative w-full h-full">
                  <img 
                    src={capturedImage || ''} 
                    alt="Uploaded file" 
                    className="w-full h-full object-cover rounded-2xl"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-purple-900/30 to-transparent rounded-2xl"></div>
                  <Button
                    onClick={clearUploadedFile}
                    className="absolute top-4 right-4 bg-red-500/80 backdrop-blur-sm text-white p-3 rounded-full shadow-2xl hover:bg-red-600/90 transition-all duration-300 border border-red-400/30"
                    size="icon"
                  >
                    <X size={18} />
                  </Button>
                  <div className="absolute bottom-4 left-4 bg-purple-500/20 backdrop-blur-sm rounded-full px-4 py-2 border border-purple-400/30">
                    <span className="text-purple-100 text-sm font-bold tracking-wide">DATA UPLOADED</span>
                  </div>
                </div>
              ) : (
                <div className="text-center p-8">
                  <div className="relative mb-6">
                    <div className="absolute inset-0 bg-purple-500/20 rounded-full blur-2xl animate-pulse"></div>
                    <Upload className="relative mx-auto text-purple-300" size={64} />
                  </div>
                  <p className="text-white font-bold text-xl mb-2 tracking-wide">Neural Data Input</p>
                  <p className="text-purple-200/80 text-sm mb-6 leading-relaxed">Upload biometric image data<br/>Supported formats: JPG, PNG, GIF, WebP (max 10MB)</p>
                  <Button
                    onClick={handleUploadClick}
                    className="relative bg-gradient-to-r from-purple-600 to-purple-500 text-white px-8 py-3 rounded-full hover:from-purple-500 hover:to-purple-400 transition-all duration-300 font-semibold tracking-wide shadow-2xl border border-purple-400/30"
                  >
                    <div className="absolute inset-0 bg-purple-400/20 rounded-full blur animate-pulse"></div>
                    <Upload className="relative mr-3" size={18} />
                    <span className="relative">Initialize Upload</span>
                  </Button>
                </div>
              )}
              
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleFileUpload}
                className="hidden"
              />
            </div>
          </TabsContent>
        </Tabs>
        
        {/* Hidden canvas for capture */}
        <canvas ref={canvasRef} className="hidden" />
      </CardContent>
    </Card>
  );
}
