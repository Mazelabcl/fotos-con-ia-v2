import { useState } from "react";
import { Link } from "wouter";
import { Camera, Settings, Images, History, Zap, ArrowLeft, Heart, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import CameraSection from "@/components/camera-section";
import LabubuConfigPanel from "@/components/labubu-config-panel";
import LabubuEnhancedConfigPanel from "@/components/labubu-enhanced-config-panel";
import ResultsSection from "@/components/results-section";
import EnhancedResultsSection from "@/components/enhanced-results-section";
import GallerySection from "@/components/gallery-section";

export default function LabubuStyle() {
  const [capturedImage, setCapturedImage] = useState<string | null>(null);
  const [boxImage, setBoxImage] = useState<string | null>(null);
  const [processedImage, setProcessedImage] = useState<string | null>(null);
  const [finalComposite, setFinalComposite] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isCompositing, setIsCompositing] = useState(false);
  const [activeTab, setActiveTab] = useState("simple");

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
              <div className="w-8 h-8 bg-gradient-to-r from-pink-500 to-rose-500 rounded-lg flex items-center justify-center">
                <Heart className="text-white text-sm" size={16} />
              </div>
              <div>
                <h1 className="text-xl font-semibold text-secondary">Labubu Style</h1>
                <p className="text-xs text-neutral-500">Transform into adorable Labubu characters</p>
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
        
        {/* Camera/Upload Section */}
        <div className="mb-8">
          <div className="grid lg:grid-cols-2 gap-8">
            <CameraSection 
              onImageCaptured={setCapturedImage}
              capturedImage={capturedImage}
            />
            
            {/* Mode Selection and Configuration */}
            <div>
              <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
                <TabsList className="grid w-full grid-cols-2">
                  <TabsTrigger value="simple" className="flex items-center">
                    <Sparkles className="mr-2" size={14} />
                    Simple Transform
                  </TabsTrigger>
                  <TabsTrigger value="enhanced" className="flex items-center">
                    <Heart className="mr-2" size={14} />
                    With Packaging
                  </TabsTrigger>
                </TabsList>
                
                <TabsContent value="simple" className="mt-4">
                  <LabubuConfigPanel
                    capturedImage={capturedImage}
                    onProcessingStart={() => setIsProcessing(true)}
                    onProcessingComplete={(result) => {
                      setProcessedImage(result);
                      setIsProcessing(false);
                    }}
                    onProcessingError={() => setIsProcessing(false)}
                  />
                </TabsContent>
                
                <TabsContent value="enhanced" className="mt-4">
                  <LabubuEnhancedConfigPanel
                    capturedImage={capturedImage}
                    boxImage={boxImage}
                    onBoxImageUploaded={setBoxImage}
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
                </TabsContent>
              </Tabs>
            </div>
          </div>
        </div>

        {/* Results */}
        {(capturedImage || isProcessing || isCompositing) && (
          <div className="mb-8">
            {activeTab === "simple" ? (
              <ResultsSection
                originalImage={capturedImage}
                processedImage={processedImage}
                isProcessing={isProcessing}
                onTryAgain={() => {
                  setProcessedImage(null);
                  setIsProcessing(false);
                }}
              />
            ) : (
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
            )}
          </div>
        )}

        {/* Gallery and Info */}
        <div className="grid lg:grid-cols-2 gap-8">
          
          {/* Gallery */}
          <div>
            <GallerySection />
          </div>

          {/* Labubu Style Info */}
          <div className="space-y-6">
            <div className="bg-white rounded-xl p-6 shadow-sm border border-neutral-200">
              <div className="flex items-center mb-4">
                <Heart className="text-pink-500 mr-2" size={20} />
                <h3 className="text-lg font-semibold text-secondary">Labubu Style Transformation</h3>
              </div>
              <p className="text-neutral-500 text-sm mb-4">
                Transform into Kasing Lung's iconic Labubu monster elf character, known for large protruding fangs, pointed ears, and mischievous charm. Choose between simple pose-preserving transformation or full packaging integration.
              </p>
              <div>
                <h4 className="font-medium text-secondary mb-3">Transformation Options</h4>
                <div className="space-y-3">
                  <div className="bg-pink-50 border border-pink-200 rounded-lg p-3">
                    <h5 className="text-sm font-medium text-pink-800 mb-1">Simple Transform</h5>
                    <p className="text-xs text-pink-700">Preserves original pose and background for easy recognition</p>
                  </div>
                  <div className="bg-rose-50 border border-rose-200 rounded-lg p-3">
                    <h5 className="text-sm font-medium text-rose-800 mb-1">With Packaging</h5>
                    <p className="text-xs text-rose-700">Full Labubu figure with transparent background and custom packaging</p>
                  </div>
                </div>
              </div>
            </div>

            <div className="bg-gradient-to-r from-pink-50 to-rose-50 rounded-xl p-6 border border-pink-200">
              <h4 className="font-medium text-secondary mb-3 flex items-center">
                <Sparkles className="mr-2 text-pink-500" size={16} />
                Labubu Character Features
              </h4>
              <p className="text-sm text-neutral-600 mb-3">
                The Labubu transformation captures the iconic features of this beloved character.
              </p>
              <ul className="space-y-1 text-xs text-neutral-500">
                <li>• Large vampire-like protruding fangs</li>
                <li>• Pointed elf ears and pale skin</li>
                <li>• Big innocent round eyes</li>
                <li>• Soft fluffy plush-like texture</li>
                <li>• Monster elf by artist Kasing Lung</li>
                <li>• Mischievous yet adorable personality</li>
              </ul>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}