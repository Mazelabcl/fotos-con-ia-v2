import { useState, useRef, useCallback } from "react";
import { Link } from "wouter";
import { 
  ArrowLeft, Package, Layers, Upload, X, Play, Download, 
  CheckCircle, AlertCircle, Loader2, Image as ImageIcon,
  Settings, RotateCcw, FolderUp
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { Progress } from "@/components/ui/progress";
import { useToast } from "@/hooks/use-toast";
import JSZip from "jszip";

interface ProcessedPhoto {
  id: string;
  originalUrl: string;
  processedUrl?: string;
  compositeUrl?: string;
  status: 'pending' | 'removing-bg' | 'compositing' | 'done' | 'error';
  error?: string;
}

export default function BatchComposite() {
  const { toast } = useToast();
  
  // Photos state
  const [photos, setPhotos] = useState<ProcessedPhoto[]>([]);
  const [boxImage, setBoxImage] = useState<string | null>(null);
  const [overlayImage, setOverlayImage] = useState<string | null>(null);
  
  // Positioning controls (same as action-figure-enhanced)
  const [figureX, setFigureX] = useState(50);
  const [figureY, setFigureY] = useState(60);
  const [figureSize, setFigureSize] = useState(45);
  
  // Processing state
  const [isProcessing, setIsProcessing] = useState(false);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isDownloading, setIsDownloading] = useState(false);
  
  // File inputs
  const photosInputRef = useRef<HTMLInputElement>(null);
  const boxInputRef = useRef<HTMLInputElement>(null);
  const overlayInputRef = useRef<HTMLInputElement>(null);

  // Handle multiple photos upload
  const handlePhotosUpload = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    const fileArray = Array.from(files);
    
    // Process each file and add immediately to state
    fileArray.forEach((file, index) => {
      const reader = new FileReader();
      reader.onload = (event) => {
        const dataUrl = event.target?.result as string;
        if (dataUrl) {
          const newPhoto: ProcessedPhoto = {
            id: `photo-${Date.now()}-${index}-${Math.random().toString(36).substr(2, 9)}`,
            originalUrl: dataUrl,
            status: 'pending'
          };
          setPhotos(prev => [...prev, newPhoto]);
        }
      };
      reader.readAsDataURL(file);
    });

    toast({
      title: `Cargando ${files.length} foto(s)`,
      description: "Procesando archivos..."
    });

    e.target.value = '';
  }, [toast]);

  // Handle box image upload
  const handleBoxUpload = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      setBoxImage(event.target?.result as string);
      toast({ title: "Diseño de caja cargado" });
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  }, [toast]);

  // Handle overlay image upload
  const handleOverlayUpload = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      setOverlayImage(event.target?.result as string);
      toast({ title: "Overlay cargado" });
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  }, [toast]);

  // Remove background from image
  const removeBackground = async (imageData: string): Promise<string> => {
    const response = await fetch('/api/remove-background', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ input_image: imageData })
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.message || 'Error al quitar fondo');
    }

    const result = await response.json();
    return result.processedImageUrl;
  };

  // Create composite image
  const createComposite = async (processedImageUrl: string): Promise<string> => {
    return new Promise(async (resolve, reject) => {
      try {
        const canvas = document.createElement('canvas');
        canvas.width = 1200;
        canvas.height = 1800;
        const ctx = canvas.getContext('2d');
        if (!ctx) throw new Error('Canvas context failed');

        // Load box image
        const boxImg = new window.Image();
        boxImg.crossOrigin = 'anonymous';
        await new Promise((res, rej) => {
          boxImg.onload = res;
          boxImg.onerror = rej;
          boxImg.src = boxImage!;
        });

        // Load processed figure
        const figureImg = new window.Image();
        figureImg.crossOrigin = 'anonymous';
        await new Promise((res, rej) => {
          figureImg.onload = res;
          figureImg.onerror = rej;
          figureImg.src = processedImageUrl;
        });

        // Draw box as background
        ctx.drawImage(boxImg, 0, 0, 1200, 1800);

        // Calculate figure dimensions (same logic as action-figure-enhanced)
        const baseFigureWidth = 752;
        const baseFigureHeight = 1392;
        const figureWidth = baseFigureWidth * (figureSize / 100);
        const figureHeight = baseFigureHeight * (figureSize / 100);
        const figureXPos = (canvas.width * figureX) / 100 - figureWidth / 2;
        const figureYPos = (canvas.height * figureY) / 100 - figureHeight / 2;

        // Draw figure
        ctx.drawImage(figureImg, figureXPos, figureYPos, figureWidth, figureHeight);

        // Draw overlay if available
        if (overlayImage) {
          const overlayImg = new window.Image();
          overlayImg.crossOrigin = 'anonymous';
          await new Promise((res, rej) => {
            overlayImg.onload = res;
            overlayImg.onerror = rej;
            overlayImg.src = overlayImage;
          });
          ctx.drawImage(overlayImg, 0, 0, 1200, 1800);
        }

        resolve(canvas.toDataURL('image/png'));
      } catch (error) {
        reject(error);
      }
    });
  };

  // Process all photos
  const processAllPhotos = async () => {
    if (!boxImage) {
      toast({
        title: "Falta la caja",
        description: "Por favor sube el diseño de la caja primero",
        variant: "destructive"
      });
      return;
    }

    if (photos.length === 0) {
      toast({
        title: "Sin fotos",
        description: "Por favor sube las fotos a procesar",
        variant: "destructive"
      });
      return;
    }

    setIsProcessing(true);
    setCurrentIndex(0);

    for (let i = 0; i < photos.length; i++) {
      const photo = photos[i];
      if (photo.status === 'done') continue;

      setCurrentIndex(i);

      try {
        // Update status to removing background
        setPhotos(prev => prev.map(p => 
          p.id === photo.id ? { ...p, status: 'removing-bg' as const } : p
        ));

        // Remove background
        const processedUrl = await removeBackground(photo.originalUrl);

        // Update status to compositing
        setPhotos(prev => prev.map(p => 
          p.id === photo.id ? { ...p, processedUrl, status: 'compositing' as const } : p
        ));

        // Create composite
        const compositeUrl = await createComposite(processedUrl);

        // Mark as done
        setPhotos(prev => prev.map(p => 
          p.id === photo.id ? { ...p, compositeUrl, status: 'done' as const } : p
        ));

      } catch (error: any) {
        console.error(`Error processing photo ${i + 1}:`, error);
        setPhotos(prev => prev.map(p => 
          p.id === photo.id ? { ...p, status: 'error' as const, error: error.message } : p
        ));
      }
    }

    setIsProcessing(false);
    toast({
      title: "Procesamiento completado",
      description: `${photos.filter(p => p.status === 'done').length} de ${photos.length} fotos procesadas`
    });
  };

  // Download all as ZIP
  const downloadAllAsZip = async () => {
    const completedPhotos = photos.filter(p => p.compositeUrl);
    if (completedPhotos.length === 0) {
      toast({
        title: "Sin fotos procesadas",
        description: "Procesa las fotos primero antes de descargar",
        variant: "destructive"
      });
      return;
    }

    setIsDownloading(true);

    try {
      const zip = new JSZip();
      
      for (let i = 0; i < completedPhotos.length; i++) {
        const photo = completedPhotos[i];
        if (photo.compositeUrl) {
          // Convert base64 to blob
          const base64Data = photo.compositeUrl.split(',')[1];
          zip.file(`composite_${String(i + 1).padStart(3, '0')}.png`, base64Data, { base64: true });
        }
      }

      const content = await zip.generateAsync({ type: 'blob' });
      const url = URL.createObjectURL(content);
      const link = document.createElement('a');
      link.href = url;
      link.download = `composites_batch_${Date.now()}.zip`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);

      toast({
        title: "Descarga completada",
        description: `${completedPhotos.length} imágenes descargadas`
      });
    } catch (error) {
      console.error('ZIP download error:', error);
      toast({
        title: "Error al descargar",
        description: "No se pudo crear el archivo ZIP",
        variant: "destructive"
      });
    } finally {
      setIsDownloading(false);
    }
  };

  // Remove a photo from the list
  const removePhoto = (id: string) => {
    setPhotos(prev => prev.filter(p => p.id !== id));
  };

  // Clear all
  const clearAll = () => {
    setPhotos([]);
    setBoxImage(null);
    setOverlayImage(null);
    setFigureX(50);
    setFigureY(60);
    setFigureSize(45);
  };

  // Reset positioning
  const resetPositioning = () => {
    setFigureX(50);
    setFigureY(60);
    setFigureSize(45);
  };

  const completedCount = photos.filter(p => p.status === 'done').length;
  const errorCount = photos.filter(p => p.status === 'error').length;
  const progress = photos.length > 0 ? (completedCount / photos.length) * 100 : 0;

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 via-white to-pink-50">
      {/* Header */}
      <header className="bg-white shadow-sm border-b border-neutral-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center space-x-3">
              <Link href="/">
                <Button variant="ghost" size="sm" className="mr-4">
                  <ArrowLeft className="mr-2" size={16} />
                  Volver al Menú
                </Button>
              </Link>
              <div className="w-8 h-8 bg-gradient-to-r from-purple-500 to-pink-500 rounded-lg flex items-center justify-center">
                <Layers className="text-white text-sm" size={16} />
              </div>
              <div>
                <h1 className="text-xl font-semibold text-gray-800">Batch Composite</h1>
                <p className="text-xs text-gray-500">Procesa múltiples fotos con empaque automático</p>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid lg:grid-cols-3 gap-6">
          
          {/* Left Column - Configuration */}
          <div className="space-y-6">
            {/* Box Design Upload */}
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center text-lg">
                  <Package className="mr-2 text-purple-500" size={20} />
                  Diseño de Caja
                </CardTitle>
              </CardHeader>
              <CardContent>
                {boxImage ? (
                  <div className="relative">
                    <img src={boxImage} alt="Box" className="w-full h-40 object-cover rounded-lg" />
                    <Button
                      onClick={() => setBoxImage(null)}
                      className="absolute top-2 right-2 bg-red-500 hover:bg-red-600"
                      size="sm"
                    >
                      <X size={14} />
                    </Button>
                  </div>
                ) : (
                  <div 
                    onClick={() => boxInputRef.current?.click()}
                    className="border-2 border-dashed border-purple-300 rounded-lg p-8 text-center cursor-pointer hover:border-purple-500 transition-colors"
                  >
                    <Package className="mx-auto mb-2 text-purple-400" size={32} />
                    <p className="text-sm text-gray-600">Subir diseño de caja (1200x1800px)</p>
                  </div>
                )}
                <input
                  ref={boxInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleBoxUpload}
                  className="hidden"
                />
              </CardContent>
            </Card>

            {/* Overlay Upload (Optional) */}
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center text-lg">
                  <Layers className="mr-2 text-pink-500" size={20} />
                  Overlay (Opcional)
                </CardTitle>
              </CardHeader>
              <CardContent>
                {overlayImage ? (
                  <div className="relative">
                    <img src={overlayImage} alt="Overlay" className="w-full h-32 object-cover rounded-lg" />
                    <Button
                      onClick={() => setOverlayImage(null)}
                      className="absolute top-2 right-2 bg-red-500 hover:bg-red-600"
                      size="sm"
                    >
                      <X size={14} />
                    </Button>
                  </div>
                ) : (
                  <div 
                    onClick={() => overlayInputRef.current?.click()}
                    className="border-2 border-dashed border-pink-300 rounded-lg p-6 text-center cursor-pointer hover:border-pink-500 transition-colors"
                  >
                    <Layers className="mx-auto mb-2 text-pink-400" size={24} />
                    <p className="text-sm text-gray-600">Subir overlay (plástico, etc.)</p>
                  </div>
                )}
                <input
                  ref={overlayInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleOverlayUpload}
                  className="hidden"
                />
              </CardContent>
            </Card>

            {/* Positioning Controls */}
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center text-lg">
                  <Settings className="mr-2 text-blue-500" size={20} />
                  Posicionamiento
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Label className="text-sm">Posición X: {figureX}%</Label>
                  <Slider
                    value={[figureX]}
                    onValueChange={([v]) => setFigureX(v)}
                    min={0}
                    max={100}
                    step={1}
                    className="mt-2"
                  />
                </div>
                <div>
                  <Label className="text-sm">Posición Y: {figureY}%</Label>
                  <Slider
                    value={[figureY]}
                    onValueChange={([v]) => setFigureY(v)}
                    min={0}
                    max={100}
                    step={1}
                    className="mt-2"
                  />
                </div>
                <div>
                  <Label className="text-sm">Tamaño: {figureSize}%</Label>
                  <Slider
                    value={[figureSize]}
                    onValueChange={([v]) => setFigureSize(v)}
                    min={20}
                    max={100}
                    step={1}
                    className="mt-2"
                  />
                </div>
                <Button variant="outline" size="sm" onClick={resetPositioning} className="w-full">
                  <RotateCcw className="mr-2" size={14} />
                  Restablecer Posición
                </Button>
              </CardContent>
            </Card>
          </div>

          {/* Middle & Right Column - Photos */}
          <div className="lg:col-span-2 space-y-6">
            {/* Photos Upload */}
            <Card>
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <CardTitle className="flex items-center text-lg">
                    <FolderUp className="mr-2 text-green-500" size={20} />
                    Fotos a Procesar ({photos.length})
                  </CardTitle>
                  {photos.length > 0 && (
                    <Button variant="outline" size="sm" onClick={clearAll}>
                      Limpiar Todo
                    </Button>
                  )}
                </div>
              </CardHeader>
              <CardContent>
                <div 
                  onClick={() => photosInputRef.current?.click()}
                  className="border-2 border-dashed border-green-300 rounded-lg p-6 text-center cursor-pointer hover:border-green-500 transition-colors mb-4"
                >
                  <Upload className="mx-auto mb-2 text-green-400" size={32} />
                  <p className="text-sm text-gray-600">Click para seleccionar fotos (múltiples)</p>
                  <p className="text-xs text-gray-400 mt-1">Soporta JPG, PNG, WebP</p>
                </div>
                <input
                  ref={photosInputRef}
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={handlePhotosUpload}
                  className="hidden"
                />

                {/* Photos Grid */}
                {photos.length > 0 && (
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3 max-h-[400px] overflow-y-auto p-2">
                    {photos.map((photo, index) => (
                      <div key={photo.id} className="relative group">
                        <img 
                          src={photo.compositeUrl || photo.processedUrl || photo.originalUrl} 
                          alt={`Photo ${index + 1}`}
                          className={`w-full h-24 object-cover rounded-lg ${
                            photo.status === 'error' ? 'border-2 border-red-500' : 
                            photo.status === 'done' ? 'border-2 border-green-500' : ''
                          }`}
                        />
                        
                        {/* Status overlay */}
                        <div className="absolute inset-0 flex items-center justify-center">
                          {photo.status === 'removing-bg' && (
                            <div className="bg-black/60 rounded-lg p-2">
                              <Loader2 className="animate-spin text-white" size={20} />
                            </div>
                          )}
                          {photo.status === 'compositing' && (
                            <div className="bg-purple-500/80 rounded-lg p-2">
                              <Layers className="animate-pulse text-white" size={20} />
                            </div>
                          )}
                          {photo.status === 'done' && (
                            <CheckCircle className="text-green-500 bg-white rounded-full" size={24} />
                          )}
                          {photo.status === 'error' && (
                            <AlertCircle className="text-red-500 bg-white rounded-full" size={24} />
                          )}
                        </div>

                        {/* Remove button */}
                        {!isProcessing && (
                          <Button
                            onClick={() => removePhoto(photo.id)}
                            className="absolute top-1 right-1 opacity-0 group-hover:opacity-100 transition-opacity bg-red-500 hover:bg-red-600 h-6 w-6 p-0"
                            size="sm"
                          >
                            <X size={12} />
                          </Button>
                        )}

                        {/* Index label */}
                        <span className="absolute bottom-1 left-1 bg-black/60 text-white text-xs px-1.5 py-0.5 rounded">
                          {index + 1}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Progress & Actions */}
            <Card>
              <CardContent className="pt-6">
                {/* Progress bar */}
                {photos.length > 0 && (
                  <div className="mb-4">
                    <div className="flex justify-between text-sm mb-2">
                      <span className="text-gray-600">
                        Progreso: {completedCount} de {photos.length} completadas
                        {errorCount > 0 && <span className="text-red-500 ml-2">({errorCount} errores)</span>}
                      </span>
                      <span className="font-medium">{Math.round(progress)}%</span>
                    </div>
                    <Progress value={progress} className="h-2" />
                  </div>
                )}

                {/* Processing status */}
                {isProcessing && (
                  <div className="flex items-center justify-center py-4 bg-purple-50 rounded-lg mb-4">
                    <Loader2 className="animate-spin mr-2 text-purple-500" size={20} />
                    <span className="text-purple-700">
                      Procesando foto {currentIndex + 1} de {photos.length}...
                    </span>
                  </div>
                )}

                {/* Action buttons */}
                <div className="flex flex-wrap gap-3">
                  <Button
                    onClick={processAllPhotos}
                    disabled={isProcessing || photos.length === 0 || !boxImage}
                    className="flex-1 bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600"
                  >
                    {isProcessing ? (
                      <>
                        <Loader2 className="animate-spin mr-2" size={18} />
                        Procesando...
                      </>
                    ) : (
                      <>
                        <Play className="mr-2" size={18} />
                        Procesar Todo ({photos.length})
                      </>
                    )}
                  </Button>

                  <Button
                    onClick={downloadAllAsZip}
                    disabled={isDownloading || completedCount === 0}
                    variant="outline"
                    className="flex-1"
                  >
                    {isDownloading ? (
                      <>
                        <Loader2 className="animate-spin mr-2" size={18} />
                        Descargando...
                      </>
                    ) : (
                      <>
                        <Download className="mr-2" size={18} />
                        Descargar ZIP ({completedCount})
                      </>
                    )}
                  </Button>
                </div>
              </CardContent>
            </Card>

            {/* Preview (optional - show first completed) */}
            {completedCount > 0 && (
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="flex items-center text-lg">
                    <ImageIcon className="mr-2 text-purple-500" size={20} />
                    Vista Previa de Resultados
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                    {photos.filter(p => p.compositeUrl).slice(0, 6).map((photo, index) => (
                      <img 
                        key={photo.id}
                        src={photo.compositeUrl}
                        alt={`Result ${index + 1}`}
                        className="w-full h-48 object-cover rounded-lg shadow-md"
                      />
                    ))}
                  </div>
                  {completedCount > 6 && (
                    <p className="text-center text-sm text-gray-500 mt-3">
                      Y {completedCount - 6} más...
                    </p>
                  )}
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
