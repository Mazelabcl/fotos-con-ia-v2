import { useState, useRef, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Camera, Upload, Settings, Download, RotateCcw, Sparkles, Zap, Palette, Image as ImageIcon, Package, AlertCircle, ArrowLeft, Save, RefreshCcw, Smartphone } from "lucide-react";
import { useCamera } from "@/hooks/use-camera";
import { useToast } from "@/hooks/use-toast";
import { processImage, removeBackground } from "@/lib/api";
import QRCode from 'qrcode';
import { useMobileUploads } from "@/hooks/use-mobile-uploads";
import MobileUploadsPanel from "@/components/mobile-uploads-panel";

const CLIENT_CONFIG = {
  id: "event-experience-items-name",
  name: "Items & Name Experience"
};

type ExperienceStep = "menu" | "career-selection" | "capture-method" | "camera" | "upload" | "mobile" | "confirm-photo" | "name-input" | "item-selection" | "style-selection" | "processing" | "result";

interface Item {
  id: string;
  name: string;
  imageUrl: string;
  thumbnail?: string;
}

interface StylePreset {
  id: string;
  name: string;
  prompt: string;
  thumbnail?: string;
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
    // Items configuration
    items?: Item[];
    itemsEnabled?: boolean;
    itemsRequired?: number; // How many items user must select (e.g., 4)
    itemXPosition?: number; // X position for first item
    itemYPosition?: number; // Y position for first item
    itemSize?: number; // Size of each item
    itemVerticalSpacing?: number; // Spacing between items
    // Name text overlay configuration
    nameBoxEnabled?: boolean;
    nameBoxX?: number;
    nameBoxY?: number;
    nameBoxWidth?: number;
    nameBoxHeight?: number;
    nameBoxFontColor?: string;
    nameBoxFontFamily?: string;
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
      figureSize: 60,
      nameBoxEnabled: true,
      nameBoxX: 50,
      nameBoxY: 850,
      nameBoxWidth: 400,
      nameBoxHeight: 60,
      nameBoxFontColor: "#ffffff",
      nameBoxFontFamily: "Arial Black"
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

export default function EventExperienceItemsName() {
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
  const [selectedItems, setSelectedItems] = useState<string[]>([]); // Store selected item IDs
  const [participantName, setParticipantName] = useState<string>("");
  
  // Configuration states
  const [uiConfig, setUIConfig] = useState<UIConfig>({
    primaryColor: "#22c55e",
    secondaryColor: "#16a34a", 
    hoverColor: "#15803d",
    textColor: "#ffffff",
    buttonStyle: "rounded",
    titleText: "¡CREAR TU TRANSFORMACIÓN!",
    subtitleText: "Experiencia completa de transformación con IA",
    titleColor: "#ffffff",
    buttonTextColor: "#ffffff",
    selectionTitle: "Selecciona tu Opción",
    selectionSubtitle: "Elige una opción para personalizar tu experiencia",
    noItemsMessage: "No hay opciones configuradas. Ve a configuración para agregar opciones."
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
  const [configName, setConfigName] = useState<string>("Evento " + new Date().toLocaleDateString());
  const [activeConfigId, setActiveConfigId] = useState<number | null>(null);
  const [activeEventId, setActiveEventId] = useState<number | null>(null);
  const [activeEventName, setActiveEventName] = useState<string>("");
  const [savedConfigs, setSavedConfigs] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [selectedMobileUploadId, setSelectedMobileUploadId] = useState<string>('');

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

  // Load active configuration and event on component mount
  useEffect(() => {
    loadActiveConfiguration();
    loadActiveEvent();
  }, []);

  // Load active event for photo tracking
  const loadActiveEvent = async () => {
    try {
      const response = await fetch('/api/events/active');
      if (response.ok) {
        const event = await response.json();
        setActiveEventId(event.id);
        setActiveEventName(event.name);
        console.log("📅 Active event loaded:", event.name, "id:", event.id);
      } else {
        console.log("📅 No active event found");
      }
    } catch (error) {
      console.log("📅 Could not load active event:", error);
    }
  };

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
      console.log("🔄 Loading configuration for", CLIENT_CONFIG.name);
      const response = await fetch('/api/event-configurations/active?client=' + CLIENT_CONFIG.id);
      if (response.ok) {
        const config = await response.json();
        console.log("✅ Found saved configuration:", config.name);
        
        // Load config back properly - merge with defaults to preserve missing properties
        setUIConfig({
          ...uiConfig, // Start with current defaults
          ...config.uiConfig // Override with saved values
        });
        
        // Ensure careerBoxes is always an array (defensive loading)
        const careerBoxesArray = Array.isArray(config.careerBoxes) ? config.careerBoxes : [];
        
        setExperienceConfig({
          ...experienceConfig,
          ...config.experienceConfig,
          careerBoxes: careerBoxesArray,
          // Merge workflows to preserve defaults for missing properties
          workflows: config.experienceConfig?.workflows?.map((savedWorkflow: any) => {
            const defaultWorkflow = experienceConfig.workflows.find(dw => dw.id === savedWorkflow.id);
            // Ensure nested careerBoxes in parameters is also an array
            const workflowCareerBoxes = Array.isArray(savedWorkflow.parameters?.careerBoxes) 
              ? savedWorkflow.parameters.careerBoxes 
              : [];
            return {
              ...defaultWorkflow, // Start with defaults
              ...savedWorkflow, // Override with saved data
              parameters: {
                ...defaultWorkflow?.parameters, // Start with default parameters
                ...savedWorkflow.parameters, // Override with saved parameters
                careerBoxes: workflowCareerBoxes // Ensure array
              }
            };
          }) || experienceConfig.workflows
        });
        setConfigName(config.name);
        setActiveConfigId(config.id);
        console.log("Loaded active configuration:", config.name, "id:", config.id);
      } else {
        console.log("❌ No saved configuration found for", CLIENT_CONFIG.id, "- using defaults");
      }
    } catch (error) {
      console.log("No active configuration found, using defaults");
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
        clientId: CLIENT_CONFIG.id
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
        description: "No se pudo guardar la configuración: " + (error as Error).message,
        variant: "destructive"
      });
    } finally {
      setIsLoading(false);
    }
  };

  const loadSavedConfigurations = async () => {
    try {
      const response = await fetch('/api/event-configurations?client=' + CLIENT_CONFIG.id);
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
        setUIConfig(config.uiConfig || {});
        
        // Ensure careerBoxes at top level is always an array (defensive loading)
        const careerBoxesArray = Array.isArray(config.careerBoxes) ? config.careerBoxes : [];
        
        // Ensure workflows and styles exist when loading configuration
        const processedWorkflows = (config.experienceConfig?.workflows || DEFAULT_WORKFLOWS).map((w: any) => {
          const defaultWorkflow = DEFAULT_WORKFLOWS.find(dw => dw.id === w.id);
          // Ensure nested careerBoxes in parameters is also an array
          const workflowCareerBoxes = Array.isArray(w.parameters?.careerBoxes) 
            ? w.parameters.careerBoxes 
            : [];
          return {
            ...defaultWorkflow,
            ...w,
            parameters: {
              ...defaultWorkflow?.parameters,
              ...w.parameters,
              careerBoxes: workflowCareerBoxes,
              model: w.id === "action-figure-enhanced" ? (w.parameters?.model || "flux-kontext-pro") : (w.parameters?.model || "openai-gpt-image-1")
            }
          };
        });
        
        setExperienceConfig({
          ...config.experienceConfig,
          careerBoxes: careerBoxesArray,
          workflows: processedWorkflows,
          styles: config.experienceConfig?.styles || DEFAULT_STYLES
        });
        setConfigName(config.name);
        
        // Set as active with clientId isolation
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
    const workflow = getSelectedWorkflow();
    if (workflow?.parameters.boxMode === 'multiple' && workflow?.parameters.careerBoxes?.length > 0) {
      setCurrentStep("career-selection");
    } else {
      setCurrentStep("capture-method");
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
    setCurrentStep("upload");
    fileInputRef.current?.click();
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
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      toast({
        title: "Archivo Inválido",
        description: "Por favor selecciona una imagen",
        variant: "destructive",
      });
      return;
    }

    const reader = new FileReader();
    reader.onload = async (e) => {
      const result = e.target?.result as string;
      setCapturedImage(result);
      setCurrentStep("confirm-photo");
      
      // Analyze the uploaded image subjects
      await analyzeImageSubjects(result);
    };
    reader.readAsDataURL(file);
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
    // Always go to name-input step first after confirming photo
    setCurrentStep("name-input");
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
      // For Action Figure Enhanced workflow, handle two-step process
      if (experienceConfig.selectedWorkflow === "action-figure-enhanced") {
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

        // Draw selected items if items are enabled
        if (workflow.parameters.itemsEnabled && selectedItems.length > 0) {
          const itemXPos = (workflow.parameters.itemXPosition || 85) / 100 * canvas.width;
          const itemYPos = (workflow.parameters.itemYPosition || 35) / 100 * canvas.height;
          const itemSize = (workflow.parameters.itemSize || 12) / 100;
          const itemSpacing = (workflow.parameters.itemVerticalSpacing || 14) / 100 * canvas.height;
          
          // Get selected item objects from the workflow items list
          const selectedItemObjects = selectedItems
            .map(itemId => workflow.parameters.items?.find((item: Item) => item.id === itemId))
            .filter(item => item !== undefined) as Item[];
          
          console.log("🎨 Drawing items:", selectedItemObjects.length);
          
          // Draw each selected item
          for (let i = 0; i < selectedItemObjects.length; i++) {
            const item = selectedItemObjects[i];
            if (!item.imageUrl) continue;
            
            try {
              const itemImg = new Image();
              itemImg.crossOrigin = 'anonymous';
              await new Promise((resolve, reject) => {
                itemImg.onload = resolve;
                itemImg.onerror = reject;
                itemImg.src = item.imageUrl;
              });
              
              // Calculate item dimensions (maintain aspect ratio)
              const itemWidth = canvas.width * itemSize;
              const itemHeight = itemImg.height * (itemWidth / itemImg.width);
              
              // Calculate Y position for this item (stacked vertically)
              const currentItemY = itemYPos + (i * itemSpacing);
              
              // Draw item centered at X, stacked at Y
              ctx.drawImage(
                itemImg,
                itemXPos - itemWidth / 2,
                currentItemY - itemHeight / 2,
                itemWidth,
                itemHeight
              );
              
              console.log(`✓ Drew item ${i + 1}: ${item.name} at (${itemXPos}, ${currentItemY})`);
            } catch (error) {
              console.error(`Failed to draw item ${item.name}:`, error);
            }
          }
        }

        // Draw participant name if enabled
        if (workflow.parameters.nameBoxEnabled && participantName.trim()) {
          // Get config values with safe defaults
          const nameBoxX = Math.max(0, workflow.parameters.nameBoxX || 50);
          const nameBoxY = Math.max(0, workflow.parameters.nameBoxY || 850);
          const nameBoxWidth = Math.max(50, workflow.parameters.nameBoxWidth || 400); // Minimum 50px width
          const nameBoxHeight = Math.max(20, workflow.parameters.nameBoxHeight || 60); // Minimum 20px height
          const fontColor = workflow.parameters.nameBoxFontColor || "#ffffff";
          const requestedFont = workflow.parameters.nameBoxFontFamily || "Arial Black";
          
          // Font fallback chain for reliability
          const fontFallbacks = [requestedFont, "Arial Black", "Impact", "Arial", "sans-serif"];
          const fontFamily = fontFallbacks.join(", ");
          
          // Prepare name text (already uppercase from input, but ensure it)
          let displayName = participantName.trim().toUpperCase();
          
          // Auto-scale text to fill the box width
          ctx.textBaseline = 'middle';
          ctx.fillStyle = fontColor;
          
          // Binary search for the optimal font size
          const MIN_FONT_SIZE = 8;
          const MAX_FONT_SIZE = 300;
          let fontSize = MAX_FONT_SIZE;
          let minSize = MIN_FONT_SIZE;
          let maxSize = MAX_FONT_SIZE;
          
          while (minSize <= maxSize) {
            fontSize = Math.floor((minSize + maxSize) / 2);
            ctx.font = `bold ${fontSize}px ${fontFamily}`;
            const metrics = ctx.measureText(displayName);
            
            if (metrics.width > nameBoxWidth) {
              maxSize = fontSize - 1;
            } else if (metrics.width < nameBoxWidth * 0.92) {
              minSize = fontSize + 1;
            } else {
              break; // Good fit (92-100% of box width)
            }
          }
          
          // Ensure font size doesn't exceed box height (90% to leave padding)
          const maxHeightFont = Math.floor(nameBoxHeight * 0.9);
          if (fontSize > maxHeightFont) {
            fontSize = maxHeightFont;
          }
          
          // Ensure minimum readable size
          fontSize = Math.max(MIN_FONT_SIZE, fontSize);
          
          ctx.font = `bold ${fontSize}px ${fontFamily}`;
          let finalMetrics = ctx.measureText(displayName);
          
          // BULLETPROOF: If text STILL overflows after all adjustments, truncate with ellipsis
          if (finalMetrics.width > nameBoxWidth) {
            let truncatedName = displayName;
            while (truncatedName.length > 1 && finalMetrics.width > nameBoxWidth) {
              truncatedName = truncatedName.slice(0, -1);
              finalMetrics = ctx.measureText(truncatedName + "...");
            }
            displayName = truncatedName + (truncatedName !== participantName.trim().toUpperCase() ? "..." : "");
            finalMetrics = ctx.measureText(displayName);
            console.log(`⚠️ Name truncated to fit: "${displayName}"`);
          }
          
          // CENTER-ALIGNED: Text is centered within the nameBox rectangle
          // Calculate the center point of the nameBox
          ctx.textAlign = 'center';
          const textX = nameBoxX + nameBoxWidth / 2; // Center of the box horizontally
          const textY = nameBoxY + nameBoxHeight / 2;
          
          // Draw the text centered in the box
          ctx.fillText(displayName, textX, textY);
          
          console.log(`✓ Drew participant name: "${displayName}" CENTERED at (${textX.toFixed(0)}, ${textY.toFixed(0)}) in box [X:${nameBoxX}, Y:${nameBoxY}, W:${nameBoxWidth}, H:${nameBoxHeight}] with font size ${fontSize}px`);
        }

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
                    configId: activeConfigId,
                    configType: "event-experience-items-name",
                    participantName: participantName || null,
                    selectedItems: selectedItems.length > 0 ? selectedItems : null,
                    eventId: activeEventId // Link to active event for gallery tracking
                  })
                });
                console.log("💾 Transformation saved to database for gallery", activeEventId ? `(event: ${activeEventId})` : "(no event)");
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
    setSelectedItems([]); // Reset item selection for new user
    setParticipantName(""); // Reset participant name for new user
    setSelectedCareer(null); // Reset career selection
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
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
            {/* Back Button - Only show when not on main menu */}
            {currentStep !== "menu" && (
              <Button
                onClick={() => {
                  // Full reset for new user session
                  resetExperience();
                }}
                variant="ghost"
                size="sm"
                className="text-white hover:bg-white/20 backdrop-blur-sm"
              >
                <ArrowLeft className="w-5 h-5 mr-2" />
                Volver
              </Button>
            )}
          </div>
          <div className="text-center">
            {/* Title removed as requested - keep space for layout balance */}
          </div>
          <div className="w-24" />
        </div>

        {/* Active Event Banner */}
        {activeEventId && activeEventName && (
          <div className="mb-4 px-4 py-2 bg-green-600/20 border border-green-500/50 rounded-lg text-center backdrop-blur-sm">
            <span className="text-green-400 text-sm font-medium">
              📅 Evento Activo: {activeEventName}
            </span>
          </div>
        )}
        {!activeEventId && (
          <div className="mb-4 px-4 py-2 bg-yellow-600/20 border border-yellow-500/50 rounded-lg text-center backdrop-blur-sm">
            <span className="text-yellow-400 text-sm">
              ⚠️ Sin evento activo - Las fotos no se vincularán a ningún evento
            </span>
          </div>
        )}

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

          {/* Step 2: Career Selection */}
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
                    onClick={() => {
                      setSelectedCareer(career.id);
                      setCurrentStep("capture-method");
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

          {/* Step 4.5: Name Input with Virtual Keyboard */}
          {currentStep === "name-input" && (
            <div className="relative z-10 flex flex-col items-center justify-center min-h-screen p-4">
              <Card className="w-full max-w-2xl bg-black/70 backdrop-blur-sm border-0">
                <CardContent className="p-6 text-center">
                  <h2 className="text-3xl font-bold text-white mb-2">¿Cuál es tu nombre?</h2>
                  <p className="text-gray-300 mb-4 text-sm">Tu nombre aparecerá en el diseño final</p>
                  
                  {/* Name Display */}
                  <div 
                    className="text-center text-4xl font-bold h-20 flex items-center justify-center bg-white/10 border-2 border-white/30 text-white rounded-xl mb-4 tracking-wider"
                    data-testid="display-participant-name"
                  >
                    {participantName || <span className="text-gray-500">_</span>}
                  </div>
                  
                  {/* Virtual Keyboard */}
                  <div className="space-y-2 mb-4">
                    {/* Row 1: Q-P */}
                    <div className="flex justify-center gap-1">
                      {['Q', 'W', 'E', 'R', 'T', 'Y', 'U', 'I', 'O', 'P'].map((key) => (
                        <button
                          key={key}
                          onClick={() => {
                            if (participantName.length < 20) {
                              setParticipantName(prev => prev + key);
                            }
                          }}
                          className="w-12 h-12 rounded-lg text-xl font-bold text-white transition-all duration-150 hover:scale-105 active:scale-95 shadow-lg"
                          style={{ 
                            backgroundColor: uiConfig.primaryColor,
                            boxShadow: `0 4px 0 ${uiConfig.hoverColor}`
                          }}
                          data-testid={`key-${key}`}
                        >
                          {key}
                        </button>
                      ))}
                    </div>
                    
                    {/* Row 2: A-L */}
                    <div className="flex justify-center gap-1">
                      {['A', 'S', 'D', 'F', 'G', 'H', 'J', 'K', 'L', 'Ñ'].map((key) => (
                        <button
                          key={key}
                          onClick={() => {
                            if (participantName.length < 20) {
                              setParticipantName(prev => prev + key);
                            }
                          }}
                          className="w-12 h-12 rounded-lg text-xl font-bold text-white transition-all duration-150 hover:scale-105 active:scale-95 shadow-lg"
                          style={{ 
                            backgroundColor: uiConfig.primaryColor,
                            boxShadow: `0 4px 0 ${uiConfig.hoverColor}`
                          }}
                          data-testid={`key-${key}`}
                        >
                          {key}
                        </button>
                      ))}
                    </div>
                    
                    {/* Row 3: Z-M + Backspace */}
                    <div className="flex justify-center gap-1">
                      {['Z', 'X', 'C', 'V', 'B', 'N', 'M'].map((key) => (
                        <button
                          key={key}
                          onClick={() => {
                            if (participantName.length < 20) {
                              setParticipantName(prev => prev + key);
                            }
                          }}
                          className="w-12 h-12 rounded-lg text-xl font-bold text-white transition-all duration-150 hover:scale-105 active:scale-95 shadow-lg"
                          style={{ 
                            backgroundColor: uiConfig.primaryColor,
                            boxShadow: `0 4px 0 ${uiConfig.hoverColor}`
                          }}
                          data-testid={`key-${key}`}
                        >
                          {key}
                        </button>
                      ))}
                      {/* Backspace button */}
                      <button
                        onClick={() => setParticipantName(prev => prev.slice(0, -1))}
                        className="w-20 h-12 rounded-lg text-lg font-bold text-white transition-all duration-150 hover:scale-105 active:scale-95 shadow-lg bg-red-600 hover:bg-red-500"
                        style={{ boxShadow: '0 4px 0 #991b1b' }}
                        data-testid="key-backspace"
                      >
                        ← Borrar
                      </button>
                    </div>
                    
                    {/* Row 4: Space */}
                    <div className="flex justify-center gap-1">
                      <button
                        onClick={() => {
                          if (participantName.length < 20 && participantName.length > 0) {
                            setParticipantName(prev => prev + ' ');
                          }
                        }}
                        className="w-64 h-12 rounded-lg text-lg font-bold text-white transition-all duration-150 hover:scale-105 active:scale-95 shadow-lg bg-gray-600 hover:bg-gray-500"
                        style={{ boxShadow: '0 4px 0 #374151' }}
                        data-testid="key-space"
                      >
                        ESPACIO
                      </button>
                    </div>
                  </div>
                  
                  {/* Action Buttons */}
                  <div className="flex gap-4">
                    <Button
                      onClick={() => setCurrentStep("confirm-photo")}
                      variant="outline"
                      className="flex-1 h-14 text-lg border-white/30 text-white hover:bg-white/10"
                      data-testid="button-name-back"
                    >
                      <ArrowLeft className="w-5 h-5 mr-2" />
                      Volver
                    </Button>
                    <Button
                      onClick={() => {
                        if (participantName.trim().length < 2) {
                          toast({
                            title: "Nombre requerido",
                            description: "Por favor ingresa tu nombre (mínimo 2 caracteres)",
                            variant: "destructive"
                          });
                          return;
                        }
                        const selectedWorkflow = experienceConfig.workflows.find(
                          w => w.id === experienceConfig.selectedWorkflow
                        );
                        if (experienceConfig.showCareerSelection && experienceConfig.careerBoxes.length > 0) {
                          setCurrentStep("career-selection");
                        } else if (selectedWorkflow?.parameters.itemsEnabled) {
                          setCurrentStep("item-selection");
                        } else {
                          // Start processing directly
                          handleProcess();
                        }
                      }}
                      className="flex-1 h-14 text-lg font-bold"
                      style={{ backgroundColor: uiConfig.primaryColor }}
                      disabled={participantName.trim().length < 2}
                      data-testid="button-name-continue"
                    >
                      Continuar
                      <Sparkles className="w-5 h-5 ml-2" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </div>
          )}

          {/* Step 4.6: Item Selection */}
          {currentStep === "item-selection" && (
            <div className="text-center space-y-8 max-w-6xl mx-auto">
              <h2 className="text-4xl font-bold" style={{ color: uiConfig.titleColor }}>
                Elige tus 4 accesorios
              </h2>
              <p className="text-xl opacity-80" style={{ color: uiConfig.titleColor }}>
                Selecciona {getSelectedWorkflow()?.parameters.itemsRequired || 4} items para tu caja
              </p>
              
              <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-4 gap-6 max-w-7xl mx-auto">
                {(getSelectedWorkflow()?.parameters.items || []).map((item: Item) => {
                  const isSelected = selectedItems.includes(item.id);
                  const itemsRequired = getSelectedWorkflow()?.parameters.itemsRequired || 4;
                  const canSelect = selectedItems.length < itemsRequired || isSelected;
                  
                  return (
                    <button
                      key={item.id}
                      onClick={() => {
                        if (isSelected) {
                          // Deselect
                          setSelectedItems(prev => prev.filter(id => id !== item.id));
                        } else if (canSelect) {
                          // Select
                          setSelectedItems(prev => [...prev, item.id]);
                        }
                      }}
                      disabled={!canSelect && !isSelected}
                      className={`group relative rounded-2xl p-6 transition-all duration-300 hover:scale-105 border-2 h-64 flex flex-col justify-between shadow-xl ${
                        isSelected 
                          ? 'bg-green-500/40 border-green-400 shadow-green-400/50' 
                          : canSelect
                            ? 'bg-black/40 backdrop-blur-sm border-white/40 hover:bg-black/60 hover:border-white/60'
                            : 'bg-black/20 border-white/20 opacity-50 cursor-not-allowed'
                      }`}
                      data-testid={`item-button-${item.id}`}
                    >
                      {item.thumbnail && (
                        <div className="w-full h-40 mb-4 rounded-lg overflow-hidden flex-shrink-0 shadow-lg border-2 border-white/30">
                          <img
                            src={item.thumbnail}
                            alt={item.name}
                            className="w-full h-full object-contain bg-white/10"
                          />
                        </div>
                      )}
                      <h3 
                        className="text-lg font-semibold leading-tight flex-grow flex items-center justify-center text-center"
                        style={{ color: uiConfig.titleColor }}
                      >
                        {item.name}
                      </h3>
                      {isSelected && (
                        <div className="absolute top-2 right-2 bg-green-500 text-white rounded-full w-8 h-8 flex items-center justify-center font-bold">
                          ✓
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>

              {/* Selection counter and continue button */}
              <div className="flex flex-col items-center space-y-4 mt-8">
                <div className="text-xl font-semibold" style={{ color: uiConfig.titleColor }}>
                  Seleccionados: {selectedItems.length} / {getSelectedWorkflow()?.parameters.itemsRequired || 4}
                </div>
                <Button
                  onClick={() => {
                    if (experienceConfig.showStyleSelection) {
                      setCurrentStep("style-selection");
                    } else {
                      handleProcess();
                    }
                  }}
                  disabled={selectedItems.length !== (getSelectedWorkflow()?.parameters.itemsRequired || 4)}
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
                  data-testid="button-continue-items"
                >
                  CONTINUAR
                </Button>
              </div>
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
              
              <div className="grid grid-cols-2 gap-4">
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
            <TabsList className="grid w-full grid-cols-4 bg-gray-800">
              <TabsTrigger value="ui" className="data-[state=active]:bg-gray-700">
                <Palette className="w-4 h-4 mr-2" />
                Interfaz
              </TabsTrigger>
              <TabsTrigger value="workflow" className="data-[state=active]:bg-gray-700">
                <Settings className="w-4 h-4 mr-2" />
                Workflow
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
                              
                              {(!getSelectedWorkflow()?.parameters.careerBoxes || (getSelectedWorkflow()?.parameters.careerBoxes?.length ?? 0) === 0) && (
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
                              
                              {/* Name Box Preview */}
                              {(() => {
                                const workflow = getSelectedWorkflow();
                                if (!workflow?.parameters.nameBoxEnabled) return null;
                                
                                const nameBoxX = workflow?.parameters.nameBoxX || 50;
                                const nameBoxY = workflow?.parameters.nameBoxY || 850;
                                const nameBoxWidth = workflow?.parameters.nameBoxWidth || 400;
                                const nameBoxHeight = workflow?.parameters.nameBoxHeight || 60;
                                
                                // Scale to preview (preview is ~300x450 for 1200x1800)
                                const scaleX = 300 / 1200;
                                const scaleY = 450 / 1800;
                                
                                return (
                                  <div
                                    className="absolute bg-yellow-500/60 border-2 border-yellow-300 rounded flex items-center justify-center"
                                    style={{
                                      left: `${nameBoxX * scaleX}px`,
                                      top: `${nameBoxY * scaleY}px`,
                                      width: `${nameBoxWidth * scaleX}px`,
                                      height: `${nameBoxHeight * scaleY}px`,
                                    }}
                                  >
                                    <div className="text-white text-xs font-bold text-center truncate px-1">
                                      NOMBRE
                                    </div>
                                  </div>
                                );
                              })()}
                            </div>
                          </div>
                        </div>
                        
                        {/* Name Box Configuration - Large Interactive Preview */}
                        <div className="bg-yellow-900/20 border border-yellow-600/50 rounded-lg p-4 space-y-4">
                          <div className="flex items-center justify-between">
                            <Label className="text-lg text-yellow-300">Configuración del Nombre</Label>
                            <div className="flex items-center space-x-2">
                              <input
                                type="checkbox"
                                checked={getSelectedWorkflow()?.parameters.nameBoxEnabled || false}
                                onChange={(e) => updateWorkflowParameter('nameBoxEnabled', e.target.checked)}
                                className="rounded"
                              />
                              <span className="text-sm text-yellow-200">Mostrar nombre en diseño</span>
                            </div>
                          </div>
                          
                          {getSelectedWorkflow()?.parameters.nameBoxEnabled && (
                            <div className="space-y-4">
                              {/* Large Interactive Preview - Click to Position */}
                              <div className="bg-black/50 rounded-lg p-3">
                                <Label className="text-sm text-yellow-300 mb-2 block">
                                  👆 HAZ CLIC en la imagen para posicionar el nombre (X=0 es borde izquierdo de la caja)
                                </Label>
                                {/* Container with exact 2:3 aspect ratio matching the box */}
                                <div 
                                  className="relative mx-auto bg-gray-900 rounded-lg overflow-hidden border-2 border-yellow-500 cursor-crosshair"
                                  style={{ width: '400px', height: '600px' }}
                                  onClick={(e) => {
                                    const rect = e.currentTarget.getBoundingClientRect();
                                    const clickX = e.clientX - rect.left;
                                    const clickY = e.clientY - rect.top;
                                    
                                    // Convert to 1200x1800 coordinates (container is 400x600, same 2:3 ratio)
                                    const scaleX = 1200 / rect.width;
                                    const scaleY = 1800 / rect.height;
                                    
                                    const pixelX = Math.round(clickX * scaleX);
                                    const pixelY = Math.round(clickY * scaleY);
                                    
                                    // Set position (clamped to valid range)
                                    const nameBoxWidth = getSelectedWorkflow()?.parameters.nameBoxWidth || 400;
                                    const clampedX = Math.max(0, Math.min(1200 - nameBoxWidth, pixelX));
                                    const clampedY = Math.max(0, Math.min(1700, pixelY));
                                    
                                    updateWorkflowParameter('nameBoxX', clampedX);
                                    updateWorkflowParameter('nameBoxY', clampedY);
                                  }}
                                >
                                  {/* Box Background - Fills entire container (same aspect ratio) */}
                                  {(() => {
                                    const workflow = getSelectedWorkflow();
                                    let previewBoxImage = workflow?.parameters.boxImage;
                                    
                                    if (workflow?.parameters.boxMode === 'multiple' && workflow?.parameters.careerBoxes?.[0]?.boxImage) {
                                      previewBoxImage = workflow.parameters.careerBoxes[0].boxImage;
                                    }
                                    
                                    if (previewBoxImage) {
                                      return (
                                        <img
                                          src={previewBoxImage}
                                          alt="Preview box"
                                          className="absolute inset-0 w-full h-full object-cover"
                                          draggable={false}
                                        />
                                      );
                                    }
                                    return (
                                      <div className="absolute inset-0 flex items-center justify-center text-gray-500 text-sm">
                                        Sube una imagen de caja para ver la vista previa
                                      </div>
                                    );
                                  })()}
                                  
                                  {/* Name Box Preview - Yellow Rectangle (coordinates relative to box image) */}
                                  {(() => {
                                    const workflow = getSelectedWorkflow();
                                    if (!workflow?.parameters.nameBoxEnabled) return null;
                                    
                                    const nameBoxX = workflow?.parameters.nameBoxX || 50;
                                    const nameBoxY = workflow?.parameters.nameBoxY || 170;
                                    const nameBoxWidth = workflow?.parameters.nameBoxWidth || 400;
                                    const nameBoxHeight = workflow?.parameters.nameBoxHeight || 60;
                                    
                                    // Preview is 400x600, box is 1200x1800 (scale: 1/3)
                                    const scale = 400 / 1200;
                                    
                                    return (
                                      <div
                                        className="absolute bg-yellow-500/70 border-2 border-yellow-300 rounded flex items-center justify-center pointer-events-none"
                                        style={{
                                          left: `${nameBoxX * scale}px`,
                                          top: `${nameBoxY * scale}px`,
                                          width: `${nameBoxWidth * scale}px`,
                                          height: `${nameBoxHeight * scale}px`,
                                        }}
                                      >
                                        <div className="text-white text-xs font-bold text-center truncate px-1 drop-shadow-lg">
                                          NOMBRE
                                        </div>
                                      </div>
                                    );
                                  })()}
                                  
                                  {/* Coordinate Display */}
                                  <div className="absolute bottom-2 left-2 text-xs text-white bg-black/80 px-2 py-1 rounded">
                                    📍 X: {getSelectedWorkflow()?.parameters.nameBoxX || 50}px | 
                                    Y: {getSelectedWorkflow()?.parameters.nameBoxY || 170}px
                                  </div>
                                  <div className="absolute bottom-2 right-2 text-xs text-white bg-black/80 px-2 py-1 rounded">
                                    📐 {getSelectedWorkflow()?.parameters.nameBoxWidth || 400}×{getSelectedWorkflow()?.parameters.nameBoxHeight || 60}px
                                  </div>
                                </div>
                              </div>
                              
                              {/* Fine-tune controls */}
                              <div className="grid grid-cols-2 gap-4">
                                <div>
                                  <Label>Posición X (px)</Label>
                                  <div className="flex items-center gap-2">
                                    <Button
                                      onClick={() => updateWorkflowParameter('nameBoxX', Math.max(0, (getSelectedWorkflow()?.parameters.nameBoxX || 50) - 10))}
                                      size="sm"
                                      className="px-3 py-2 bg-yellow-600 hover:bg-yellow-700 text-white"
                                    >
                                      ←
                                    </Button>
                                    <Input
                                      type="number"
                                      min="0"
                                      max="1200"
                                      value={getSelectedWorkflow()?.parameters.nameBoxX || 50}
                                      onChange={(e) => updateWorkflowParameter('nameBoxX', parseInt(e.target.value))}
                                      className="bg-gray-800 border-gray-600 text-center"
                                    />
                                    <Button
                                      onClick={() => updateWorkflowParameter('nameBoxX', Math.min(1200, (getSelectedWorkflow()?.parameters.nameBoxX || 50) + 10))}
                                      size="sm"
                                      className="px-3 py-2 bg-yellow-600 hover:bg-yellow-700 text-white"
                                    >
                                      →
                                    </Button>
                                  </div>
                                </div>
                                <div>
                                  <Label>Posición Y (px)</Label>
                                  <div className="flex items-center gap-2">
                                    <Button
                                      onClick={() => updateWorkflowParameter('nameBoxY', Math.max(0, (getSelectedWorkflow()?.parameters.nameBoxY || 850) - 10))}
                                      size="sm"
                                      className="px-3 py-2 bg-yellow-600 hover:bg-yellow-700 text-white"
                                    >
                                      ↑
                                    </Button>
                                    <Input
                                      type="number"
                                      min="0"
                                      max="1800"
                                      value={getSelectedWorkflow()?.parameters.nameBoxY || 850}
                                      onChange={(e) => updateWorkflowParameter('nameBoxY', parseInt(e.target.value))}
                                      className="bg-gray-800 border-gray-600 text-center"
                                    />
                                    <Button
                                      onClick={() => updateWorkflowParameter('nameBoxY', Math.min(1800, (getSelectedWorkflow()?.parameters.nameBoxY || 850) + 10))}
                                      size="sm"
                                      className="px-3 py-2 bg-yellow-600 hover:bg-yellow-700 text-white"
                                    >
                                      ↓
                                    </Button>
                                  </div>
                                </div>
                              </div>
                              
                              <div className="grid grid-cols-2 gap-4">
                                <div>
                                  <Label>Ancho (px)</Label>
                                  <Input
                                    type="number"
                                    min="50"
                                    max="1000"
                                    value={getSelectedWorkflow()?.parameters.nameBoxWidth || 400}
                                    onChange={(e) => updateWorkflowParameter('nameBoxWidth', parseInt(e.target.value))}
                                    className="bg-gray-800 border-gray-600"
                                  />
                                </div>
                                <div>
                                  <Label>Alto (px)</Label>
                                  <Input
                                    type="number"
                                    min="20"
                                    max="200"
                                    value={getSelectedWorkflow()?.parameters.nameBoxHeight || 60}
                                    onChange={(e) => updateWorkflowParameter('nameBoxHeight', parseInt(e.target.value))}
                                    className="bg-gray-800 border-gray-600"
                                  />
                                </div>
                              </div>
                              
                              <div className="grid grid-cols-2 gap-4">
                                <div>
                                  <Label>Color del Texto</Label>
                                  <div className="flex gap-2">
                                    <input
                                      type="color"
                                      value={getSelectedWorkflow()?.parameters.nameBoxFontColor || "#ffffff"}
                                      onChange={(e) => updateWorkflowParameter('nameBoxFontColor', e.target.value)}
                                      className="h-10 w-16 rounded border border-gray-600 cursor-pointer"
                                    />
                                    <Input
                                      type="text"
                                      value={getSelectedWorkflow()?.parameters.nameBoxFontColor || "#ffffff"}
                                      onChange={(e) => updateWorkflowParameter('nameBoxFontColor', e.target.value)}
                                      className="bg-gray-800 border-gray-600 flex-1"
                                    />
                                  </div>
                                </div>
                                <div>
                                  <Label>Fuente</Label>
                                  <Select
                                    value={getSelectedWorkflow()?.parameters.nameBoxFontFamily || "Arial Black"}
                                    onValueChange={(value) => updateWorkflowParameter('nameBoxFontFamily', value)}
                                  >
                                    <SelectTrigger className="bg-gray-800 border-gray-600">
                                      <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                      <SelectItem value="Arial Black">Arial Black</SelectItem>
                                      <SelectItem value="Impact">Impact</SelectItem>
                                      <SelectItem value="Helvetica Bold">Helvetica Bold</SelectItem>
                                      <SelectItem value="Verdana Bold">Verdana Bold</SelectItem>
                                      <SelectItem value="Comic Sans MS">Comic Sans MS</SelectItem>
                                    </SelectContent>
                                  </Select>
                                </div>
                              </div>
                              
                              <p className="text-xs text-yellow-200/70">
                                El texto se auto-escala para ocupar todo el ancho del rectángulo. 
                                Nombres cortos = letra grande, nombres largos = letra más pequeña.
                              </p>
                            </div>
                          )}
                        </div>

                        {/* Items Configuration */}
                        <div className="bg-orange-900/20 border border-orange-600/50 rounded-lg p-4 space-y-4">
                          <div className="flex items-center justify-between">
                            <Label className="text-lg text-orange-300">Configuración de Items</Label>
                            <div className="flex items-center space-x-2">
                              <input
                                type="checkbox"
                                checked={getSelectedWorkflow()?.parameters.itemsEnabled || false}
                                onChange={(e) => updateWorkflowParameter('itemsEnabled', e.target.checked)}
                                className="rounded"
                              />
                              <span className="text-sm text-orange-200">Habilitar selección de items</span>
                            </div>
                          </div>
                          
                          {getSelectedWorkflow()?.parameters.itemsEnabled && (
                            <div className="space-y-4">
                              <div>
                                <Label>Cantidad de Items Requeridos</Label>
                                <Input
                                  type="number"
                                  min="1"
                                  max="8"
                                  value={getSelectedWorkflow()?.parameters.itemsRequired || 4}
                                  onChange={(e) => updateWorkflowParameter('itemsRequired', parseInt(e.target.value))}
                                  className="bg-gray-800 border-gray-600"
                                />
                                <p className="text-xs text-gray-400 mt-1">El usuario debe seleccionar esta cantidad de items</p>
                              </div>

                              {/* Items List */}
                              <div className="space-y-3">
                                <div className="flex items-center justify-between">
                                  <Label className="text-sm">Items Disponibles</Label>
                                  <Button
                                    onClick={() => {
                                      const currentItems = getSelectedWorkflow()?.parameters.items || [];
                                      const newItem: Item = {
                                        id: `item-${Date.now()}`,
                                        name: "Nuevo Item",
                                        imageUrl: "",
                                        thumbnail: ""
                                      };
                                      updateWorkflowParameter('items', [...currentItems, newItem]);
                                    }}
                                    size="sm"
                                    className="bg-orange-600 hover:bg-orange-700 text-white"
                                  >
                                    + Agregar Item
                                  </Button>
                                </div>

                                {(getSelectedWorkflow()?.parameters.items || []).map((item: Item, index: number) => (
                                  <div key={item.id} className="bg-gray-800/50 border border-gray-600 rounded p-3 space-y-2">
                                    <div className="flex items-center justify-between">
                                      <Input
                                        value={item.name}
                                        onChange={(e) => {
                                          const items = [...(getSelectedWorkflow()?.parameters.items || [])];
                                          items[index] = { ...items[index], name: e.target.value };
                                          updateWorkflowParameter('items', items);
                                        }}
                                        placeholder="Nombre del item"
                                        className="flex-1 bg-gray-700 border-gray-500"
                                      />
                                      <Button
                                        onClick={() => {
                                          const items = [...(getSelectedWorkflow()?.parameters.items || [])];
                                          items.splice(index, 1);
                                          updateWorkflowParameter('items', items);
                                        }}
                                        variant="destructive"
                                        size="sm"
                                        className="ml-2"
                                      >
                                        ✕
                                      </Button>
                                    </div>
                                    
                                    <div>
                                      <Label className="text-xs">Imagen del Item</Label>
                                      <input
                                        type="file"
                                        accept="image/*"
                                        onChange={(e) => {
                                          const file = e.target.files?.[0];
                                          if (file) {
                                            const reader = new FileReader();
                                            reader.onload = (event) => {
                                              const items = [...(getSelectedWorkflow()?.parameters.items || [])];
                                              const imageData = event.target?.result as string;
                                              // Extract filename without extension as default name
                                              const fileName = file.name.replace(/\.[^/.]+$/, "").replace(/[-_]/g, " ");
                                              // Capitalize first letter of each word
                                              const formattedName = fileName.split(" ").map(word => 
                                                word.charAt(0).toUpperCase() + word.slice(1).toLowerCase()
                                              ).join(" ");
                                              items[index] = { 
                                                ...items[index], 
                                                // Only update name if it's still the default "Nuevo Item"
                                                name: items[index].name === "Nuevo Item" ? formattedName : items[index].name,
                                                imageUrl: imageData,
                                                thumbnail: imageData
                                              };
                                              updateWorkflowParameter('items', items);
                                            };
                                            reader.readAsDataURL(file);
                                          }
                                        }}
                                        className="text-sm bg-gray-700 border-gray-500 rounded px-2 py-1 w-full"
                                      />
                                      {item.imageUrl && (
                                        <div className="mt-2">
                                          <img src={item.thumbnail || item.imageUrl} alt={item.name} className="w-16 h-16 object-contain bg-gray-900 rounded border border-gray-600" />
                                        </div>
                                      )}
                                    </div>
                                  </div>
                                ))}

                                {(!getSelectedWorkflow()?.parameters.items || (getSelectedWorkflow()?.parameters.items?.length ?? 0) === 0) && (
                                  <div className="text-center py-4 text-gray-400 text-sm">
                                    No hay items configurados. Haz clic en "Agregar Item" para empezar.
                                  </div>
                                )}
                              </div>

                              {/* Item Positioning */}
                              <div className="border-t border-orange-600/30 pt-4 space-y-3">
                                <Label className="text-sm text-orange-200">Posicionamiento de Items</Label>
                                
                                <div className="grid grid-cols-2 gap-3">
                                  <div>
                                    <Label className="text-xs">Posición X del Primer Item (%)</Label>
                                    <Input
                                      type="number"
                                      min="0"
                                      max="100"
                                      value={getSelectedWorkflow()?.parameters.itemXPosition || 85}
                                      onChange={(e) => updateWorkflowParameter('itemXPosition', parseInt(e.target.value))}
                                      className="bg-gray-800 border-gray-600"
                                    />
                                  </div>
                                  
                                  <div>
                                    <Label className="text-xs">Posición Y del Primer Item (%)</Label>
                                    <Input
                                      type="number"
                                      min="0"
                                      max="100"
                                      value={getSelectedWorkflow()?.parameters.itemYPosition || 35}
                                      onChange={(e) => updateWorkflowParameter('itemYPosition', parseInt(e.target.value))}
                                      className="bg-gray-800 border-gray-600"
                                    />
                                  </div>
                                  
                                  <div>
                                    <Label className="text-xs">Tamaño de Item (%)</Label>
                                    <Input
                                      type="number"
                                      min="5"
                                      max="50"
                                      value={getSelectedWorkflow()?.parameters.itemSize || 12}
                                      onChange={(e) => updateWorkflowParameter('itemSize', parseInt(e.target.value))}
                                      className="bg-gray-800 border-gray-600"
                                    />
                                  </div>
                                  
                                  <div>
                                    <Label className="text-xs">Espacio Vertical entre Items (%)</Label>
                                    <Input
                                      type="number"
                                      min="1"
                                      max="30"
                                      value={getSelectedWorkflow()?.parameters.itemVerticalSpacing || 14}
                                      onChange={(e) => updateWorkflowParameter('itemVerticalSpacing', parseInt(e.target.value))}
                                      className="bg-gray-800 border-gray-600"
                                    />
                                  </div>
                                </div>
                                
                                <p className="text-xs text-gray-400">
                                  Los items se colocarán verticalmente, comenzando en la posición del primer item y espaciados según el valor configurado.
                                </p>
                              </div>
                            </div>
                          )}
                        </div>
                      </div>
                    </>
                  )}
                </div>
              )}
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