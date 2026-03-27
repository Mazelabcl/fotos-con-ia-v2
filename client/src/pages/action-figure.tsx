import { useState } from "react";
import { Link } from "wouter";
import { Camera, Settings, Images, History, Zap, ArrowLeft, Package } from "lucide-react";
import { Button } from "@/components/ui/button";
import CameraSection from "@/components/camera-section";
import ActionFigureConfigPanel from "@/components/action-figure-config-panel";
import ResultsSection from "@/components/results-section";
import GallerySection from "@/components/gallery-section";

export default function ActionFigure() {
  const [capturedImage, setCapturedImage] = useState<string | null>(null);
  const [processedImage, setProcessedImage] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);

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
              <div className="w-8 h-8 bg-gradient-to-r from-orange-500 to-red-500 rounded-lg flex items-center justify-center">
                <Package className="text-white text-sm" size={16} />
              </div>
              <div>
                <h1 className="text-xl font-semibold text-secondary">Action Figure Mode</h1>
                <p className="text-xs text-neutral-500">Transform people into collectible action figures</p>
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
          <ActionFigureConfigPanel
            capturedImage={capturedImage}
            onProcessingStart={() => setIsProcessing(true)}
            onProcessingComplete={(result) => {
              setProcessedImage(result);
              setIsProcessing(false);
            }}
            onProcessingError={() => setIsProcessing(false)}
          />
        </div>

        {/* Results */}
        {(capturedImage || isProcessing) && (
          <div className="mb-8">
            <ResultsSection
              originalImage={capturedImage}
              processedImage={processedImage}
              isProcessing={isProcessing}
              onTryAgain={() => {
                setProcessedImage(null);
                setIsProcessing(false);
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

          {/* Action Figure Info */}
          <div className="space-y-6">
            <div className="bg-white rounded-xl p-6 shadow-sm border border-neutral-200">
              <div className="flex items-center mb-4">
                <Package className="text-orange-500 mr-2" size={20} />
                <h3 className="text-lg font-semibold text-secondary">Action Figure Transformation</h3>
              </div>
              <p className="text-neutral-500 text-sm mb-4">
                Create professional-grade action figure renderings with chroma key backgrounds, perfect for product packaging and collectible designs.
              </p>
              <div>
                <h4 className="font-medium text-secondary mb-3">Specialized Features</h4>
                <ul className="space-y-2 text-sm text-neutral-500">
                  <li>• Plasticine action figure transformation</li>
                  <li>• Chroma key background isolation</li>
                  <li>• Collectible toy aesthetic</li>
                  <li>• Packaging-ready output</li>
                </ul>
              </div>
            </div>

            <div className="bg-gradient-to-r from-orange-50 to-red-50 rounded-xl p-6 border border-orange-200">
              <h4 className="font-medium text-secondary mb-3 flex items-center">
                <Zap className="mr-2 text-orange-500" size={16} />
                Coming Soon: Packaging Integration
              </h4>
              <p className="text-sm text-neutral-600 mb-3">
                The next phase will include custom packaging templates with brand logo integration for complete product mockups.
              </p>
              <ul className="space-y-1 text-xs text-neutral-500">
                <li>• Custom box design templates</li>
                <li>• Brand logo placement</li>
                <li>• Product information cards</li>
                <li>• Collectible series branding</li>
              </ul>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}