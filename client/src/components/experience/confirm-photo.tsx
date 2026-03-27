/**
 * ConfirmPhoto - Shows captured photo and asks user to confirm or retake.
 */

import { Check, RotateCcw } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface ConfirmPhotoProps {
  imageUrl: string;
  onConfirm: () => void;
  onRetake: () => void;
  buttonColor?: string;
  buttonTextColor?: string;
  labels?: {
    confirm?: string;
    retake?: string;
    title?: string;
  };
}

export default function ConfirmPhoto({
  imageUrl,
  onConfirm,
  onRetake,
  buttonColor = '#3b82f6',
  buttonTextColor = '#ffffff',
  labels = {},
}: ConfirmPhotoProps) {
  return (
    <div className="w-full flex flex-col items-center gap-6">
      <h2 className="text-xl font-bold text-white">
        {labels.title || '¿Te gusta esta foto?'}
      </h2>

      <div className="relative rounded-2xl overflow-hidden bg-black/20 max-w-md mx-auto">
        <img
          src={imageUrl}
          alt="Foto capturada"
          className="w-full object-contain max-h-[50vh]"
        />
      </div>

      <div className="flex gap-4">
        <Button
          onClick={onRetake}
          variant="outline"
          className="flex items-center gap-2 rounded-full px-6 border-white/20 text-white hover:bg-white/10"
        >
          <RotateCcw size={18} />
          {labels.retake || 'Tomar otra'}
        </Button>
        <Button
          onClick={onConfirm}
          className="flex items-center gap-2 rounded-full px-6"
          style={{ backgroundColor: buttonColor, color: buttonTextColor }}
        >
          <Check size={18} />
          {labels.confirm || 'Continuar'}
        </Button>
      </div>
    </div>
  );
}
