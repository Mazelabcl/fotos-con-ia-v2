/**
 * EventDynamic - Single dynamic event page that replaces all event-experience-*.tsx files.
 *
 * Loads event config by event code from URL, determines the flow type,
 * and renders the appropriate experience using shared hooks and components.
 *
 * Usage:
 *   /event/:eventCode     → loads config from DB
 *   /event/preview/:type  → preview mode with active config for that type
 */

import { useState, useEffect, useCallback } from 'react';
import { useParams } from 'wouter';
import { usePhotoCapture } from '@/hooks/use-photo-capture';
import { useExperienceFlow, FLOW_CONFIGS, type FlowStep } from '@/hooks/use-experience-flow';
import { PhotoInput, ProcessingScreen, ResultDisplay, ConfirmPhoto } from '@/components/experience';
import { Settings, ArrowLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';

// ─── Types ─────────────────────────────────────────────────────────

interface EventConfig {
  id: number;
  name: string;
  eventCode?: string;
  experienceType: string;
  // AI processing
  prompt?: string;
  prompts?: string[];
  model?: string;
  aspectRatio?: string;
  safetyTolerance?: number;
  // Styling
  interfaceBackgroundImage?: string;
  buttonColor?: string;
  buttonTextColor?: string;
  // Compositing
  backgroundImage?: string;
  overlayImage?: string;
  positionX?: number;
  positionY?: number;
  imageSize?: number;
  // Custom texts
  customTexts?: Record<string, string>;
  customColors?: Record<string, string>;
  // Full config data (for event-experience type)
  uiConfig?: any;
  experienceConfig?: any;
}

// ─── Component ─────────────────────────────────────────────────────

export default function EventDynamic() {
  const params = useParams<{ eventCode?: string }>();
  const eventCode = params?.eventCode;

  const [eventConfig, setEventConfig] = useState<EventConfig | null>(null);
  const [isLoadingConfig, setIsLoadingConfig] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [showConfig, setShowConfig] = useState(false);

  // Determine flow config based on experience type
  const flowType = eventConfig?.experienceType || 'basic';
  const flowConfig = getFlowConfig(flowType);

  // Core hooks
  const flow = useExperienceFlow(flowConfig);
  const capture = usePhotoCapture();

  // Styling from config
  const buttonColor = eventConfig?.buttonColor || eventConfig?.uiConfig?.buttonColor || '#3b82f6';
  const buttonTextColor = eventConfig?.buttonTextColor || eventConfig?.uiConfig?.buttonTextColor || '#ffffff';
  const bgImage = eventConfig?.interfaceBackgroundImage || eventConfig?.uiConfig?.backgroundImage;
  const texts = eventConfig?.customTexts || eventConfig?.uiConfig?.customTexts || {};

  // Load event config
  useEffect(() => {
    loadEventConfig();
  }, [eventCode]);

  const loadEventConfig = async () => {
    setIsLoadingConfig(true);
    setLoadError(null);

    try {
      if (eventCode) {
        // Load by event code
        const response = await fetch(`/api/events`);
        if (!response.ok) throw new Error('Failed to load events');
        const allEvents = await response.json();
        const event = allEvents.find((e: any) => e.eventCode === eventCode);

        if (!event) throw new Error(`Evento ${eventCode} no encontrado`);

        // Load the specific config based on experience type
        let config: any = { ...event };

        if (event.configId) {
          const configEndpoint = getConfigEndpoint(event.experienceType, event.configId);
          if (configEndpoint) {
            const configRes = await fetch(configEndpoint);
            if (configRes.ok) {
              const configData = await configRes.json();
              config = { ...config, ...configData };
            }
          }
        }

        setEventConfig(config);
      } else {
        // No event code - load active config
        const response = await fetch('/api/event-configurations/active');
        if (response.ok) {
          const config = await response.json();
          setEventConfig({
            id: config.id,
            name: config.name,
            experienceType: 'event',
            ...config,
          });
        } else {
          throw new Error('No hay configuración activa');
        }
      }
    } catch (err: any) {
      console.error('Failed to load event config:', err);
      setLoadError(err.message);
    } finally {
      setIsLoadingConfig(false);
    }
  };

  // Get prompts from config
  const getPrompts = (): string[] => {
    if (eventConfig?.prompts && Array.isArray(eventConfig.prompts)) {
      return eventConfig.prompts;
    }
    if (eventConfig?.experienceConfig?.workflows?.[0]?.prompt) {
      return [eventConfig.experienceConfig.workflows[0].prompt];
    }
    if (eventConfig?.prompt) {
      return [eventConfig.prompt];
    }
    return ['Transform this photo into a professional portrait'];
  };

  // Process image with AI
  const handleProcess = async (customPrompt?: string) => {
    if (!flow.capturedImage) return;

    flow.goToStep('processing');

    try {
      const prompts = customPrompt ? [customPrompt] : getPrompts();
      const model = eventConfig?.model || eventConfig?.experienceConfig?.workflows?.[0]?.model || 'flux-kontext-pro';

      const inputs = prompts.map(prompt => ({
        prompt,
        inputImage: flow.capturedImage!,
        model,
        aspectRatio: eventConfig?.aspectRatio || 'match_input_image',
        safetyTolerance: eventConfig?.safetyTolerance ?? 1,
        outputFormat: 'jpg',
      }));

      const results = await flow.processWithAI(inputs.length === 1 ? inputs[0] : inputs);

      // Generate QR for the first result
      if (results[0]) {
        flow.generateQR(results[0]).catch(console.error);
      }

      // If there's a background for compositing, do it
      const bgImage = eventConfig?.backgroundImage || eventConfig?.experienceConfig?.workflows?.[0]?.boxImage;
      if (bgImage && results[0]) {
        try {
          // Remove background first
          const noBg = await flow.removeImageBackground(results[0]);
          await flow.createComposite({
            foreground: noBg,
            background: bgImage,
            positionX: eventConfig?.positionX ?? 50,
            positionY: eventConfig?.positionY ?? 50,
            imageSize: eventConfig?.imageSize ?? 80,
            overlay: eventConfig?.overlayImage,
          });
        } catch (err) {
          console.error('Compositing failed, showing AI result directly:', err);
        }
      }

      // Save transformation
      flow.saveTransformation({
        originalImageUrl: flow.capturedImage,
        processedImageUrl: results[0],
        compositeImageUrl: flow.compositeImage || null,
        prompt: prompts[0],
        model,
        aspectRatio: eventConfig?.aspectRatio || 'match_input_image',
        safetyTolerance: String(eventConfig?.safetyTolerance ?? 1),
        configType: eventConfig?.experienceType || 'event',
        configId: eventConfig?.id,
      }).catch(console.error);

      flow.goToStep('result');
    } catch (error: any) {
      console.error('Processing failed:', error);
      flow.goToStep('confirm-photo');
    }
  };

  // Handle photo captured from any input method
  const handlePhotoCaptured = (imageData: string) => {
    flow.setCapturedImage(imageData);
    capture.setCapturedImage(imageData);

    // If auto-process, skip to processing
    if (flowConfig.autoProcess) {
      handleProcess();
    } else {
      flow.goToStep('confirm-photo');
    }
  };

  // ─── Render ──────────────────────────────────────────────────────

  if (isLoadingConfig) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-gray-900 to-black">
        <div className="text-center text-white">
          <div className="animate-spin w-12 h-12 border-4 border-blue-500 border-t-transparent rounded-full mx-auto mb-4" />
          <p>Cargando evento...</p>
        </div>
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-gray-900 to-black">
        <div className="text-center text-white p-8">
          <h2 className="text-2xl font-bold mb-4">Error</h2>
          <p className="text-white/60 mb-6">{loadError}</p>
          <Button onClick={() => window.location.href = '/'}>Volver al Inicio</Button>
        </div>
      </div>
    );
  }

  const backgroundStyle: React.CSSProperties = bgImage
    ? { backgroundImage: `url(${bgImage})`, backgroundSize: 'cover', backgroundPosition: 'center' }
    : { background: 'linear-gradient(135deg, #1a1a2e 0%, #16213e 50%, #0f3460 100%)' };

  return (
    <div className="min-h-screen flex flex-col" style={backgroundStyle}>
      {/* Header */}
      <div className="flex items-center justify-between p-4 bg-black/30 backdrop-blur-sm">
        {flow.currentStep !== flowConfig.steps[0] ? (
          <Button
            variant="ghost"
            size="icon"
            onClick={flow.goBack}
            className="text-white hover:bg-white/10"
          >
            <ArrowLeft size={20} />
          </Button>
        ) : (
          <div />
        )}

        <h1 className="text-lg font-bold text-white truncate">
          {eventConfig?.name || 'Evento'}
        </h1>

        <Button
          variant="ghost"
          size="icon"
          onClick={() => setShowConfig(!showConfig)}
          className="text-white hover:bg-white/10"
        >
          <Settings size={20} />
        </Button>
      </div>

      {/* Main content */}
      <div className="flex-1 flex items-center justify-center p-4">
        <div className="w-full max-w-lg">
          {/* MENU */}
          {flow.currentStep === 'menu' && (
            <div className="text-center space-y-8">
              <div>
                <h1 className="text-4xl font-bold text-white mb-2">
                  {texts.heroTitle || eventConfig?.name || 'Transformación IA'}
                </h1>
                <p className="text-white/60">
                  {texts.heroSubtitle || 'Crea tu imagen con inteligencia artificial'}
                </p>
              </div>
              <Button
                onClick={flow.goNext}
                className="text-lg px-8 py-6 rounded-full"
                style={{ backgroundColor: buttonColor, color: buttonTextColor }}
              >
                {texts.startButton || 'Comenzar'}
              </Button>
            </div>
          )}

          {/* CAPTURE METHOD / CAMERA / UPLOAD / MOBILE */}
          {['capture-method', 'camera', 'upload', 'mobile'].includes(flow.currentStep) && (
            <PhotoInput
              capture={capture}
              onPhotoCaptured={handlePhotoCaptured}
              buttonColor={buttonColor}
              buttonTextColor={buttonTextColor}
              labels={{
                camera: texts.cameraOptionTitle,
                upload: texts.uploadOptionTitle,
                mobile: texts.mobileOptionTitle,
              }}
            />
          )}

          {/* CONFIRM PHOTO */}
          {flow.currentStep === 'confirm-photo' && flow.capturedImage && (
            <ConfirmPhoto
              imageUrl={flow.capturedImage}
              onConfirm={() => {
                // If there's a style-selection step next, go there; otherwise process
                const nextStep = flowConfig.steps[flowConfig.steps.indexOf('confirm-photo') + 1];
                if (nextStep === 'style-selection' || nextStep === 'career-selection' || nextStep === 'name-input' || nextStep === 'item-selection') {
                  flow.goToStep(nextStep);
                } else {
                  handleProcess();
                }
              }}
              onRetake={() => {
                flow.setCapturedImage(null);
                capture.clearCapture();
                flow.goToStep('capture-method');
              }}
              buttonColor={buttonColor}
              buttonTextColor={buttonTextColor}
            />
          )}

          {/* STYLE SELECTION */}
          {flow.currentStep === 'style-selection' && (
            <div className="space-y-6">
              <h2 className="text-xl font-bold text-white text-center">
                {texts.styleSelectionTitle || 'Elige un estilo'}
              </h2>
              <div className="grid grid-cols-2 gap-3">
                {getPrompts().map((prompt, i) => (
                  <Button
                    key={i}
                    onClick={() => handleProcess(prompt)}
                    variant="outline"
                    className="h-auto py-4 px-3 text-left border-white/20 text-white hover:bg-white/10 flex flex-col items-start"
                  >
                    <span className="font-bold">Estilo {i + 1}</span>
                    <span className="text-xs text-white/50 line-clamp-2">{prompt.substring(0, 60)}...</span>
                  </Button>
                ))}
              </div>
              {/* Or process with first prompt directly */}
              {getPrompts().length === 1 && (
                <Button
                  onClick={() => handleProcess()}
                  className="w-full rounded-full py-6 text-lg"
                  style={{ backgroundColor: buttonColor, color: buttonTextColor }}
                >
                  Transformar con IA
                </Button>
              )}
            </div>
          )}

          {/* PROCESSING */}
          {flow.currentStep === 'processing' && (
            <ProcessingScreen
              title={texts.processingTitle}
              subtitle={texts.processingSubtitle}
              buttonColor={buttonColor}
            />
          )}

          {/* RESULT */}
          {flow.currentStep === 'result' && (
            <ResultDisplay
              images={flow.processedImages}
              compositeImage={flow.compositeImage}
              qrCode={flow.qrCodeUrl}
              onReset={flow.resetFlow}
              buttonColor={buttonColor}
              buttonTextColor={buttonTextColor}
            />
          )}
        </div>
      </div>
    </div>
  );
}

// ─── Helpers ───────────────────────────────────────────────────────

function getFlowConfig(type: string) {
  switch (type) {
    case 'aidentiy':
      return FLOW_CONFIGS.identity;
    case 'iris':
    case 'iris-enhanced':
      return FLOW_CONFIGS.iris;
    case 'action-figure':
    case 'action-figure-enhanced':
      return FLOW_CONFIGS.actionFigure;
    case 'event-experience-items':
      return FLOW_CONFIGS.eventItems;
    case 'event-experience-items-name':
      return FLOW_CONFIGS.eventItemsName;
    case 'form-photo-video':
      return FLOW_CONFIGS.formPhotoVideo;
    default:
      return FLOW_CONFIGS.basic;
  }
}

function getConfigEndpoint(experienceType: string, configId: number): string | null {
  switch (experienceType) {
    case 'event':
    case 'event-experience':
    case 'event-experience-items':
    case 'event-experience-items-name':
      return `/api/event-configurations/${configId}`;
    case 'aidentiy':
      return `/api/aidentiy-config`;
    case 'bravecto':
      return `/api/bravecto-config`;
    case 'form-photo-video':
      return `/api/fpv-config`;
    default:
      return null;
  }
}
