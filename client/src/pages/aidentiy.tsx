import { useState, useRef } from "react";
import { Camera, Upload, Settings, Download, Share2, Smartphone, RotateCcw, RefreshCw, Zap } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useCamera } from "@/hooks/use-camera";
import { useToast } from "@/hooks/use-toast";
import { useAidentiyConfig } from "@/hooks/use-aidentiy-config";
import AidentiyConfigurationPanel from "@/components/aidentiy-configuration-panel";
import { useMobileUploads } from "@/hooks/use-mobile-uploads";
import MobileUploadsPanel from "@/components/mobile-uploads-panel";
import { AidentiyShareModal } from "@/components/aidentiy-share-modal";
import { processImage } from "@/lib/api";

type AidentiyStep = "menu" | "capture-method" | "camera" | "upload" | "mobile" | "preview" | "processing" | "result";

const DEFAULT_TEXTS = {
  heroTitle: "Transformación AI",
  heroSubtitle: "Crea imágenes profesionales con IA",
  startButton: "Comenzar",
  methodSelectionTitle: "Elige cómo capturar",
  cameraOptionTitle: "Cámara",
  uploadOptionTitle: "Subir Foto",
  mobileOptionTitle: "Fotos Móvil",
  backButton: "Atrás",
  processingTitle: "Creando Magia...",
  processingSubtitle: "La IA está transformando tu imagen"
};

export default function AidentiyVersion() {
  const { config, getBackgroundStyle } = useAidentiyConfig();
  const [currentStep, setCurrentStep] = useState<AidentiyStep>("menu");
  const [showConfig, setShowConfig] = useState(false);
  const [capturedImage, setCapturedImage] = useState<string | null>(null);
  const [processedImages, setProcessedImages] = useState<string[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [processingProgress, setProcessingProgress] = useState<{ [key: number]: boolean }>({});
  const [selectedMobileUploadId, setSelectedMobileUploadId] = useState<string>('');
  const [showShareModal, setShowShareModal] = useState(false);
  const [selectedShareImage, setSelectedShareImage] = useState<string | null>(null);
  
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();
  const { uploads } = useMobileUploads();
  const { stream, isActive, startCamera, stopCamera, capturePhoto, switchCamera, facingMode } = useCamera(videoRef);

  const texts = { ...DEFAULT_TEXTS, ...(config?.customTexts || {}) };
  const buttonColor = config?.buttonColor || "#3b82f6";
  const buttonTextColor = config?.buttonTextColor || "#ffffff";
  const heroTitleColor = config?.customColors?.heroTitleColor || "#ffffff";
  const heroSubtitleColor = config?.customColors?.heroSubtitleColor || "#ffffff";

  const handleCameraStart = async () => {
    try {
      await startCamera();
    } catch (error) {
      toast({
        title: "Error de Cámara",
        description: "No se pudo acceder a la cámara",
        variant: "destructive",
      });
    }
  };

  const handleCameraCapture = () => {
    const photo = capturePhoto(canvasRef);
    if (photo) {
      setCapturedImage(photo);
      stopCamera();
      setCurrentStep("preview");
    }
  };

  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      toast({
        title: "Archivo Inválido",
        description: "Por favor selecciona una imagen",
        variant: "destructive",
      });
      return;
    }

    const reader = new FileReader();
    reader.onload = (e) => {
      const result = e.target?.result as string;
      setCapturedImage(result);
      setCurrentStep("preview");
    };
    reader.readAsDataURL(file);
  };

  const handleMobileImageSelect = (imageData: string) => {
    setCapturedImage(imageData);
    const upload = uploads.find(u => u.imageData === imageData);
    setSelectedMobileUploadId(upload?.id || '');
    setCurrentStep("preview");
  };

  const handleAutoProcess = async (imageData: string) => {
    if (!config) return;
    
    setCurrentStep("processing");
    setIsProcessing(true);
    setProcessingProgress({});

    try {
      const prompts = (config.prompts as string[]) || [];
      
      // Process all images IN PARALLEL for faster results
      const processPromises = prompts.map(async (prompt, index) => {
        try {
          console.log(`🎨 Processing image ${index + 1}/${prompts.length}...`);
          const result = await processImage({
            prompt,
            input_image: imageData,
            model: config.selectedModel,
            aspect_ratio: config.aspectRatio,
            safety_tolerance: config.safetyTolerance,
            output_format: "jpg",
          });

          setProcessingProgress(prev => ({ ...prev, [index]: true }));
          console.log(`✅ Image ${index + 1} completed successfully`);
          return result.processedImageUrl;
        } catch (error) {
          console.error(`❌ Error processing image ${index + 1}:`, error);
          setProcessingProgress(prev => ({ ...prev, [index]: false }));
          return null; // Return null instead of throwing to allow other images to complete
        }
      });

      // Use Promise.allSettled to wait for all, even if some fail
      const results = await Promise.allSettled(processPromises);
      
      // Extract successful results only
      const successfulImages = results
        .map((result, index) => {
          if (result.status === 'fulfilled' && result.value) {
            return result.value;
          } else {
            console.error(`Image ${index + 1} failed:`, result.status === 'rejected' ? result.reason : 'returned null');
            return null;
          }
        })
        .filter((url): url is string => url !== null);
      
      if (successfulImages.length === 0) {
        // All images failed
        toast({
          title: "Error de Procesamiento",
          description: "No se pudo procesar ninguna imagen. Por favor intenta de nuevo.",
          variant: "destructive",
        });
        setCurrentStep("menu");
      } else if (successfulImages.length < prompts.length) {
        // Some images succeeded
        console.log(`⚠️ ${successfulImages.length}/${prompts.length} images processed successfully`);
        toast({
          title: "Procesamiento Parcial",
          description: `Se procesaron ${successfulImages.length} de ${prompts.length} imágenes correctamente.`,
        });
        setProcessedImages(successfulImages);
        setCurrentStep("result");
      } else {
        // All images succeeded
        console.log(`✅ All ${successfulImages.length} images processed successfully`);
        setProcessedImages(successfulImages);
        setCurrentStep("result");
      }
    } catch (error) {
      console.error("Processing error:", error);
      toast({
        title: "Error de Procesamiento",
        description: "Hubo un problema al procesar la imagen",
        variant: "destructive",
      });
      setCurrentStep("menu");
    } finally {
      setIsProcessing(false);
    }
  };

  const resetWorkflow = () => {
    setCurrentStep("menu");
    setCapturedImage(null);
    setProcessedImages([]);
    setIsProcessing(false);
    setProcessingProgress({});
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
    stopCamera();
  };

  const handleDownload = async (imageUrl: string) => {
    console.log('🔽 DOWNLOAD INICIADO:', imageUrl);
    try {
      console.log('📡 Descargando imagen desde servidor...');
      const response = await fetch(imageUrl);
      if (!response.ok) {
        throw new Error(`HTTP error ${response.status}`);
      }
      
      console.log('📦 Convirtiendo a blob...');
      const blob = await response.blob();
      console.log('✅ Blob creado, tamaño:', blob.size);
      
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `aidentiy-${Date.now()}.jpg`;
      
      console.log('🔗 Agregando link al DOM...');
      document.body.appendChild(link);
      link.click();
      console.log('🖱️ Click ejecutado');
      
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      console.log('✅ DESCARGA COMPLETADA Y LIMPIADA');
      
      toast({
        title: "¡Descargado!",
        description: "La imagen se ha guardado correctamente",
      });
    } catch (error) {
      console.error('❌ ERROR EN DESCARGA:', error);
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "No se pudo descargar la imagen",
        variant: "destructive",
      });
    }
  };

  const handleShare = (imageUrl: string) => {
    setSelectedShareImage(imageUrl);
    setShowShareModal(true);
  };

  return (
    <div className="min-h-screen bg-black text-white relative overflow-hidden">
      {/* Background */}
      <div className="absolute inset-0" style={getBackgroundStyle()} />

      {/* Header - Settings in upper left */}
      <div className="relative z-10 flex items-start justify-start p-6">
        <Button
          variant="ghost"
          size="lg"
          onClick={() => setShowConfig(!showConfig)}
          className="text-white hover:bg-white/10 w-16 h-16"
          data-testid="button-config"
        >
          <Settings className="w-8 h-8" />
        </Button>
      </div>

      {/* Configuration Dialog */}
      <Dialog open={showConfig} onOpenChange={setShowConfig}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Configuración</DialogTitle>
          </DialogHeader>
          <AidentiyConfigurationPanel
            capturedImage={null}
            onProcessingStart={() => {}}
            onProcessingComplete={() => {}}
            onProcessingError={() => {}}
            onProcessingProgress={() => {}}
          />
        </DialogContent>
      </Dialog>

      {/* Share Modal */}
      {selectedShareImage && (
        <AidentiyShareModal
          isOpen={showShareModal}
          onClose={() => setShowShareModal(false)}
          aiImageUrl={selectedShareImage}
        />
      )}

      {/* Main Content */}
      <div className="relative z-10 px-6 pb-6">
        
        {/* Step 1: Home Menu */}
        {currentStep === "menu" && (
          <div className="flex flex-col items-center justify-center min-h-[calc(100vh-8rem)]">
            <div className="text-center space-y-8 max-w-2xl">
              <div className="space-y-4">
                <h1 className="text-5xl md:text-6xl font-bold" style={{ color: heroTitleColor }}>
                  {texts.heroTitle}
                </h1>
                <p className="text-2xl" style={{ color: heroSubtitleColor }}>
                  {texts.heroSubtitle}
                </p>
              </div>

              <Button
                onClick={() => setCurrentStep("capture-method")}
                size="lg"
                style={{ backgroundColor: buttonColor, color: buttonTextColor }}
                className="h-20 text-2xl px-16 transition-all duration-300 transform hover:scale-105"
                data-testid="button-start"
              >
                {texts.startButton}
              </Button>
            </div>
          </div>
        )}

        {/* Step 2: Capture Method Selection */}
        {currentStep === "capture-method" && (
          <div className="flex flex-col items-center justify-center min-h-[calc(100vh-8rem)]">
            <div className="max-w-xl w-full space-y-8">
              <h2 className="text-3xl font-bold text-center mb-12">{texts.methodSelectionTitle}</h2>

              <div className="grid grid-cols-3 gap-6">
                <button
                  onClick={() => setCurrentStep("camera")}
                  style={{ backgroundColor: `${buttonColor}20`, borderColor: buttonColor }}
                  className="aspect-square rounded-2xl border-2 flex flex-col items-center justify-center gap-4 transition-all duration-200 hover:scale-105"
                  data-testid="button-camera"
                >
                  <Camera style={{ color: buttonColor }} className="w-12 h-12" />
                  <span className="text-lg font-medium">{texts.cameraOptionTitle}</span>
                </button>
                
                <button
                  onClick={() => setCurrentStep("upload")}
                  style={{ backgroundColor: `${buttonColor}20`, borderColor: buttonColor }}
                  className="aspect-square rounded-2xl border-2 flex flex-col items-center justify-center gap-4 transition-all duration-200 hover:scale-105"
                  data-testid="button-upload"
                >
                  <Upload style={{ color: buttonColor }} className="w-12 h-12" />
                  <span className="text-lg font-medium">{texts.uploadOptionTitle}</span>
                </button>

                <button
                  onClick={() => setCurrentStep("mobile")}
                  style={{ backgroundColor: `${buttonColor}20`, borderColor: buttonColor }}
                  className="aspect-square rounded-2xl border-2 flex flex-col items-center justify-center gap-4 transition-all duration-200 hover:scale-105"
                  data-testid="button-mobile"
                >
                  <Smartphone style={{ color: buttonColor }} className="w-12 h-12" />
                  <span className="text-lg font-medium">{texts.mobileOptionTitle}</span>
                </button>
              </div>

              <div className="flex justify-center mt-8">
                <Button
                  variant="ghost"
                  onClick={() => setCurrentStep("menu")}
                  className="text-white hover:bg-white/10"
                  size="lg"
                  data-testid="button-back-menu"
                >
                  {texts.backButton}
                </Button>
              </div>
            </div>
          </div>
        )}

        {/* Step 3: Camera */}
        {currentStep === "camera" && (
          <div className="space-y-8 max-w-4xl mx-auto mt-8">
            <div className="flex items-center justify-between">
              <Button
                variant="ghost"
                onClick={() => {
                  stopCamera();
                  setCurrentStep("capture-method");
                }}
                className="text-white hover:bg-white/10"
                size="lg"
                data-testid="button-back-capture"
              >
                {texts.backButton}
              </Button>
            </div>

            <Card className="bg-gray-900/50 border-gray-700 backdrop-blur-sm">
              <div className="p-6">
                <div className="relative rounded-lg overflow-hidden bg-gray-800 aspect-[9/16] max-h-[600px] mx-auto">
                  <video
                    ref={videoRef}
                    autoPlay
                    playsInline
                    muted
                    className={`w-full h-full object-cover ${isActive ? '' : 'hidden'}`}
                  />
                  {!isActive && (
                    <div className="absolute inset-0 flex items-center justify-center text-gray-400">
                      <div className="text-center">
                        <Camera className="w-16 h-16 mx-auto mb-4" />
                        <p className="text-xl">Vista previa de la cámara</p>
                      </div>
                    </div>
                  )}
                  {/* Camera switch button - only show when camera is active */}
                  {isActive && (
                    <button
                      onClick={switchCamera}
                      style={{ backgroundColor: `${buttonColor}20`, borderColor: buttonColor }}
                      className="absolute top-4 right-4 p-4 rounded-full border-2 backdrop-blur-sm transition-all duration-200 hover:scale-110 shadow-lg"
                      data-testid="button-switch-camera"
                      title={facingMode === 'user' ? 'Cambiar a cámara trasera' : 'Cambiar a cámara frontal'}
                    >
                      <RefreshCw style={{ color: buttonColor }} className="w-6 h-6" />
                    </button>
                  )}
                  <canvas ref={canvasRef} className="hidden" />
                </div>
              </div>
            </Card>

            <Button
              onClick={isActive ? handleCameraCapture : handleCameraStart}
              size="lg"
              style={{ backgroundColor: buttonColor, color: buttonTextColor }}
              className="w-full h-20 text-2xl"
              data-testid="button-capture"
            >
              <Camera className="w-8 h-8 mr-4" />
              {isActive ? "Capturar Foto" : "Iniciar Cámara"}
            </Button>
          </div>
        )}

        {/* Step 3.5: Upload */}
        {currentStep === "upload" && (
          <div className="space-y-8 max-w-4xl mx-auto mt-8">
            <div className="flex items-center justify-between">
              <Button
                variant="ghost"
                onClick={() => setCurrentStep("capture-method")}
                className="text-white hover:bg-white/10"
                size="lg"
                data-testid="button-back-capture"
              >
                {texts.backButton}
              </Button>
            </div>

            <Card className="bg-gray-900/50 border-gray-700 backdrop-blur-sm">
              <div className="p-12">
                <div 
                  onClick={() => fileInputRef.current?.click()}
                  style={{ borderColor: buttonColor }}
                  className="relative rounded-lg overflow-hidden bg-gray-800 border-4 border-dashed hover:border-opacity-100 transition-colors cursor-pointer aspect-[9/16] max-w-md max-h-[500px] mx-auto flex items-center justify-center"
                >
                  <div className="text-center space-y-4">
                    <Upload style={{ color: buttonColor }} className="w-16 h-16 mx-auto" />
                    <div className="space-y-1">
                      <p className="text-xl font-semibold">Selecciona una imagen</p>
                      <p className="text-sm text-gray-400">Toca aquí para elegir una foto</p>
                    </div>
                  </div>
                </div>
              </div>
            </Card>

            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleFileUpload}
              className="hidden"
            />
          </div>
        )}

        {/* Step 4: Mobile Uploads */}
        {currentStep === "mobile" && (
          <div className="space-y-8 max-w-4xl mx-auto mt-8">
            <div className="flex items-center justify-between">
              <Button
                variant="ghost"
                onClick={() => setCurrentStep("capture-method")}
                className="text-white hover:bg-white/10"
                size="lg"
                data-testid="button-back-capture"
              >
                {texts.backButton}
              </Button>
            </div>

            <Card className="bg-gray-900/50 border-gray-700 backdrop-blur-sm">
              <div className="p-6">
                <MobileUploadsPanel 
                  onSelectImage={handleMobileImageSelect}
                  selectedImageId={selectedMobileUploadId}
                />
              </div>
            </Card>
          </div>
        )}

        {/* Step 5: Preview & Confirm */}
        {currentStep === "preview" && capturedImage && (
          <div className="space-y-8 max-w-4xl mx-auto mt-8">
            <h2 className="text-3xl font-bold text-center">Vista Previa</h2>
            
            <Card className="bg-gray-900/50 border-gray-700 backdrop-blur-sm">
              <div className="p-6">
                <div className="relative rounded-lg overflow-hidden bg-gray-800 max-h-[600px] flex items-center justify-center">
                  <img 
                    src={capturedImage} 
                    alt="Preview" 
                    className="max-w-full max-h-[600px] object-contain"
                  />
                </div>
              </div>
            </Card>

            <div className="grid grid-cols-2 gap-4">
              <Button
                onClick={() => {
                  setCapturedImage(null);
                  setCurrentStep("capture-method");
                }}
                size="lg"
                variant="outline"
                className="h-16 text-xl border-2"
                style={{ borderColor: buttonColor, color: buttonColor }}
                data-testid="button-retake"
              >
                <RotateCcw className="w-6 h-6 mr-3" />
                Retomar Foto
              </Button>
              <Button
                onClick={() => {
                  if (capturedImage) {
                    handleAutoProcess(capturedImage);
                  }
                }}
                size="lg"
                style={{ backgroundColor: buttonColor, color: buttonTextColor }}
                className="h-16 text-xl"
                data-testid="button-process"
              >
                <Zap className="w-6 h-6 mr-3" />
                Procesar Imagen
              </Button>
            </div>
          </div>
        )}

        {/* Processing Animation */}
        {currentStep === "processing" && (
          <div className="space-y-8 text-center min-h-[calc(100vh-8rem)] flex flex-col items-center justify-center">
            <div className="space-y-6">
              <div className="relative w-32 h-32 mx-auto">
                <div style={{ background: `linear-gradient(to right, ${buttonColor}, ${buttonColor}dd)` }} className="absolute inset-0 rounded-full animate-spin">
                  <div className="absolute inset-2 rounded-full bg-black" />
                </div>
              </div>
              
              <h2 className="text-4xl font-bold">
                {texts.processingTitle}
              </h2>
              <p className="text-2xl text-gray-300">
                {texts.processingSubtitle}
              </p>
              
              <div className="flex items-center justify-center space-x-2">
                <div className="flex space-x-1">
                  {[0, 1, 2].map((i) => (
                    <div
                      key={i}
                      className="w-3 h-3 rounded-full animate-pulse"
                      style={{ animationDelay: `${i * 200}ms`, backgroundColor: buttonColor }}
                    />
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Step 6: Results */}
        {currentStep === "result" && processedImages.length > 0 && (
          <div className="min-h-[calc(100vh-8rem)] flex flex-col items-center justify-center py-8">
            <div className="w-full max-w-7xl space-y-8">
              <div className="flex items-center justify-center px-4">
                <Button
                  onClick={resetWorkflow}
                  size="lg"
                  style={{ backgroundColor: buttonColor, color: buttonTextColor }}
                  className="h-16 text-xl px-12"
                  data-testid="button-restart"
                >
                  <RotateCcw className="w-6 h-6 mr-3" />
                  Volver al Inicio
                </Button>
              </div>

              <div className={`grid gap-6 px-6 ${processedImages.length === 1 ? 'grid-cols-1 max-w-2xl mx-auto' : 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3'}`}>
              {processedImages.map((imageUrl, index) => (
                <div key={index} className="relative group">
                  <div className="relative rounded-xl overflow-hidden bg-gray-900/50 backdrop-blur-sm border border-gray-700 p-4">
                    <img 
                      src={imageUrl} 
                      alt={`Result ${index + 1}`}
                      className="w-full h-auto max-h-[80vh] object-contain mx-auto"
                    />
                    
                    <div className="absolute bottom-0 left-0 right-0 p-4 bg-gradient-to-t from-black/80 to-transparent opacity-0 group-hover:opacity-100 transition-opacity">
                      <div className="flex gap-2 justify-center">
                        <Button
                          onClick={() => handleDownload(imageUrl)}
                          size="sm"
                          style={{ backgroundColor: buttonColor, color: buttonTextColor }}
                          className="flex-1"
                          data-testid={`button-download-${index}`}
                        >
                          <Download className="w-4 h-4 mr-2" />
                          Descargar
                        </Button>
                        <Button
                          onClick={() => handleShare(imageUrl)}
                          size="sm"
                          style={{ backgroundColor: buttonColor, color: buttonTextColor }}
                          className="flex-1"
                          data-testid={`button-share-${index}`}
                        >
                          <Share2 className="w-4 h-4 mr-2" />
                          Compartir
                        </Button>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
