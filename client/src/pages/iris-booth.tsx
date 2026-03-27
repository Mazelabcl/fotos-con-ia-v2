import { useState } from "react";
import { Link } from "wouter";
import { Eye, Settings, Images, History, Zap, ArrowLeft, Layers } from "lucide-react";
import { Button } from "@/components/ui/button";
import CameraSection from "@/components/camera-section";
import IrisBoothConfigPanel from "@/components/iris-booth-config-panel";
import IrisBoothResultsSection from "@/components/iris-booth-results-section";
import GallerySection from "@/components/gallery-section";

export default function IrisBooth() {
  const [capturedImage, setCapturedImage] = useState<string | null>(null);
  const [frameImage, setFrameImage] = useState<string | null>(null);
  const [processedImage, setProcessedImage] = useState<string | null>(null);
  const [finalComposite, setFinalComposite] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isCompositing, setIsCompositing] = useState(false);
  const [compositeSettings, setCompositeSettings] = useState({
    x: 630,
    y: 710,
    scale: 3.25
  });
  const [backgroundImage, setBackgroundImage] = useState<string | null>(null);

  return (
    <div className="min-h-screen" style={{
      backgroundImage: backgroundImage ? `url(${backgroundImage})` : undefined,
      backgroundSize: 'cover',
      backgroundPosition: 'center',
      backgroundRepeat: 'no-repeat',
      backgroundColor: !backgroundImage ? '#f3f4f6' : undefined
    }}>
      {/* Header */}
      <header className="bg-white/95 backdrop-blur-sm shadow-sm border-b border-neutral-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center space-x-3">
              <Link href="/">
                <Button variant="ghost" size="sm" className="mr-4 hover:bg-neutral-100">
                  <ArrowLeft className="mr-2" size={16} />
                  Back to Menu
                </Button>
              </Link>
              <div className="w-8 h-8 bg-gradient-to-r from-teal-500 to-cyan-500 rounded-lg flex items-center justify-center">
                <Eye className="text-white text-sm" size={16} />
              </div>
              <div>
                <h1 className="text-xl font-semibold text-secondary">Iris Booth</h1>
                <p className="text-xs text-neutral-500">Create stunning iris compositions with custom frames</p>
              </div>
            </div>
            <nav className="hidden md:flex items-center space-x-6">
              <a href="#gallery" className="text-neutral-500 hover:text-secondary transition-colors">Gallery</a>
              <a href="#about" className="text-neutral-500 hover:text-secondary transition-colors">About</a>
              <button className="bg-primary text-white px-4 py-2 rounded-lg hover:bg-blue-600 transition-colors">
                Sign In
              </button>
            </nav>
          </div>
        </div>
      </header>

      {/* Main Content - Optimized for 1080x1920 vertical screens */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        
        {/* Camera/Upload and Configuration */}
        <div className="grid lg:grid-cols-2 gap-8 mb-8">
          <CameraSection 
            onImageCaptured={setCapturedImage}
            capturedImage={capturedImage}
          />
          <IrisBoothConfigPanel
            capturedImage={capturedImage}
            frameImage={frameImage}
            onFrameImageUploaded={setFrameImage}
            backgroundImage={backgroundImage}
            onBackgroundImageUploaded={setBackgroundImage}
            onProcessingStart={() => setIsProcessing(true)}
            onProcessingComplete={(result: string) => {
              setProcessedImage(result);
              setIsProcessing(false);
            }}
            onProcessingError={() => setIsProcessing(false)}
            onCompositingStart={() => setIsCompositing(true)}
            onCompositingComplete={(result: string) => {
              setFinalComposite(result);
              setIsCompositing(false);
            }}
            onCompositingError={() => setIsCompositing(false)}
            processedImage={processedImage}
            compositeSettings={compositeSettings}
            onCompositeSettingsChange={setCompositeSettings}
          />
        </div>

        {/* Results with Adjustment Controls */}
        {(capturedImage || isProcessing || isCompositing) && (
          <div className="mb-8">
            <IrisBoothResultsSection
              originalImage={capturedImage}
              frameImage={frameImage}
              processedImage={processedImage}
              finalComposite={finalComposite}
              isProcessing={isProcessing}
              isCompositing={isCompositing}
              compositeSettings={compositeSettings}
              onCompositeSettingsChange={setCompositeSettings}
              onCompositingComplete={(result: string) => {
                setFinalComposite(result);
              }}
              onTryAgain={() => {
                setProcessedImage(null);
                setFinalComposite(null);
                setIsProcessing(false);
                setIsCompositing(false);
              }}
              onRecomposite={(settings: { x: number; y: number; scale: number }) => {
                // Trigger recomposite with new settings
                setCompositeSettings(settings);
              }}
            />
          </div>
        )}

        {/* Gallery and Info */}
        <div className="grid lg:grid-cols-2 gap-8">
          
          {/* Gallery */}
          <div>
            <GallerySection />
          </div>

          {/* Iris Booth Info */}
          <div className="space-y-6">
            <div className="bg-white/95 backdrop-blur-sm rounded-xl p-6 shadow-sm border border-neutral-200">
              <div className="flex items-center mb-4">
                <Eye className="text-teal-500 mr-2" size={20} />
                <h3 className="text-lg font-semibold text-secondary">Iris Booth Technology</h3>
              </div>
              <p className="text-neutral-500 text-sm mb-4">
                Create mesmerizing iris compositions by perfectly aligning AI-enhanced eye photography with custom artistic frames. Ideal for exhibitions, artistic presentations, and unique personal artwork.
              </p>
              <div>
                <h4 className="font-medium text-secondary mb-3">Key Features</h4>
                <ul className="space-y-2 text-sm text-neutral-500">
                  <li>• AI-powered iris enhancement and transformation</li>
                  <li>• Custom PNG frame overlay with transparency support</li>
                  <li>• Real-time position and scale adjustment</li>
                  <li>• Live preview with example photo testing</li>
                  <li>• Post-generation fine-tuning controls</li>
                  <li>• Professional 1200x1800 output resolution</li>
                  <li>• Multiple AI models including Nano Banana</li>
                </ul>
              </div>
            </div>

            {/* Technical Specs */}
            <div className="bg-white/95 backdrop-blur-sm rounded-xl p-6 shadow-sm border border-neutral-200">
              <h4 className="font-medium text-secondary mb-3">Technical Specifications</h4>
              <ul className="space-y-2 text-sm text-neutral-500">
                <li><span className="font-medium">Frame Format:</span> PNG with transparency, 1200x1800px</li>
                <li><span className="font-medium">Output Resolution:</span> 1200x1800px</li>
                <li><span className="font-medium">AI Models:</span> Gemini Nano Banana, Flux variants</li>
                <li><span className="font-medium">Display Optimized:</span> 1080x1920 vertical screens</li>
                <li><span className="font-medium">Adjustments:</span> X/Y position, scale (0.1-3.0x)</li>
              </ul>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}