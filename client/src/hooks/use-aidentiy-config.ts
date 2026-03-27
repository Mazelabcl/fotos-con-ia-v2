import { useState, useEffect } from 'react';

export interface AidentiyConfig {
  prompts: string[];
  aspectRatio: string;
  safetyTolerance: number;
  selectedModel: string;
  includeBackgroundReplacement: boolean;
  // Interface styling (1080x1920)
  interfaceBackgroundImage: string | null;
  customTexts: {
    heroTitle: string;
    heroSubtitle: string;
    startButton: string;
    methodSelectionTitle: string;
    cameraOptionTitle: string;
    cameraOptionDesc: string;
    uploadOptionTitle: string;
    uploadOptionDesc: string;
    mobileOptionTitle: string;
    mobileOptionDesc: string;
    backButton: string;
    processingTitle: string;
    processingSubtitle: string;
  };
  customColors: {
    cameraColor: string;
    uploadColor: string;
    mobileColor: string;
    heroTitleColor: string;
    heroSubtitleColor: string;
  };
  buttonColor: string;
  buttonTextColor: string;
  // Download branding (1200x1800)
  downloadBackgroundImage: string | null;
  downloadOverlayImage: string | null;
  brandDownloads: boolean;
  // Share branding (1200x1800)
  shareBackgroundImage: string | null;
  shareOverlayImage: string | null;
  brandShares: boolean;
  // Positioning settings (percentage-based)
  positionX: number;
  positionY: number;
  imageSize: number;
  // Advanced generation parameters
  guidanceScale: string;
  numInferenceSteps: number;
  seedValue: number | null;
}

const defaultConfig: AidentiyConfig = {
  prompts: [
    "3D render of a person as a collectible action figure",
    "Person transformed into a stylized toy character",
    "Miniature figurine version of the person",
    "Person as a detailed plastic collectible"
  ],
  aspectRatio: "match_input_image",
  safetyTolerance: 1,
  selectedModel: "flux-kontext-pro",
  includeBackgroundReplacement: false,
  interfaceBackgroundImage: null,
  customTexts: {
    heroTitle: "Transformación AI",
    heroSubtitle: "Crea imágenes profesionales con IA",
    startButton: "Comenzar",
    methodSelectionTitle: "Elige cómo capturar",
    cameraOptionTitle: "Cámara",
    cameraOptionDesc: "Tomar una foto al instante",
    uploadOptionTitle: "Subir Foto",
    uploadOptionDesc: "Importar imagen desde tu dispositivo",
    mobileOptionTitle: "Fotos Móvil",
    mobileOptionDesc: "Conexión directa vía código QR",
    backButton: "Atrás",
    processingTitle: "Creando Magia...",
    processingSubtitle: "La IA está transformando tu imagen"
  },
  customColors: {
    cameraColor: "#3b82f6",
    uploadColor: "#8b5cf6",
    mobileColor: "#ec4899",
    heroTitleColor: "#ffffff",
    heroSubtitleColor: "#ffffff"
  },
  buttonColor: "#3b82f6",
  buttonTextColor: "#ffffff",
  downloadBackgroundImage: null,
  downloadOverlayImage: null,
  brandDownloads: false,
  shareBackgroundImage: null,
  shareOverlayImage: null,
  brandShares: true,
  positionX: 50,
  positionY: 50,
  imageSize: 80,
  guidanceScale: "1.2",
  numInferenceSteps: 30,
  seedValue: null
};

export function useAidentiyConfig() {
  const [config, setConfig] = useState<AidentiyConfig>(defaultConfig);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadConfiguration();

    // Listen for config changes
    window.addEventListener('aidentiy-config-updated', loadConfiguration);

    return () => {
      window.removeEventListener('aidentiy-config-updated', loadConfiguration);
    };
  }, []);

  const loadConfiguration = async () => {
    try {
      const response = await fetch('/api/aidentiy-config');
      if (response.ok) {
        const dbConfig = await response.json();
        if (dbConfig) {
          setConfig({
            prompts: dbConfig.prompts || defaultConfig.prompts,
            aspectRatio: dbConfig.aspectRatio || defaultConfig.aspectRatio,
            safetyTolerance: dbConfig.safetyTolerance || defaultConfig.safetyTolerance,
            selectedModel: dbConfig.selectedModel || defaultConfig.selectedModel,
            includeBackgroundReplacement: dbConfig.includeBackgroundReplacement ?? defaultConfig.includeBackgroundReplacement,
            interfaceBackgroundImage: dbConfig.interfaceBackgroundImage || null,
            customTexts: dbConfig.customTexts || defaultConfig.customTexts,
            customColors: dbConfig.customColors || defaultConfig.customColors,
            buttonColor: dbConfig.buttonColor || defaultConfig.buttonColor,
            buttonTextColor: dbConfig.buttonTextColor || defaultConfig.buttonTextColor,
            downloadBackgroundImage: dbConfig.downloadBackgroundImage || null,
            downloadOverlayImage: dbConfig.downloadOverlayImage || null,
            brandDownloads: dbConfig.brandDownloads ?? defaultConfig.brandDownloads,
            shareBackgroundImage: dbConfig.shareBackgroundImage || null,
            shareOverlayImage: dbConfig.shareOverlayImage || null,
            brandShares: dbConfig.brandShares ?? defaultConfig.brandShares,
            positionX: dbConfig.positionX ?? defaultConfig.positionX,
            positionY: dbConfig.positionY ?? defaultConfig.positionY,
            imageSize: dbConfig.imageSize ?? defaultConfig.imageSize,
            guidanceScale: dbConfig.guidanceScale || defaultConfig.guidanceScale,
            numInferenceSteps: dbConfig.numInferenceSteps || defaultConfig.numInferenceSteps,
            seedValue: dbConfig.seedValue || null
          });
        }
      }
    } catch (error) {
      console.log('Using default Aidentiy configuration');
    } finally {
      setIsLoading(false);
    }
  };

  const getBackgroundStyle = () => {
    if (config.interfaceBackgroundImage) {
      return {
        backgroundImage: `url(${config.interfaceBackgroundImage})`,
        backgroundSize: 'cover',
        backgroundPosition: 'center',
        backgroundRepeat: 'no-repeat',
      };
    }
    
    // Default gradient background
    return {
      background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
    };
  };

  return {
    config,
    isLoading,
    getBackgroundStyle,
    reload: loadConfiguration
  };
}
