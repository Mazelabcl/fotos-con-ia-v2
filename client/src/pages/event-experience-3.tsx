import { useState, useRef, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Camera, Upload, Settings, Download, RotateCcw, Sparkles, Zap, Palette, Image as ImageIcon, Package, AlertCircle, ArrowLeft, Save, RefreshCcw, Smartphone, Printer, Copy } from "lucide-react";
import { useCamera } from "@/hooks/use-camera";
import { useToast } from "@/hooks/use-toast";
import { processImage, removeBackground } from "@/lib/api";
import QRCode from 'qrcode';
import { useMobileUploads } from "@/hooks/use-mobile-uploads";
import MobileUploadsPanel from "@/components/mobile-uploads-panel";

type ExperienceStep = "menu" | "prompt-selection" | "career-selection" | "capture-method" | "camera" | "upload" | "mobile" | "confirm-photo" | "style-selection" | "processing" | "result";

interface StylePreset {
  id: string;
  name: string;
  prompt: string;
  thumbnail?: string;
  icon: string;
}

interface PromptOption {
  id: string;
  name: string;
  description: string;
  prompt: string;
  thumbnail: string;
  icon: string;
}

interface UIConfig {
  backgroundImage?: string;
  primaryColor: string;
  secondaryColor: string;
  textColor: string;
  buttonStyle: string;
  hoverColor: string;
  titleText: string;
  subtitleText: string;
  titleColor: string;
  buttonTextColor: string;
  // Configurable text labels
  selectionTitle: string;
  selectionSubtitle: string;
  noItemsMessage: string;
}

interface UIPreset {
  id: string;
  name: string;
  primaryColor: string;
  secondaryColor: string;
  hoverColor: string;
  textColor: string;
}

interface WorkflowConfig {
  id: string;
  name: string;
  description: string;
  parameters: {
    prompt?: string;
    model?: string;
    referenceImages?: string[];
    aspectRatio?: string;
    numOutputs?: number;
    // Action Figure Enhanced specific
    boxImage?: string;
    overlayImage?: string;
    boxMode?: 'single' | 'multiple';
    careerBoxes?: CareerBox[];
    xPosition?: number;
    yPosition?: number;
    figureSize?: number;
    // Labubu specific
    characterStyle?: string;
    toyAppearance?: boolean;
  };
}

interface CareerBox {
  id: string;
  name: string;
  boxImage: string;
  overlayImage?: string;
  thumbnail?: string;
}

interface ExperienceConfig {
  selectedWorkflow: string;
  autoProcess: boolean;
  showStyleSelection: boolean;
  showCareerSelection: boolean;
  customPrompt: string;
  referenceImages: string[];
  styles: StylePreset[];
  workflows: WorkflowConfig[];
  careerBoxes: CareerBox[];
}

const DEFAULT_STYLES: StylePreset[] = [
  {
    id: "anime",
    name: "Estilo Anime",
    prompt: "Transform into anime character with large expressive eyes, colorful hair, and anime art style",
    icon: "🎨"
  },
  {
    id: "cyberpunk", 
    name: "Cyberpunk",
    prompt: "Transform into cyberpunk character with neon elements, futuristic clothing, and digital effects",
    icon: "🤖"
  },
  {
    id: "fantasy",
    name: "Fantasía",
    prompt: "Transform into fantasy character with magical elements, medieval clothing, and heroic appearance", 
    icon: "⚔️"
  },
  {
    id: "superhero",
    name: "Action Hero", 
    prompt: "Transform into superhero with costume, cape, and powerful heroic appearance",
    icon: "🦸"
  }
];

// COPILOT PROMPTS for Event-3 with Thumbnails
const DEFAULT_COPILOT_PROMPTS: PromptOption[] = [
  {
    id: "action-figure",
    name: "Figura de Acción",
    description: "Transformar en figura de acción coleccionable profesional",
    prompt: "Transform this person into a full-body classic action figure facing directly forward, centered pose, collectible toy aesthetic, detailed molded features, heroic stance, clean background, high-quality professional rendering, plastic toy appearance with articulated joints",
    thumbnail: "/uploads/copilot-action-figure.png",
    icon: "🦸"
  },
  {
    id: "lego-figure",
    name: "Figura Lego", 
    description: "Minifigura de Lego con cuerpo de bloques y cabeza cilíndrica",
    prompt: "Convert the person in the input photo into a 'brick-style minifigure': blocky body, cylindrical head, simple printed face, C-shaped hands, glossy ABS plastic look. Maintain likeness (hair color/style, skin tone). Full-body, neutral pose, slight smile, studio soft light, transparent background. No text or logos.",
    thumbnail: "/uploads/copilot-lego.png", 
    icon: "🧱"
  },
  {
    id: "crochet",
    name: "Crochet",
    description: "Convertir en muñeco amigurumi de crochet",
    prompt: "Render the person as an amigurumi crochet doll: yarn stitches visible, button-like eyes, crocheted hair, tiny sweater and shoes. Maintain likeness. Full-body, centered, transparent background.",
    thumbnail: "/uploads/copilot-crochet.jpg",
    icon: "🧶"
  }
];

const UI_PRESETS: UIPreset[] = [
  {
    id: "green",
    name: "Verde Moderno",
    primaryColor: "#22c55e",
    secondaryColor: "#16a34a",
    hoverColor: "#15803d",
    textColor: "#ffffff"
  },
  {
    id: "blue",
    name: "Azul Profesional",
    primaryColor: "#3b82f6",
    secondaryColor: "#2563eb",
    hoverColor: "#1d4ed8",
    textColor: "#ffffff"
  },
  {
    id: "purple",
    name: "Morado Creativo",
    primaryColor: "#8b5cf6",
    secondaryColor: "#7c3aed",
    hoverColor: "#6d28d9",
    textColor: "#ffffff"
  },
  {
    id: "orange",
    name: "Naranja Energético",
    primaryColor: "#f97316",
    secondaryColor: "#ea580c",
    hoverColor: "#c2410c",
    textColor: "#ffffff"
  }
];

const DEFAULT_WORKFLOWS: WorkflowConfig[] = [
  {
    id: "primer-version",
    name: "Versión Básica",
    description: "Transformación general con múltiples estilos y modelos",
    parameters: {
      prompt: "Transform this person into an amazing character with detailed features and professional quality",
      model: "openai-gpt-image-1",
      aspectRatio: "9:16",
      numOutputs: 1
    }
  },
  {
    id: "action-figure",
    name: "Figura de Acción",
    description: "Crear figura de acción coleccionable con fondo blanco",
    parameters: {
      prompt: "Transform into collectible action figure with white background, plastic toy appearance, detailed costume",
      model: "openai-gpt-image-1",
      aspectRatio: "9:16"
    }
  },
  {
    id: "action-figure-enhanced",
    name: "Figura de Acción Avanzada",
    description: "Figura de acción con empaque personalizado e integración",
    parameters: {
      prompt: "Transform this person into a full-body classic plasticine action figure facing directly forward, centered pose, collectible toy aesthetic, detailed molded features",
      model: "openai-gpt-image-1",
      aspectRatio: "9:16",
      boxImage: "",
      xPosition: 50,
      yPosition: 40,
      figureSize: 60
    }
  },
  {
    id: "labubu-style",
    name: "Estilo Labubu",
    description: "Transformación a personaje Labubu con características adorables",
    parameters: {
      prompt: "Transform this person into a Labubu monster character by Kasing Lung. Apply the distinctive Labubu features: large protruding vampire fangs, pointed elf ears, pale monster skin, big innocent round eyes, soft plush toy texture, mischievous cute expression. Maintain the original pose, clothing style, and background setting while converting the person into this beloved monster elf character",
      model: "openai-gpt-image-1",
      aspectRatio: "9:16",
      characterStyle: "simple",
      toyAppearance: true
    }
  }
];

// CLIENT 3 CONFIGURATION - 50% Different
const CLIENT_CONFIG = {
  id: "client-3",
  name: "Cliente 3 - Premium",
  primaryColor: "#7c3aed", // Purple
  secondaryColor: "#6d28d9",
  hoverColor: "#5b21b6",
  titleText: "¡EXPERIENCIA PREMIUM!",
  subtitleText: "Transformación AI de próxima generación - Cliente 3",
  isPremium: true,
  hasAdvancedFeatures: true
};

export default function EventExperienceClient3() {
  const [currentStep, setCurrentStep] = useState<ExperienceStep>("menu");
  const [showConfig, setShowConfig] = useState(false);
  
  // Load saved configs when config panel opens
  useEffect(() => {
    if (showConfig) {
      loadSavedConfigurations();
    }
  }, [showConfig]);
  const [capturedImage, setCapturedImage] = useState<string | null>(null);
  const [selectedStyle, setSelectedStyle] = useState<string | null>(null);
  const [processedImage, setProcessedImage] = useState<string | null>(null);
  const [processedImages, setProcessedImages] = useState<string[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [subjectAnalysis, setSubjectAnalysis] = useState<string | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  
  // Configuration states - CLIENT 3 PREMIUM
  const [uiConfig, setUIConfig] = useState<UIConfig>({
    primaryColor: CLIENT_CONFIG.primaryColor,
    secondaryColor: CLIENT_CONFIG.secondaryColor, 
    hoverColor: CLIENT_CONFIG.hoverColor,
    textColor: "#ffffff",
    buttonStyle: "rounded",
    titleText: CLIENT_CONFIG.titleText,
    subtitleText: CLIENT_CONFIG.subtitleText,
    titleColor: "#ffffff",
    buttonTextColor: "#ffffff",
    selectionTitle: "Selecciona tu Experiencia Premium",
    selectionSubtitle: "Elige tu transformación de lujo personalizada",
    noItemsMessage: "Experiencias premium en preparación."
  });
  
  const [experienceConfig, setExperienceConfig] = useState<ExperienceConfig>({
    selectedWorkflow: "action-figure-enhanced",
    autoProcess: true,
    showStyleSelection: false,
    showCareerSelection: true,
    customPrompt: "",
    referenceImages: [],
    styles: DEFAULT_STYLES,
    workflows: DEFAULT_WORKFLOWS.map(w => ({
      ...w,
      parameters: {
        ...w.parameters,
        // Set Flux Kontext Pro as default for Action Figure Enhanced
        model: w.id === "action-figure-enhanced" ? "flux-kontext-pro" : w.parameters.model || "openai-gpt-image-1"
      }
    })),
    careerBoxes: []
  });
  
  const [selectedCareer, setSelectedCareer] = useState<string | null>(null);
  const [qrCodeUrl, setQrCodeUrl] = useState<string>("");
  const [configName, setConfigName] = useState<string>(CLIENT_CONFIG.name + " - " + new Date().toLocaleDateString());
  const [savedConfigs, setSavedConfigs] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [selectedMobileUploadId, setSelectedMobileUploadId] = useState<string>('');
  
  // COPILOT HYBRID WORKFLOW STATES
  const [workflowMode, setWorkflowMode] = useState<'hybrid' | 'full'>('hybrid'); // Default to hybrid for Copilot
  const [selectedPrompt, setSelectedPrompt] = useState<PromptOption | null>(null);
  const [copiedPrompt, setCopiedPrompt] = useState<string>('');
  const [copilotPrompts, setCopilotPrompts] = useState<PromptOption[]>(DEFAULT_COPILOT_PROMPTS);

  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const backgroundInputRef = useRef<HTMLInputElement>(null);
  const boxImageInputRef = useRef<HTMLInputElement>(null);
  const overlayImageInputRef = useRef<HTMLInputElement>(null);
  const referenceImagesInputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();
  const { uploads } = useMobileUploads();

  // Analyze image subjects using AI
  const analyzeImageSubjects = async (imageData: string) => {
    setIsAnalyzing(true);
    try {
      const response = await fetch('/api/analyze-image', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ image: imageData })
      });

      if (response.ok) {
        const result = await response.json();
        setSubjectAnalysis(result.analysis);
        
        // Display notification with detected subjects
        toast({
          title: "Sujeto Detectado",
          description: `He identificado: ${result.analysis}`,
          duration: 4000,
        });
        
        console.log("🔍 Subject analysis:", result.analysis);
        return result.analysis;
      } else {
        console.error("Failed to analyze image:", await response.text());
      }
    } catch (error) {
      console.error("Error analyzing image:", error);
    } finally {
      setIsAnalyzing(false);
    }
    return null;
  };

  // Generate subject-optimized prompt based on detected subjects
  const customizePromptForSubject = (basePrompt: string, subjectAnalysis: string | null): string => {
    if (!subjectAnalysis) return basePrompt;
    
    const subjects = subjectAnalysis.toLowerCase();
    
    // Subject-specific enhancement additions that preserve the configured base prompt
    let enhancement = "";
    
    if (subjects.includes('woman') || subjects.includes('women') || subjects.includes('female')) {
      enhancement = " Create an elegant feminine silhouette with a toned athletic build, graceful proportions, slim waist definition, and soft refined facial features. Emphasize a confident yet graceful posture with smooth plasticine textures.";
    } else if (subjects.includes('man') || subjects.includes('men') || subjects.includes('male')) {
      enhancement = " Design with an athletic masculine build, broad shoulders, defined chest, strong confident stance, and sharp facial features. Maintain a heroic action figure aesthetic with clean molded muscle definition.";
    } else if (subjects.includes('dog') || subjects.includes('cat') || subjects.includes('pet')) {
      // For pets, we need a different approach but can still use base prompt as starting point
      enhancement = " Transform into a cute collectible pet figure with detailed molded fur textures and adorable cartoon-like features.";
    } else if (subjects.includes('people') || subjects.includes('group')) {
      enhancement = " For multiple subjects, create individual figures maintaining distinct characteristics while ensuring consistent aesthetic and proportional sizing.";
    } else {
      // Default enhancement for unclear subjects
      enhancement = " Create with balanced athletic proportions suitable for the detected subject type, maintaining recognizable facial features and confident posture.";
    }
    
    // Combine the configured base prompt with subject-specific enhancement
    return `${basePrompt}${enhancement}`;
  };
  
  const { stream, isActive, startCamera, stopCamera, capturePhoto, error } = useCamera(videoRef);

  // CLIENT 3: Load client-specific configuration on component mount
  useEffect(() => {
    loadActiveConfiguration();
  }, []);

  // Auto-start camera when step changes to camera and video element is ready
  useEffect(() => {
    if (currentStep === "camera" && videoRef.current && !isActive && !stream) {
      console.log("Camera step detected, starting camera automatically");
      startCamera().catch(err => {
        console.error("Auto camera start failed:", err);
      });
    }
  }, [currentStep, isActive, stream, startCamera]);

  const loadActiveConfiguration = async () => {
    try {
      // CLIENT 3: Always prioritize database for remote operator support
      console.log("🔄 Loading configuration for", CLIENT_CONFIG.name, "- Client ID:", CLIENT_CONFIG.id);
      
      const response = await fetch('/api/event-configurations/active?client=' + CLIENT_CONFIG.id);
      if (response.ok) {
        const config = await response.json();
        console.log("✅ Found remote configuration:", config.name);
        
        // Load config back properly - merge with defaults to preserve missing properties
        setUIConfig({
          ...uiConfig, // Start with current defaults
          ...config.uiConfig // Override with saved values
        });
        
        setExperienceConfig({
          ...experienceConfig,
          ...config.experienceConfig,
          careerBoxes: config.careerBoxes || [],
          // Merge workflows to preserve defaults for missing properties
          workflows: config.experienceConfig?.workflows?.map(savedWorkflow => {
            const defaultWorkflow = experienceConfig.workflows.find(dw => dw.id === savedWorkflow.id);
            return {
              ...defaultWorkflow, // Start with defaults
              ...savedWorkflow, // Override with saved data
              parameters: {
                ...defaultWorkflow?.parameters, // Start with default parameters
                ...savedWorkflow.parameters // Override with saved parameters
              }
            };
          }) || experienceConfig.workflows
        });
        setConfigName(config.name);
        
        // Save to localStorage as backup
        localStorage.setItem(`eventConfig_${CLIENT_CONFIG.id}`, JSON.stringify(config));
      } else {
        console.log("❌ No database config, checking localStorage backup...");
        
        // Try localStorage backup
        const stored = localStorage.getItem(`eventConfig_${CLIENT_CONFIG.id}`);
        if (stored) {
          try {
            const config = JSON.parse(stored);
            console.log("📱 Using localStorage backup");
            setUIConfig({ ...uiConfig, ...config.uiConfig });
            setExperienceConfig({ 
              ...experienceConfig, 
              ...config.experienceConfig,
              careerBoxes: config.careerBoxes || []
            });
            setConfigName(config.name);
          } catch (e) {
            console.warn("Invalid localStorage, using defaults");
          }
        } else {
          console.log("🎯 Using default configuration for", CLIENT_CONFIG.name);
        }
      }
    } catch (error) {
      console.error("❌ Configuration load failed:", error);
      // Keep client-specific defaults
    }
  };

  const saveConfiguration = async () => {
    setIsLoading(true);
    try {
      console.log("💾 Saving configuration with permanent image storage...");
      
      // Upload any base64 images to permanent storage first
      let backgroundImage = uiConfig.backgroundImage;
      if (backgroundImage?.startsWith('data:image/')) {
        console.log("📷 Uploading background image to permanent storage...");
        const uploadResponse = await fetch('/api/upload-image', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ imageData: backgroundImage, prefix: 'background' })
        });
        if (uploadResponse.ok) {
          const { imageUrl } = await uploadResponse.json();
          backgroundImage = imageUrl;
          console.log("✅ Background image saved permanently");
        }
      }
      
      const processedUIConfig = {
        backgroundImage: backgroundImage, // Now a permanent URL
        titleText: uiConfig.titleText,
        subtitleText: uiConfig.subtitleText,
        primaryColor: uiConfig.primaryColor,
        styles: []
      };

      const processedExperienceConfig = {
        selectedWorkflow: experienceConfig.selectedWorkflow,
        workflows: experienceConfig.workflows.map(w => ({
          id: w.id,
          name: w.name,
          parameters: {
            ...w.parameters, // Preserve ALL parameters including prompt
            // Ensure positioning data is preserved
            xPosition: w.parameters.xPosition,
            yPosition: w.parameters.yPosition,
            figureSize: w.parameters.figureSize
          }
        }))
      };

      // Upload career box images to permanent storage
      const processedCareerBoxes = [];
      for (const box of experienceConfig.careerBoxes) {
        let boxImage = box.boxImage;
        let thumbnail = box.thumbnail;
        
        // Upload box image if base64
        if (boxImage?.startsWith('data:image/')) {
          console.log(`📷 Uploading ${box.name} box image to permanent storage...`);
          const uploadResponse = await fetch('/api/upload-image', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ imageData: boxImage, prefix: `box_${box.id}` })
          });
          if (uploadResponse.ok) {
            const { imageUrl } = await uploadResponse.json();
            boxImage = imageUrl;
            console.log(`✅ ${box.name} box image saved permanently`);
          }
        }
        
        // Upload thumbnail if base64
        if (thumbnail?.startsWith('data:image/')) {
          console.log(`📷 Uploading ${box.name} thumbnail to permanent storage...`);
          const uploadResponse = await fetch('/api/upload-image', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ imageData: thumbnail, prefix: `thumb_${box.id}` })
          });
          if (uploadResponse.ok) {
            const { imageUrl } = await uploadResponse.json();
            thumbnail = imageUrl;
            console.log(`✅ ${box.name} thumbnail saved permanently`);
          }
        }
        
        processedCareerBoxes.push({
          id: box.id,
          name: box.name,
          boxImage: boxImage, // Now permanent URLs
          thumbnail: thumbnail // Now permanent URLs
        });
      }

      const configData = {
        name: configName,
        uiConfig: processedUIConfig,
        experienceConfig: processedExperienceConfig,
        careerBoxes: processedCareerBoxes,
        isActive: true,
        clientId: CLIENT_CONFIG.id // CLIENT 3: Automatically assign client ID
      };

      const payloadSize = JSON.stringify(configData).length;
      console.log(`✓ STABLE SAVE: ${Math.round(payloadSize/1024)}KB payload (text only)`);

      const response = await fetch('/api/event-configurations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(configData)
      });
      
      // Handle timeout and connection errors
      if (!response.ok) {
        let errorMessage = `HTTP ${response.status}`;
        try {
          const errorData = await response.text(); // Use text() instead of json() to handle incomplete JSON
          if (errorData) {
            const parsedError = JSON.parse(errorData);
            errorMessage = parsedError.message || errorMessage;
          }
        } catch (parseError) {
          // If JSON parsing fails, use status text
          errorMessage = response.statusText || errorMessage;
        }
        throw new Error(errorMessage);
      }

      // If we get here, response was ok
      toast({
        title: "Configuración guardada",
        description: `"${configName}" se guardó correctamente y está activa`,
      });
      loadSavedConfigurations();
    } catch (error) {
      console.error("Configuration save error:", error);
      toast({
        title: "Error",
        description: "No se pudo guardar la configuración: " + error.message,
        variant: "destructive"
      });
    } finally {
      setIsLoading(false);
    }
  };

  const loadSavedConfigurations = async () => {
    try {
      const response = await fetch('/api/event-configurations');
      if (response.ok) {
        const configs = await response.json();
        setSavedConfigs(configs);
      }
    } catch (error) {
      console.error("Failed to load configurations:", error);
    }
  };

  const loadConfiguration = async (configId: number) => {
    setIsLoading(true);
    try {
      const response = await fetch(`/api/event-configurations/${configId}`);
      if (response.ok) {
        const config = await response.json();
        setUIConfig(config.uiConfig);
        // Ensure workflows and styles exist when loading configuration
        setExperienceConfig({
          ...config.experienceConfig,
          workflows: config.experienceConfig.workflows || DEFAULT_WORKFLOWS.map(w => ({
            ...w,
            parameters: {
              ...w.parameters,
              model: w.id === "action-figure-enhanced" ? "flux-kontext-pro" : w.parameters.model || "openai-gpt-image-1"
            }
          })),
          styles: config.experienceConfig.styles || DEFAULT_STYLES
        });
        setConfigName(config.name);
        
        // Set as active for this client only in database
        await fetch(`/api/event-configurations/${configId}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ isActive: true, clientId: CLIENT_CONFIG.id })
        });

        toast({
          title: "Configuración cargada",
          description: `"${config.name}" está ahora activa`,
        });
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "No se pudo cargar la configuración",
        variant: "destructive"
      });
    } finally {
      setIsLoading(false);
    }
  };

  const getSelectedWorkflow = () => {
    return experienceConfig.workflows.find(w => w.id === experienceConfig.selectedWorkflow);
  };

  const updateWorkflowParameter = (key: string, value: any) => {
    const updatedWorkflows = experienceConfig.workflows.map(w => 
      w.id === experienceConfig.selectedWorkflow 
        ? { ...w, parameters: { ...w.parameters, [key]: value } }
        : w
    );
    setExperienceConfig(prev => ({ 
      ...prev, 
      workflows: updatedWorkflows 
    }));
  };

  const handleStartExperience = () => {
    // For Client 3 (Copilot), show prompt selection first in hybrid mode
    if (workflowMode === 'hybrid') {
      setCurrentStep("prompt-selection");
    } else {
      const workflow = getSelectedWorkflow();
      if (workflow?.parameters.boxMode === 'multiple' && workflow?.parameters.careerBoxes?.length > 0) {
        setCurrentStep("career-selection");
      } else {
        setCurrentStep("capture-method");
      }
    }
  };

  const handleCameraOption = async () => {
    setCurrentStep("camera");
    console.log("Switching to camera step, isActive:", isActive);
    
    // Wait for the next tick to ensure the video element is mounted
    setTimeout(async () => {
      try {
        await startCamera();
      } catch (err) {
        console.error("Failed to start camera:", err);
      }
    }, 100);
  };

  const handleUploadOption = () => {
    // For Copilot workflow, show dedicated upload step
    if (workflowMode === 'hybrid') {
      setCurrentStep("copilot-upload");
    } else {
      setCurrentStep("upload");
      // Small delay to ensure DOM is ready
      setTimeout(() => {
        fileInputRef.current?.click();
      }, 100);
    }
  };

  const handleMobileOption = () => {
    setCurrentStep("mobile");
  };

  const handleCameraCapture = async () => {
    const photo = capturePhoto(canvasRef);
    if (photo) {
      setCapturedImage(photo);
      setCurrentStep("confirm-photo");
      stopCamera();
      
      // Analyze the captured image subjects
      await analyzeImageSubjects(photo);
    }
  };

  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) {
      console.log("No file selected");
      return;
    }

    if (!file.type.startsWith('image/')) {
      toast({
        title: "Archivo Inválido",
        description: "Por favor selecciona una imagen",
        variant: "destructive",
      });
      return;
    }

    console.log("📸 Processing uploaded file:", file.name, "Size:", file.size);

    const reader = new FileReader();
    reader.onload = async (e) => {
      const result = e.target?.result as string;
      console.log("📸 File read successfully, data length:", result.length);
      setCapturedImage(result);
      setCurrentStep("confirm-photo");
      
      // Analyze the uploaded image subjects
      await analyzeImageSubjects(result);
    };
    reader.onerror = (error) => {
      console.error("FileReader error:", error);
      toast({
        title: "Error de Lectura",
        description: "No se pudo leer el archivo. Intenta de nuevo.",
        variant: "destructive",
      });
    };
    reader.readAsDataURL(file);
    
    // Clear the input to allow re-uploading the same file
    event.target.value = '';
  };

  const handleBackgroundUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e) => {
      const result = e.target?.result as string;
      setUIConfig(prev => ({ ...prev, backgroundImage: result }));
    };
    reader.readAsDataURL(file);
  };

  const handleBoxImageUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e) => {
      const result = e.target?.result as string;
      updateWorkflowParameter('boxImage', result);
    };
    reader.readAsDataURL(file);
  };

  const handleOverlayImageUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e) => {
      const result = e.target?.result as string;
      updateWorkflowParameter('overlayImage', result);
    };
    reader.readAsDataURL(file);
  };

  const handleReferenceImagesUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files || []);
    const maxFiles = 5;
    
    if (files.length > maxFiles) {
      toast({
        title: "Demasiadas imágenes",
        description: `Máximo ${maxFiles} imágenes de referencia`,
        variant: "destructive",
      });
      return;
    }

    Promise.all(
      files.map(file => {
        return new Promise<string>((resolve) => {
          const reader = new FileReader();
          reader.onload = (e) => resolve(e.target?.result as string);
          reader.readAsDataURL(file);
        });
      })
    ).then(results => {
      updateWorkflowParameter('referenceImages', results);
    });
  };

  const handleConfirmPhoto = () => {
    // For both workflows, check if we need career/box selection first
    const workflow = getSelectedWorkflow();
    if (workflow?.parameters.boxMode === 'multiple' && workflow?.parameters.careerBoxes?.length > 0 && !selectedCareer) {
      setCurrentStep("career-selection");
    } else if (experienceConfig.showStyleSelection) {
      setCurrentStep("style-selection");
    } else {
      handleProcess();
    }
  };

  const handleRetakePhoto = () => {
    setCapturedImage(null);
    setCurrentStep("capture-method");
  };

  const handleStyleSelect = (styleId: string) => {
    setSelectedStyle(styleId);
    handleProcess(styleId);
  };

  const handleProcess = async (styleId?: string) => {
    // Default to using state if no careerId provided
    return handleProcessWithCareer(selectedCareer || '', styleId);
  };

  const handleProcessWithCareer = async (careerId: string, styleId?: string) => {
    if (!capturedImage) return;

    const selectedWorkflow = getSelectedWorkflow();
    if (!selectedWorkflow) return;

    let prompt = experienceConfig.customPrompt || selectedWorkflow.parameters.prompt || "Transform this person into an amazing character";
    
    if (styleId) {
      const style = experienceConfig.styles.find(s => s.id === styleId);
      if (style) {
        prompt = style.prompt;
      }
    }

    // Apply subject-specific prompt customization for action figure workflows
    if (experienceConfig.selectedWorkflow === "action-figure-enhanced" || 
        experienceConfig.selectedWorkflow === "action-figure") {
      prompt = customizePromptForSubject(prompt, subjectAnalysis);
      console.log("🎯 Using subject-optimized prompt:", prompt);
    }

    setCurrentStep("processing");
    setIsProcessing(true);

    try {
      // For Copilot hybrid mode, skip AI transformation and go directly to background removal + box placement
      if (workflowMode === 'hybrid') {
        await handleCopilotHybridProcess(selectedWorkflow, careerId);
      }
      // For Action Figure Enhanced workflow, handle two-step process
      else if (experienceConfig.selectedWorkflow === "action-figure-enhanced") {
        await handleActionFigureEnhancedProcess(prompt, selectedWorkflow);
      } else {
        // Standard single-step process - use reference images for workflows that support them
        const shouldUseReferenceImages = experienceConfig.selectedWorkflow === "labubu-style" || 
                                       experienceConfig.selectedWorkflow === "primer-version";
        
        // For Labubu workflow, use multi-image model if reference images are present (like manual version)
        let modelToUse = selectedWorkflow.parameters.model || "openai-gpt-image-1";
        if (experienceConfig.selectedWorkflow === "labubu-style" && experienceConfig.referenceImages.length > 0) {
          modelToUse = "multi-image-kontext-max";
        }
        
        const result = await processImage({
          prompt: prompt,
          input_image: capturedImage,
          reference_images: shouldUseReferenceImages && experienceConfig.referenceImages.length > 0 ? experienceConfig.referenceImages : undefined,
          model: modelToUse,
          aspect_ratio: selectedWorkflow.parameters.aspectRatio || "9:16",
          safety_tolerance: 1,
          output_format: "png",
          num_outputs: selectedWorkflow.parameters.numOutputs || 1
        });
        
        setProcessedImage(result.processedImageUrl);
        if (result.processedImageUrls && result.processedImageUrls.length > 1) {
          setProcessedImages(result.processedImageUrls);
        } else {
          setProcessedImages([result.processedImageUrl]);
        }
        
        // Generate QR code for mobile download - MUST BE NON-BLOCKING
        console.log("📱 Attempting to generate QR code for:", result.processedImageUrl);
        setTimeout(async () => {
          try {
            // For external URLs (like Replicate), use directly
            const qrUrl = await QRCode.toDataURL(result.processedImageUrl, {
              width: 128,
              margin: 1,
              color: { dark: '#000000', light: '#ffffff' }
            });
            setQrCodeUrl(qrUrl);
            console.log("📱 QR code generated successfully");
          } catch (error) {
            console.log("📱 QR code generation failed (non-critical):", error);
          }
        }, 100);
        
        setCurrentStep("result");
      }
    } catch (error) {
      console.error("Processing failed:", error);
      toast({
        title: "Error de Procesamiento",
        description: "Algo salió mal. Por favor intenta de nuevo.",
        variant: "destructive",
      });
      setCurrentStep("confirm-photo");
    } finally {
      setIsProcessing(false);
    }
  };

  const handleCopilotHybridProcess = async (workflow: WorkflowConfig, careerId?: string) => {
    if (!capturedImage) return;

    try {
      console.log("🤖 Copilot Hybrid Mode: Skipping AI transformation, direct to background removal + box placement");

      // Step 1: Remove background from Copilot figure (no AI transformation)
      toast({
        title: "🎨 Preparando Figura de Copilot",
        description: "Removiendo fondo para el empaque...",
      });

      const backgroundRemovalResult = await removeBackground({
        input_image: capturedImage
      });

      toast({
        title: "📦 Añadiendo Empaque de Caja",
        description: "Posicionando tu figura de Copilot en la caja...",
      });

      // Step 2: Composite with box - use provided career or selected career box or configured box
      let boxImage = workflow.parameters.boxImage;
      const currentCareer = careerId || selectedCareer;
      
      // If career is provided/selected, use that box instead
      if (currentCareer && workflow.parameters.careerBoxes?.length > 0) {
        const selectedCareerBox = workflow.parameters.careerBoxes.find((box: any) => box.id === currentCareer);
        if (selectedCareerBox) {
          boxImage = selectedCareerBox.boxImage;
        }
      }
      
      console.log("📦 Box image for Copilot processing:", boxImage ? "configured" : "not found");
      console.log("📦 Using career ID:", currentCareer);
      console.log("📦 Available career boxes:", workflow.parameters.careerBoxes?.length || 0);
      
      // If no box image is found, redirect to career selection
      if (!boxImage) {
        console.log("📦 No box image found, redirecting to career selection");
        setCurrentStep("career-selection");
        return;
      }
      
      if (boxImage) {
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        if (!ctx) throw new Error('Canvas context not available');

        canvas.width = 1200;
        canvas.height = 1800;

        // Load and draw box image
        const boxImg = new Image();
        boxImg.crossOrigin = 'anonymous';
        await new Promise((resolve, reject) => {
          boxImg.onload = resolve;
          boxImg.onerror = reject;
          boxImg.src = boxImage!;
        });
        ctx.drawImage(boxImg, 0, 0, canvas.width, canvas.height);

        // Load and draw figure on top with positioning
        const figureImg = new Image();
        figureImg.crossOrigin = 'anonymous';
        await new Promise((resolve, reject) => {
          figureImg.onload = resolve;
          figureImg.onerror = (error) => {
            console.error("Failed to load figure image:", error);
            reject(error);
          };
          figureImg.src = backgroundRemovalResult.processedImageUrl;
        });
        
        // Calculate figure positioning using workflow parameters (set good defaults)
        const figureSize = workflow.parameters.figureSize || 45;  // Slightly smaller default
        const xPos = workflow.parameters.xPosition || 50;         // Centered horizontally
        const yPos = workflow.parameters.yPosition || 35;         // Slightly higher than center
        
        // Get the natural dimensions of the figure image
        const aspectRatio = figureImg.width / figureImg.height;
        
        // Calculate dimensions maintaining aspect ratio and centering
        let figureWidth, figureHeight;
        const maxWidth = canvas.width * (figureSize / 100);
        const maxHeight = canvas.height * (figureSize / 100);
        
        if (aspectRatio > 1) {
          // Wide image: fit by width
          figureWidth = Math.min(maxWidth, maxHeight * aspectRatio);
          figureHeight = figureWidth / aspectRatio;
        } else {
          // Tall image: fit by height
          figureHeight = Math.min(maxHeight, maxWidth / aspectRatio);
          figureWidth = figureHeight * aspectRatio;
        }
        
        // Center the figure using the positioning parameters
        const figureX = (canvas.width * xPos / 100) - (figureWidth / 2);
        const figureY = (canvas.height * yPos / 100) - (figureHeight / 2);
        
        console.log(`🖼️ Figure positioning: ${figureWidth}x${figureHeight} at (${figureX}, ${figureY}), aspect ratio: ${aspectRatio}`);
        
        ctx.drawImage(figureImg, figureX, figureY, figureWidth, figureHeight);

        // Convert composite to data URL
        const compositeDataUrl = canvas.toDataURL('image/png');
        
        if (!compositeDataUrl || compositeDataUrl === 'data:,') {
          throw new Error('Failed to generate composite image');
        }
        
        // Save composite image to server for QR code generation
        console.log("📱 Saving composite image to server for QR code");
        const saveResponse = await fetch('/api/save-image', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            imageData: compositeDataUrl,
          }),
        });
        
        if (!saveResponse.ok) {
          throw new Error(`Failed to save image: ${saveResponse.status}`);
        }
        
        const saveResult = await saveResponse.json();
        const fullServerUrl = `${window.location.origin}${saveResult.imageUrl}`;
        
        // Set the composite as the final result
        setProcessedImage(compositeDataUrl);
        setProcessedImages([compositeDataUrl]);
        
        console.log("✅ Composite image created successfully");
        
        // Generate QR code for the composite image (server URL)
        console.log("📱 Image saved to server, generating QR code for:", fullServerUrl);
        setTimeout(async () => {
          try {
            const qrUrl = await QRCode.toDataURL(fullServerUrl, {
              width: 128,
              margin: 1,
              color: { dark: '#000000', light: '#ffffff' }
            });
            setQrCodeUrl(qrUrl);
            console.log("📱 QR code generated successfully for composite");
          } catch (error) {
            console.log("📱 QR code generation failed (non-critical):", error);
          }
        }, 100);
      } else {
        // No box image configured, just use background removed figure
        console.log("⚠️ No box image configured, using background removed figure only");
        setProcessedImage(backgroundRemovalResult.processedImageUrl);
        setProcessedImages([backgroundRemovalResult.processedImageUrl]);
        
        // Generate QR code for background removed image
        console.log("📱 Attempting to generate QR code for background removed image");
        setTimeout(async () => {
          try {
            const qrUrl = await QRCode.toDataURL(backgroundRemovalResult.processedImageUrl, {
              width: 128,
              margin: 1,
              color: { dark: '#000000', light: '#ffffff' }
            });
            setQrCodeUrl(qrUrl);
            console.log("📱 QR code generated successfully for background removed");
          } catch (error) {
            console.log("📱 QR code generation failed (non-critical):", error);
          }
        }, 100);
      }

      console.log("✅ Copilot Hybrid processing completed, setting result step");
      setCurrentStep("result");
      
    } catch (error) {
      console.error("❌ Copilot Hybrid processing error:", error);
      toast({
        title: "Error en Proceso Copilot",
        description: "Error al procesar la figura de Copilot. Por favor intenta de nuevo.",
        variant: "destructive",
      });
      // Return to appropriate step based on workflow mode
      if (workflowMode === 'hybrid') {
        setCurrentStep("copilot-upload");
      } else {
        setCurrentStep("confirm-photo");
      }
    }
  };

  const handleActionFigureEnhancedProcess = async (prompt: string, workflow: WorkflowConfig) => {
    if (!capturedImage) return;

    try {
      // Apply subject-specific prompt optimization
      const optimizedPrompt = customizePromptForSubject(prompt, subjectAnalysis);
      console.log("🎯 Action Figure Enhanced using optimized prompt:", optimizedPrompt);
      
      // Step 1: Create the action figure (exactly like the manual version)
      toast({
        title: "🔥 Creando tu Figura de Acción",
        description: "Moldeando tu modelo 3D personalizado...",
      });

      const transformResult = await processImage({
        prompt: optimizedPrompt.trim(),
        input_image: capturedImage,
        model: workflow.parameters.model || "openai-gpt-image-1",
        aspect_ratio: workflow.parameters.aspectRatio || "9:16",
        safety_tolerance: 1,
        output_format: "jpg"
      });

      // Step 2: Remove background (exactly like the manual version)
      toast({
        title: "🎨 Iniciando Proceso de Pintura",
        description: "Preparando acabados finales...",
      });

      const backgroundRemovalResult = await removeBackground({
        input_image: transformResult.processedImageUrl
      });

      toast({
        title: "⚡ ¡Figura de Acción Saliendo del Horno!",
        description: "Tu coleccionable personalizado está listo para empacar",
      });

      // Step 3: Composite with box - use selected career box or configured box
      let boxImage = workflow.parameters.boxImage;
      
      // If career is selected, use that box instead
      if (selectedCareer && workflow.parameters.careerBoxes?.length > 0) {
        const selectedCareerBox = workflow.parameters.careerBoxes.find((box: any) => box.id === selectedCareer);
        if (selectedCareerBox) {
          boxImage = selectedCareerBox.boxImage;
        }
      }
      
      if (boxImage) {
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        if (!ctx) throw new Error('Canvas context not available');

        canvas.width = 1200;
        canvas.height = 1800;

        // Load and draw box image
        const boxImg = new Image();
        boxImg.crossOrigin = 'anonymous';
        await new Promise((resolve, reject) => {
          boxImg.onload = resolve;
          boxImg.onerror = reject;
          boxImg.src = boxImage!
        });
        ctx.drawImage(boxImg, 0, 0, canvas.width, canvas.height);

        // Load and draw action figure
        const figureImg = new Image();
        figureImg.crossOrigin = 'anonymous';
        await new Promise((resolve, reject) => {
          figureImg.onload = resolve;
          figureImg.onerror = reject;
          figureImg.src = backgroundRemovalResult.processedImageUrl;
        });

        // Calculate position and size using exact 752x1392 dimensions
        const figureSize = (workflow.parameters.figureSize || 60) / 100;
        const xPos = ((workflow.parameters.xPosition || 50) / 100) * canvas.width;
        const yPos = ((workflow.parameters.yPosition || 40) / 100) * canvas.height;
        const figureWidth = 752 * figureSize;  // Exact figure width
        const figureHeight = 1392 * figureSize; // Exact figure height

        ctx.drawImage(
          figureImg,
          xPos - figureWidth / 2,
          yPos - figureHeight / 2,
          figureWidth,
          figureHeight
        );

        // Load and draw overlay if available
        let overlayImage = workflow.parameters.overlayImage;
        
        // For multiple career mode, get overlay from selected career box
        if (workflow.parameters.boxMode === 'multiple' && workflow.parameters.careerBoxes && workflow.parameters.careerBoxes.length > 0) {
          // Use the first career box overlay for now (you might want to add career selection logic)
          overlayImage = workflow.parameters.careerBoxes[0].overlayImage || overlayImage;
        }
        
        if (overlayImage) {
          const overlayImg = new Image();
          overlayImg.crossOrigin = 'anonymous';
          await new Promise((resolve, reject) => {
            overlayImg.onload = resolve;
            overlayImg.onerror = reject;
            overlayImg.src = overlayImage!;
          });

          // Draw overlay covering the entire canvas (1200x1800)
          ctx.drawImage(overlayImg, 0, 0, canvas.width, canvas.height);
        }

        const compositeDataUrl = canvas.toDataURL('image/png');
        setProcessedImage(compositeDataUrl);
        
        // Save image to server and generate QR code with server URL
        console.log("📱 Saving composite image to server for QR code");
        setTimeout(async () => {
          try {
            // Save the composite image to server
            const response = await fetch('/api/save-image', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ imageData: compositeDataUrl })
            });
            
            if (response.ok) {
              const { imageUrl } = await response.json();
              // Create full URL for QR code - use current domain
              const fullImageUrl = `${window.location.origin}${imageUrl}`;
              console.log("📱 Image saved to server, generating QR code for:", fullImageUrl);
              
              const qrUrl = await QRCode.toDataURL(fullImageUrl, {
                width: 128,
                margin: 1,
                color: { dark: '#000000', light: '#ffffff' }
              });
              setQrCodeUrl(qrUrl);
              console.log("📱 QR code generated successfully for composite");

              // Save complete transformation to database for gallery
              try {
                await fetch('/api/save-event-transformation', {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({
                    originalImageUrl: capturedImage,
                    processedImageUrl: backgroundRemovalResult.processedImageUrl,
                    compositeImageUrl: imageUrl,
                    prompt: workflow.parameters.prompt || "Action Figure Enhanced",
                    model: workflow.parameters.model || "flux-kontext-pro",
                    aspectRatio: "9:16",
                    safetyTolerance: "1",
                    configType: "event-experience-3"
                  })
                });
                console.log("💾 Transformation saved to database for gallery");
              } catch (dbError) {
                console.log("💾 Database save failed (non-critical):", dbError);
              }
            } else {
              console.log("📱 Failed to save image to server");
            }
          } catch (error) {
            console.log("📱 QR code generation failed (non-critical):", error);
          }
        }, 100);
        
      } else {
        setProcessedImage(backgroundRemovalResult.processedImageUrl);
        
        // Generate QR code for mobile download - MUST BE NON-BLOCKING
        console.log("📱 Attempting to generate QR code for background removed image");
        setTimeout(async () => {
          try {
            // For external URLs (like Replicate), use directly
            const qrUrl = await QRCode.toDataURL(backgroundRemovalResult.processedImageUrl, {
              width: 128,
              margin: 1,
              color: { dark: '#000000', light: '#ffffff' }
            });
            setQrCodeUrl(qrUrl);
            console.log("📱 QR code generated successfully for background removed");
          } catch (error) {
            console.log("📱 QR code generation failed (non-critical):", error);
          }
        }, 100);
      }

      console.log("✅ Action Figure Enhanced processing completed, setting result step");
      setCurrentStep("result");
    } catch (error) {
      console.error("❌ Action Figure Enhanced processing failed:", error);
      toast({
        title: "Error de Procesamiento",
        description: "No se pudo completar la transformación. Intenta de nuevo.",
        variant: "destructive",
      });
      setCurrentStep("confirm-photo"); // Go back to photo confirmation
      // Don't throw - let outer catch handle it
    }
  };

  const handleDownload = () => {
    if (!processedImage) return;
    
    const link = document.createElement('a');
    link.href = processedImage;
    link.download = `transformacion-${Date.now()}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    
    toast({
      title: "¡Descargado!",
      description: "Tu imagen transformada ha sido guardada",
    });
  };

  const resetExperience = () => {
    setCurrentStep("menu");
    setCapturedImage(null);
    setSelectedStyle(null);
    setProcessedImage(null);
    setProcessedImages([]);
    setQrCodeUrl(""); // Reset QR code
    setIsProcessing(false);
    // Reset Copilot states
    setSelectedPrompt(null);
    setCopiedPrompt("");
    setSelectedCareer(null); // Reset box selection
    setWorkflowMode('hybrid'); // Default back to hybrid
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  // COPILOT FUNCTIONS
  const copyPromptToClipboard = async (prompt: string) => {
    try {
      await navigator.clipboard.writeText(prompt);
      setCopiedPrompt(prompt);
      toast({
        title: "✅ Prompt Copiado",
        description: "El prompt ha sido copiado al portapapeles. Pégalo en Copilot.",
        duration: 3000,
      });
    } catch (err) {
      // Fallback for older browsers
      const textArea = document.createElement('textarea');
      textArea.value = prompt;
      document.body.appendChild(textArea);
      textArea.focus();
      textArea.select();
      try {
        document.execCommand('copy');
        setCopiedPrompt(prompt);
        toast({
          title: "✅ Prompt Copiado",
          description: "El prompt ha sido copiado. Pégalo en Copilot.",
          duration: 3000,
        });
      } catch (fallbackErr) {
        toast({
          title: "❌ Error",
          description: "No se pudo copiar el prompt. Cópialo manualmente.",
          duration: 3000,
          variant: "destructive",
        });
      }
      document.body.removeChild(textArea);
    }
  };

  const switchToFullWorkflow = () => {
    console.log("🔄 Switching to full workflow from", workflowMode);
    setWorkflowMode('full');
    // Clear all Copilot-specific state
    setSelectedPrompt(null);
    setCopiedPrompt("");
    setCapturedImage(null);
    setProcessedImage(null);
    setProcessedImages([]);
    setSelectedCareer(null);
    setSelectedStyle(null);
    
    toast({
      title: "🔄 Modo Completo Activado",
      description: "Usando workflow completo de nuestra plataforma.",
      duration: 3000,
    });
    
    // Check if we need to show career selection first
    const workflow = getSelectedWorkflow();
    if (workflow?.parameters.boxMode === 'multiple' && workflow?.parameters.careerBoxes?.length > 0) {
      setCurrentStep("career-selection");
    } else {
      setCurrentStep('capture-method');
    }
    console.log("✅ Switched to full workflow mode");
  };

  const applyUIPreset = (preset: UIPreset) => {
    setUIConfig(prev => ({
      ...prev,
      primaryColor: preset.primaryColor,
      secondaryColor: preset.secondaryColor,
      hoverColor: preset.hoverColor,
      textColor: preset.textColor
    }));
  };

  const renderPositionPreview = () => {
    const workflow = getSelectedWorkflow();
    if (!workflow) return null;

    const xPos = workflow.parameters.xPosition || 50;
    const yPos = workflow.parameters.yPosition || 40;
    const size = workflow.parameters.figureSize || 60;
    const boxImage = workflow.parameters.boxImage;

    // Flux Kontext Pro outputs 9:16 aspect ratio images (e.g., 768x1344)
    const figureAspectRatio = 9 / 16; // width / height
    
    return (
      <div className="mt-4 p-4 bg-gray-700 rounded-lg">
        <Label className="text-sm text-gray-300 mb-2 block">Vista Previa de Posicionamiento</Label>
        <div className="relative w-full bg-gray-600 rounded border-2 border-gray-500" style={{ aspectRatio: '1200/1800' }}>
          {/* Box preview with actual uploaded image or placeholder */}
          {boxImage ? (
            <img 
              src={boxImage} 
              alt="Box design" 
              className="absolute inset-0 w-full h-full object-cover rounded"
            />
          ) : (
            <div className="absolute inset-0 bg-gray-500 rounded flex items-center justify-center text-xs text-gray-300">
              Diseño de Caja (1200×1800)
            </div>
          )}
          
          {/* Figure preview with correct aspect ratio */}
          <div
            className="absolute bg-gray-800 border-2 border-yellow-400 rounded flex items-center justify-center text-xs text-yellow-200 font-semibold"
            style={{
              left: `${xPos}%`,
              top: `${yPos}%`,
              width: `${size * 0.4}%`, // Adjusted for better visibility
              aspectRatio: figureAspectRatio,
              transform: 'translate(-50%, -50%)',
              opacity: 0.9
            }}
          >
            Figura 9:16
          </div>
          
          {/* Position indicators */}
          <div className="absolute text-xs text-blue-400 font-medium">
            <div style={{ left: `${xPos}%`, top: '4px' }} className="absolute transform -translate-x-1/2 bg-black/50 px-1 rounded">
              X: {xPos}%
            </div>
            <div style={{ top: `${yPos}%`, left: '4px' }} className="absolute transform -translate-y-1/2 bg-black/50 px-1 rounded">
              Y: {yPos}%
            </div>
            <div className="absolute bottom-1 right-1 bg-black/50 px-1 rounded">
              Tamaño: {size}%
            </div>
          </div>
        </div>
        <div className="mt-2 text-xs text-gray-400">
          📐 Caja: 1200×1800px | Figura: Aspecto 9:16 (modelo Flux Kontext Pro)
        </div>
      </div>
    );
  };

  const containerStyle = {
    backgroundImage: uiConfig.backgroundImage 
      ? `url(${uiConfig.backgroundImage})` 
      : `linear-gradient(135deg, ${uiConfig.primaryColor}20, ${uiConfig.secondaryColor}20)`,
    backgroundSize: 'cover',
    backgroundPosition: 'center',
    backgroundRepeat: 'no-repeat',
    minHeight: '100vh',
    width: '100vw',
    color: uiConfig.textColor
  };

  return (
    <div 
      className="fixed inset-0 overflow-auto"
      style={{
        ...containerStyle,
        width: '100vw',
        height: '100vh'
      }}
    >
      {/* Dark overlay for better text readability when background image is present */}
      <div className="absolute inset-0" style={{
        background: uiConfig.backgroundImage ? 'rgba(0,0,0,0.4)' : 'transparent'
      }} />
      
      {/* Content */}
      <div className="relative z-10 min-h-full flex flex-col p-6">
        
        {/* Header */}
        <div className="flex justify-between items-center mb-6">
          <div className="flex items-center gap-2">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setShowConfig(true)}
              className="text-white hover:bg-white/20 backdrop-blur-sm"
            >
              <Settings className="w-5 h-5 mr-2" />
              Configurar
            </Button>
            {/* Navigation Buttons */}
            <div className="flex gap-2">
              {/* Back Button - Smart navigation */}
              {currentStep !== "menu" && (
                <Button
                  onClick={() => {
                    // Smart navigation based on workflow mode and current step
                    if (workflowMode === 'hybrid' && currentStep !== 'prompt-selection') {
                      setCurrentStep("prompt-selection");
                    } else if (currentStep === 'career-selection') {
                      if (workflowMode === 'hybrid') {
                        setCurrentStep("prompt-selection");
                      } else {
                        setCurrentStep("menu");
                      }
                    } else if (currentStep === 'capture-method' || currentStep === 'upload' || currentStep === 'copilot-upload') {
                      const workflow = getSelectedWorkflow();
                      if (workflow?.parameters.boxMode === 'multiple' && workflow?.parameters.careerBoxes?.length > 0) {
                        setCurrentStep("career-selection");
                      } else if (workflowMode === 'hybrid') {
                        setCurrentStep("prompt-selection");
                      } else {
                        setCurrentStep("menu");
                      }
                    } else if (currentStep === 'confirm-photo' || currentStep === 'camera') {
                      // From photo confirmation, go back to capture method selection
                      setCurrentStep("capture-method");
                    } else {
                      setCurrentStep("menu");
                    }
                    // Reset states
                    setSelectedCareer(null);
                    setCapturedImage(null);
                    setProcessedImage(null);
                  }}
                  variant="ghost"
                  size="sm"
                  className="text-white hover:bg-white/20 backdrop-blur-sm"
                >
                  <ArrowLeft className="w-5 h-5 mr-2" />
                  Volver
                </Button>
              )}

              {/* Switch to Copilot Button - Show when in full mode and not on menu */}
              {workflowMode === 'full' && currentStep !== 'menu' && (
                <Button
                  onClick={() => {
                    console.log("🔄 Switching back to Copilot mode");
                    setWorkflowMode('hybrid');
                    setCurrentStep('prompt-selection');
                    // Clear full workflow state but keep box selection if already chosen
                    setCapturedImage(null);
                    setProcessedImage(null);
                    setProcessedImages([]);
                    setSelectedStyle(null);
                    setSelectedPrompt(null);
                    console.log("✅ Switched back to Copilot mode");
                  }}
                  variant="ghost"
                  size="sm"
                  className="text-white hover:bg-white/20 backdrop-blur-sm"
                >
                  🤖 Copilot
                </Button>
              )}
            </div>
          </div>
          <div className="text-center">
            {/* Title removed as requested - keep space for layout balance */}
          </div>
          <div className="w-24" />
        </div>

        {/* Main Content */}
        <div className="flex-1 flex items-center justify-center px-6">
          
          {/* Step 1: Main Menu */}
          {currentStep === "menu" && (
            <div className="text-center space-y-12">
              
              <div className="space-y-6">
                <h1 
                  className="text-6xl font-bold tracking-tight"
                  style={{ color: uiConfig.titleColor }}
                >
                  {uiConfig.titleText}
                </h1>
                <p 
                  className="text-xl opacity-80 max-w-md mx-auto"
                  style={{ color: uiConfig.titleColor }}
                >
                  {uiConfig.subtitleText}
                </p>
              </div>
              
              <Button
                onClick={handleStartExperience}
                size="lg"
                className="text-2xl py-8 px-16 rounded-2xl font-bold shadow-2xl transform hover:scale-105 transition-all duration-300"
                style={{ 
                  backgroundColor: uiConfig.primaryColor,
                  color: uiConfig.buttonTextColor
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.backgroundColor = uiConfig.hoverColor;
                  e.currentTarget.style.color = uiConfig.buttonTextColor;
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.backgroundColor = uiConfig.primaryColor;
                  e.currentTarget.style.color = uiConfig.buttonTextColor;
                }}
              >
                <Sparkles className="w-8 h-8 mr-4" />
                INICIAR EXPERIENCIA
              </Button>
            </div>
          )}

          {/* Step 2: Prompt Selection for Copilot */}
          {currentStep === "prompt-selection" && (
            <div className="text-center space-y-8 max-w-6xl mx-auto">
              <div className="space-y-4">
                <h2 
                  className="text-4xl font-bold"
                  style={{ color: uiConfig.titleColor }}
                >
                  🤖 Selección de Prompt para Copilot
                </h2>
                <p 
                  className="text-xl opacity-90"
                  style={{ color: uiConfig.titleColor }}
                >
                  En IA, el <strong>prompt es crucial</strong>. Aquí tienes 3 opciones con resultados de ejemplo:
                </p>
                <p 
                  className="text-lg opacity-75"
                  style={{ color: uiConfig.titleColor }}
                >
                  ¿Cuál prefieres? Tu operador copiará el prompt seleccionado y lo usará en Copilot.
                </p>
              </div>
              
              {/* Prompt Options Grid - Optimized for Touchscreen */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-8 max-w-5xl mx-auto">
                {copilotPrompts.map((promptOption) => (
                  <div
                    key={promptOption.id}
                    className="group relative bg-black/50 backdrop-blur-sm rounded-3xl p-6 hover:bg-black/70 transition-all duration-300 hover:scale-105 border-3 border-white/40 hover:border-white/80 shadow-2xl"
                  >
                    {/* Thumbnail - Centered */}
                    <div className="w-full h-64 mb-6 rounded-2xl overflow-hidden shadow-xl border-2 border-white/30 flex items-center justify-center bg-gradient-to-br from-gray-400 to-gray-600">
                      <img
                        src={promptOption.thumbnail}
                        alt={promptOption.name}
                        className="max-w-full max-h-full object-contain"
                        onError={(e) => {
                          // Fallback for missing thumbnails
                          e.currentTarget.src = "data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMjAwIiBoZWlnaHQ9IjIwMCIgdmlld0JveD0iMCAwIDIwMCAyMDAiIGZpbGw9Im5vbmUiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+CjxyZWN0IHdpZHRoPSIyMDAiIGhlaWdodD0iMjAwIiBmaWxsPSIjNEEzMkFFIi8+Cjx0ZXh0IHg9IjEwMCIgeT0iMTEwIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmaWxsPSJ3aGl0ZSIgZm9udC1zaXplPSI0OCIgZm9udC13ZWlnaHQ9ImJvbGQiPjwvdGV4dD4KPHN2Zz4=";
                        }}
                      />
                    </div>
                    
                    {/* Option Details */}
                    <div className="space-y-4">
                      <div className="text-center">
                        <div className="text-6xl mb-2">{promptOption.icon}</div>
                        <h3 
                          className="text-2xl font-bold"
                          style={{ color: uiConfig.titleColor }}
                        >
                          {promptOption.name}
                        </h3>
                        <p 
                          className="text-base opacity-80 mt-2"
                          style={{ color: uiConfig.titleColor }}
                        >
                          {promptOption.description}
                        </p>
                      </div>
                      
                      {/* Copy Button - Large for Touchscreen */}
                      <Button
                        onClick={() => {
                          setSelectedPrompt(promptOption);
                          copyPromptToClipboard(promptOption.prompt);
                        }}
                        size="lg"
                        className="w-full text-xl py-4 rounded-xl font-bold transition-all duration-200 transform hover:scale-105"
                        style={{ 
                          backgroundColor: selectedPrompt?.id === promptOption.id ? uiConfig.hoverColor : uiConfig.primaryColor,
                          color: uiConfig.buttonTextColor
                        }}
                        onMouseEnter={(e) => {
                          e.currentTarget.style.backgroundColor = uiConfig.hoverColor;
                        }}
                        onMouseLeave={(e) => {
                          e.currentTarget.style.backgroundColor = selectedPrompt?.id === promptOption.id ? uiConfig.hoverColor : uiConfig.primaryColor;
                        }}
                      >
                        {selectedPrompt?.id === promptOption.id ? (
                          <>✅ COPIADO</>
                        ) : (
                          <>📋 COPIAR PROMPT</>
                        )}
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
              
              {/* Action Buttons */}
              <div className="flex flex-col sm:flex-row gap-4 justify-center items-center mt-12">
                <div className="text-center space-y-4">
                  <p 
                    className="text-lg font-semibold"
                    style={{ color: uiConfig.titleColor }}
                  >
                    ¿Prefieres usar nuestro workflow completo?
                  </p>
                  <Button
                    onClick={switchToFullWorkflow}
                    size="lg"
                    variant="outline"
                    className="text-lg px-8 py-3 rounded-xl border-2 transition-all duration-200"
                    style={{ 
                      borderColor: uiConfig.secondaryColor,
                      color: uiConfig.titleColor
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.backgroundColor = uiConfig.secondaryColor;
                      e.currentTarget.style.color = uiConfig.buttonTextColor;
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.backgroundColor = 'transparent';
                      e.currentTarget.style.color = uiConfig.titleColor;
                    }}
                  >
                    ⚡ Usar Nuestro Workflow Completo
                  </Button>
                </div>
                
                <div className="text-center space-y-4">
                  <p 
                    className="text-lg font-semibold"
                    style={{ color: uiConfig.titleColor }}
                  >
                    ¿Ya tienes la figura de Copilot lista?
                  </p>
                  <Button
                    onClick={() => {
                      console.log("🔄 Starting new Copilot upload - clearing previous states for new session");
                      // Clear previous states for fresh start
                      setSelectedCareer(null);
                      setCapturedImage(null);
                      setProcessedImage(null);
                      setProcessedImages([]);
                      setCurrentStep("copilot-upload");
                    }}
                    size="lg"
                    className="text-lg px-8 py-3 rounded-xl transition-all duration-200"
                    style={{ backgroundColor: uiConfig.primaryColor }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.backgroundColor = uiConfig.hoverColor;
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.backgroundColor = uiConfig.primaryColor;
                    }}
                  >
                    📤 Subir Figura de Copilot
                  </Button>
                </div>
              </div>
              
              {/* Copied Prompt Display */}
              {copiedPrompt && (
                <div className="mt-8 p-6 bg-black/60 backdrop-blur-sm rounded-2xl border-2 border-green-400/50 max-w-4xl mx-auto">
                  <h4 className="text-xl font-bold text-green-400 mb-3">✅ Prompt Copiado al Portapapeles:</h4>
                  <div className="bg-gray-800 p-4 rounded-lg text-left text-sm text-gray-200 font-mono">
                    {copiedPrompt}
                  </div>
                  <p className="text-sm text-gray-300 mt-2 text-center">
                    💡 Pega este prompt en Copilot junto con la foto del photobooth
                  </p>
                </div>
              )}
            </div>
          )}

          {/* Step 3: Career Selection */}
          {currentStep === "career-selection" && (
            <div className="text-center space-y-8 max-w-6xl mx-auto">
              <h2 
                className="text-4xl font-bold"
                style={{ color: uiConfig.titleColor }}
              >
                {uiConfig.selectionTitle}
              </h2>
              <p 
                className="text-xl opacity-80"
                style={{ color: uiConfig.titleColor }}
              >
                {uiConfig.selectionSubtitle}
              </p>
              
              {/* Equal-sized grid for career buttons */}
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-6 max-w-7xl mx-auto">
                {(getSelectedWorkflow()?.parameters.careerBoxes || []).map((career: any) => (
                  <button
                    key={career.id}
                    onClick={async () => {
                      console.log("📦 Career selected:", career.id);
                      setSelectedCareer(career.id);
                      
                      // In hybrid mode, we already have the photo from Copilot upload, so process directly
                      if (workflowMode === 'hybrid' && capturedImage) {
                        console.log("📦 Processing with selected career:", career.id);
                        // Pass the career directly to avoid state timing issues
                        await handleProcessWithCareer(career.id);
                      } else {
                        setCurrentStep("capture-method");
                      }
                    }}
                    className="group relative bg-black/40 backdrop-blur-sm rounded-2xl p-6 hover:bg-black/60 transition-all duration-300 hover:scale-105 border-2 border-white/40 hover:border-white/60 h-72 flex flex-col justify-between shadow-xl"
                  >
                    {career.thumbnail && (
                      <div className="w-full h-48 mb-4 rounded-lg overflow-hidden flex-shrink-0 shadow-lg border-2 border-white/30">
                        <img
                          src={career.thumbnail}
                          alt={career.name}
                          className="w-full h-full object-contain bg-white/10"
                          style={{ aspectRatio: '2/3' }}
                        />
                      </div>
                    )}
                    <h3 
                      className="text-lg font-semibold leading-tight flex-grow flex items-center justify-center text-center"
                      style={{ color: uiConfig.titleColor }}
                    >
                      {career.name}
                    </h3>
                    <div 
                      className="absolute inset-0 rounded-2xl opacity-0 group-hover:opacity-100 transition-opacity border-2"
                      style={{ borderColor: uiConfig.primaryColor }}
                    />
                  </button>
                ))}
              </div>

              {(!getSelectedWorkflow()?.parameters.careerBoxes || getSelectedWorkflow()?.parameters.careerBoxes.length === 0) && (
                <div className="text-center py-8">
                  <p 
                    className="text-lg opacity-60"
                    style={{ color: uiConfig.titleColor }}
                  >
                    {uiConfig.noItemsMessage}
                  </p>
                </div>
              )}
            </div>
          )}

          {/* Step 3: Capture Method Selection */}
          {currentStep === "capture-method" && (
            <div className="text-center space-y-12">
              <h2 className="text-4xl font-bold">¿Cómo quieres obtener tu foto?</h2>
              
              <div className="grid grid-cols-1 md:grid-cols-3 gap-8 max-w-4xl mx-auto">
                <Button
                  onClick={handleCameraOption}
                  className="h-32 text-xl font-semibold rounded-2xl shadow-lg transition-colors duration-200 hover:shadow-xl"
                  style={{ 
                    backgroundColor: uiConfig.primaryColor,
                    color: uiConfig.buttonTextColor,
                    '--hover-bg': uiConfig.hoverColor
                  } as React.CSSProperties & { '--hover-bg': string }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.backgroundColor = uiConfig.hoverColor;
                    e.currentTarget.style.color = uiConfig.buttonTextColor;
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.backgroundColor = uiConfig.primaryColor;
                    e.currentTarget.style.color = uiConfig.buttonTextColor;
                  }}
                >
                  <div className="flex flex-col items-center space-y-4">
                    <Camera className="w-12 h-12" />
                    <span>TOMAR FOTO</span>
                  </div>
                </Button>
                
                <Button
                  onClick={handleUploadOption}
                  variant="outline"
                  className="h-32 text-xl font-semibold rounded-2xl shadow-lg border-2 transition-colors duration-200"
                  style={{ 
                    borderColor: uiConfig.primaryColor,
                    color: uiConfig.primaryColor
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.backgroundColor = uiConfig.hoverColor;
                    e.currentTarget.style.color = uiConfig.textColor;
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.backgroundColor = 'transparent';
                    e.currentTarget.style.color = uiConfig.primaryColor;
                  }}
                >
                  <div className="flex flex-col items-center space-y-4">
                    <Upload className="w-12 h-12" />
                    <span>SUBIR FOTO</span>
                  </div>
                </Button>

                <Button
                  onClick={handleMobileOption}
                  variant="outline"
                  className="h-32 text-xl font-semibold rounded-2xl shadow-lg border-2 transition-colors duration-200"
                  style={{ 
                    borderColor: uiConfig.primaryColor,
                    color: uiConfig.primaryColor
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.backgroundColor = uiConfig.hoverColor;
                    e.currentTarget.style.color = uiConfig.textColor;
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.backgroundColor = 'transparent';
                    e.currentTarget.style.color = uiConfig.primaryColor;
                  }}
                >
                  <div className="flex flex-col items-center space-y-4">
                    <Smartphone className="w-12 h-12" />
                    <span>FOTO MÓVIL</span>
                  </div>
                </Button>
              </div>
            </div>
          )}

          {/* Step 3: Camera */}
          {currentStep === "camera" && (
            <div className="text-center space-y-8 max-w-lg mx-auto">
              <h2 className="text-3xl font-bold">Toma tu foto</h2>
              
              <Card className="bg-black/20 backdrop-blur-sm border-white/20">
                <CardContent className="p-6">
                  <div className="relative rounded-lg overflow-hidden bg-gray-800 aspect-[9/16] max-h-[500px]">
                    {/* Always render video element, just hide it when not active */}
                    <video
                      ref={videoRef}
                      autoPlay
                      playsInline
                      muted
                      className={`w-full h-full object-cover ${!isActive ? 'hidden' : ''}`}
                      onLoadedData={() => {
                        console.log("Video loaded and ready to play");
                      }}
                      onError={(e) => {
                        console.error("Video error:", e);
                      }}
                    />
                    {!isActive && (
                      <div className="absolute inset-0 w-full h-full flex flex-col items-center justify-center text-gray-400 bg-gray-800">
                        <Camera className="w-16 h-16 mb-4" />
                        <p>Iniciando cámara...</p>
                        {error && (
                          <div className="mt-4 text-center text-red-400">
                            <AlertCircle className="w-8 h-8 mx-auto mb-2" />
                            <p className="text-sm">{error}</p>
                            <Button
                              onClick={startCamera}
                              size="sm"
                              className="mt-2"
                              style={{ backgroundColor: uiConfig.primaryColor }}
                            >
                              Intentar de nuevo
                            </Button>
                          </div>
                        )}
                      </div>
                    )}
                    
                    <canvas ref={canvasRef} className="hidden" />
                  </div>
                </CardContent>
              </Card>
              
              <Button
                onClick={handleCameraCapture}
                disabled={!isActive}
                size="lg"
                className="text-xl py-6 px-12 rounded-xl transition-colors duration-200"
                style={{ backgroundColor: uiConfig.primaryColor }}
                onMouseEnter={(e) => {
                  if (!e.currentTarget.disabled) {
                    e.currentTarget.style.backgroundColor = uiConfig.hoverColor;
                  }
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.backgroundColor = uiConfig.primaryColor;
                }}
              >
                <Camera className="w-6 h-6 mr-3" />
                CAPTURAR
              </Button>
            </div>
          )}

          {/* Step 4: Confirm Photo */}
          {currentStep === "confirm-photo" && capturedImage && (
            <div className="text-center space-y-8 max-w-lg mx-auto">
              <h2 className="text-3xl font-bold">¿Te gusta como saliste?</h2>
              
              <Card className="bg-black/20 backdrop-blur-sm border-white/20">
                <CardContent className="p-6">
                  <img
                    src={capturedImage}
                    alt="Foto capturada"
                    className="w-full max-h-[400px] object-contain rounded-lg"
                  />
                  
                  {/* AI Analysis Status */}
                  {isAnalyzing && (
                    <div className="mt-4 p-3 bg-blue-500/20 backdrop-blur-sm border border-blue-400/30 rounded-lg">
                      <div className="flex items-center justify-center space-x-2">
                        <div className="animate-spin w-4 h-4 border-2 border-blue-400 border-t-transparent rounded-full"></div>
                        <span className="text-blue-300 text-sm">Analizando imagen con IA...</span>
                      </div>
                    </div>
                  )}
                  
                  {/* Subject Analysis Result */}
                  {subjectAnalysis && !isAnalyzing && (
                    <div className="mt-4 p-3 bg-green-500/20 backdrop-blur-sm border border-green-400/30 rounded-lg">
                      <div className="flex items-center space-x-2">
                        <Sparkles className="w-4 h-4 text-green-400" />
                        <span className="text-green-300 text-sm">
                          <strong>Sujeto detectado:</strong> {subjectAnalysis}
                        </span>
                      </div>
                      {(experienceConfig.selectedWorkflow === "action-figure-enhanced" || 
                        experienceConfig.selectedWorkflow === "action-figure") && (
                        <div className="mt-2 text-xs text-green-200 opacity-80">
                          ✨ Se añadirán mejoras automáticas al prompt configurado para este sujeto
                        </div>
                      )}
                    </div>
                  )}
                </CardContent>
              </Card>
              
              <div className="grid grid-cols-2 gap-4">
                <Button
                  onClick={handleRetakePhoto}
                  variant="outline"
                  size="lg"
                  className="text-lg py-4 rounded-xl border-2 transition-colors duration-200"
                  style={{ 
                    borderColor: uiConfig.primaryColor,
                    color: uiConfig.primaryColor
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.backgroundColor = uiConfig.hoverColor;
                    e.currentTarget.style.color = uiConfig.textColor;
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.backgroundColor = 'transparent';
                    e.currentTarget.style.color = uiConfig.primaryColor;
                  }}
                >
                  <RotateCcw className="w-5 h-5 mr-2" />
                  REPETIR
                </Button>
                
                <Button
                  onClick={handleConfirmPhoto}
                  size="lg"
                  className="text-lg py-4 rounded-xl transition-colors duration-200"
                  style={{ backgroundColor: uiConfig.primaryColor }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.backgroundColor = uiConfig.hoverColor;
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.backgroundColor = uiConfig.primaryColor;
                  }}
                >
                  CONTINUAR
                </Button>
              </div>
            </div>
          )}

          {/* Step 4a: Copilot Upload */}
          {currentStep === "copilot-upload" && (
            <div className="text-center space-y-8 max-w-2xl mx-auto">
              <div className="space-y-4">
                <h2 className="text-4xl font-bold" style={{ color: uiConfig.titleColor }}>
                  📤 Subir Figura de Copilot
                </h2>
                <p className="text-xl opacity-90" style={{ color: uiConfig.titleColor }}>
                  ¿Ya tienes tu figura generada con Microsoft Copilot? ¡Súbela aquí para añadir el empaque de caja!
                </p>
                <p className="text-lg opacity-75" style={{ color: uiConfig.titleColor }}>
                  Asegúrate de que la imagen tenga fondo transparente o limpio para mejores resultados.
                </p>
              </div>
              
              <Card className="bg-black/20 backdrop-blur-sm border-white/20 p-8">
                <CardContent className="text-center space-y-6">
                  <div 
                    className="border-4 border-dashed rounded-2xl p-12 transition-colors duration-200 cursor-pointer hover:bg-white/5"
                    style={{ 
                      borderColor: uiConfig.primaryColor + '80',
                    }}
                    onClick={() => fileInputRef.current?.click()}
                    onDragOver={(e) => {
                      e.preventDefault();
                      e.currentTarget.style.borderColor = uiConfig.hoverColor;
                      e.currentTarget.style.backgroundColor = 'rgba(255,255,255,0.1)';
                    }}
                    onDragLeave={(e) => {
                      e.preventDefault();
                      e.currentTarget.style.borderColor = uiConfig.primaryColor + '80';
                      e.currentTarget.style.backgroundColor = 'transparent';
                    }}
                    onDrop={(e) => {
                      e.preventDefault();
                      e.currentTarget.style.borderColor = uiConfig.primaryColor + '80';
                      e.currentTarget.style.backgroundColor = 'transparent';
                      
                      const files = e.dataTransfer.files;
                      if (files.length > 0) {
                        const file = files[0];
                        if (file.type.startsWith('image/')) {
                          const event = { target: { files: [file] } } as any;
                          handleFileUpload(event);
                        }
                      }
                    }}
                  >
                    <Upload className="w-24 h-24 mx-auto mb-4" style={{ color: uiConfig.primaryColor }} />
                    <h3 
                      className="text-2xl font-semibold mb-2"
                      style={{ color: uiConfig.titleColor }}
                    >
                      Arrastra y suelta tu imagen aquí
                    </h3>
                    <p 
                      className="text-lg opacity-75 mb-6"
                      style={{ color: uiConfig.titleColor }}
                    >
                      O haz clic para seleccionar un archivo
                    </p>
                    
                    <Button
                      size="lg"
                      className="text-xl py-4 px-8 rounded-xl font-bold"
                      style={{ backgroundColor: uiConfig.primaryColor }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.backgroundColor = uiConfig.hoverColor;
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.backgroundColor = uiConfig.primaryColor;
                      }}
                      onClick={(e) => {
                        e.stopPropagation();
                        fileInputRef.current?.click();
                      }}
                    >
                      📁 SELECCIONAR IMAGEN
                    </Button>
                  </div>
                  
                  <div className="text-sm opacity-60" style={{ color: uiConfig.titleColor }}>
                    <p>• Formatos: JPG, PNG, GIF</p>
                    <p>• Tamaño máximo: 10MB</p>
                    <p>• Recomendado: Figuras con fondo transparente o limpio</p>
                  </div>
                </CardContent>
              </Card>
            </div>
          )}

          {/* Step 4b: Mobile Upload */}
          {currentStep === "mobile" && (
            <div className="text-center space-y-8 max-w-2xl mx-auto">
              <h2 className="text-3xl font-bold">Sube tu foto desde móvil</h2>
              
              <Card className="bg-black/20 backdrop-blur-sm border-white/20">
                <CardContent className="p-6">
                  <MobileUploadsPanel 
                    onSelectImage={(imageData) => {
                      setCapturedImage(imageData);
                      // Find the upload ID for this imageData
                      const upload = uploads.find(u => u.imageData === imageData);
                      setSelectedMobileUploadId(upload?.id || '');
                      
                      // Auto-analyze the image when selected
                      analyzeImageSubjects(imageData);
                      
                      // Move to confirm step
                      setCurrentStep("confirm-photo");
                    }}
                    selectedImageId={selectedMobileUploadId}
                  />
                </CardContent>
              </Card>
            </div>
          )}

          {/* Step 5: Style Selection */}
          {currentStep === "style-selection" && (
            <div className="text-center space-y-8 max-w-4xl mx-auto">
              <h2 className="text-3xl font-bold">Elige tu estilo</h2>
              
              <div className="grid grid-cols-2 gap-6">
                {(experienceConfig.styles || []).map((style) => (
                  <Button
                    key={style.id}
                    onClick={() => handleStyleSelect(style.id)}
                    className="h-32 p-6 rounded-2xl text-lg font-semibold shadow-lg transform hover:scale-105 transition-all duration-200"
                    style={{ backgroundColor: uiConfig.primaryColor }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.backgroundColor = uiConfig.hoverColor;
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.backgroundColor = uiConfig.primaryColor;
                    }}
                  >
                    <div className="flex flex-col items-center space-y-3">
                      <span className="text-3xl">{style.icon}</span>
                      <span>{style.name}</span>
                    </div>
                  </Button>
                ))}
              </div>
            </div>
          )}

          {/* Step 6: Processing */}
          {currentStep === "processing" && (
            <div className="text-center space-y-8">
              <div className="relative w-32 h-32 mx-auto">
                <div className="absolute inset-0 rounded-full animate-spin" style={{ background: `conic-gradient(${uiConfig.primaryColor}, transparent)` }}>
                  <div className="absolute inset-2 rounded-full bg-black/60 backdrop-blur-sm flex items-center justify-center">
                    <Zap className="w-12 h-12" style={{ color: uiConfig.primaryColor }} />
                  </div>
                </div>
              </div>
              
              <div className="space-y-4">
                <h2 className="text-4xl font-bold">
                  TU FOTO ESTÁ SIENDO
                </h2>
                <h3 className="text-3xl font-bold" style={{ color: uiConfig.primaryColor }}>
                  PROCESADA
                </h3>
                <p className="text-xl opacity-80">
                  La inteligencia artificial está creando tu transformación...
                </p>
              </div>
              
              <div className="flex justify-center space-x-2">
                {[0, 1, 2].map((i) => (
                  <div
                    key={i}
                    className="w-3 h-3 rounded-full animate-pulse"
                    style={{ 
                      backgroundColor: uiConfig.primaryColor,
                      animationDelay: `${i * 200}ms` 
                    }}
                  />
                ))}
              </div>
            </div>
          )}

          {/* Step 7: Result */}
          {currentStep === "result" && processedImage && (
            <div className="text-center space-y-8 max-w-4xl mx-auto">
              <h2 className="text-4xl font-bold">
                {processedImages.length > 1 ? '¡INCREÍBLES RESULTADOS!' : '¡INCREÍBLE RESULTADO!'}
              </h2>
              
              <Card className="bg-black/20 backdrop-blur-sm border-white/20">
                <CardContent className="p-6">
                  {processedImages.length > 1 ? (
                    <div>
                      <p className="text-lg mb-4">
                        {processedImages.length} variaciones generadas - ¡Elige tu favorita!
                      </p>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {processedImages.map((imageUrl, index) => (
                          <div key={index} className="relative group">
                            <img
                              src={imageUrl}
                              alt={`Variación ${index + 1}`}
                              className="w-full max-h-[400px] object-contain rounded-lg shadow-lg transition-transform hover:scale-105"
                            />
                            <div className="absolute top-2 left-2 bg-black/70 text-white px-2 py-1 rounded text-sm">
                              Variación {index + 1}
                            </div>
                            <Button
                              onClick={() => {
                                setProcessedImage(imageUrl);
                                setProcessedImages([imageUrl]);
                                // Generate QR for this specific image
                                setTimeout(async () => {
                                  try {
                                    const qrUrl = await QRCode.toDataURL(imageUrl, {
                                      width: 128,
                                      margin: 1,
                                      color: { dark: '#000000', light: '#ffffff' }
                                    });
                                    setQrCodeUrl(qrUrl);
                                  } catch (error) {
                                    console.log("QR generation failed:", error);
                                  }
                                }, 100);
                              }}
                              className="absolute bottom-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity"
                              size="sm"
                              style={{ backgroundColor: uiConfig.primaryColor }}
                            >
                              Seleccionar
                            </Button>
                          </div>
                        ))}
                      </div>
                    </div>
                  ) : (
                    <div className="text-center">
                      <img
                        src={processedImage}
                        alt="Imagen transformada"
                        className="w-full max-h-[600px] object-contain rounded-lg shadow-2xl mx-auto"
                      />
                    </div>
                  )}
                </CardContent>
              </Card>
              
              <div className="grid grid-cols-1 gap-4">
                <Button
                  onClick={resetExperience}
                  variant="outline"
                  size="lg"
                  className="text-lg py-4 rounded-xl border-2 transition-colors duration-200"
                  style={{ 
                    borderColor: uiConfig.primaryColor,
                    color: uiConfig.primaryColor
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.backgroundColor = uiConfig.hoverColor;
                    e.currentTarget.style.color = uiConfig.textColor;
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.backgroundColor = 'transparent';
                    e.currentTarget.style.color = uiConfig.primaryColor;
                  }}
                >
                  CREAR OTRA
                </Button>
                
                <div className="grid grid-cols-2 gap-4">
                  <Button
                    onClick={handleDownload}
                    size="lg"
                    className="text-lg py-4 rounded-xl transition-colors duration-200"
                    style={{ backgroundColor: uiConfig.primaryColor }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.backgroundColor = uiConfig.hoverColor;
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.backgroundColor = uiConfig.primaryColor;
                    }}
                  >
                    <Download className="w-5 h-5 mr-2" />
                    DESCARGAR
                  </Button>
                  
                  <Button
                    onClick={() => {
                      if (processedImage) {
                        console.log("🖨️ Print button clicked, image URL:", processedImage);
                        
                        try {
                          // Create a new window with just the image for printing
                          const printWindow = window.open('', '_blank', 'width=800,height=600');
                          
                          if (printWindow) {
                            console.log("✅ Print window opened successfully");
                            
                            printWindow.document.write(`
                              <html>
                                <head>
                                  <title>Imprimir Imagen</title>
                                  <style>
                                    body { 
                                      margin: 0; 
                                      padding: 20px; 
                                      display: flex; 
                                      justify-content: center; 
                                      align-items: center; 
                                      min-height: 100vh;
                                      background: white;
                                    }
                                    img { 
                                      max-width: 100%; 
                                      max-height: 100%; 
                                      object-fit: contain;
                                    }
                                    @media print {
                                      body { padding: 0; }
                                      img { page-break-inside: avoid; }
                                    }
                                  </style>
                                </head>
                                <body>
                                  <img src="${processedImage}" alt="Imagen transformada" onload="setTimeout(() => { window.print(); }, 500);" />
                                </body>
                              </html>
                            `);
                            printWindow.document.close();
                          } else {
                            console.error("❌ Failed to open print window - popup blocked?");
                            // Fallback: try direct print
                            window.print();
                          }
                        } catch (error) {
                          console.error("❌ Print error:", error);
                          // Ultimate fallback: download the image
                          const link = document.createElement('a');
                          link.href = processedImage;
                          link.download = 'imagen-transformada.png';
                          link.click();
                        }
                      } else {
                        console.warn("⚠️ No processed image available for printing");
                      }
                    }}
                    size="lg"
                    variant="outline"
                    className="text-lg py-4 rounded-xl border-2 transition-colors duration-200"
                    style={{ 
                      borderColor: uiConfig.primaryColor,
                      color: uiConfig.primaryColor
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.backgroundColor = uiConfig.hoverColor;
                      e.currentTarget.style.color = uiConfig.textColor;
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.backgroundColor = 'transparent';
                      e.currentTarget.style.color = uiConfig.primaryColor;
                    }}
                  >
                    <Printer className="w-5 h-5 mr-2" />
                    IMPRIMIR
                  </Button>
                </div>
              </div>

              {/* QR Code - Below the buttons */}
              {qrCodeUrl && (
                <div className="flex flex-col items-center p-6 bg-white/90 backdrop-blur-sm rounded-xl shadow-lg border-2 border-dashed" style={{ borderColor: uiConfig.primaryColor }}>
                  <div className="text-center mb-4">
                    <p className="text-xl font-bold" style={{ color: uiConfig.primaryColor }}>📱 ¡DESCARGA EN TU MÓVIL!</p>
                    <p className="text-sm text-gray-700">Escanea el código QR con la cámara de tu teléfono</p>
                  </div>
                  <img 
                    src={qrCodeUrl} 
                    alt="QR Code para descargar"
                    className="w-48 h-48 border-4 border-gray-300 rounded-lg shadow-lg"
                  />
                  <p className="text-xs text-gray-500 mt-2">Tu imagen se descargará automáticamente</p>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Hidden inputs */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        onChange={handleFileUpload}
        className="hidden"
        key={`file-input-${Date.now()}`} // Force refresh to prevent stale file input
      />
      
      <input
        ref={backgroundInputRef}
        type="file"
        accept="image/*"
        onChange={handleBackgroundUpload}
        className="hidden"
      />
      
      <input
        ref={boxImageInputRef}
        type="file"
        accept="image/*"
        onChange={handleBoxImageUpload}
        className="hidden"
      />
      
      <input
        ref={overlayImageInputRef}
        type="file"
        accept="image/*"
        onChange={handleOverlayImageUpload}
        className="hidden"
      />
      
      <input
        ref={referenceImagesInputRef}
        type="file"
        accept="image/*"
        multiple
        onChange={handleReferenceImagesUpload}
        className="hidden"
      />

      <canvas ref={canvasRef} className="hidden" />

      {/* Configuration Dialog */}
      <Dialog open={showConfig} onOpenChange={(open) => {
        setShowConfig(open);
        if (open) {
          loadSavedConfigurations();
        }
      }}>
        <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto bg-gray-900 text-white border-gray-700">
          <DialogHeader>
            <DialogTitle className="text-2xl">Configuración de la Experiencia</DialogTitle>
          </DialogHeader>
          
          <Tabs defaultValue="ui" className="mt-6">
            <TabsList className="grid w-full grid-cols-5 bg-gray-800">
              <TabsTrigger value="ui" className="data-[state=active]:bg-gray-700">
                <Palette className="w-4 h-4 mr-2" />
                Interfaz
              </TabsTrigger>
              <TabsTrigger value="workflow" className="data-[state=active]:bg-gray-700">
                <Settings className="w-4 h-4 mr-2" />
                Workflow
              </TabsTrigger>
              <TabsTrigger value="copilot" className="data-[state=active]:bg-gray-700">
                <Copy className="w-4 h-4 mr-2" />
                Copilot
              </TabsTrigger>
              <TabsTrigger value="experience" className="data-[state=active]:bg-gray-700">
                <Sparkles className="w-4 h-4 mr-2" />
                Experiencia
              </TabsTrigger>
              <TabsTrigger value="config" className="data-[state=active]:bg-gray-700">
                <Save className="w-4 h-4 mr-2" />
                Guardar
              </TabsTrigger>
            </TabsList>
            
            <TabsContent value="ui" className="space-y-6 mt-6">
              <div className="space-y-4">
                <Label>Títulos y Textos</Label>
                <div className="grid grid-cols-1 gap-4">
                  <div>
                    <Label>Título Principal</Label>
                    <Input
                      value={uiConfig.titleText || ""}
                      onChange={(e) => setUIConfig(prev => ({ ...prev, titleText: e.target.value }))}
                      placeholder="Ingresa el título principal"
                      className="bg-gray-800 border-gray-600"
                    />
                  </div>
                  <div>
                    <Label>Subtítulo</Label>
                    <Input
                      value={uiConfig.subtitleText || ""}
                      onChange={(e) => setUIConfig(prev => ({ ...prev, subtitleText: e.target.value }))}
                      placeholder="Ingresa el subtítulo"
                      className="bg-gray-800 border-gray-600"
                    />
                  </div>
                  <div>
                    <Label>Título de Selección (para pantalla de opciones)</Label>
                    <Input
                      value={uiConfig.selectionTitle || ""}
                      onChange={(e) => setUIConfig(prev => ({ ...prev, selectionTitle: e.target.value }))}
                      placeholder="Ej: Selecciona tu Opción, Elige tu Carrera, etc."
                      className="bg-gray-800 border-gray-600"
                    />
                  </div>
                  <div>
                    <Label>Subtítulo de Selección</Label>
                    <Input
                      value={uiConfig.selectionSubtitle || ""}
                      onChange={(e) => setUIConfig(prev => ({ ...prev, selectionSubtitle: e.target.value }))}
                      placeholder="Ej: Elige una opción para personalizar tu experiencia"
                      className="bg-gray-800 border-gray-600"
                    />
                  </div>
                  <div>
                    <Label>Mensaje sin opciones configuradas</Label>
                    <Input
                      value={uiConfig.noItemsMessage || ""}
                      onChange={(e) => setUIConfig(prev => ({ ...prev, noItemsMessage: e.target.value }))}
                      placeholder="Mensaje cuando no hay opciones disponibles"
                      className="bg-gray-800 border-gray-600"
                    />
                  </div>
                </div>
              </div>

              <div className="space-y-4">
                <Label>Imagen de Fondo (1080x1920)</Label>
                <Button
                  onClick={() => backgroundInputRef.current?.click()}
                  variant="outline"
                  className="w-full border-gray-600 bg-gray-800 text-white hover:bg-gray-700"
                >
                  <ImageIcon className="w-4 h-4 mr-2" />
                  Subir Imagen de Fondo
                </Button>
                {uiConfig.backgroundImage && (
                  <div className="text-sm text-green-400">✓ Imagen de fondo cargada</div>
                )}
              </div>

              <div className="space-y-4">
                <Label>Estilos Predefinidos</Label>
                <div className="grid grid-cols-2 gap-3">
                  {UI_PRESETS.map((preset) => (
                    <Button
                      key={preset.id}
                      onClick={() => applyUIPreset(preset)}
                      variant="outline"
                      className="h-16 border-gray-600 bg-gray-800 text-white hover:bg-gray-700 hover:border-gray-400 transition-colors"
                    >
                      <div className="flex items-center space-x-3">
                        <div 
                          className="w-6 h-6 rounded-full border-2 border-white/20"
                          style={{ backgroundColor: preset.primaryColor }}
                        />
                        <span className="text-sm">{preset.name}</span>
                      </div>
                    </Button>
                  ))}
                </div>
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>Color Primario (Botones)</Label>
                  <Input
                    type="color"
                    value={uiConfig.primaryColor || "#3b82f6"}
                    onChange={(e) => setUIConfig(prev => ({ ...prev, primaryColor: e.target.value }))}
                    className="h-12"
                  />
                </div>
                <div>
                  <Label>Color Hover</Label>
                  <Input
                    type="color"
                    value={uiConfig.hoverColor || "#1d4ed8"}
                    onChange={(e) => setUIConfig(prev => ({ ...prev, hoverColor: e.target.value }))}
                    className="h-12"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>Color de Títulos</Label>
                  <Input
                    type="color"
                    value={uiConfig.titleColor || "#ffffff"}
                    onChange={(e) => setUIConfig(prev => ({ ...prev, titleColor: e.target.value }))}
                    className="h-12"
                  />
                </div>
                <div>
                  <Label>Color Texto Botones</Label>
                  <Input
                    type="color"
                    value={uiConfig.buttonTextColor || "#ffffff"}
                    onChange={(e) => setUIConfig(prev => ({ ...prev, buttonTextColor: e.target.value }))}
                    className="h-12"
                  />
                </div>
              </div>
            </TabsContent>
            
            <TabsContent value="workflow" className="space-y-6 mt-6">
              <div>
                <Label>Seleccionar Workflow</Label>
                <Select
                  value={experienceConfig.selectedWorkflow}
                  onValueChange={(value) => setExperienceConfig(prev => ({ ...prev, selectedWorkflow: value }))}
                >
                  <SelectTrigger className="bg-gray-800 border-gray-600">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-gray-800 border-gray-600">
                    {(experienceConfig.workflows || []).map((workflow) => (
                      <SelectItem key={workflow.id} value={workflow.id}>
                        {workflow.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {getSelectedWorkflow() && (
                  <p className="text-sm text-gray-400 mt-2">
                    {getSelectedWorkflow()?.description}
                  </p>
                )}
              </div>
              
              {getSelectedWorkflow() && (
                <div className="space-y-4">
                  <div>
                    <Label>Prompt Principal</Label>
                    <Textarea
                      value={getSelectedWorkflow()?.parameters.prompt || ""}
                      onChange={(e) => updateWorkflowParameter('prompt', e.target.value)}
                      placeholder="Describe la transformación..."
                      className="bg-gray-800 border-gray-600"
                    />
                  </div>
                  
                  <div>
                    <Label>Modelo de IA</Label>
                    <Select
                      value={getSelectedWorkflow()?.parameters.model || "openai-gpt-image-1"}
                      onValueChange={(value) => updateWorkflowParameter('model', value)}
                    >
                      <SelectTrigger className="bg-gray-800 border-gray-600">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent className="bg-gray-800 border-gray-600">
                        <SelectItem value="openai-gpt-image-1">OpenAI GPT-Image-1</SelectItem>
                        <SelectItem value="flux-kontext-pro">Flux Kontext Pro</SelectItem>
                        <SelectItem value="flux-2-max">Flux 2 Max (NEW)</SelectItem>
                        <SelectItem value="flux-2-pro">Flux 2 Pro (NEW)</SelectItem>
                        <SelectItem value="pruna-p-image-edit">Pruna P-Image (FAST)</SelectItem>
                        <SelectItem value="flux-max">Flux Max</SelectItem>
                        <SelectItem value="flux-dev">Flux Dev</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  
                  <div>
                    <Label>Formato de Salida</Label>
                    <Select
                      value={getSelectedWorkflow()?.parameters.aspectRatio || "9:16"}
                      onValueChange={(value) => updateWorkflowParameter('aspectRatio', value)}
                    >
                      <SelectTrigger className="bg-gray-800 border-gray-600">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent className="bg-gray-800 border-gray-600">
                        <SelectItem value="1:1">1:1 (Cuadrado)</SelectItem>
                        <SelectItem value="9:16">9:16 (Vertical - Móvil)</SelectItem>
                        <SelectItem value="16:9">16:9 (Horizontal - Pantalla)</SelectItem>
                        <SelectItem value="4:3">4:3 (Clásico)</SelectItem>
                        <SelectItem value="3:4">3:4 (Retrato)</SelectItem>
                        <SelectItem value="21:9">21:9 (Ultra Panorámico)</SelectItem>
                      </SelectContent>
                    </Select>
                    <p className="text-xs text-gray-400 mt-1">
                      Formato de la imagen generada. 9:16 es ideal para pantallas móviles verticales.
                    </p>
                  </div>
                  
                  <div>
                    <Label>Número de Variaciones</Label>
                    <Select
                      value={(getSelectedWorkflow()?.parameters.numOutputs || 1).toString()}
                      onValueChange={(value) => updateWorkflowParameter('numOutputs', parseInt(value))}
                    >
                      <SelectTrigger className="bg-gray-800 border-gray-600">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent className="bg-gray-800 border-gray-600">
                        <SelectItem value="1">1 Imagen</SelectItem>
                        <SelectItem value="2">2 Variaciones</SelectItem>
                        <SelectItem value="3">3 Variaciones</SelectItem>
                        <SelectItem value="4">4 Variaciones</SelectItem>
                      </SelectContent>
                    </Select>
                    <p className="text-xs text-gray-400 mt-1">
                      Número de variaciones diferentes que se generarán por cada foto
                    </p>
                  </div>
                  
                  <div>
                    <Label>
                      Imágenes de Referencia (máximo {getSelectedWorkflow()?.parameters.model === "openai-gpt-image-1" ? "5" : "2"} - OPCIONAL)
                    </Label>
                    <p className="text-xs text-gray-400 mb-2">
                      {getSelectedWorkflow()?.parameters.model === "openai-gpt-image-1" 
                        ? "OpenAI soporta hasta 5 imágenes de referencia" 
                        : "Flux Kontext soporta hasta 2 imágenes de referencia"}
                    </p>
                    <Button
                      onClick={() => referenceImagesInputRef.current?.click()}
                      variant="outline"
                      className="w-full border-gray-600 bg-gray-800 text-white hover:bg-gray-700"
                    >
                      <ImageIcon className="w-4 h-4 mr-2" />
                      Subir Imágenes de Referencia
                    </Button>
                    {getSelectedWorkflow()?.parameters.referenceImages && getSelectedWorkflow()?.parameters.referenceImages!.length > 0 && (
                      <div className="text-sm text-green-400 mt-2">
                        ✓ {getSelectedWorkflow()?.parameters.referenceImages?.length} imagen(es) cargada(s)
                      </div>
                    )}
                  </div>
                  
                  {/* Action Figure Enhanced specific controls */}
                  {experienceConfig.selectedWorkflow === "action-figure-enhanced" && (
                    <>
                      <div className="space-y-4">
                        <div>
                          <Label>Configuración de Cajas</Label>
                          <div className="flex gap-2">
                            <Button
                              onClick={() => updateWorkflowParameter('boxMode', 'single')}
                              variant={getSelectedWorkflow()?.parameters.boxMode === 'single' ? 'default' : 'outline'}
                              className="flex-1 bg-gray-800 text-white border-gray-600 hover:bg-gray-700 data-[state=active]:bg-blue-600 data-[state=active]:text-white"
                            >
                              Una Caja
                            </Button>
                            <Button
                              onClick={() => updateWorkflowParameter('boxMode', 'multiple')}
                              variant={getSelectedWorkflow()?.parameters.boxMode === 'multiple' ? 'default' : 'outline'}
                              className="flex-1 bg-gray-800 text-white border-gray-600 hover:bg-gray-700 data-[state=active]:bg-blue-600 data-[state=active]:text-white"
                            >
                              Múltiples Carreras
                            </Button>
                          </div>
                        </div>

                        {/* Single Box Mode */}
                        {(!getSelectedWorkflow()?.parameters.boxMode || getSelectedWorkflow()?.parameters.boxMode === 'single') && (
                          <div>
                            <Label>Imagen de Caja (1200x1800px)</Label>
                            <Button
                              onClick={() => boxImageInputRef.current?.click()}
                              variant="outline"
                              className="w-full border-gray-600 bg-gray-800 text-white hover:bg-gray-700"
                            >
                              <Package className="w-4 h-4 mr-2" />
                              Subir Diseño de Caja
                            </Button>
                            {getSelectedWorkflow()?.parameters.boxImage && (
                              <div className="text-sm text-green-400 mt-2">✓ Imagen de caja cargada</div>
                            )}
                            
                            <div className="mt-4">
                              <Label>Overlay de Plástico (Opcional - 1200x1800px)</Label>
                              <Button
                                onClick={() => overlayImageInputRef.current?.click()}
                                variant="outline"
                                className="w-full border-gray-600 bg-gray-800 text-white hover:bg-gray-700"
                              >
                                <Package className="w-4 h-4 mr-2" />
                                Subir Overlay de Plástico
                              </Button>
                              {getSelectedWorkflow()?.parameters.overlayImage && (
                                <div className="text-sm text-green-400 mt-2">✓ Overlay de plástico cargado</div>
                              )}
                            </div>
                          </div>
                        )}

                        {/* Multiple Career Boxes Mode */}
                        {getSelectedWorkflow()?.parameters.boxMode === 'multiple' && (
                          <div className="bg-blue-900/20 border border-blue-600/50 rounded-lg p-4 space-y-4">
                            <div className="flex items-center justify-between">
                              <Label className="text-lg text-blue-300">Cajas de Carreras</Label>
                              <Button
                                onClick={() => {
                                  const currentBoxes = getSelectedWorkflow()?.parameters.careerBoxes || [];
                                  const newBox = {
                                    id: `career-${Date.now()}`,
                                    name: "Nueva Caja",
                                    boxImage: "",
                                    thumbnail: ""
                                  };
                                  updateWorkflowParameter('careerBoxes', [...currentBoxes, newBox]);
                                  
                                  // Auto-scroll to the new box after a brief delay
                                  setTimeout(() => {
                                    const careerBoxes = document.querySelectorAll('[data-career-box]');
                                    const lastBox = careerBoxes[careerBoxes.length - 1];
                                    if (lastBox) {
                                      lastBox.scrollIntoView({ behavior: 'smooth', block: 'center' });
                                    }
                                  }, 100);
                                }}
                                size="sm"
                                className="bg-blue-600 hover:bg-blue-700 text-white text-lg px-6 py-3"
                              >
                                + Agregar Caja
                              </Button>
                            </div>

                            <div className="space-y-3 max-h-60 overflow-y-auto">
                              {(getSelectedWorkflow()?.parameters.careerBoxes || []).map((career: any, index: number) => (
                                <div key={career.id} data-career-box className="bg-gray-700 p-4 rounded-lg space-y-3">
                                  <div className="flex items-center gap-2">
                                    <input
                                      type="text"
                                      value={career.name}
                                      onChange={(e) => {
                                        const boxes = [...(getSelectedWorkflow()?.parameters.careerBoxes || [])];
                                        boxes[index] = { ...boxes[index], name: e.target.value };
                                        updateWorkflowParameter('careerBoxes', boxes);
                                      }}
                                      placeholder="Nombre de la carrera"
                                      className="bg-gray-600 border-gray-500 rounded px-3 py-2 text-lg flex-1"
                                    />
                                    <Button
                                      onClick={() => {
                                        const boxes = (getSelectedWorkflow()?.parameters.careerBoxes || []).filter((_: any, i: number) => i !== index);
                                        updateWorkflowParameter('careerBoxes', boxes);
                                      }}
                                      size="sm"
                                      variant="destructive"
                                      className="px-4 py-2 text-lg text-white bg-red-600 hover:bg-red-700"
                                    >
                                      Eliminar
                                    </Button>
                                  </div>
                                  
                                  <div>
                                    <Label className="text-sm">Imagen de Caja</Label>
                                    <input
                                      type="file"
                                      accept="image/*"
                                      onChange={(e) => {
                                        const file = e.target.files?.[0];
                                        if (file) {
                                          const reader = new FileReader();
                                          reader.onload = (event) => {
                                            const boxes = [...(getSelectedWorkflow()?.parameters.careerBoxes || [])];
                                            const boxImage = event.target?.result as string;
                                            
                                            // Extract filename without extension and use as default name
                                            const fileName = file.name.replace(/\.[^/.]+$/, ""); // Remove extension
                                            const autoName = fileName.charAt(0).toUpperCase() + fileName.slice(1); // Capitalize first letter
                                            
                                            boxes[index] = { 
                                              ...boxes[index], 
                                              name: boxes[index].name === "Nueva Caja" ? autoName : boxes[index].name, // Only update if still default
                                              boxImage,
                                              thumbnail: boxImage // Auto-generate thumbnail from box image
                                            };
                                            updateWorkflowParameter('careerBoxes', boxes);
                                          };
                                          reader.readAsDataURL(file);
                                        }
                                      }}
                                      className="text-lg bg-gray-600 border-gray-500 rounded px-3 py-2 w-full"
                                    />
                                    {career.boxImage && (
                                      <div className="text-sm text-green-400 mt-1">✓ Caja cargada (miniatura auto-generada)</div>
                                    )}
                                  </div>
                                  
                                  <div>
                                    <Label className="text-sm">Overlay de Plástico (Opcional - 1200x1800px)</Label>
                                    <input
                                      type="file"
                                      accept="image/*"
                                      onChange={(e) => {
                                        const file = e.target.files?.[0];
                                        if (file) {
                                          const reader = new FileReader();
                                          reader.onload = (event) => {
                                            const boxes = [...(getSelectedWorkflow()?.parameters.careerBoxes || [])];
                                            const overlayImage = event.target?.result as string;
                                            
                                            boxes[index] = { 
                                              ...boxes[index], 
                                              overlayImage
                                            };
                                            updateWorkflowParameter('careerBoxes', boxes);
                                          };
                                          reader.readAsDataURL(file);
                                        }
                                      }}
                                      className="text-lg bg-gray-600 border-gray-500 rounded px-3 py-2 w-full"
                                    />
                                    {career.overlayImage && (
                                      <div className="text-sm text-green-400 mt-1">✓ Overlay de plástico cargado</div>
                                    )}
                                  </div>
                                </div>
                              ))}
                              
                              {(!getSelectedWorkflow()?.parameters.careerBoxes || getSelectedWorkflow()?.parameters.careerBoxes.length === 0) && (
                                <div className="text-center py-6 text-gray-400">
                                  No hay carreras configuradas. Haz clic en "Agregar Carrera" para empezar.
                                </div>
                              )}
                            </div>
                          </div>
                        )}

                        {/* Position Configuration - Large Touchscreen Friendly */}
                        <div className="bg-purple-900/20 border border-purple-600/50 rounded-lg p-4">
                          <Label className="text-lg text-purple-300 mb-3 block">Posición y Tamaño de Figura</Label>
                          
                          <div className="grid grid-cols-1 gap-4">
                            <div>
                              <Label className="text-lg">Posición X (%)</Label>
                              <div className="flex items-center gap-2">
                                <Button
                                  onClick={() => updateWorkflowParameter('xPosition', Math.max(0, (getSelectedWorkflow()?.parameters.xPosition || 50) - 1))}
                                  size="lg"
                                  className="px-6 py-4 text-xl bg-purple-600 hover:bg-purple-700 text-white"
                                >
                                  ←
                                </Button>
                                <Input
                                  type="number"
                                  min="0"
                                  max="100"
                                  value={getSelectedWorkflow()?.parameters.xPosition || 50}
                                  onChange={(e) => updateWorkflowParameter('xPosition', parseInt(e.target.value))}
                                  className="bg-gray-800 border-gray-600 text-center text-xl py-4"
                                />
                                <Button
                                  onClick={() => updateWorkflowParameter('xPosition', Math.min(100, (getSelectedWorkflow()?.parameters.xPosition || 50) + 1))}
                                  size="lg"
                                  className="px-6 py-4 text-xl bg-purple-600 hover:bg-purple-700 text-white"
                                >
                                  →
                                </Button>
                              </div>
                            </div>
                            
                            <div>
                              <Label className="text-lg">Posición Y (%)</Label>
                              <div className="flex items-center gap-2">
                                <Button
                                  onClick={() => updateWorkflowParameter('yPosition', Math.max(0, (getSelectedWorkflow()?.parameters.yPosition || 40) - 1))}
                                  size="lg"
                                  className="px-6 py-4 text-xl bg-purple-600 hover:bg-purple-700 text-white"
                                >
                                  ↑
                                </Button>
                                <Input
                                  type="number"
                                  min="0"
                                  max="100"
                                  value={getSelectedWorkflow()?.parameters.yPosition || 40}
                                  onChange={(e) => updateWorkflowParameter('yPosition', parseInt(e.target.value))}
                                  className="bg-gray-800 border-gray-600 text-center text-xl py-4"
                                />
                                <Button
                                  onClick={() => updateWorkflowParameter('yPosition', Math.min(100, (getSelectedWorkflow()?.parameters.yPosition || 40) + 1))}
                                  size="lg"
                                  className="px-6 py-4 text-xl bg-purple-600 hover:bg-purple-700 text-white"
                                >
                                  ↓
                                </Button>
                              </div>
                            </div>
                            
                            <div>
                              <Label className="text-lg">Tamaño (%)</Label>
                              <div className="flex items-center gap-2">
                                <Button
                                  onClick={() => updateWorkflowParameter('figureSize', Math.max(10, (getSelectedWorkflow()?.parameters.figureSize || 60) - 5))}
                                  size="lg"
                                  className="px-6 py-4 text-xl bg-purple-600 hover:bg-purple-700 text-white"
                                >
                                  -
                                </Button>
                                <Input
                                  type="number"
                                  min="10"
                                  max="100"
                                  value={getSelectedWorkflow()?.parameters.figureSize || 60}
                                  onChange={(e) => updateWorkflowParameter('figureSize', parseInt(e.target.value))}
                                  className="bg-gray-800 border-gray-600 text-center text-xl py-4"
                                />
                                <Button
                                  onClick={() => updateWorkflowParameter('figureSize', Math.min(100, (getSelectedWorkflow()?.parameters.figureSize || 60) + 5))}
                                  size="lg"
                                  className="px-6 py-4 text-xl bg-purple-600 hover:bg-purple-700 text-white"
                                >
                                  +
                                </Button>
                              </div>
                            </div>
                          </div>
                          
                          {/* Position Preview with Box Background */}
                          <div className="mt-4">
                            <Label className="text-sm text-purple-300 mb-2 block">Vista Previa de Posición</Label>
                            <div className="relative w-full bg-gray-900 rounded-lg overflow-hidden border border-purple-600/50" style={{ aspectRatio: '2/3', maxHeight: '400px' }}>
                              {/* Box Background */}
                              {(() => {
                                const workflow = getSelectedWorkflow();
                                let previewBoxImage = workflow?.parameters.boxImage;
                                
                                // If multiple mode and first career has box, use that for preview
                                if (workflow?.parameters.boxMode === 'multiple' && workflow?.parameters.careerBoxes?.[0]?.boxImage) {
                                  previewBoxImage = workflow.parameters.careerBoxes[0].boxImage;
                                }
                                
                                if (previewBoxImage) {
                                  return (
                                    <img
                                      src={previewBoxImage}
                                      alt="Preview box"
                                      className="absolute inset-0 w-full h-full object-contain opacity-70"
                                    />
                                  );
                                }
                                return (
                                  <div className="absolute inset-0 flex items-center justify-center text-gray-500 text-sm">
                                    Sube una imagen de caja para ver la vista previa
                                  </div>
                                );
                              })()}
                              
                              {/* Figure Preview - 752x1392 exact dimensions */}
                              {(() => {
                                const workflow = getSelectedWorkflow();
                                const figureSize = workflow?.parameters.figureSize || 60;
                                const xPos = workflow?.parameters.xPosition || 50;
                                const yPos = workflow?.parameters.yPosition || 40;
                                
                                // Use exact 752x1392 proportions in preview
                                // Preview container represents 1200x1800, so scale accordingly
                                const containerWidth = 300; // Preview container approx width
                                const containerHeight = 450; // Preview container approx height (3:2 aspect)
                                
                                // Base figure dimensions scaled to preview container
                                const baseWidth = (752 / 1200) * containerWidth * (figureSize / 100);
                                const baseHeight = (1392 / 1800) * containerHeight * (figureSize / 100);
                                
                                // Ensure minimum readable size in preview
                                const pixelWidth = Math.max(baseWidth, 40);
                                const pixelHeight = Math.max(baseHeight, 74);
                                
                                return (
                                  <div
                                    className="absolute bg-blue-500/60 border-2 border-blue-300 rounded flex items-center justify-center"
                                    style={{
                                      left: `${xPos}%`,
                                      top: `${yPos}%`,
                                      width: `${pixelWidth}px`,
                                      height: `${pixelHeight}px`,
                                      transform: `translate(-50%, -50%)`
                                    }}
                                  >
                                    <div className="text-white text-xs font-bold text-center">
                                      FIGURA<br/>
                                      752x1392
                                    </div>
                                  </div>
                                );
                              })()}
                              
                              {/* Position indicators */}
                              <div className="absolute bottom-2 left-2 text-xs text-white bg-black/70 px-2 py-1 rounded">
                                X: {getSelectedWorkflow()?.parameters.xPosition || 50}% | 
                                Y: {getSelectedWorkflow()?.parameters.yPosition || 40}% | 
                                Tamaño: {getSelectedWorkflow()?.parameters.figureSize || 60}%
                              </div>
                              
                              {/* Size specification indicator */}
                              <div className="absolute top-2 right-2 text-xs text-white bg-black/70 px-2 py-1 rounded">
                                📄 Caja: 1200×1800px<br/>
                                🎭 Figura: 752×1392px
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    </>
                  )}
                </div>
              )}
            </TabsContent>
            
            <TabsContent value="copilot" className="space-y-6 mt-6">
              <div className="space-y-4">
                <Label className="text-lg">Configuración de Prompts para Microsoft Copilot</Label>
                <p className="text-sm text-gray-400">
                  Personaliza los 3 prompts que se muestran en la interfaz táctil para copiar y pegar en Microsoft Copilot.
                </p>
                
                {copilotPrompts.map((promptOption, index) => (
                  <div key={promptOption.id} className="bg-gray-800/50 border border-gray-600 rounded-lg p-4 space-y-4">
                    <div className="flex items-center gap-3">
                      <span className="text-3xl">{promptOption.icon}</span>
                      <div className="flex-1 grid grid-cols-2 gap-3">
                        <div>
                          <Label className="text-sm">Nombre</Label>
                          <Input
                            value={promptOption.name}
                            onChange={(e) => {
                              const newPrompts = [...copilotPrompts];
                              newPrompts[index] = { ...promptOption, name: e.target.value };
                              setCopilotPrompts(newPrompts);
                            }}
                            className="bg-gray-800 border-gray-600 mt-1"
                            placeholder="Nombre del prompt"
                          />
                        </div>
                        <div>
                          <Label className="text-sm">Descripción</Label>
                          <Input
                            value={promptOption.description}
                            onChange={(e) => {
                              const newPrompts = [...copilotPrompts];
                              newPrompts[index] = { ...promptOption, description: e.target.value };
                              setCopilotPrompts(newPrompts);
                            }}
                            className="bg-gray-800 border-gray-600 mt-1"
                            placeholder="Descripción breve"
                          />
                        </div>
                      </div>
                    </div>
                    
                    <div>
                      <Label className="text-sm">Prompt para Microsoft Copilot</Label>
                      <Textarea
                        value={promptOption.prompt}
                        onChange={(e) => {
                          const newPrompts = [...copilotPrompts];
                          newPrompts[index] = { ...promptOption, prompt: e.target.value };
                          setCopilotPrompts(newPrompts);
                        }}
                        className="bg-gray-800 border-gray-600 mt-1"
                        placeholder="Escribe el prompt que se copiará para usar en Microsoft Copilot..."
                        rows={4}
                      />
                    </div>
                    
                    <div className="grid grid-cols-3 gap-3">
                      <div>
                        <Label className="text-sm">URL de Thumbnail</Label>
                        <Input
                          value={promptOption.thumbnail}
                          onChange={(e) => {
                            const newPrompts = [...copilotPrompts];
                            newPrompts[index] = { ...promptOption, thumbnail: e.target.value };
                            setCopilotPrompts(newPrompts);
                          }}
                          className="bg-gray-800 border-gray-600 mt-1"
                          placeholder="/uploads/thumbnail-ejemplo.svg"
                        />
                      </div>
                      <div>
                        <Label className="text-sm">Subir Thumbnail</Label>
                        <div className="mt-1">
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => {
                              const input = document.createElement('input');
                              input.type = 'file';
                              input.accept = 'image/*';
                              input.onchange = (e) => {
                                const file = (e.target as HTMLInputElement).files?.[0];
                                if (file) {
                                  const reader = new FileReader();
                                  reader.onload = (e) => {
                                    const result = e.target?.result as string;
                                    const newPrompts = [...copilotPrompts];
                                    newPrompts[index] = { ...promptOption, thumbnail: result };
                                    setCopilotPrompts(newPrompts);
                                  };
                                  reader.readAsDataURL(file);
                                }
                              };
                              input.click();
                            }}
                            className="w-full h-9 bg-gray-700 border-gray-600 hover:bg-gray-600"
                          >
                            <Upload className="w-4 h-4 mr-1" />
                            Subir
                          </Button>
                        </div>
                      </div>
                      <div>
                        <Label className="text-sm">Vista Previa</Label>
                        <div className="mt-1 h-9 rounded border border-gray-600 bg-gray-700 flex items-center justify-center">
                          {promptOption.thumbnail ? (
                            <img 
                              src={promptOption.thumbnail} 
                              alt={promptOption.name}
                              className="h-6 w-6 object-contain mx-auto"
                            />
                          ) : (
                            <span className="text-gray-500 text-xs">Sin imagen</span>
                          )}
                        </div>
                      </div>
                    </div>
                    
                    <div className="bg-blue-900/20 border border-blue-600/50 rounded p-3">
                      <div className="flex items-start space-x-2">
                        <Copy className="w-4 h-4 text-blue-400 mt-0.5 flex-shrink-0" />
                        <div className="text-xs text-blue-200">
                          <strong>Flujo operacional:</strong> Cliente toca este botón → Prompt se copia → 
                          Se pega en Microsoft Copilot → Genera figura → Sube resultado a nuestra aplicación
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
                
                <div className="bg-green-900/20 border border-green-600/50 rounded-lg p-4">
                  <div className="flex items-start space-x-3">
                    <AlertCircle className="w-5 h-5 text-green-400 mt-0.5 flex-shrink-0" />
                    <div className="text-sm text-green-200">
                      <strong>Consejos para prompts únicos:</strong>
                      <ul className="mt-2 space-y-1 text-xs">
                        <li>• <strong>Figura de Acción:</strong> "juguete plástico, articulaciones móviles, postura heroica"</li>
                        <li>• <strong>Figura de Plastilina:</strong> "arcilla artesanal, marcas de dedos, textura rugosa, proporciones gruesas"</li>
                        <li>• <strong>Peluche:</strong> "estilo kawaii, cabeza grande, cuerpo pequeño, características bordadas"</li>
                        <li>• Siempre incluye "pose centrada, fondo limpio"</li>
                        <li>• Especifica proporciones para crear estilos distintos</li>
                      </ul>
                    </div>
                  </div>
                </div>
              </div>
            </TabsContent>
            
            <TabsContent value="experience" className="space-y-6 mt-6">
              <div>
                <Label>Procesamiento Automático</Label>
                <div className="flex items-center space-x-2">
                  <input
                    type="checkbox"
                    checked={experienceConfig.autoProcess}
                    onChange={(e) => setExperienceConfig(prev => ({ ...prev, autoProcess: e.target.checked }))}
                    className="rounded"
                  />
                  <span className="text-sm text-gray-300">Procesar automáticamente sin selección de estilo</span>
                </div>
              </div>
              
              <div>
                <Label>Mostrar Selección de Estilos</Label>
                <div className="flex items-center space-x-2">
                  <input
                    type="checkbox"
                    checked={experienceConfig.showStyleSelection}
                    onChange={(e) => setExperienceConfig(prev => ({ ...prev, showStyleSelection: e.target.checked }))}
                    className="rounded"
                  />
                  <span className="text-sm text-gray-300">Mostrar 4 botones de estilos predefinidos para que el usuario elija</span>
                </div>
                <p className="text-xs text-gray-400 mt-1">
                  Si está activado: Después de tomar la foto, el usuario ve 4 opciones de estilo visual.
                  Si está desactivado: Se procesa automáticamente con el estilo configurado arriba.
                </p>
              </div>
              
              {/* Style Presets Editor */}
              <div className="space-y-4">
                <Label className="text-lg">Editar Estilos Predefinidos</Label>
                <p className="text-sm text-gray-400">
                  Personaliza los 4 estilos rápidos que aparecen cuando la selección de estilos está activada
                </p>
                
                {experienceConfig.styles.map((style, index) => (
                  <div key={style.id} className="bg-gray-800/50 border border-gray-600 rounded-lg p-4 space-y-3">
                    <div className="flex items-center gap-3">
                      <span className="text-2xl">{style.icon}</span>
                      <div className="flex-1">
                        <Label className="text-sm">Nombre del Estilo</Label>
                        <Input
                          value={style.name}
                          onChange={(e) => {
                            const newStyles = [...experienceConfig.styles];
                            newStyles[index] = { ...style, name: e.target.value };
                            setExperienceConfig(prev => ({ ...prev, styles: newStyles }));
                          }}
                          className="bg-gray-800 border-gray-600 mt-1"
                          placeholder="Nombre del estilo"
                        />
                      </div>
                      <div className="w-20">
                        <Label className="text-sm">Icono</Label>
                        <Input
                          value={style.icon}
                          onChange={(e) => {
                            const newStyles = [...experienceConfig.styles];
                            newStyles[index] = { ...style, icon: e.target.value };
                            setExperienceConfig(prev => ({ ...prev, styles: newStyles }));
                          }}
                          className="bg-gray-800 border-gray-600 mt-1 text-center"
                          placeholder="🎨"
                          maxLength={2}
                        />
                      </div>
                    </div>
                    
                    <div>
                      <Label className="text-sm">Prompt de Transformación</Label>
                      <Textarea
                        value={style.prompt}
                        onChange={(e) => {
                          const newStyles = [...experienceConfig.styles];
                          newStyles[index] = { ...style, prompt: e.target.value };
                          setExperienceConfig(prev => ({ ...prev, styles: newStyles }));
                        }}
                        className="bg-gray-800 border-gray-600 mt-1"
                        placeholder="Describe la transformación para este estilo..."
                        rows={3}
                      />
                    </div>
                  </div>
                ))}
              </div>


            </TabsContent>
            
            <TabsContent value="config" className="space-y-6 mt-6">
              <div className="space-y-4">
                <div>
                  <Label className="text-lg">Nombre de la Configuración</Label>
                  <Input
                    value={configName}
                    onChange={(e) => setConfigName(e.target.value)}
                    placeholder="Nombre del evento..."
                    className="bg-gray-800 border-gray-600 text-lg py-3"
                  />
                </div>
                
                <div className="flex gap-3">
                  <Button
                    onClick={saveConfiguration}
                    disabled={isLoading}
                    className="flex-1 bg-green-600 hover:bg-green-700 text-white text-lg py-4"
                  >
                    {isLoading ? (
                      <>
                        <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2" />
                        Guardando...
                      </>
                    ) : (
                      <>
                        <Save className="w-5 h-5 mr-2" />
                        Guardar Configuración
                      </>
                    )}
                  </Button>
                  
                  <Button
                    onClick={loadSavedConfigurations}
                    variant="outline"
                    className="px-6 border-gray-600 text-gray-300 hover:bg-gray-700"
                  >
                    <RefreshCcw className="w-4 h-4" />
                  </Button>
                </div>
                
                <div className="bg-gray-800/50 rounded-lg p-4 space-y-3">
                  <Label className="text-sm text-gray-300">💾 Configuraciones Guardadas</Label>
                  <div className="max-h-60 overflow-y-auto space-y-2">
                    {savedConfigs.length === 0 ? (
                      <div className="text-gray-500 text-center py-4 text-sm">
                        No hay configuraciones guardadas
                      </div>
                    ) : (
                      savedConfigs.map((config) => (
                        <div key={config.id} className="flex items-center justify-between bg-gray-700 p-3 rounded">
                          <div className="flex-1">
                            <div className="font-medium text-white">{config.name}</div>
                            <div className="text-xs text-gray-400">
                              {new Date(config.createdAt).toLocaleDateString()} 
                              {config.isActive && <span className="ml-2 text-green-400">• ACTIVA</span>}
                            </div>
                          </div>
                          <Button
                            onClick={() => loadConfiguration(config.id)}
                            size="sm"
                            disabled={isLoading || config.isActive}
                            className="bg-blue-600 hover:bg-blue-700 text-white"
                          >
                            {config.isActive ? "Activa" : "Cargar"}
                          </Button>
                        </div>
                      ))
                    )}
                  </div>
                </div>
                
                <div className="bg-blue-900/20 border border-blue-600/50 rounded-lg p-4">
                  <div className="flex items-start space-x-3">
                    <AlertCircle className="w-5 h-5 text-blue-400 mt-0.5 flex-shrink-0" />
                    <div className="text-sm text-blue-200">
                      <strong>Persistencia de datos:</strong> Las configuraciones se guardan en la base de datos. 
                      Si la computadora se reinicia o hay problemas técnicos durante el evento, 
                      la configuración activa se restaurará automáticamente.
                    </div>
                  </div>
                </div>
              </div>
            </TabsContent>
          </Tabs>
          
          <div className="flex justify-end mt-6">
            <Button 
              onClick={() => setShowConfig(false)} 
              className="transition-colors duration-200"
              style={{ backgroundColor: uiConfig.primaryColor }}
              onMouseEnter={(e) => {
                e.currentTarget.style.backgroundColor = uiConfig.hoverColor;
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.backgroundColor = uiConfig.primaryColor;
              }}
            >
              Guardar Configuración
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}