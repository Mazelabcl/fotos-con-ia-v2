import { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Download, Share2, X, ExternalLink } from 'lucide-react';
import { Badge } from '@/components/ui/badge';

interface AidentiyShareModalProps {
  isOpen: boolean;
  onClose: () => void;
  aiImageUrl: string;
}

export function AidentiyShareModal({ isOpen, onClose, aiImageUrl }: AidentiyShareModalProps) {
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
      const response = await fetch('/api/create-shareable-aidentiy', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          aiImageUrl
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
      <DialogContent className="max-w-md mx-auto" data-testid="dialog-share-modal">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Share2 size={20} />
            Share Image
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-6">
          {!shareData && !isLoading && (
            <div className="text-center space-y-4">
              <div className="text-sm text-neutral-600">
                Create a shareable image with branding for social media
              </div>
              
              <div className="relative mx-auto w-32 h-32 rounded-lg overflow-hidden border-2 border-neutral-200">
                <img 
                  src={aiImageUrl} 
                  alt="Preview" 
                  className="w-full h-full object-cover"
                />
              </div>

              {error && (
                <div className="text-red-600 text-sm bg-red-50 border border-red-200 rounded-lg p-3">
                  {error}
                </div>
              )}

              <Button
                onClick={handleCreateShare}
                disabled={isLoading}
                className="w-full"
                data-testid="button-create-share"
              >
                <Share2 className="mr-2" size={16} />
                Create Shareable Image
              </Button>
            </div>
          )}

          {isLoading && (
            <div className="text-center space-y-4">
              <div className="relative inline-flex items-center justify-center w-16 h-16">
                <div className="absolute inset-0 bg-blue-100 rounded-full animate-pulse"></div>
                <Share2 className="relative text-blue-600 animate-pulse z-10" size={24} />
              </div>
              <div className="text-neutral-700 font-medium">
                Creating shareable image...
              </div>
              <div className="text-neutral-500 text-sm">
                Composing image with branding
              </div>
            </div>
          )}

          {shareData && (
            <div className="space-y-6">
              <div className="text-center">
                <Badge className="bg-green-100 border border-green-300 text-green-800 mb-4">
                  ✓ Image Created
                </Badge>
                
                <div className="bg-white p-4 rounded-xl mx-auto w-fit border-2 border-neutral-200">
                  <img 
                    src={shareData.qrCode} 
                    alt="QR Code" 
                    className="w-48 h-48 mx-auto"
                    data-testid="img-qr-code"
                  />
                </div>
                
                <div className="text-neutral-600 text-sm mt-3">
                  Scan to view the full branded image
                </div>
              </div>

              <div className="space-y-3">
                <Button
                  onClick={handleDownload}
                  className="w-full"
                  data-testid="button-download-share"
                >
                  <Download className="mr-2" size={16} />
                  Download Image
                </Button>
                
                <Button
                  onClick={handleCopyLink}
                  variant="outline"
                  className="w-full"
                  data-testid="button-copy-link"
                >
                  <ExternalLink className="mr-2" size={16} />
                  Copy Link
                </Button>

                <Button
                  onClick={handleReset}
                  variant="ghost"
                  className="w-full"
                  data-testid="button-create-another"
                >
                  Create Another
                </Button>
              </div>
            </div>
          )}

          <Button
            onClick={onClose}
            variant="ghost"
            className="w-full"
            data-testid="button-close-modal"
          >
            <X className="mr-2" size={16} />
            Close
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
