import { useState, useEffect } from "react";
import { Link, useLocation } from "wouter";
import { Camera, Upload, Smartphone, ArrowLeft, Layers, Zap, User, Heart } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import CameraSection from "@/components/camera-section";
import BravectoResultsSection from "@/components/bravecto-results-section";
import GallerySection from "@/components/gallery-section";
import MobileUploadsPanel from "@/components/mobile-uploads-panel";
import { useMobileUploads } from "@/hooks/use-mobile-uploads";
import { useBravectoBackground } from "@/hooks/use-bravecto-background";

// File upload component
function FileUploadSection({ onImageSelected, uploadColor }: { onImageSelected: (image: string) => void; uploadColor: string }) {
  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = () => {
        onImageSelected(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const hexToRgba = (hex: string, alpha: number) => {
    const r = parseInt(hex.slice(1, 3), 16);
    const g = parseInt(hex.slice(3, 5), 16);
    const b = parseInt(hex.slice(5, 7), 16);
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
  };

  const buttonStyle = {
    backgroundColor: uploadColor,
    color: 'white'
  };

  const buttonHoverStyle = {
    backgroundColor: hexToRgba(uploadColor, 0.8)
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Upload size={20} />
          Subir Archivo
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="border-2 border-dashed border-gray-300 rounded-lg p-8 text-center">
          <Upload className="mx-auto mb-4 text-gray-400" size={48} />
          <h3 className="text-lg font-medium text-gray-900 mb-2">Selecciona una imagen</h3>
          <p className="text-gray-600 mb-4">Arrastra y suelta o haz clic para seleccionar</p>
          <input
            type="file"
            accept="image/*"
            onChange={handleFileSelect}
            className="hidden"
            id="file-upload"
          />
          <Button 
            type="button" 
            className="text-white transition-colors"
            style={buttonStyle}
            onMouseEnter={(e) => Object.assign(e.currentTarget.style, buttonHoverStyle)}
            onMouseLeave={(e) => Object.assign(e.currentTarget.style, buttonStyle)}
            onClick={() => document.getElementById('file-upload')?.click()}
          >
            Seleccionar Archivo
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

export default function BravectoProcess() {
  const { getBackgroundStyle, customColors } = useBravectoBackground();
  const [location] = useLocation();
  const [capturedImage, setCapturedImage] = useState<string | null>(null);
  const [processedImages, setProcessedImages] = useState<string[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [processingProgress, setProcessingProgress] = useState<{ [key: number]: boolean }>({});
  const [processingError, setProcessingError] = useState<string | null>(null);
  const [hasPet, setHasPet] = useState<boolean>(false);
  // Get method from URL params
  const urlParams = new URLSearchParams(window.location.search);
  const method = urlParams.get('method') || 'camera';
  
  const [selectedMobileUploadId, setSelectedMobileUploadId] = useState<string>('');
  const { uploads } = useMobileUploads(method === 'mobile');

  // Auto-process when image is selected
  useEffect(() => {
    if (capturedImage && !isProcessing && processedImages.length === 0) {
      handleAutoProcess();
    }
  }, [capturedImage]);

  const handleAutoProcess = async () => {
    if (!capturedImage) return;

    setIsProcessing(true);
    setProcessingProgress({});

    try {
      // Load configuration from localStorage
      const savedConfig = localStorage.getItem('bravecto-config');
      let config = {
        soloPrompts: [
          "Transform the subject into a heroic action figure with detailed costume and dynamic pose. Maintain the subject's face and pose exactly as the original image.",
          "Create a superhero version of the subject with cape and powers, surrounded by dramatic effects. Maintain the subject's face and pose exactly as the original image.",
          "Transform the subject into a futuristic sci-fi character with advanced technology and cybernetic enhancements. Keep facial features and pose intact."
        ],
        petPrompts: [
          "Transform the subject and their pet into heroic action figures with matching costumes and poses. Maintain both appearances exactly as the original image.",
          "Create superhero versions of the subject and their pet with coordinated powers and outfits. Maintain both appearances exactly as the original image.",
          "Transform the subject and their pet into futuristic sci-fi characters with matching gear. Keep all features and poses intact."
        ],
        aspectRatio: "1:1",
        safetyTolerance: "1",
        selectedModel: "flux-kontext-pro",
        backgroundImages: [],
        includeBackgroundReplacement: false,
        // Advanced generation parameters
        guidanceScale: "1.2",
        numInferenceSteps: "30",
        seedValue: ""
      };

      if (savedConfig) {
        try {
          const parsedConfig = JSON.parse(savedConfig);
          config = { ...config, ...parsedConfig };
        } catch (error) {
          console.error('Error parsing saved config:', error);
        }
      }

      // Use appropriate prompts based on pet toggle
      const activePrompts = hasPet ? config.petPrompts : config.soloPrompts;
      const validPrompts = activePrompts.filter((p: string) => p.trim());
      
      if (validPrompts.length === 0) {
        throw new Error('No valid prompts configured');
      }

      console.log('Using configuration:', { prompts: validPrompts, model: config.selectedModel });

      const response = await fetch('/api/process-bravecto', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          prompts: validPrompts,
          input_image: capturedImage,
          aspect_ratio: config.aspectRatio,
          safety_tolerance: parseInt(config.safetyTolerance) || 1,
          model: config.selectedModel,
          background_images: config.includeBackgroundReplacement ? config.backgroundImages : undefined,
          guidance_scale: parseFloat(config.guidanceScale) || 1.2,
          num_inference_steps: parseInt(config.numInferenceSteps) || 30,
          ...(config.seedValue && { seed: parseInt(config.seedValue) })
        }),
      });

      if (!response.ok) throw new Error('Processing failed');

      const result = await response.json();
      setProcessedImages(result.processedImageUrls || []);
    } catch (error) {
      console.error('Processing error:', error);
      const errorMessage = error instanceof Error ? error.message : 'Error desconocido durante el procesamiento';
      setProcessingError(`Hubo un problema al procesar las imágenes: ${errorMessage}`);
    } finally {
      setIsProcessing(false);
      setProcessingProgress({});
    }
  };

  const getMethodTitle = () => {
    switch (method) {
      case 'camera': return 'Cámara Web';
      case 'upload': return 'Subir Archivo';
      case 'mobile': return 'Fotos desde Móviles';
      default: return 'Seleccionar Foto';
    }
  };

  const getMethodIcon = () => {
    switch (method) {
      case 'camera': return <Camera size={20} />;
      case 'upload': return <Upload size={20} />;
      case 'mobile': return <Smartphone size={20} />;
      default: return <Camera size={20} />;
    }
  };

  const renderInputSection = () => {
    if (method === 'camera') {
      return (
        <CameraSection
          capturedImage={capturedImage}
          onImageCaptured={setCapturedImage}
        />
      );
    } else if (method === 'upload') {
      return <FileUploadSection onImageSelected={setCapturedImage} uploadColor={customColors.uploadColor} />;
    } else if (method === 'mobile') {
      return (
        <MobileUploadsPanel
          onSelectImage={(imageData) => {
            setCapturedImage(imageData);
            const upload = uploads.find(u => u.imageData === imageData);
            setSelectedMobileUploadId(upload?.id || '');
          }}
          selectedImageId={selectedMobileUploadId}
        />
      );
    }
    return null;
  };

  return (
    <div className="min-h-screen" style={getBackgroundStyle()}>
      {/* Header */}
      <header className="bg-white shadow-sm border-b border-neutral-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center space-x-3">
              <Link href="/bravecto">
                <Button variant="ghost" size="sm" className="mr-4 hover:bg-neutral-100">
                  <ArrowLeft className="mr-2" size={16} />
                  Volver
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        
        {/* Current Step Indicator */}
        <div className="bg-white rounded-lg p-4 mb-8 border border-neutral-200 shadow-sm">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              {getMethodIcon()}
              <div>
                <h2 className="text-lg font-semibold text-secondary">{getMethodTitle()}</h2>
                <p className="text-neutral-500 text-sm">
                  {!capturedImage ? 'Selecciona tu foto para procesar' : 
                   isProcessing ? `Procesando con prompts ${hasPet ? 'con mascota' : 'solo persona'}...` : 
                   processedImages.length > 0 ? `Completado - Modo: ${hasPet ? 'Con Mascota' : 'Solo Persona'}` : `Foto seleccionada - Modo: ${hasPet ? 'Con Mascota' : 'Solo Persona'}`}
                </p>
              </div>
            </div>
            {isProcessing && (
              <div className="flex items-center gap-2" style={{ color: customColors.uploadColor }}>
                <Zap className="animate-pulse" size={20} />
                <span className="text-sm font-medium">Procesando transformación...</span>
              </div>
            )}
          </div>
        </div>

        {/* Pet Toggle Section - Only show if no image captured yet */}
        {!capturedImage && (() => {
          const hexToRgba = (hex: string, alpha: number) => {
            const r = parseInt(hex.slice(1, 3), 16);
            const g = parseInt(hex.slice(3, 5), 16);
            const b = parseInt(hex.slice(5, 7), 16);
            return `rgba(${r}, ${g}, ${b}, ${alpha})`;
          };

          const primaryColor = customColors.uploadColor;
          const secondaryColor = customColors.uploadColor;
          
          const containerStyle = {
            background: `linear-gradient(to bottom right, ${hexToRgba(primaryColor, 0.4)}, ${hexToRgba(secondaryColor, 0.4)})`,
            border: `1px solid ${hexToRgba(primaryColor, 0.2)}`,
            boxShadow: `0 25px 50px -12px ${hexToRgba(primaryColor, 0.1)}`
          };

          const getSoloButtonStyle = () => ({
            border: !hasPet ? `2px solid ${hexToRgba(primaryColor, 1)}` : '2px solid rgba(71, 85, 105, 0.5)',
            background: !hasPet ? hexToRgba(primaryColor, 0.2) : 'rgba(51, 65, 85, 0.3)',
            boxShadow: !hasPet ? `0 10px 15px -3px ${hexToRgba(primaryColor, 0.25)}` : 'none'
          });

          const getPetButtonStyle = () => ({
            border: hasPet ? `2px solid ${hexToRgba(secondaryColor, 1)}` : '2px solid rgba(71, 85, 105, 0.5)',
            background: hasPet ? hexToRgba(secondaryColor, 0.2) : 'rgba(51, 65, 85, 0.3)',
            boxShadow: hasPet ? `0 10px 15px -3px ${hexToRgba(secondaryColor, 0.25)}` : 'none'
          });

          const infoBoxStyle = {
            background: hexToRgba(primaryColor, 0.2),
            border: `1px solid ${hexToRgba(primaryColor, 0.3)}`
          };

          return (
            <div className="backdrop-blur-md rounded-xl p-6 mb-8" style={containerStyle}>
              <div className="text-center space-y-6">
                <div>
                  <h3 className="text-xl font-bold text-white mb-2 flex items-center justify-center gap-2">
                    ⚙️ Configuración de Transformación
                  </h3>
                  <p className="text-white/80 text-sm">
                    Selecciona el tipo de transformación
                  </p>
                </div>
                
                <div className="flex justify-center gap-6">
                  <button
                    onClick={() => setHasPet(false)}
                    className="relative flex flex-col items-center gap-3 p-6 rounded-xl transition-all duration-300"
                    style={getSoloButtonStyle()}
                  >
                    <div 
                      className="w-16 h-16 rounded-full flex items-center justify-center"
                      style={{ background: !hasPet ? hexToRgba(primaryColor, 0.3) : 'rgba(71, 85, 105, 0.3)' }}
                    >
                      <User size={32} style={{ color: !hasPet ? hexToRgba(primaryColor, 1) : 'rgb(148, 163, 184)' }} />
                    </div>
                    <div className="text-center">
                      <div className={`text-lg font-bold ${!hasPet ? 'text-white' : 'text-slate-300'}`}>
                        Una Persona
                      </div>
                      <div className={`text-sm ${!hasPet ? 'text-white/80' : 'text-slate-400'}`}>
                        Una sola persona
                      </div>
                    </div>
                    {!hasPet && (
                      <div 
                        className="absolute -top-2 -right-2 w-6 h-6 rounded-full flex items-center justify-center"
                        style={{ backgroundColor: primaryColor }}
                      >
                        <div className="w-2 h-2 bg-white rounded-full"></div>
                      </div>
                    )}
                  </button>

                  <button
                    onClick={() => setHasPet(true)}
                    className="relative flex flex-col items-center gap-3 p-6 rounded-xl transition-all duration-300"
                    style={getPetButtonStyle()}
                  >
                    <div 
                      className="w-16 h-16 rounded-full flex items-center justify-center"
                      style={{ background: hasPet ? hexToRgba(secondaryColor, 0.3) : 'rgba(71, 85, 105, 0.3)' }}
                    >
                      <Heart size={32} style={{ color: hasPet ? hexToRgba(secondaryColor, 1) : 'rgb(148, 163, 184)' }} />
                    </div>
                    <div className="text-center">
                      <div className={`text-lg font-bold ${hasPet ? 'text-white' : 'text-slate-300'}`}>
                        Con Compañero
                      </div>
                      <div className={`text-sm ${hasPet ? 'text-white/80' : 'text-slate-400'}`}>
                        Persona con compañero
                      </div>
                    </div>
                    {hasPet && (
                      <div 
                        className="absolute -top-2 -right-2 w-6 h-6 rounded-full flex items-center justify-center"
                        style={{ backgroundColor: secondaryColor }}
                      >
                        <div className="w-2 h-2 bg-white rounded-full"></div>
                      </div>
                    )}
                  </button>
                </div>
                
                <div className="rounded-lg p-4" style={infoBoxStyle}>
                  <div className="text-sm text-white">
                    <div className="font-medium mb-2">ℹ️ Información</div>
                    <div className="text-white/80">
                      {hasPet 
                        ? "Los prompts incluirán específicamente al compañero para transformaciones precisas de ambos."
                        : "Los prompts se enfocarán solo en la persona, evitando generar compañeros adicionales."
                      }
                    </div>
                  </div>
                </div>
              </div>
            </div>
          );
        })()}

        {/* Input Section */}
        {!capturedImage && (
          <div className="mb-8">
            {renderInputSection()}
          </div>
        )}

        {/* Results Section */}
        {capturedImage && (
          <BravectoResultsSection
            originalImage={capturedImage}
            processedImages={processedImages}
            isProcessing={isProcessing}
            processingProgress={processingProgress}
            processingError={processingError}
            onTryAgain={() => {
              setCapturedImage(null);
              setProcessedImages([]);
              setProcessingProgress({});
              setProcessingError(null);
            }}
          />
        )}

        {/* Gallery Section */}
        {processedImages.length > 0 && (
          <div className="mt-8">
            <GallerySection />
          </div>
        )}
      </main>
    </div>
  );
}