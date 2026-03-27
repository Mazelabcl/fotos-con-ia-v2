import { useState } from "react";
import { Link } from "wouter";
import { ArrowLeft, Layers, Settings, Camera, Upload, Smartphone, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import BravectoConfigurationPanel from "@/components/bravecto-configuration-panel";
import { useBravectoBackground } from "@/hooks/use-bravecto-background";

export default function BravectoStart() {
  const { getBackgroundStyle, customTexts, customColors } = useBravectoBackground();
  
  // Helper function to convert hex to rgba
  const hexToRgba = (hex: string, alpha: number) => {
    const r = parseInt(hex.slice(1, 3), 16);
    const g = parseInt(hex.slice(3, 5), 16);
    const b = parseInt(hex.slice(5, 7), 16);
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
  };

  // Generate dynamic styles for each option
  const getCameraStyles = () => ({
    background: `linear-gradient(to right, ${hexToRgba(customColors.cameraColor, 0.3)}, ${hexToRgba(customColors.cameraColor, 0.2)})`,
    hoverBackground: `linear-gradient(to right, ${hexToRgba(customColors.cameraColor, 0.5)}, ${hexToRgba(customColors.cameraColor, 0.4)})`,
    borderColor: hexToRgba(customColors.cameraColor, 0.25),
    hoverBorderColor: hexToRgba(customColors.cameraColor, 0.4),
    shadowColor: hexToRgba(customColors.cameraColor, 0.25),
    iconBg: hexToRgba(customColors.cameraColor, 0.2),
    iconColor: customColors.cameraColor
  });

  const getUploadStyles = () => ({
    background: `linear-gradient(to right, ${hexToRgba(customColors.uploadColor, 0.3)}, ${hexToRgba(customColors.uploadColor, 0.2)})`,
    hoverBackground: `linear-gradient(to right, ${hexToRgba(customColors.uploadColor, 0.5)}, ${hexToRgba(customColors.uploadColor, 0.4)})`,
    borderColor: hexToRgba(customColors.uploadColor, 0.25),
    hoverBorderColor: hexToRgba(customColors.uploadColor, 0.4),
    shadowColor: hexToRgba(customColors.uploadColor, 0.25),
    iconBg: hexToRgba(customColors.uploadColor, 0.2),
    iconColor: customColors.uploadColor
  });

  const getMobileStyles = () => ({
    background: `linear-gradient(to right, ${hexToRgba(customColors.mobileColor, 0.3)}, ${hexToRgba(customColors.mobileColor, 0.2)})`,
    hoverBackground: `linear-gradient(to right, ${hexToRgba(customColors.mobileColor, 0.5)}, ${hexToRgba(customColors.mobileColor, 0.4)})`,
    borderColor: hexToRgba(customColors.mobileColor, 0.25),
    hoverBorderColor: hexToRgba(customColors.mobileColor, 0.4),
    shadowColor: hexToRgba(customColors.mobileColor, 0.25),
    iconBg: hexToRgba(customColors.mobileColor, 0.2),
    iconColor: customColors.mobileColor
  });

  return (
    <div className="min-h-screen relative overflow-hidden"
         style={getBackgroundStyle()}>
      {/* Header */}
      <header className="bg-white shadow-sm border-b border-neutral-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center space-x-3">
              <Link href="/">
                <Button variant="ghost" size="sm" className="mr-4 hover:bg-neutral-100">
                  <ArrowLeft className="mr-2" size={16} />
                  Volver al Menú
                </Button>
              </Link>
            </div>
            
            {/* Configuration Button */}
            <Dialog>
              <DialogTrigger asChild>
                <Button variant="outline" className="flex items-center gap-2">
                  <Settings size={16} />
                  Configuración
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto">
                <DialogHeader>
                  <DialogTitle className="flex items-center gap-2">
                    <Settings size={20} />
                    Configuración de Prompts
                  </DialogTitle>
                </DialogHeader>
                <BravectoConfigurationPanel 
                  capturedImage={null}
                  onProcessingStart={() => {}}
                  onProcessingComplete={() => {}}
                  onProcessingError={() => {}}
                  onProcessingProgress={() => {}}
                />
              </DialogContent>
            </Dialog>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        
        {/* Hero Section */}
        <div className="text-center mb-12">
          <h1 className="text-4xl md:text-5xl font-bold text-white mb-6 tracking-wide leading-tight drop-shadow-2xl">
            {customTexts.heroTitle}
          </h1>
          <p className="text-xl md:text-2xl text-gray-200 max-w-3xl mx-auto mb-8 leading-relaxed drop-shadow-lg">
            {customTexts.heroSubtitle}
          </p>
        </div>

        {/* Input Method Selection */}
        <div className="max-w-4xl mx-auto">
          <h2 className="text-3xl md:text-4xl font-bold text-white text-center mb-12 tracking-wide drop-shadow-lg">
            {customTexts.methodSelectionTitle}
          </h2>
          
          <div className="grid gap-6 md:gap-8">
            {/* Camera Option */}
            <Link href="/bravecto-process?method=camera">
              <Card 
                className="group cursor-pointer transition-all duration-500 border-0 backdrop-blur-md hover:scale-[1.02] shadow-2xl"
                style={{
                  background: getCameraStyles().background,
                  border: `1px solid ${getCameraStyles().borderColor}`,
                  boxShadow: `0 25px 50px -12px ${getCameraStyles().shadowColor}`
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.background = getCameraStyles().hoverBackground;
                  e.currentTarget.style.borderColor = getCameraStyles().hoverBorderColor;
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.background = getCameraStyles().background;
                  e.currentTarget.style.borderColor = getCameraStyles().borderColor;
                }}
              >
                <CardContent className="flex items-center p-8 md:p-10">
                  <div className="relative w-20 h-20 mr-6">
                    <div 
                      className="absolute inset-0 rounded-2xl blur-xl group-hover:blur-2xl transition-all duration-500"
                      style={{ backgroundColor: getCameraStyles().iconBg }}
                    ></div>
                    <div 
                      className="relative w-full h-full rounded-2xl flex items-center justify-center border group-hover:border-opacity-50 transition-all duration-500"
                      style={{ 
                        background: `linear-gradient(to bottom right, ${getCameraStyles().iconBg}, ${hexToRgba(customColors.cameraColor, 0.3)})`,
                        borderColor: getCameraStyles().borderColor
                      }}
                    >
                      <Camera 
                        className="group-hover:text-white transition-colors duration-500" 
                        style={{ color: getCameraStyles().iconColor }}
                        size={32} 
                      />
                    </div>
                  </div>
                  <div className="flex-1">
                    <h3 className="font-bold text-2xl text-white mb-2 group-hover:text-white transition-colors duration-500">
                      {customTexts.cameraOptionTitle}
                    </h3>
                    <p className="text-gray-200/80 text-lg group-hover:text-white/90 transition-colors duration-500">
                      {customTexts.cameraOptionDesc}
                    </p>
                  </div>
                  <div className="relative">
                    <div 
                      className="absolute inset-0 rounded-full blur-lg group-hover:blur-xl transition-all duration-500"
                      style={{ backgroundColor: getCameraStyles().iconBg }}
                    ></div>
                    <ArrowRight 
                      className="relative group-hover:text-white group-hover:translate-x-1 transition-all duration-500" 
                      style={{ color: getCameraStyles().iconColor }}
                      size={28} 
                    />
                  </div>
                </CardContent>
              </Card>
            </Link>

            {/* Upload Option */}
            <Link href="/bravecto-process?method=upload">
              <Card 
                className="group cursor-pointer transition-all duration-500 border-0 backdrop-blur-md hover:scale-[1.02] shadow-2xl"
                style={{
                  background: getUploadStyles().background,
                  border: `1px solid ${getUploadStyles().borderColor}`,
                  boxShadow: `0 25px 50px -12px ${getUploadStyles().shadowColor}`
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.background = getUploadStyles().hoverBackground;
                  e.currentTarget.style.borderColor = getUploadStyles().hoverBorderColor;
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.background = getUploadStyles().background;
                  e.currentTarget.style.borderColor = getUploadStyles().borderColor;
                }}
              >
                <CardContent className="flex items-center p-8 md:p-10">
                  <div className="relative w-20 h-20 mr-6">
                    <div 
                      className="absolute inset-0 rounded-2xl blur-xl group-hover:blur-2xl transition-all duration-500"
                      style={{ backgroundColor: getUploadStyles().iconBg }}
                    ></div>
                    <div 
                      className="relative w-full h-full rounded-2xl flex items-center justify-center border group-hover:border-opacity-50 transition-all duration-500"
                      style={{ 
                        background: `linear-gradient(to bottom right, ${getUploadStyles().iconBg}, ${hexToRgba(customColors.uploadColor, 0.3)})`,
                        borderColor: getUploadStyles().borderColor
                      }}
                    >
                      <Upload 
                        className="group-hover:text-white transition-colors duration-500" 
                        style={{ color: getUploadStyles().iconColor }}
                        size={32} 
                      />
                    </div>
                  </div>
                  <div className="flex-1">
                    <h3 className="font-bold text-2xl text-white mb-2 group-hover:text-white transition-colors duration-500">
                      {customTexts.uploadOptionTitle}
                    </h3>
                    <p className="text-gray-200/80 text-lg group-hover:text-white/90 transition-colors duration-500">
                      {customTexts.uploadOptionDesc}
                    </p>
                  </div>
                  <div className="relative">
                    <div 
                      className="absolute inset-0 rounded-full blur-lg group-hover:blur-xl transition-all duration-500"
                      style={{ backgroundColor: getUploadStyles().iconBg }}
                    ></div>
                    <ArrowRight 
                      className="relative group-hover:text-white group-hover:translate-x-1 transition-all duration-500" 
                      style={{ color: getUploadStyles().iconColor }}
                      size={28} 
                    />
                  </div>
                </CardContent>
              </Card>
            </Link>

            {/* Mobile QR Option */}
            <Link href="/bravecto-process?method=mobile">
              <Card 
                className="group cursor-pointer transition-all duration-500 border-0 backdrop-blur-md hover:scale-[1.02] shadow-2xl"
                style={{
                  background: getMobileStyles().background,
                  border: `1px solid ${getMobileStyles().borderColor}`,
                  boxShadow: `0 25px 50px -12px ${getMobileStyles().shadowColor}`
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.background = getMobileStyles().hoverBackground;
                  e.currentTarget.style.borderColor = getMobileStyles().hoverBorderColor;
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.background = getMobileStyles().background;
                  e.currentTarget.style.borderColor = getMobileStyles().borderColor;
                }}
              >
                <CardContent className="flex items-center p-8 md:p-10">
                  <div className="relative w-20 h-20 mr-6">
                    <div 
                      className="absolute inset-0 rounded-2xl blur-xl group-hover:blur-2xl transition-all duration-500"
                      style={{ backgroundColor: getMobileStyles().iconBg }}
                    ></div>
                    <div 
                      className="relative w-full h-full rounded-2xl flex items-center justify-center border group-hover:border-opacity-50 transition-all duration-500"
                      style={{ 
                        background: `linear-gradient(to bottom right, ${getMobileStyles().iconBg}, ${hexToRgba(customColors.mobileColor, 0.3)})`,
                        borderColor: getMobileStyles().borderColor
                      }}
                    >
                      <Smartphone 
                        className="group-hover:text-white transition-colors duration-500" 
                        style={{ color: getMobileStyles().iconColor }}
                        size={32} 
                      />
                    </div>
                  </div>
                  <div className="flex-1">
                    <h3 className="font-bold text-2xl text-white mb-2 group-hover:text-white transition-colors duration-500">
                      {customTexts.mobileOptionTitle}
                    </h3>
                    <p className="text-gray-200/80 text-lg group-hover:text-white/90 transition-colors duration-500">
                      {customTexts.mobileOptionDesc}
                    </p>
                  </div>
                  <div className="relative">
                    <div 
                      className="absolute inset-0 rounded-full blur-lg group-hover:blur-xl transition-all duration-500"
                      style={{ backgroundColor: getMobileStyles().iconBg }}
                    ></div>
                    <ArrowRight 
                      className="relative group-hover:text-white group-hover:translate-x-1 transition-all duration-500" 
                      style={{ color: getMobileStyles().iconColor }}
                      size={28} 
                    />
                  </div>
                </CardContent>
              </Card>
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}