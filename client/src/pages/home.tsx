import { useState } from "react";
import { Link } from "wouter";
import { Camera, Settings, Images, History, Zap, ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import CameraSection from "@/components/camera-section";
import ConfigurationPanel from "@/components/configuration-panel";
import ResultsSection from "@/components/results-section";
import GallerySection from "@/components/gallery-section";

export default function Home() {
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
              <div className="w-8 h-8 gradient-primary rounded-lg flex items-center justify-center">
                <Zap className="text-white text-sm" size={16} />
              </div>
              <h1 className="text-xl font-semibold text-secondary">Primer Version</h1>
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
        
        {/* Camera/Upload and Configuration */}
        <div className="grid lg:grid-cols-2 gap-8 mb-8">
          <CameraSection 
            onImageCaptured={setCapturedImage}
            capturedImage={capturedImage}
          />
          <ConfigurationPanel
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
        <ResultsSection
          originalImage={capturedImage}
          processedImage={processedImage}
          isProcessing={isProcessing}
          onTryAgain={() => {
            setCapturedImage(null);
            setProcessedImage(null);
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
                <div className="w-8 h-8 gradient-primary rounded-lg flex items-center justify-center">
                  <Camera className="text-white text-sm" size={16} />
                </div>
                <h3 className="font-semibold text-secondary">Flux Photo Editor</h3>
              </div>
              <p className="text-neutral-500 text-sm">Transform your photos with AI-powered editing using state-of-the-art FLUX technology.</p>
            </div>
            <div>
              <h4 className="font-medium text-secondary mb-3">Features</h4>
              <ul className="space-y-2 text-sm text-neutral-500">
                <li>• Camera capture & file upload</li>
                <li>• AI-powered transformations</li>
                <li>• Multiple art styles & models</li>
                <li>• High-quality outputs</li>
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
            <p>&copy; 2024 Flux Photo Editor. Powered by Black Forest Labs FLUX technology.</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
