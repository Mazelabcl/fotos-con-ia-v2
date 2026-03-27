/**
 * PhotoInput - Unified photo capture component.
 *
 * Provides camera, file upload, and mobile upload tabs.
 * Used by all experience flows.
 */

import { useRef, useEffect, useState } from 'react';
import { Camera, Upload, Smartphone, Video, VideoOff, RotateCcw, Check, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { UsePhotoCaptureReturn } from '@/hooks/use-photo-capture';
import MobileUploadsPanel from '@/components/mobile-uploads-panel';

interface PhotoInputProps {
  capture: UsePhotoCaptureReturn;
  onPhotoCaptured: (imageData: string) => void;
  /** Which input methods to show. Default: all three */
  methods?: ('camera' | 'upload' | 'mobile')[];
  /** Custom button color */
  buttonColor?: string;
  /** Custom text color */
  buttonTextColor?: string;
  /** Custom labels */
  labels?: {
    camera?: string;
    upload?: string;
    mobile?: string;
  };
}

export default function PhotoInput({
  capture,
  onPhotoCaptured,
  methods = ['camera', 'upload', 'mobile'],
  buttonColor = '#3b82f6',
  buttonTextColor = '#ffffff',
  labels = {},
}: PhotoInputProps) {
  const [activeTab, setActiveTab] = useState<'camera' | 'upload' | 'mobile'>(methods[0]);

  useEffect(() => {
    if (activeTab === 'camera') {
      capture.startCamera();
    }
    return () => {
      if (activeTab === 'camera') {
        capture.stopCamera();
      }
    };
  }, [activeTab]);

  const handleCapture = () => {
    const img = capture.captureFromCamera();
    if (img) onPhotoCaptured(img);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !file.type.startsWith('image/') || file.size > 10 * 1024 * 1024) return;

    const reader = new FileReader();
    reader.onload = (ev) => {
      const dataUrl = ev.target?.result as string;
      capture.setCapturedImage(dataUrl);
      onPhotoCaptured(dataUrl);
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="w-full space-y-4">
      {/* Tab selector */}
      {methods.length > 1 && (
        <div className="flex gap-2 justify-center">
          {methods.includes('camera') && (
            <Button
              variant={activeTab === 'camera' ? 'default' : 'outline'}
              onClick={() => setActiveTab('camera')}
              className="flex items-center gap-2"
              style={activeTab === 'camera' ? { backgroundColor: buttonColor, color: buttonTextColor } : {}}
            >
              <Camera size={16} />
              {labels.camera || 'Cámara'}
            </Button>
          )}
          {methods.includes('upload') && (
            <Button
              variant={activeTab === 'upload' ? 'default' : 'outline'}
              onClick={() => setActiveTab('upload')}
              className="flex items-center gap-2"
              style={activeTab === 'upload' ? { backgroundColor: buttonColor, color: buttonTextColor } : {}}
            >
              <Upload size={16} />
              {labels.upload || 'Subir Foto'}
            </Button>
          )}
          {methods.includes('mobile') && (
            <Button
              variant={activeTab === 'mobile' ? 'default' : 'outline'}
              onClick={() => setActiveTab('mobile')}
              className="flex items-center gap-2"
              style={activeTab === 'mobile' ? { backgroundColor: buttonColor, color: buttonTextColor } : {}}
            >
              <Smartphone size={16} />
              {labels.mobile || 'Celular'}
            </Button>
          )}
        </div>
      )}

      {/* Camera tab */}
      {activeTab === 'camera' && (
        <div className="relative rounded-2xl overflow-hidden bg-black aspect-[9/16] max-h-[70vh] mx-auto">
          <video
            ref={capture.videoRef}
            className="w-full h-full object-cover"
            autoPlay
            playsInline
            muted
          />

          {/* Camera controls */}
          <div className="absolute bottom-6 left-0 right-0 flex justify-center gap-4">
            {capture.isCameraActive ? (
              <>
                <Button
                  onClick={handleCapture}
                  className="w-16 h-16 rounded-full bg-white text-blue-600 shadow-xl hover:bg-gray-100"
                  size="icon"
                >
                  <Camera size={28} />
                </Button>
                <Button
                  onClick={capture.switchCamera}
                  className="w-12 h-12 rounded-full bg-white/20 backdrop-blur text-white"
                  size="icon"
                >
                  <RotateCcw size={20} />
                </Button>
              </>
            ) : (
              <Button
                onClick={() => capture.startCamera()}
                className="rounded-full px-6"
                style={{ backgroundColor: buttonColor, color: buttonTextColor }}
              >
                <Video size={20} className="mr-2" />
                Iniciar Cámara
              </Button>
            )}
          </div>

          {/* Live indicator */}
          {capture.isCameraActive && (
            <div className="absolute top-4 left-4 flex items-center gap-2 bg-red-500/30 backdrop-blur rounded-full px-3 py-1">
              <div className="w-2 h-2 bg-red-400 rounded-full animate-pulse" />
              <span className="text-white text-xs font-bold">LIVE</span>
            </div>
          )}

          {/* Error */}
          {capture.cameraError && (
            <div className="absolute inset-0 bg-black/80 flex items-center justify-center p-4">
              <div className="text-center text-white">
                <VideoOff className="mx-auto mb-2" size={48} />
                <p className="text-sm">{capture.cameraError}</p>
              </div>
            </div>
          )}

          <canvas ref={capture.canvasRef} className="hidden" />
        </div>
      )}

      {/* Upload tab */}
      {activeTab === 'upload' && (
        <div className="flex flex-col items-center justify-center p-12 border-2 border-dashed border-white/20 rounded-2xl bg-white/5 min-h-[300px]">
          <Upload className="mb-4 text-white/50" size={48} />
          <p className="text-white/70 text-sm mb-4">JPG, PNG, GIF, WebP (máx 10MB)</p>
          <Button
            onClick={() => capture.fileInputRef.current?.click()}
            style={{ backgroundColor: buttonColor, color: buttonTextColor }}
          >
            <Upload size={16} className="mr-2" />
            Seleccionar Imagen
          </Button>
          <input
            ref={capture.fileInputRef}
            type="file"
            accept="image/*"
            onChange={handleFileUpload}
            className="hidden"
          />
        </div>
      )}

      {/* Mobile tab */}
      {activeTab === 'mobile' && (
        <MobileUploadsPanel
          onSelectImage={(imageData) => {
            capture.selectMobileUpload(imageData);
            onPhotoCaptured(imageData);
          }}
          selectedImageId={capture.selectedMobileUploadId || undefined}
        />
      )}
    </div>
  );
}
