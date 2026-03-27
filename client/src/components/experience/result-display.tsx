/**
 * ResultDisplay - Shows processed images with QR, download, and print options.
 *
 * Handles single image, multiple images (grid), and composite results.
 */

import { useState } from 'react';
import { Download, Printer, QrCode, RotateCcw, Share2 } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface ResultDisplayProps {
  /** Processed images (can be one or many) */
  images: string[];
  /** Composite image (final result with background/overlay) */
  compositeImage?: string | null;
  /** QR code data URL */
  qrCode?: string | null;
  /** Callback when user wants to start over */
  onReset: () => void;
  /** Callback when user selects an image (for share modal, etc.) */
  onImageSelect?: (imageUrl: string) => void;
  /** Custom button color */
  buttonColor?: string;
  buttonTextColor?: string;
  /** Labels */
  labels?: {
    download?: string;
    print?: string;
    newPhoto?: string;
    share?: string;
  };
}

export default function ResultDisplay({
  images,
  compositeImage,
  qrCode,
  onReset,
  onImageSelect,
  buttonColor = '#3b82f6',
  buttonTextColor = '#ffffff',
  labels = {},
}: ResultDisplayProps) {
  const [selectedIndex, setSelectedIndex] = useState(0);

  // The "main" image to show large
  const mainImage = compositeImage || images[selectedIndex] || images[0];
  const hasMultiple = images.length > 1;

  const handleDownload = (imageUrl: string, filename?: string) => {
    const link = document.createElement('a');
    link.href = imageUrl;
    link.download = filename || `foto-ia-${Date.now()}.jpg`;
    link.click();
  };

  const handlePrint = (imageUrl: string) => {
    const printWindow = window.open('', '_blank');
    if (printWindow) {
      printWindow.document.write(`
        <html><head><title>Imprimir Foto</title>
        <style>
          body { margin: 0; display: flex; justify-content: center; align-items: center; min-height: 100vh; background: white; }
          img { max-width: 100%; max-height: 100vh; object-fit: contain; }
          @media print { body { margin: 0; } img { max-width: 100%; max-height: 100%; } }
        </style></head>
        <body><img src="${imageUrl}" onload="window.print();window.close();" /></body></html>
      `);
      printWindow.document.close();
    }
  };

  return (
    <div className="w-full space-y-6">
      {/* Main image display */}
      <div className="relative rounded-2xl overflow-hidden bg-black/20 mx-auto max-w-lg">
        {mainImage && (
          <img
            src={mainImage}
            alt="Resultado IA"
            className="w-full object-contain max-h-[60vh]"
          />
        )}
      </div>

      {/* Multi-image grid selector */}
      {hasMultiple && !compositeImage && (
        <div className="flex gap-2 justify-center flex-wrap">
          {images.map((img, i) => (
            <button
              key={i}
              onClick={() => setSelectedIndex(i)}
              className={`w-16 h-16 rounded-lg overflow-hidden border-2 transition-all ${
                i === selectedIndex ? 'border-white scale-110' : 'border-white/20 opacity-60'
              }`}
            >
              <img src={img} alt={`Opción ${i + 1}`} className="w-full h-full object-cover" />
            </button>
          ))}
        </div>
      )}

      {/* QR Code */}
      {qrCode && (
        <div className="flex justify-center">
          <div className="bg-white rounded-2xl p-4 shadow-xl">
            <img src={qrCode} alt="QR Code" className="w-48 h-48" />
            <p className="text-center text-gray-600 text-xs mt-2 flex items-center justify-center gap-1">
              <QrCode size={12} />
              Escanea para descargar
            </p>
          </div>
        </div>
      )}

      {/* Action buttons */}
      <div className="flex flex-wrap gap-3 justify-center">
        <Button
          onClick={() => handleDownload(mainImage)}
          className="flex items-center gap-2 rounded-full px-6"
          style={{ backgroundColor: buttonColor, color: buttonTextColor }}
        >
          <Download size={18} />
          {labels.download || 'Descargar'}
        </Button>

        <Button
          onClick={() => handlePrint(mainImage)}
          variant="outline"
          className="flex items-center gap-2 rounded-full px-6 border-white/20 text-white hover:bg-white/10"
        >
          <Printer size={18} />
          {labels.print || 'Imprimir'}
        </Button>

        {onImageSelect && (
          <Button
            onClick={() => onImageSelect(mainImage)}
            variant="outline"
            className="flex items-center gap-2 rounded-full px-6 border-white/20 text-white hover:bg-white/10"
          >
            <Share2 size={18} />
            {labels.share || 'Compartir'}
          </Button>
        )}

        <Button
          onClick={onReset}
          variant="outline"
          className="flex items-center gap-2 rounded-full px-6 border-white/20 text-white hover:bg-white/10"
        >
          <RotateCcw size={18} />
          {labels.newPhoto || 'Nueva Foto'}
        </Button>
      </div>
    </div>
  );
}
