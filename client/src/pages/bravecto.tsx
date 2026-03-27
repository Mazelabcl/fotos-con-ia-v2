import { useState, useCallback, useEffect } from "react";
import { Link } from "wouter";
import { Camera, Settings, Images, History, Zap, ArrowLeft, Layers, Smartphone } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import CameraSection from "@/components/camera-section";
import BravectoConfigurationPanel from "@/components/bravecto-configuration-panel";
import BravectoResultsSection from "@/components/bravecto-results-section";
import GallerySection from "@/components/gallery-section";
import MobileUploadsPanel from "@/components/mobile-uploads-panel";
import { useMobileUploads } from "@/hooks/use-mobile-uploads";
import { useBravectoBackground } from "@/hooks/use-bravecto-background";

export default function BravectoVersion() {
  const { getBackgroundStyle } = useBravectoBackground();
  const [capturedImage, setCapturedImage] = useState<string | null>(null);
  const [processedImages, setProcessedImages] = useState<string[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [processingProgress, setProcessingProgress] = useState<{ [key: number]: boolean }>({});
  const [processingError, setProcessingError] = useState<string | null>(null);
  const [selectedMobileUploadId, setSelectedMobileUploadId] = useState<string>('');
  const [overlayImage, setOverlayImage] = useState<string | null>(null);
  const { uploads } = useMobileUploads();

  // Load overlay from localStorage on mount (parent owns the state)
  useEffect(() => {
    const savedConfig = localStorage.getItem('bravecto-config');
    if (savedConfig) {
      try {
        const localConfig = JSON.parse(savedConfig);
        const loadedOverlay = localConfig.overlayImage || null;
        if (loadedOverlay) {
          console.log('📥 Parent loaded overlay from localStorage');
          setOverlayImage(loadedOverlay);
        }
      } catch (error) {
        console.error('Failed to load overlay from localStorage:', error);
      }
    }
  }, []);

  return (
    <div className="min-h-screen" style={getBackgroundStyle()}>
      {/* Header */}
      <header className="bg-white shadow-sm border-b border-neutral-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center space-x-3">
              <Link href="/">
                <Button variant="ghost" size="sm" className="mr-4 hover:bg-neutral-100">
                  <ArrowLeft className="mr-2" size={16} />
                  Back to Menu
                </Button>
              </Link>
            </div>
            <nav className="hidden md:flex items-center space-x-6">
              <a href="#" className="text-neutral-500 hover:text-secondary transition-colors">Gallery</a>
              <a href="#" className="text-neutral-500 hover:text-secondary transition-colors">About</a>
              <button className="bg-primary text-white px-4 py-2 rounded-lg hover:bg-blue-600 transition-colors">
                Sign In
              </button>
            </nav>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        
        {/* Introduction */}
        <div className="bg-white rounded-lg p-6 mb-8 border border-neutral-200 shadow-sm">
          <div className="flex items-center mb-4">
            <div className="w-10 h-10 bg-gradient-to-r from-emerald-500 to-green-500 rounded-lg flex items-center justify-center mr-3">
              <Layers className="text-white" size={20} />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-secondary">Multiple Style Explorer</h2>
              <p className="text-neutral-500 text-sm">Generate 6 variations simultaneously with configurable prompts</p>
            </div>
          </div>
          <div className="grid md:grid-cols-3 gap-4 text-sm text-neutral-600">
            <div className="flex items-center">
              <div className="w-2 h-2 bg-emerald-500 rounded-full mr-2"></div>
              Parallel processing for faster results
            </div>
            <div className="flex items-center">
              <div className="w-2 h-2 bg-emerald-500 rounded-full mr-2"></div>
              Customizable prompts for each variation
            </div>
            <div className="flex items-center">
              <div className="w-2 h-2 bg-emerald-500 rounded-full mr-2"></div>
              Consistent Flux Kontext Pro quality
            </div>
          </div>
        </div>
        
        {/* Camera/Upload and Configuration */}
        <div className="grid lg:grid-cols-2 gap-8 mb-8">
          <div className="space-y-4">
            <Tabs defaultValue="camera" className="w-full">
              <TabsList className="grid grid-cols-2 w-full">
                <TabsTrigger value="camera" className="flex items-center gap-2">
                  <Camera size={16} />
                  Cámara/Upload
                </TabsTrigger>
                <TabsTrigger value="mobile" className="flex items-center gap-2">
                  <Smartphone size={16} />
                  Fotos Móviles
                </TabsTrigger>
              </TabsList>
              
              <TabsContent value="camera">
                <CameraSection 
                  onImageCaptured={setCapturedImage}
                  capturedImage={capturedImage}
                />
              </TabsContent>
              
              <TabsContent value="mobile">
                <MobileUploadsPanel 
                  onSelectImage={(imageData) => {
                    setCapturedImage(imageData);
                    // Find the upload ID for this imageData
                    const upload = uploads.find(u => u.imageData === imageData);
                    setSelectedMobileUploadId(upload?.id || '');
                  }}
                  selectedImageId={selectedMobileUploadId}
                />
              </TabsContent>
            </Tabs>
          </div>
          
          <BravectoConfigurationPanel
            capturedImage={capturedImage}
            onProcessingStart={() => setIsProcessing(true)}
            onProcessingComplete={(results: string[]) => {
              setProcessedImages(results);
              setIsProcessing(false);
              setProcessingProgress({});
            }}
            onProcessingError={() => {
              setIsProcessing(false);
              setProcessingProgress({});
            }}
            onProcessingProgress={setProcessingProgress}
            overlayImage={overlayImage}
            onOverlayChange={setOverlayImage}
          />
        </div>

        {/* Results */}
        <BravectoResultsSection
          originalImage={capturedImage}
          processedImages={processedImages}
          isProcessing={isProcessing}
          processingProgress={processingProgress}
          processingError={processingError}
          overlayImage={overlayImage}
          onTryAgain={() => {
            setCapturedImage(null);
            setProcessedImages([]);
            setProcessingProgress({});
            setProcessingError(null);
          }}
        />

        {/* Gallery */}
        <GallerySection />
      </main>

      {/* Footer */}
      <footer className="bg-white border-t border-neutral-200 mt-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="grid md:grid-cols-3 gap-8">
            <div>
              <div className="flex items-center space-x-3 mb-4">
                <div className="w-8 h-8 bg-gradient-to-r from-emerald-500 to-green-500 rounded-lg flex items-center justify-center">
                  <Camera className="text-white text-sm" size={16} />
                </div>
                <h3 className="font-semibold text-secondary">Bravecto Multiple Variations</h3>
              </div>
              <p className="text-neutral-500 text-sm">Explore multiple AI-generated styles simultaneously with parallel processing and configurable prompts.</p>
            </div>
            <div>
              <h4 className="font-medium text-secondary mb-3">Features</h4>
              <ul className="space-y-2 text-sm text-neutral-500">
                <li>• 6 simultaneous transformations</li>
                <li>• Parallel processing</li>
                <li>• Configurable prompts & settings</li>
                <li>• Flux Kontext Pro model</li>
              </ul>
            </div>
            <div>
              <h4 className="font-medium text-secondary mb-3">Support</h4>
              <ul className="space-y-2 text-sm text-neutral-500">
                <li><a href="#" className="hover:text-secondary transition-colors">Help Center</a></li>
                <li><a href="#" className="hover:text-secondary transition-colors">API Documentation</a></li>
                <li><a href="#" className="hover:text-secondary transition-colors">Contact Us</a></li>
                <li><a href="#" className="hover:text-secondary transition-colors">Privacy Policy</a></li>
              </ul>
            </div>
          </div>
          <div className="border-t border-neutral-200 mt-8 pt-6 text-center text-sm text-neutral-500">
            <p>&copy; 2024 Bravecto Multiple Variations. Powered by Flux Kontext Pro technology.</p>
          </div>
        </div>
      </footer>
    </div>
  );
}