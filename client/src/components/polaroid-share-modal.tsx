import { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Download, Share2, X, ExternalLink } from 'lucide-react';
import { Badge } from '@/components/ui/badge';

interface PolaroidShareModalProps {
  isOpen: boolean;
  onClose: () => void;
  aiImageUrl: string;
}

export function PolaroidShareModal({ isOpen, onClose, aiImageUrl }: PolaroidShareModalProps) {
  const [isLoading, setIsLoading] = useState(false);
  const [shareData, setShareData] = useState<{
    shareableUrl: string;
    qrCode: string;
    filename: string;
  } | null>(null);
  const [error, setError] = useState<string>('');

  const handleCreateShare = async () => {
    setIsLoading(true);
    setError('');
    
    try {
      // Get configuration from localStorage
      let shareBackgroundImage = undefined;
      let shareYPosition = undefined;
      
      try {
        // Load share background image from separate localStorage item
        shareBackgroundImage = localStorage.getItem('share-background-image') || undefined;
        
        // Load shareYPosition from main config
        const savedConfig = localStorage.getItem('bravecto-config');
        if (savedConfig) {
          const config = JSON.parse(savedConfig);
          shareYPosition = config.shareYPosition;
        }
      } catch (configError) {
        console.log('Could not load share configuration, using defaults');
      }

      const response = await fetch('/api/create-shareable-polaroid', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          aiImageUrl,
          shareBackgroundImage,
          shareYPosition
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Failed to create shareable image');
      }

      const data = await response.json();
      setShareData(data);
    } catch (err: any) {
      setError(err.message || 'Error creating shareable image');
    } finally {
      setIsLoading(false);
    }
  };

  const handleDownload = () => {
    if (!shareData) return;
    
    const link = document.createElement('a');
    link.href = shareData.shareableUrl;
    link.download = shareData.filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleCopyLink = async () => {
    if (!shareData) return;
    
    try {
      await navigator.clipboard.writeText(shareData.shareableUrl);
      // Could add a toast notification here
    } catch (err) {
      console.error('Failed to copy link:', err);
    }
  };

  const handleReset = () => {
    setShareData(null);
    setError('');
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-md mx-auto bg-gradient-to-br from-slate-900/95 to-slate-800/95 border border-amber-500/30 backdrop-blur-xl">
        <DialogHeader>
          <DialogTitle className="text-white text-xl font-bold flex items-center gap-2">
            📤 Share Image
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-6">
          {!shareData && !isLoading && (
            <div className="text-center space-y-4">
              <div className="text-amber-200/80 text-sm">
                Crea una imagen formato polaroid con el logo de Nestlé Savory LEGENDARIOS para compartir
              </div>
              
              {/* Preview of original image */}
              <div className="relative mx-auto w-32 h-32 rounded-lg overflow-hidden border-2 border-amber-500/30">
                <img 
                  src={aiImageUrl} 
                  alt="Vista previa" 
                  className="w-full h-full object-cover"
                />
              </div>

              {error && (
                <div className="text-red-400 text-sm bg-red-500/10 border border-red-500/30 rounded-lg p-3">
                  {error}
                </div>
              )}

              <Button
                onClick={handleCreateShare}
                disabled={isLoading}
                className="w-full bg-gradient-to-r from-amber-600 to-amber-700 hover:from-amber-500 hover:to-amber-600 text-white border border-amber-500/50"
              >
                <Share2 className="mr-2" size={16} />
                Create Shareable Image
              </Button>
            </div>
          )}

          {isLoading && (
            <div className="text-center space-y-4">
              <div className="relative inline-flex items-center justify-center w-16 h-16">
                <div className="absolute inset-0 bg-gradient-to-r from-amber-500/20 to-amber-600/20 rounded-full animate-pulse"></div>
                <div className="absolute inset-2 bg-gradient-to-r from-amber-600/30 to-amber-700/30 rounded-full animate-ping"></div>
                <Share2 className="relative text-amber-400 animate-pulse z-10" size={24} />
              </div>
              <div className="text-amber-200 font-medium">
                Creating shareable image...
              </div>
              <div className="text-amber-300/60 text-sm">
                Componiendo imagen con logo Savory
              </div>
            </div>
          )}

          {shareData && (
            <div className="space-y-6">
              <div className="text-center">
                <Badge className="bg-emerald-500/20 border border-emerald-400/30 text-emerald-100 mb-4">
                  ✅ Image Created
                </Badge>
                
                {/* QR Code */}
                <div className="bg-white p-4 rounded-xl mx-auto w-fit">
                  <img 
                    src={shareData.qrCode} 
                    alt="QR Code para compartir" 
                    className="w-48 h-48 mx-auto"
                  />
                </div>
                
                <div className="text-amber-200/80 text-sm mt-3">
                  Escanea para ver la imagen completa con logo
                </div>
              </div>

              {/* Action buttons */}
              <div className="space-y-3">
                <Button
                  onClick={handleDownload}
                  className="w-full bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-500 hover:to-blue-600 text-white"
                >
                  <Download className="mr-2" size={16} />
                  Descargar Imagen
                </Button>
                
                <Button
                  onClick={handleCopyLink}
                  variant="outline"
                  className="w-full border-amber-500/50 text-amber-200 hover:bg-amber-500/10"
                >
                  <ExternalLink className="mr-2" size={16} />
                  Copiar Enlace
                </Button>

                <Button
                  onClick={handleReset}
                  variant="ghost"
                  className="w-full text-slate-400 hover:text-white hover:bg-slate-700/50"
                >
                  Crear Otro
                </Button>
              </div>
            </div>
          )}

          <Button
            onClick={onClose}
            variant="ghost"
            className="w-full text-slate-400 hover:text-white hover:bg-slate-700/50"
          >
            <X className="mr-2" size={16} />
            Cerrar
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}