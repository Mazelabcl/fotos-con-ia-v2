import { useState, useRef } from 'react';
import { Camera, Upload, CheckCircle, AlertCircle, Smartphone, ArrowLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Alert, AlertDescription } from '@/components/ui/alert';

export default function MobileUpload() {
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadStatus, setUploadStatus] = useState<'idle' | 'success' | 'error'>('idle');
  const [errorMessage, setErrorMessage] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isCameraOpen, setIsCameraOpen] = useState(false);

  // Get device info
  const getDeviceInfo = () => {
    const userAgent = navigator.userAgent;
    if (/iPhone/.test(userAgent)) return 'iPhone';
    if (/Android/.test(userAgent)) return 'Android';
    if (/Mobile/.test(userAgent)) return 'Mobile Device';
    return 'Unknown Device';
  };

  // Compress image to reduce upload time
  const compressImage = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      const img = new Image();
      
      img.onload = () => {
        // Calculate new dimensions (max 1920x1080)
        let { width, height } = img;
        const maxWidth = 1920;
        const maxHeight = 1080;
        
        if (width > maxWidth || height > maxHeight) {
          const ratio = Math.min(maxWidth / width, maxHeight / height);
          width *= ratio;
          height *= ratio;
        }
        
        canvas.width = width;
        canvas.height = height;
        
        if (ctx) {
          ctx.drawImage(img, 0, 0, width, height);
          // Compress to 0.7 quality for faster upload
          resolve(canvas.toDataURL('image/jpeg', 0.7));
        } else {
          reject(new Error('Canvas not supported'));
        }
      };
      
      img.onerror = () => reject(new Error('Image load failed'));
      img.src = URL.createObjectURL(file);
    });
  };

  // Handle file selection
  const handleFileSelect = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      if (file.size > 50 * 1024 * 1024) { // 50MB limit for original
        setErrorMessage('Imagen excede límites. Máximo 50MB para mobile device.');
        setUploadStatus('error');
        return;
      }

      try {
        const compressedImage = await compressImage(file);
        setSelectedImage(compressedImage);
        setUploadStatus('idle');
        setErrorMessage('');
      } catch (error) {
        console.error('Image compression error:', error);
        setErrorMessage('Error en compresión cuántica. Intenta con otra imagen.');
        setUploadStatus('error');
      }
    }
  };

  // Open camera
  const openCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ 
        video: { 
          facingMode: 'environment',
          width: { ideal: 1920 },
          height: { ideal: 1080 }
        } 
      });
      
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        setIsCameraOpen(true);
        setUploadStatus('idle');
        setErrorMessage('');
      }
    } catch (error) {
      console.error('Camera error:', error);
      setErrorMessage('Error en escáner biométrico. Usa "Subir desde tu Celular" como alternativa.');
      setUploadStatus('error');
    }
  };

  // Take photo
  const takePhoto = () => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    
    if (video && canvas) {
      const context = canvas.getContext('2d');
      if (context) {
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
        context.drawImage(video, 0, 0);
        
        const imageData = canvas.toDataURL('image/jpeg', 0.7);
        setSelectedImage(imageData);
        closeCamera();
      }
    }
  };

  // Close camera
  const closeCamera = () => {
    const video = videoRef.current;
    if (video && video.srcObject) {
      const tracks = (video.srcObject as MediaStream).getTracks();
      tracks.forEach(track => track.stop());
      video.srcObject = null;
    }
    setIsCameraOpen(false);
  };

  // Upload image
  const uploadImage = async () => {
    if (!selectedImage) return;

    setIsUploading(true);
    setUploadStatus('idle');

    try {
      const response = await fetch('/api/mobile-upload', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          imageData: selectedImage,
          timestamp: Date.now(),
          deviceInfo: getDeviceInfo(),
        }),
      });

      if (!response.ok) {
        throw new Error('Upload failed');
      }

      setUploadStatus('success');
      setSelectedImage(null);
      
      // Reset file input
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
      
    } catch (error) {
      console.error('Upload error:', error);
      setUploadStatus('error');
      setErrorMessage('Error uploading image. Intenta de nuevo.');
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <div className="min-h-screen bg-black p-4">
      <div className="max-w-md mx-auto">
        {/* Header */}
        <div className="text-center mb-6">
          <div className="w-16 h-16 bg-gray-800 border border-gray-600 rounded-full flex items-center justify-center mx-auto mb-4">
            <Smartphone className="text-white" size={24} />
          </div>
          <h1 className="text-2xl font-bold text-white mb-2">
            Portal de Acceso Neural
          </h1>
          <p className="text-gray-400 text-sm">
            Captura o selecciona tu imagen para upload to server
          </p>
        </div>

        {/* Camera View */}
        {isCameraOpen && (
          <Card className="mb-6 bg-gray-900 border-gray-700">
            <CardContent className="p-4">
              <div className="relative">
                <video
                  ref={videoRef}
                  autoPlay
                  playsInline
                  className="w-full rounded-lg"
                />
                <canvas ref={canvasRef} className="hidden" />
                
                <div className="flex justify-center gap-4 mt-4">
                  <Button
                    onClick={takePhoto}
                    className="bg-amber-600 hover:bg-amber-700 text-white"
                  >
                    <Camera className="mr-2" size={16} />
                    Capturar Imagen
                  </Button>
                  <Button
                    onClick={closeCamera}
                    variant="outline"
                    className="border-gray-600 text-gray-300 hover:bg-gray-800"
                  >
                    Cancelar
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Upload Options */}
        {!isCameraOpen && (
          <Card className="mb-6 bg-gray-900 border-gray-700">
            <CardHeader>
              <CardTitle className="text-center text-white">
                Subir Foto
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <Button
                onClick={openCamera}
                className="w-full h-14 bg-amber-600 hover:bg-amber-700 text-white"
                disabled={isUploading}
              >
                <Camera className="mr-3" size={20} />
                Abrir Cámara
              </Button>
              
              <div className="relative">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleFileSelect}
                  className="hidden"
                  disabled={isUploading}
                />
                <Button
                  onClick={() => fileInputRef.current?.click()}
                  variant="outline"
                  className="w-full h-14 border-gray-600 text-gray-300 hover:bg-gray-800"
                  disabled={isUploading}
                >
                  <Upload className="mr-3" size={20} />
                  Digital Upload
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Selected Image Preview */}
        {selectedImage && !isCameraOpen && (
          <Card className="mb-6 bg-gray-900 border-gray-700">
            <CardHeader>
              <CardTitle className="text-center text-white">
                Vista Previa
              </CardTitle>
            </CardHeader>
            <CardContent>
              <img
                src={selectedImage}
                alt="Imagen capturada"
                className="w-full rounded-lg border-2 border-gray-600 mb-4"
              />
              
              <div className="flex gap-3">
                <Button
                  onClick={uploadImage}
                  disabled={isUploading}
                  className="flex-1 bg-amber-600 hover:bg-amber-700 text-white h-12"
                >
                  {isUploading ? (
                    <>
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2" />
                      Uploading...
                    </>
                  ) : (
                    <>
                      <Upload className="mr-2" size={16} />
                      Enviar Foto
                    </>
                  )}
                </Button>
                
                <Button
                  onClick={() => {
                    setSelectedImage(null);
                    if (fileInputRef.current) {
                      fileInputRef.current.value = '';
                    }
                  }}
                  variant="outline"
                  disabled={isUploading}
                  className="px-6 border-gray-600 text-gray-300 hover:bg-gray-800"
                >
                  <ArrowLeft size={16} />
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Status Messages */}
        {uploadStatus === 'success' && (
          <Alert className="mb-6 border-blue-500 bg-blue-900/20">
            <CheckCircle className="h-4 w-4 text-blue-400" />
            <AlertDescription className="text-blue-300">
              ¡Transferencia neural completada! El operador recibió tu imagen instantáneamente.
            </AlertDescription>
          </Alert>
        )}

        {uploadStatus === 'error' && (
          <Alert className="mb-6 border-red-500 bg-red-900/20">
            <AlertCircle className="h-4 w-4 text-red-400" />
            <AlertDescription className="text-red-300">
              {errorMessage || 'Error en transmisión cuántica. Reintenta la conexión.'}
            </AlertDescription>
          </Alert>
        )}

        {/* Instructions */}
        <Card className="bg-gray-900 border-gray-700">
          <CardContent className="p-4">
            <h3 className="font-medium text-white mb-2">
              Protocolo de Transmisión:
            </h3>
            <ul className="text-sm text-gray-400 space-y-1">
              <li>• Asegura iluminación óptima para escaneo neural</li>
              <li>• La imagen aparecerá automáticamente en la terminal del operador</li>
              <li>• Compresión cuántica automática para transferencia instantánea</li>
              <li>• Puedes enviar múltiples capturas si es necesario</li>
            </ul>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}