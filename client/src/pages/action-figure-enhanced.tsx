import { useState } from "react";
import { Link } from "wouter";
import { Camera, Settings, Images, History, Zap, ArrowLeft, Package, Layers } from "lucide-react";
import { Button } from "@/components/ui/button";
import CameraSection from "@/components/camera-section";
import EnhancedActionFigureConfigPanel from "@/components/enhanced-action-figure-config-panel";
import EnhancedResultsSection from "@/components/enhanced-results-section";
import GallerySection from "@/components/gallery-section";

export default function ActionFigureEnhanced() {
  const [capturedImage, setCapturedImage] = useState<string | null>(null);
  const [boxImage, setBoxImage] = useState<string | null>(null);
  const [overlayImage, setOverlayImage] = useState<string | null>(null);
  const [processedImage, setProcessedImage] = useState<string | null>(null);
  const [finalComposite, setFinalComposite] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isCompositing, setIsCompositing] = useState(false);

  return (
    <div className="min-h-screen gradient-bg">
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
              <div className="w-8 h-8 bg-gradient-to-r from-purple-500 to-pink-500 rounded-lg flex items-center justify-center">
                <Layers className="text-white text-sm" size={16} />
              </div>
              <div>
                <h1 className="text-xl font-semibold text-secondary">Action Figure Enhanced</h1>
                <p className="text-xs text-neutral-500">Create action figures with custom packaging integration</p>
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

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        
        {/* Camera/Upload and Configuration */}
        <div className="grid lg:grid-cols-2 gap-8 mb-8">
          <CameraSection 
            onImageCaptured={setCapturedImage}
            capturedImage={capturedImage}
          />
          <EnhancedActionFigureConfigPanel
            capturedImage={capturedImage}
            boxImage={boxImage}
            onBoxImageUploaded={setBoxImage}
            overlayImage={overlayImage}
            onOverlayImageUploaded={setOverlayImage}
            onProcessingStart={() => setIsProcessing(true)}
            onProcessingComplete={(result) => {
              setProcessedImage(result);
              setIsProcessing(false);
            }}
            onProcessingError={() => setIsProcessing(false)}
            onCompositingStart={() => setIsCompositing(true)}
            onCompositingComplete={(result) => {
              setFinalComposite(result);
              setIsCompositing(false);
            }}
            onCompositingError={() => setIsCompositing(false)}
            processedImage={processedImage}
          />
        </div>

        {/* Results */}
        {(capturedImage || isProcessing || isCompositing) && (
          <div className="mb-8">
            <EnhancedResultsSection
              originalImage={capturedImage}
              boxImage={boxImage}
              processedImage={processedImage}
              finalComposite={finalComposite}
              isProcessing={isProcessing}
              isCompositing={isCompositing}
              onTryAgain={() => {
                setProcessedImage(null);
                setFinalComposite(null);
                setIsProcessing(false);
                setIsCompositing(false);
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

          {/* Enhanced Action Figure Info */}
          <div className="space-y-6">
            <div className="bg-white rounded-xl p-6 shadow-sm border border-neutral-200">
              <div className="flex items-center mb-4">
                <Layers className="text-purple-500 mr-2" size={20} />
                <h3 className="text-lg font-semibold text-secondary">Enhanced Action Figure Creation</h3>
              </div>
              <p className="text-neutral-500 text-sm mb-4">
                Create professional action figure packaging by combining AI-generated figures with custom box designs. Perfect for product mockups and collectible presentations.
              </p>
              <div>
                <h4 className="font-medium text-secondary mb-3">Enhanced Features</h4>
                <ul className="space-y-2 text-sm text-neutral-500">
                  <li>• Full-body action figure generation</li>
                  <li>• Transparent background removal</li>
                  <li>• Custom box design upload (1200x1800px)</li>
                  <li>• Configurable figure positioning</li>
                  <li>• Professional packaging composite</li>
                </ul>
              </div>
            </div>

            <div className="bg-gradient-to-r from-purple-50 to-pink-50 rounded-xl p-6 border border-purple-200">
              <h4 className="font-medium text-secondary mb-3 flex items-center">
                <Package className="mr-2 text-purple-500" size={16} />
                Packaging Guidelines
              </h4>
              <p className="text-sm text-neutral-600 mb-3">
                Upload your custom box design in vertical format (1200x1800 pixels) for optimal results.
              </p>
              <ul className="space-y-1 text-xs text-neutral-500">
                <li>• Box design should be vertical orientation</li>
                <li>• Leave space for action figure placement</li>
                <li>• High-resolution images work best</li>
                <li>• Consider lighting and shadows for realism</li>
              </ul>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}