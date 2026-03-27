import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Smartphone, Trash2, Download, Wifi, WifiOff, Clock, Check } from 'lucide-react';
import { useMobileUploads } from '@/hooks/use-mobile-uploads';
import QRCode from 'qrcode';

interface MobileUploadsPanelProps {
  onSelectImage: (imageData: string) => void;
  selectedImageId?: string;
}

export default function MobileUploadsPanel({ onSelectImage, selectedImageId }: MobileUploadsPanelProps) {
  const { uploads, isConnected, deleteUpload } = useMobileUploads();
  const [qrCode, setQrCode] = useState<string>('');

  // Generate QR code for mobile upload URL
  useEffect(() => {
    // Use the current window origin, which will be the Replit URL when accessed from there
    // If accessing via localhost, it will still work locally, but for mobile scanning
    // we need the public URL
    let mobileUploadUrl = `${window.location.origin}/mobile-upload`;
    
    // If we detect localhost, try to use Replit domain instead
    if (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') {
      // Check if REPLIT_DOMAINS is available in the environment
      const replitDomain = import.meta.env.VITE_REPLIT_DOMAINS;
      if (replitDomain) {
        mobileUploadUrl = `https://${replitDomain}/mobile-upload`;
      }
    }
    
    console.log('📱 QR Code URL:', mobileUploadUrl);
    QRCode.toDataURL(mobileUploadUrl, { width: 300, margin: 2 })
      .then(setQrCode)
      .catch(console.error);
  }, []);

  const formatTime = (timestamp: number) => {
    return new Date(timestamp).toLocaleTimeString('es-ES', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
  };

  const formatDevice = (deviceInfo: string) => {
    if (deviceInfo.includes('iPhone')) return '📱 iPhone';
    if (deviceInfo.includes('Android')) return '🤖 Android';
    if (deviceInfo.includes('Mobile')) return '📱 Móvil';
    return '📱 Dispositivo';
  };

  return (
    <Card className="w-full border-0 bg-gradient-to-br from-slate-900/60 to-slate-800/60 backdrop-blur-xl shadow-2xl">
      <CardHeader className="pb-3 border-b border-white/10 bg-gradient-to-r from-cyan-900/20 to-blue-900/20">
        <CardTitle className="flex items-center gap-3 text-white">
          <div className="relative">
            <div className="absolute inset-0 bg-cyan-500/30 rounded-lg blur-sm"></div>
            <Smartphone className="relative text-cyan-300" size={24} />
          </div>
          <span className="font-bold tracking-wide">Fotos desde Celular</span>
          <div className="flex items-center ml-auto">
            {isConnected ? (
              <Badge className="bg-green-500/20 border border-green-400/30 text-green-100 backdrop-blur-sm">
                <Wifi size={12} className="mr-2" />
                <span className="font-semibold">ONLINE</span>
              </Badge>
            ) : (
              <Badge className="bg-red-500/20 border border-red-400/30 text-red-100 backdrop-blur-sm">
                <WifiOff size={12} className="mr-2" />
                <span className="font-semibold">OFFLINE</span>
              </Badge>
            )}
          </div>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-6 p-6 bg-gradient-to-b from-slate-900/40 to-slate-800/40">
        {/* QR Code Section */}
        <div className="relative bg-gradient-to-br from-cyan-900/30 to-blue-900/30 border border-cyan-500/20 rounded-2xl p-8 backdrop-blur-sm">
          <div className="flex flex-col items-center text-center">
            <h4 className="font-bold text-cyan-100 mb-6 text-xl tracking-wide">
              Compartir desde el Celular
            </h4>
            {qrCode && (
              <div className="relative">
                <div className="absolute inset-0 bg-cyan-400/20 rounded-2xl blur-2xl animate-pulse"></div>
                <img 
                  src={qrCode} 
                  alt="QR Code para subir fotos" 
                  className="relative w-48 h-48 border-2 border-cyan-400/30 rounded-2xl shadow-2xl backdrop-blur-sm"
                />
                {/* Animated corner brackets */}
                <div className="absolute top-2 left-2 w-6 h-6 border-t-2 border-l-2 border-cyan-400 animate-pulse"></div>
                <div className="absolute top-2 right-2 w-6 h-6 border-t-2 border-r-2 border-cyan-400 animate-pulse"></div>
                <div className="absolute bottom-2 left-2 w-6 h-6 border-b-2 border-l-2 border-cyan-400 animate-pulse"></div>
                <div className="absolute bottom-2 right-2 w-6 h-6 border-b-2 border-r-2 border-cyan-400 animate-pulse"></div>
              </div>
            )}
            <p className="text-cyan-200/80 text-sm mt-4 font-medium">Escanea para subir fotos desde tu celular</p>
          </div>
        </div>

        {/* Uploads List */}
        <div className="space-y-4 max-h-80 overflow-y-auto custom-scrollbar">
          {uploads.length === 0 ? (
            <div className="text-center py-12 text-cyan-300/60">
              <div className="relative mb-6">
                <div className="absolute inset-0 bg-cyan-500/20 rounded-full blur-2xl animate-pulse"></div>
                <Smartphone className="relative mx-auto text-cyan-400/80" size={48} />
              </div>
              <p className="text-lg font-bold tracking-wide">Waiting for Images</p>
              <p className="text-sm text-cyan-300/50 mt-2">No hay fotos subidas aún</p>
            </div>
          ) : (
            uploads.map((upload) => (
              <div
                key={upload.id}
                className={`group flex items-center gap-4 p-4 rounded-2xl border transition-all duration-300 cursor-pointer backdrop-blur-sm ${
                  selectedImageId === upload.id
                    ? 'border-cyan-400/50 bg-gradient-to-r from-cyan-500/20 to-blue-500/20 shadow-2xl shadow-cyan-500/25'
                    : 'border-slate-600/30 bg-slate-800/30 hover:border-cyan-400/30 hover:bg-gradient-to-r hover:from-cyan-500/10 hover:to-blue-500/10 hover:shadow-xl hover:shadow-cyan-500/10'
                }`}
                onClick={() => onSelectImage(upload.imageData)}
              >
                <div className="flex-shrink-0 relative">
                  <div className="absolute inset-0 bg-cyan-400/20 rounded-xl blur animate-pulse"></div>
                  <img
                    src={upload.imageData}
                    alt="Uploaded image"
                    className="relative w-20 h-20 object-cover rounded-xl border-2 border-cyan-400/30 shadow-lg"
                  />
                  {selectedImageId === upload.id && (
                    <div className="absolute -top-2 -right-2 w-7 h-7 bg-gradient-to-r from-cyan-500 to-blue-500 rounded-full flex items-center justify-center shadow-lg shadow-cyan-500/50 animate-pulse">
                      <Check size={14} className="text-white font-bold" />
                    </div>
                  )}
                  {/* Scanning effect overlay */}
                  <div className="absolute inset-0 rounded-xl overflow-hidden">
                    <div className="absolute w-full h-0.5 bg-gradient-to-r from-transparent via-cyan-400 to-transparent opacity-50 scanning-line"></div>
                  </div>
                </div>
                
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-3 mb-2">
                    <span className="text-sm font-bold text-white tracking-wide">
                      {formatDevice(upload.deviceInfo)}
                    </span>
                    <Badge className="bg-slate-700/50 border border-slate-500/30 text-slate-200 text-xs backdrop-blur-sm">
                      <Clock size={10} className="mr-1" />
                      {formatTime(upload.timestamp)}
                    </Badge>
                  </div>
                  <p className="text-xs text-cyan-200/60 font-medium">
                    {selectedImageId === upload.id ? 'Foto seleccionada' : 'Click para seleccionar'}
                  </p>
                </div>

                <div className="flex flex-col gap-3">
                  <Button
                    size="sm"
                    onClick={(e) => {
                      e.stopPropagation();
                      const link = document.createElement('a');
                      link.href = upload.imageData;
                      link.download = `mobile-photo-${upload.timestamp}.png`;
                      link.click();
                    }}
                    className="h-9 w-9 p-0 bg-gradient-to-r from-blue-600/20 to-cyan-600/20 border border-blue-400/30 text-blue-300 hover:from-blue-500/30 hover:to-cyan-500/30 hover:text-blue-200 transition-all duration-300 backdrop-blur-sm"
                  >
                    <Download size={14} />
                  </Button>
                  <Button
                    size="sm" 
                    onClick={(e) => {
                      e.stopPropagation();
                      deleteUpload(upload.id);
                    }}
                    className="h-9 w-9 p-0 bg-gradient-to-r from-red-600/20 to-red-500/20 border border-red-400/30 text-red-300 hover:from-red-500/30 hover:to-red-400/30 hover:text-red-200 transition-all duration-300 backdrop-blur-sm"
                  >
                    <Trash2 size={14} />
                  </Button>
                </div>
              </div>
            ))
          )}
        </div>

        {uploads.length > 0 && (
          <div className="text-xs text-cyan-300/60 text-center pt-4 border-t border-cyan-500/20 font-medium tracking-wide">
            <span className="font-bold">{uploads.length}</span> foto{uploads.length !== 1 ? 's' : ''} subida{uploads.length !== 1 ? 's' : ''} • 
            <span className="text-cyan-400/80">Sincronización activa</span>
          </div>
        )}
      </CardContent>
    </Card>
  );
}