/**
 * ProcessingScreen - Loading screen shown while AI is processing.
 */

import { Loader2 } from 'lucide-react';

interface ProcessingScreenProps {
  title?: string;
  subtitle?: string;
  /** 0-100 progress, or undefined for indeterminate */
  progress?: number;
  buttonColor?: string;
}

export default function ProcessingScreen({
  title = 'Procesando...',
  subtitle = 'La IA está transformando tu imagen',
  progress,
  buttonColor = '#3b82f6',
}: ProcessingScreenProps) {
  return (
    <div className="flex flex-col items-center justify-center min-h-[400px] p-8 text-center">
      <div className="relative mb-8">
        <div
          className="absolute inset-0 rounded-full blur-2xl animate-pulse opacity-30"
          style={{ backgroundColor: buttonColor }}
        />
        <Loader2
          className="relative animate-spin"
          size={64}
          style={{ color: buttonColor }}
        />
      </div>

      <h2 className="text-2xl font-bold text-white mb-2">{title}</h2>
      <p className="text-white/60 text-sm">{subtitle}</p>

      {progress !== undefined && (
        <div className="w-64 mt-6 bg-white/10 rounded-full h-2 overflow-hidden">
          <div
            className="h-full rounded-full transition-all duration-500"
            style={{ width: `${progress}%`, backgroundColor: buttonColor }}
          />
        </div>
      )}
    </div>
  );
}
