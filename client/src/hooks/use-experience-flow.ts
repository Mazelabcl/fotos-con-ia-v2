/**
 * useExperienceFlow - Shared hook for all photo transformation experiences.
 *
 * Manages the step-by-step flow that ALL experiences share:
 * capture photo → (optional steps) → process with AI → (optional composite) → show result
 *
 * Each experience type can define its own steps and processing pipeline.
 */

import { useState, useCallback, useRef } from 'react';
import { processImage, removeBackground } from '@/lib/api';
import QRCode from 'qrcode';

// ─── Types ─────────────────────────────────────────────────────────

export type FlowStep =
  | 'menu'              // Landing/start screen
  | 'capture-method'    // Choose camera/upload/mobile
  | 'camera'            // Camera capture
  | 'upload'            // File upload
  | 'mobile'            // Mobile upload selection
  | 'confirm-photo'     // Confirm captured photo
  | 'career-selection'  // Select career/category (event-experience)
  | 'item-selection'    // Select items (event-experience-items)
  | 'name-input'        // Enter name (event-experience-items-name)
  | 'style-selection'   // Select AI style/prompt
  | 'processing'        // AI is working
  | 'result';           // Show result

export interface FlowConfig {
  /** Ordered list of steps for this experience */
  steps: FlowStep[];
  /** Whether to auto-process after photo confirmation (no style selection) */
  autoProcess?: boolean;
}

export interface ProcessingInput {
  prompt: string;
  inputImage: string;
  model: string;
  aspectRatio?: string;
  safetyTolerance?: number;
  outputFormat?: string;
  referenceImages?: string[];
  /** Advanced params */
  guidanceScale?: number;
  numInferenceSteps?: number;
  seed?: number;
}

export interface CompositeInput {
  /** The AI-processed image (or with bg removed) */
  foreground: string;
  /** Background/box/frame image */
  background: string;
  /** Position and scale */
  positionX?: number;
  positionY?: number;
  imageSize?: number;
  /** Overlay image (goes on top) */
  overlay?: string;
}

// ─── Default flow configs for each experience type ─────────────────

export const FLOW_CONFIGS = {
  /** Basic: take photo → select style → process → result */
  basic: {
    steps: ['menu', 'capture-method', 'camera', 'confirm-photo', 'style-selection', 'processing', 'result'] as FlowStep[],
  },
  /** Action Figure: take photo → process → remove bg → composite on box → result */
  actionFigure: {
    steps: ['menu', 'career-selection', 'capture-method', 'camera', 'confirm-photo', 'style-selection', 'processing', 'result'] as FlowStep[],
  },
  /** Identity/Aidentiy: take photo → process with multiple prompts → result */
  identity: {
    steps: ['menu', 'capture-method', 'camera', 'confirm-photo', 'processing', 'result'] as FlowStep[],
    autoProcess: true,
  },
  /** Iris: upload photo → process → composite with frame → result */
  iris: {
    steps: ['menu', 'capture-method', 'camera', 'confirm-photo', 'processing', 'result'] as FlowStep[],
    autoProcess: true,
  },
  /** Event with items: career → capture → items → process → result */
  eventItems: {
    steps: ['menu', 'career-selection', 'capture-method', 'camera', 'confirm-photo', 'item-selection', 'style-selection', 'processing', 'result'] as FlowStep[],
  },
  /** Event with items + name: career → capture → name → items → process → result */
  eventItemsName: {
    steps: ['menu', 'career-selection', 'capture-method', 'camera', 'confirm-photo', 'name-input', 'item-selection', 'style-selection', 'processing', 'result'] as FlowStep[],
  },
  /** Form Photo Video: question → capture → process → composite → result */
  formPhotoVideo: {
    steps: ['menu', 'style-selection', 'capture-method', 'camera', 'processing', 'result'] as FlowStep[],
    autoProcess: true,
  },
} as const;

// ─── Hook ──────────────────────────────────────────────────────────

export interface UseExperienceFlowReturn {
  // Step management
  currentStep: FlowStep;
  goToStep: (step: FlowStep) => void;
  goNext: () => void;
  goBack: () => void;
  resetFlow: () => void;

  // Photo state
  capturedImage: string | null;
  setCapturedImage: (img: string | null) => void;

  // Processing state
  processedImages: string[];
  isProcessing: boolean;
  processingError: string | null;

  // Composite state
  compositeImage: string | null;
  isCompositing: boolean;

  // QR/Sharing
  qrCodeUrl: string | null;

  // Actions
  processWithAI: (inputs: ProcessingInput | ProcessingInput[]) => Promise<string[]>;
  removeImageBackground: (imageUrl: string) => Promise<string>;
  createComposite: (input: CompositeInput) => Promise<string>;
  generateQR: (imageUrl: string) => Promise<string>;
  saveTransformation: (data: any) => Promise<number | null>;
}

export function useExperienceFlow(flowConfig: FlowConfig): UseExperienceFlowReturn {
  const { steps } = flowConfig;

  // Step management
  const [currentStep, setCurrentStep] = useState<FlowStep>(steps[0]);

  // Photo
  const [capturedImage, setCapturedImage] = useState<string | null>(null);

  // Processing
  const [processedImages, setProcessedImages] = useState<string[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [processingError, setProcessingError] = useState<string | null>(null);

  // Composite
  const [compositeImage, setCompositeImage] = useState<string | null>(null);
  const [isCompositing, setIsCompositing] = useState(false);

  // QR
  const [qrCodeUrl, setQrCodeUrl] = useState<string | null>(null);

  // Step navigation
  const goToStep = useCallback((step: FlowStep) => {
    setCurrentStep(step);
  }, []);

  const goNext = useCallback(() => {
    const currentIndex = steps.indexOf(currentStep);
    if (currentIndex < steps.length - 1) {
      setCurrentStep(steps[currentIndex + 1]);
    }
  }, [currentStep, steps]);

  const goBack = useCallback(() => {
    const currentIndex = steps.indexOf(currentStep);
    if (currentIndex > 0) {
      setCurrentStep(steps[currentIndex - 1]);
    }
  }, [currentStep, steps]);

  const resetFlow = useCallback(() => {
    setCurrentStep(steps[0]);
    setCapturedImage(null);
    setProcessedImages([]);
    setCompositeImage(null);
    setQrCodeUrl(null);
    setProcessingError(null);
    setIsProcessing(false);
    setIsCompositing(false);
  }, [steps]);

  // AI Processing
  const processWithAI = useCallback(async (inputs: ProcessingInput | ProcessingInput[]): Promise<string[]> => {
    setIsProcessing(true);
    setProcessingError(null);

    try {
      const inputArray = Array.isArray(inputs) ? inputs : [inputs];

      const results = await Promise.allSettled(
        inputArray.map(input =>
          processImage({
            prompt: input.prompt,
            input_image: input.inputImage,
            reference_images: input.referenceImages,
            model: input.model,
            aspect_ratio: input.aspectRatio || 'match_input_image',
            safety_tolerance: input.safetyTolerance ?? 1,
            output_format: input.outputFormat || 'jpg',
          })
        )
      );

      const urls: string[] = [];
      results.forEach((result, i) => {
        if (result.status === 'fulfilled') {
          const output = result.value;
          if (output.processedImageUrls) {
            urls.push(...output.processedImageUrls);
          } else if (output.processedImageUrl) {
            urls.push(output.processedImageUrl);
          }
        } else {
          console.error(`Processing ${i + 1} failed:`, result.reason);
        }
      });

      if (urls.length === 0) {
        throw new Error('All image processing attempts failed');
      }

      setProcessedImages(urls);
      return urls;
    } catch (error: any) {
      const msg = error.message || 'Image processing failed';
      setProcessingError(msg);
      throw error;
    } finally {
      setIsProcessing(false);
    }
  }, []);

  // Background removal
  const removeImageBackground = useCallback(async (imageUrl: string): Promise<string> => {
    const result = await removeBackground({ input_image: imageUrl });
    return result.processedImageUrl;
  }, []);

  // Compositing (calls server endpoint)
  const createComposite = useCallback(async (input: CompositeInput): Promise<string> => {
    setIsCompositing(true);
    try {
      const response = await fetch('/api/fpv-composite', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          processedImage: input.foreground,
          backgroundImage: input.background,
          positionX: input.positionX ?? 50,
          positionY: input.positionY ?? 50,
          imageSize: input.imageSize ?? 80,
          skipBgRemoval: true, // bg should already be removed if needed
        }),
      });

      if (!response.ok) throw new Error('Composite creation failed');
      const data = await response.json();
      const compositeUrl = data.compositeImageUrl;
      setCompositeImage(compositeUrl);
      return compositeUrl;
    } finally {
      setIsCompositing(false);
    }
  }, []);

  // QR code generation
  const generateQR = useCallback(async (imageUrl: string): Promise<string> => {
    // Save image to server first to get a URL
    const saveResponse = await fetch('/api/save-image', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ imageData: imageUrl }),
    });

    if (!saveResponse.ok) throw new Error('Failed to save image for QR');
    const { imageUrl: serverUrl } = await saveResponse.json();

    const fullUrl = `${window.location.origin}${serverUrl}`;
    const qr = await QRCode.toDataURL(fullUrl, {
      width: 300,
      margin: 2,
      color: { dark: '#000000', light: '#FFFFFF' },
    });

    setQrCodeUrl(qr);
    return qr;
  }, []);

  // Save transformation to database
  const saveTransformation = useCallback(async (data: any): Promise<number | null> => {
    try {
      const response = await fetch('/api/save-event-transformation', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });

      if (!response.ok) return null;
      const result = await response.json();
      return result.id || null;
    } catch {
      return null;
    }
  }, []);

  return {
    currentStep,
    goToStep,
    goNext,
    goBack,
    resetFlow,
    capturedImage,
    setCapturedImage,
    processedImages,
    isProcessing,
    processingError,
    compositeImage,
    isCompositing,
    qrCodeUrl,
    processWithAI,
    removeImageBackground,
    createComposite,
    generateQR,
    saveTransformation,
  };
}
