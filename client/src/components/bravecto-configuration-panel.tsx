import { useState, useRef, useEffect } from "react";
import { Settings, Sparkles, Plus, Minus, RotateCcw, Upload, X, Image, User, Heart } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { processBravectoImages } from "@/lib/api";
import ModelSelector from "@/components/model-selector";

interface BravectoConfigurationPanelProps {
  capturedImage: string | null;
  onProcessingStart: () => void;
  onProcessingComplete: (results: string[]) => void;
  onProcessingError: () => void;
  onProcessingProgress: (progress: { [key: number]: boolean }) => void;
  overlayImage: string | null;
  onOverlayChange: (overlay: string | null) => void;
}

const DEFAULT_SOLO_PROMPTS = [
  "Transform the subject into a heroic action figure with detailed costume and dynamic pose. Maintain the subject's face and pose exactly as the original image.",
  "Create a superhero version of the subject with cape and powers, surrounded by dramatic effects. Maintain the subject's face and pose exactly as the original image.",
  "Transform the subject into a futuristic sci-fi character with advanced technology and cybernetic enhancements. Keep facial features and pose intact.",
  "Turn the subject into an anime character with vibrant colors and stylized features. Maintain the subject's face and pose exactly as the original image.",
  "Create a fantasy warrior version of the subject with magical armor and enchanted weapons. Maintain the subject's face and pose exactly as the original image.",
  "Transform the subject into a vintage retro-style character with classic aesthetics. Maintain the subject's face and pose exactly as the original image."
];

const DEFAULT_PET_PROMPTS = [
  "Transform the subject and their pet into heroic action figures with matching costumes and poses. Maintain both appearances exactly as the original image.",
  "Create superhero versions of the subject and their pet with coordinated powers and outfits. Maintain both appearances exactly as the original image.",
  "Transform the subject and their pet into futuristic sci-fi characters with matching gear. Keep all features and poses intact.",
  "Turn the subject and their pet into anime characters with complementary styles. Maintain both appearances exactly as the original image.",
  "Create fantasy versions of the subject and their pet as adventuring companions. Maintain both appearances exactly as the original image.",
  "Transform the subject and their pet into vintage retro-style characters. Maintain both appearances exactly as the original image."
];

const QUICK_STYLES = {
  "Action Style": [
    "heroic action figure with detailed costume and accessories",
    "dynamic warrior with advanced armor and weapons",
    "legendary champion with powerful stance and gear",
    "epic hero with signature look and equipment"
  ],
  "Epic Style": [
    "powerful character with dramatic effects and aura",
    "majestic figure with celestial powers and presence",
    "legendary being with mystical energy and light",
    "epic character surrounded by special effects"
  ],
  "Classic Style": [
    "vintage character with retro aesthetic and charm",
    "classic figure with timeless appeal and style",
    "traditional character with refined appearance",
    "elegant figure with sophisticated design"
  ]
};

export default function BravectoConfigurationPanel({
  capturedImage,
  onProcessingStart,
  onProcessingComplete,
  onProcessingError,
  onProcessingProgress,
  overlayImage,
  onOverlayChange
}: BravectoConfigurationPanelProps) {
  const [soloPrompts, setSoloPrompts] = useState<string[]>(DEFAULT_SOLO_PROMPTS);
  const [petPrompts, setPetPrompts] = useState<string[]>(DEFAULT_PET_PROMPTS);
  const [aspectRatio, setAspectRatio] = useState("match_input_image");
  const [safetyTolerance, setSafetyTolerance] = useState("1");
  const [selectedModel, setSelectedModel] = useState("flux-kontext-pro");
  // Advanced generation parameters
  const [guidanceScale, setGuidanceScale] = useState("1.2");
  const [numInferenceSteps, setNumInferenceSteps] = useState("30");
  const [seedValue, setSeedValue] = useState("");
  const [isProcessing, setIsProcessing] = useState(false);
  const [backgroundImages, setBackgroundImages] = useState<string[]>([]);
  const [includeBackgroundReplacement, setIncludeBackgroundReplacement] = useState(false);
  const [interfaceBackgroundImage, setInterfaceBackgroundImage] = useState<string>("");
  const [isLoadingConfig, setIsLoadingConfig] = useState(false);
  const [customTexts, setCustomTexts] = useState({
    heroTitle: "⚡ AI Image Transformation",
    heroSubtitle: "Transform your images with powerful AI technology",
    methodSelectionTitle: "📸 Select Your Input Method",
    cameraOptionTitle: "📸 Camera Capture",
    cameraOptionDesc: "Take a photo instantly",
    uploadOptionTitle: "📁 File Upload",
    uploadOptionDesc: "Import image from your device",
    mobileOptionTitle: "📱 Mobile Upload",
    mobileOptionDesc: "Direct connection via QR code"
  });
  const [customColors, setCustomColors] = useState({
    cameraColor: "#ffd700", // gold
    uploadColor: "#cd7f32", // bronze  
    mobileColor: "#b8860b"  // dark goldenrod
  });
  const [shareBackgroundImage, setShareBackgroundImage] = useState<string>("");
  const [shareYPosition, setShareYPosition] = useState("100");
  const backgroundUploadRef = useRef<HTMLInputElement>(null);
  const interfaceBackgroundUploadRef = useRef<HTMLInputElement>(null);
  const overlayUploadRef = useRef<HTMLInputElement>(null);
  const shareBackgroundUploadRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();

  // Load saved configuration from database on mount
  useEffect(() => {
    const loadConfiguration = async () => {
      setIsLoadingConfig(true);
      try {
        // First try to load from database (for texts, colors, prompts)
        const response = await fetch('/api/bravecto-config');
        if (response.ok) {
          const config = await response.json();
          if (config) {
            console.log('✅ Loaded configuration from database:', config);
            setSoloPrompts(config.soloPrompts || DEFAULT_SOLO_PROMPTS);
            setPetPrompts(config.petPrompts || DEFAULT_PET_PROMPTS);
            setAspectRatio(config.aspectRatio || "match_input_image");
            setSafetyTolerance(config.safetyTolerance?.toString() || "1");
            setSelectedModel(config.selectedModel || "flux-kontext-pro");
            setIncludeBackgroundReplacement(config.includeBackgroundReplacement || false);
            // Load advanced generation parameters
            setGuidanceScale(config.guidanceScale?.toString() || "1.2");
            setNumInferenceSteps(config.numInferenceSteps?.toString() || "30");
            setSeedValue(config.seedValue?.toString() || "");
            setCustomTexts(config.customTexts || {
              heroTitle: "⚡ Transformación de la Antigua Grecia",
              heroSubtitle: "Conviértete en héroe, dios o ciudadano del mundo clásico usando poder divino",
              methodSelectionTitle: "🏛️ Selecciona tu método de captura",
              cameraOptionTitle: "📸 Cámara del Oráculo",
              cameraOptionDesc: "Visión instantánea de los dioses",
              uploadOptionTitle: "📁 File Upload",
              uploadOptionDesc: "Importar imagen desde tu dispositivo",
              mobileOptionTitle: "📱 Tableta Antigua",
              mobileOptionDesc: "Conexión directa vía código sagrado"
            });
            setCustomColors(config.customColors || {
              cameraColor: "#ffd700",
              uploadColor: "#cd7f32", 
              mobileColor: "#b8860b"
            });
            
            // Load shareYPosition from database
            if (config.shareYPosition !== undefined) {
              setShareYPosition(config.shareYPosition.toString());
            }
            
            // Load images from separate localStorage items
            try {
              const shareImg = localStorage.getItem('share-background-image');
              if (shareImg) setShareBackgroundImage(shareImg);
              
              const interfaceImg = localStorage.getItem('interface-background-image');
              if (interfaceImg) setInterfaceBackgroundImage(interfaceImg);
              
              const bgImgs = localStorage.getItem('background-images');
              if (bgImgs) setBackgroundImages(JSON.parse(bgImgs));
            } catch (e) {
              console.log('Could not load images from localStorage');
            }
            return;
          }
        }
        
        // Fallback to localStorage if database fails
        console.log('⚠️ Database config not available, checking localStorage');
        const savedConfig = localStorage.getItem('bravecto-config');
        if (savedConfig) {
          const config = JSON.parse(savedConfig);
          setSoloPrompts(config.soloPrompts || DEFAULT_SOLO_PROMPTS);
          setPetPrompts(config.petPrompts || DEFAULT_PET_PROMPTS);
          setAspectRatio(config.aspectRatio || "match_input_image");
          setSafetyTolerance(config.safetyTolerance?.toString() || "1");
          setSelectedModel(config.selectedModel || "flux-kontext-pro");
          setBackgroundImages(config.backgroundImages || []);
          setIncludeBackgroundReplacement(config.includeBackgroundReplacement || false);
          setInterfaceBackgroundImage(config.interfaceBackgroundImage || "");
          setShareBackgroundImage(config.shareBackgroundImage || "");
          setShareYPosition(config.shareYPosition?.toString() || "100"); // OK to use localStorage as fallback when DB fails
          setCustomTexts(config.customTexts || {
            heroTitle: "⚡ Transformación de la Antigua Grecia",
            heroSubtitle: "Conviértete en héroe, dios o ciudadano del mundo clásico usando poder divino",
            methodSelectionTitle: "🏛️ Selecciona tu método de captura",
            cameraOptionTitle: "📸 Cámara del Oráculo",
            cameraOptionDesc: "Visión instantánea de los dioses",
            uploadOptionTitle: "📜 Pergamino Digital",
            uploadOptionDesc: "Importar imagen desde tu dispositivo",
            mobileOptionTitle: "📱 Tableta Antigua",
            mobileOptionDesc: "Conexión directa vía código sagrado"
          });
          setCustomColors(config.customColors || {
            cameraColor: "#ffd700",
            uploadColor: "#cd7f32", 
            mobileColor: "#b8860b"
          });
        }
      } catch (error) {
        console.error('Error loading configuration:', error);
        // Fallback to localStorage
        const savedConfig = localStorage.getItem('bravecto-config');
        if (savedConfig) {
          try {
            const config = JSON.parse(savedConfig);
            setSoloPrompts(config.soloPrompts || DEFAULT_SOLO_PROMPTS);
            setPetPrompts(config.petPrompts || DEFAULT_PET_PROMPTS);
            setAspectRatio(config.aspectRatio || "match_input_image");
            setSafetyTolerance(config.safetyTolerance?.toString() || "1");
            setSelectedModel(config.selectedModel || "flux-kontext-pro");
            setBackgroundImages(config.backgroundImages || []);
            setIncludeBackgroundReplacement(config.includeBackgroundReplacement || false);
            setInterfaceBackgroundImage(config.interfaceBackgroundImage || "");
            setShareBackgroundImage(config.shareBackgroundImage || "");
            setShareYPosition(config.shareYPosition?.toString() || "100"); // OK to use localStorage as fallback on error
            setCustomTexts(config.customTexts || {
              heroTitle: "⚡ Transformación de la Antigua Grecia",
              heroSubtitle: "Conviértete en héroe, dios o ciudadano del mundo clásico usando poder divino",
              methodSelectionTitle: "🏛️ Selecciona tu método de captura",
              cameraOptionTitle: "📸 Cámara del Oráculo",
              cameraOptionDesc: "Visión instantánea de los dioses",
              uploadOptionTitle: "📁 File Upload",
              uploadOptionDesc: "Importar imagen desde tu dispositivo",
              mobileOptionTitle: "📱 Tableta Antigua",
              mobileOptionDesc: "Conexión directa vía código sagrado"
            });
            setCustomColors(config.customColors || {
              cameraColor: "#ffd700",
              uploadColor: "#cd7f32", 
              mobileColor: "#b8860b"
            });
          } catch (parseError) {
            console.error('Error parsing localStorage config:', parseError);
          }
        }
      } finally {
        setIsLoadingConfig(false);
      }
    };

    loadConfiguration();
  }, []);

  const handleBackgroundUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files;
    if (!files) return;

    Array.from(files).forEach((file) => {
      if (backgroundImages.length >= 2) {
        toast({
          title: "Maximum reached",
          description: "You can upload a maximum of 2 background images",
          variant: "destructive",
        });
        return;
      }

      if (file.size > 10 * 1024 * 1024) {
        toast({
          title: "File too large",
          description: "Background images must be under 10MB",
          variant: "destructive",
        });
        return;
      }

      const reader = new FileReader();
      reader.onload = (e) => {
        const base64 = e.target?.result as string;
        setBackgroundImages(prev => [...prev, base64]);
      };
      reader.readAsDataURL(file);
    });

    // Reset input
    event.target.value = '';
  };

  const removeBackgroundImage = (index: number) => {
    setBackgroundImages(prev => prev.filter((_, i) => i !== index));
  };

  const handleInterfaceBackgroundUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (file.size > 10 * 1024 * 1024) {
      toast({
        title: "File too large",
        description: "Interface background image must be under 10MB",
        variant: "destructive",
      });
      return;
    }

    const reader = new FileReader();
    reader.onload = (e) => {
      const base64 = e.target?.result as string;
      setInterfaceBackgroundImage(base64);
    };
    reader.readAsDataURL(file);

    // Reset input
    event.target.value = '';
  };

  const removeInterfaceBackgroundImage = () => {
    setInterfaceBackgroundImage("");
  };

  const handleShareBackgroundUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (file.size > 10 * 1024 * 1024) {
      toast({
        title: "File too large",
        description: "Share background image must be under 10MB",
        variant: "destructive",
      });
      return;
    }

    const reader = new FileReader();
    reader.onload = (e) => {
      const base64 = e.target?.result as string;
      setShareBackgroundImage(base64);
    };
    reader.readAsDataURL(file);

    // Reset input
    event.target.value = '';
  };

  const removeShareBackgroundImage = () => {
    setShareBackgroundImage("");
  };

  const handleOverlayUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (file.size > 10 * 1024 * 1024) {
      toast({
        title: "File too large",
        description: "Overlay image must be under 10MB",
        variant: "destructive",
      });
      return;
    }

    const reader = new FileReader();
    reader.onload = (e) => {
      const base64 = e.target?.result as string;
      console.log('📤 Sending uploaded overlay to parent');
      
      if (onOverlayChange) {
        onOverlayChange(base64);
      } else {
        console.error('⚠️ onOverlayChange is undefined!');
      }
      
      // Save to localStorage
      const savedConfig = localStorage.getItem('bravecto-config');
      const config = savedConfig ? JSON.parse(savedConfig) : {};
      config.overlayImage = base64;
      localStorage.setItem('bravecto-config', JSON.stringify(config));
    };
    reader.readAsDataURL(file);

    // Reset input
    event.target.value = '';
  };

  const handleProcessImages = async () => {
    if (!capturedImage) {
      toast({
        title: "No Image",
        description: "Please capture or upload a photo first",
        variant: "destructive",
      });
      return;
    }

    // Check if all prompts are filled (combining both solo and pet prompts)
    const validPrompts = [...soloPrompts, ...petPrompts].filter((p: string) => p.trim());
    if (validPrompts.length === 0) {
      toast({
        title: "No Prompts",
        description: "Please enter at least one transformation prompt",
        variant: "destructive",
      });
      return;
    }

    // Check background replacement requirements
    if (includeBackgroundReplacement && backgroundImages.length === 0) {
      toast({
        title: "No Background Images",
        description: "Please upload at least one background image for replacement",
        variant: "destructive",
      });
      return;
    }

    setIsProcessing(true);
    onProcessingStart();

    try {
      const result = await processBravectoImages({
        prompts: validPrompts,
        input_image: capturedImage,
        aspect_ratio: aspectRatio,
        safety_tolerance: parseInt(safetyTolerance) || 1,
        background_images: includeBackgroundReplacement ? backgroundImages : undefined,
        model: selectedModel,
        onProgress: onProcessingProgress
      });

      onProcessingComplete(result.processedImageUrls);
      toast({
        title: "Success!",
        description: `Generated ${result.processedImageUrls.length} image variations`,
      });
    } catch (error) {
      console.error("Processing error:", error);
      onProcessingError();
      toast({
        title: "Processing Failed",
        description: error instanceof Error ? error.message : "Failed to process images. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsProcessing(false);
    }
  };

  const updateSoloPrompt = (index: number, value: string) => {
    const newPrompts = [...soloPrompts];
    newPrompts[index] = value;
    setSoloPrompts(newPrompts);
  };

  const updatePetPrompt = (index: number, value: string) => {
    const newPrompts = [...petPrompts];
    newPrompts[index] = value;
    setPetPrompts(newPrompts);
  };

  const addSoloPrompt = () => {
    if (soloPrompts.length < 10) {
      setSoloPrompts([...soloPrompts, ""]);
    }
  };

  const addPetPrompt = () => {
    if (petPrompts.length < 10) {
      setPetPrompts([...petPrompts, ""]);
    }
  };

  const removeSoloPrompt = (index: number) => {
    if (soloPrompts.length > 1) {
      const newPrompts = soloPrompts.filter((_, i) => i !== index);
      setSoloPrompts(newPrompts);
    }
  };

  const removePetPrompt = (index: number) => {
    if (petPrompts.length > 1) {
      const newPrompts = petPrompts.filter((_, i) => i !== index);
      setPetPrompts(newPrompts);
    }
  };

  const resetSoloToDefaults = () => {
    setSoloPrompts([...DEFAULT_SOLO_PROMPTS]);
  };

  const resetPetToDefaults = () => {
    setPetPrompts([...DEFAULT_PET_PROMPTS]);
  };

  const applySoloQuickStyle = (style: string, index: number) => {
    updateSoloPrompt(index, `Transform this person into a ${style}`);
  };

  const applyPetQuickStyle = (style: string, index: number) => {
    updatePetPrompt(index, `Transform the person and their companion into ${style}`);
  };

  return (
    <Card className="overflow-hidden">
      <CardHeader className="border-b border-neutral-200">
        <CardTitle className="flex items-center">
          <Settings className="mr-2 text-emerald-500" size={20} />
          Multiple Prompts Configuration
        </CardTitle>
        <p className="text-neutral-500 text-sm">Configure up to 10 different prompts for parallel processing</p>
      </CardHeader>
      
      <CardContent className="p-6 space-y-6">
        {/* Model Selection */}
        <ModelSelector value={selectedModel} onChange={setSelectedModel} label="AI Model Selection" />

        {/* Advanced Generation Parameters */}
        <div className="space-y-4">
          <h3 className="text-lg font-semibold text-white flex items-center gap-2">
            ⚙️ Parámetros Avanzados de Generación
          </h3>
          <div className="bg-gradient-to-br from-slate-800/40 to-slate-700/40 border border-cyan-500/20 backdrop-blur-sm rounded-xl p-6 space-y-6">
            
            {/* Guidance Scale */}
            <div>
              <Label className="text-sm font-medium text-secondary mb-2 block">
                Guidance Scale (Fidelidad al prompt: {guidanceScale})
              </Label>
              <div className="flex items-center gap-4">
                <input
                  type="range"
                  min="1.0"
                  max="2.0"
                  step="0.1"
                  value={guidanceScale}
                  onChange={(e) => setGuidanceScale(e.target.value)}
                  className="flex-1 h-2 bg-slate-700 rounded-lg appearance-none cursor-pointer"
                />
                <input
                  type="number"
                  min="1.0"
                  max="2.0"
                  step="0.1"
                  value={guidanceScale}
                  onChange={(e) => setGuidanceScale(e.target.value)}
                  className="w-20 px-2 py-1 bg-slate-800 border border-slate-600 rounded text-white text-sm"
                />
              </div>
              <p className="text-xs text-slate-400 mt-1">1.0 = Más creativo | 2.0 = Sigue exactamente el prompt</p>
            </div>

            {/* Inference Steps */}
            <div>
              <Label className="text-sm font-medium text-secondary mb-2 block">
                Pasos de Inferencia (Calidad: {numInferenceSteps} pasos)
              </Label>
              <div className="flex items-center gap-4">
                <input
                  type="range"
                  min="10"
                  max="50"
                  step="5"
                  value={numInferenceSteps}
                  onChange={(e) => setNumInferenceSteps(e.target.value)}
                  className="flex-1 h-2 bg-slate-700 rounded-lg appearance-none cursor-pointer"
                />
                <input
                  type="number"
                  min="10"
                  max="50"
                  step="5"
                  value={numInferenceSteps}
                  onChange={(e) => setNumInferenceSteps(e.target.value)}
                  className="w-20 px-2 py-1 bg-slate-800 border border-slate-600 rounded text-white text-sm"
                />
              </div>
              <p className="text-xs text-slate-400 mt-1">Más pasos = mejor calidad, pero más tiempo de generación</p>
            </div>

            {/* Seed Value */}
            <div>
              <Label className="text-sm font-medium text-secondary mb-2 block">
                Seed (Reproducibilidad)
              </Label>
              <div className="flex items-center gap-4">
                <input
                  type="number"
                  placeholder="Dejar vacío para aleatoriedad"
                  value={seedValue}
                  onChange={(e) => setSeedValue(e.target.value)}
                  className="flex-1 px-3 py-2 bg-slate-800 border border-slate-600 rounded text-white text-sm"
                />
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setSeedValue("")}
                  className="text-xs bg-slate-600/20 border-slate-400/30 hover:bg-slate-500/30"
                >
                  Aleatorio
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setSeedValue(Math.floor(Math.random() * 1000000).toString())}
                  className="text-xs bg-cyan-600/20 border-cyan-400/30 hover:bg-cyan-500/30"
                >
                  Generar
                </Button>
              </div>
              <p className="text-xs text-slate-400 mt-1">Usar el mismo seed produce resultados consistentes</p>
            </div>

          </div>
        </div>

        {/* Pet-Aware Prompt Management */}
        <div className="space-y-6">
          <h3 className="text-lg font-semibold text-white flex items-center gap-2">
            🐕 Pet-Aware Prompt Configuration
          </h3>
          
          {/* Solo Prompts Section */}
          <div className="bg-gradient-to-br from-slate-800/40 to-slate-700/40 border border-cyan-500/20 backdrop-blur-sm rounded-xl p-6">
            <div className="flex items-center justify-between mb-4">
              <Label className="text-base font-medium text-white flex items-center gap-2">
                <User className="text-cyan-400" size={18} />
                Solo Transformations ({soloPrompts.length}/10)
              </Label>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={addSoloPrompt}
                  disabled={soloPrompts.length >= 10}
                  className="text-xs bg-cyan-600/20 border-cyan-400/30 hover:bg-cyan-500/30"
                >
                  <Plus className="mr-1" size={12} />
                  Add
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={resetSoloToDefaults}
                  className="text-xs bg-cyan-600/20 border-cyan-400/30 hover:bg-cyan-500/30"
                >
                  <RotateCcw className="mr-1" size={12} />
                  Reset
                </Button>
              </div>
            </div>
            
            <div className="space-y-3 max-h-64 overflow-y-auto">
              {soloPrompts.map((prompt, index) => (
                <div key={index} className="space-y-2">
                  <div className="flex items-center justify-between">
                    <Label className="text-xs font-medium text-cyan-300">
                      Solo Prompt {index + 1}
                    </Label>
                    {soloPrompts.length > 1 && (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => removeSoloPrompt(index)}
                        className="text-xs h-6 w-6 p-0 text-red-400 hover:text-red-300"
                      >
                        <Minus size={12} />
                      </Button>
                    )}
                  </div>
                  <Textarea
                    rows={2}
                    value={prompt}
                    onChange={(e) => updateSoloPrompt(index, e.target.value)}
                    className="resize-none text-sm bg-slate-700/50 border-cyan-500/30 text-white"
                    placeholder={`Solo transformation ${index + 1}...`}
                  />
                </div>
              ))}
            </div>
          </div>

          {/* Pet Prompts Section */}
          <div className="bg-gradient-to-br from-slate-800/40 to-slate-700/40 border border-emerald-500/20 backdrop-blur-sm rounded-xl p-6">
            <div className="flex items-center justify-between mb-4">
              <Label className="text-base font-medium text-white flex items-center gap-2">
                <Heart className="text-emerald-400" size={18} />
                With Pet Transformations ({petPrompts.length}/10)
              </Label>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={addPetPrompt}
                  disabled={petPrompts.length >= 10}
                  className="text-xs bg-emerald-600/20 border-emerald-400/30 hover:bg-emerald-500/30"
                >
                  <Plus className="mr-1" size={12} />
                  Add
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={resetPetToDefaults}
                  className="text-xs bg-emerald-600/20 border-emerald-400/30 hover:bg-emerald-500/30"
                >
                  <RotateCcw className="mr-1" size={12} />
                  Reset
                </Button>
              </div>
            </div>
            
            <div className="space-y-3 max-h-64 overflow-y-auto">
              {petPrompts.map((prompt, index) => (
                <div key={index} className="space-y-2">
                  <div className="flex items-center justify-between">
                    <Label className="text-xs font-medium text-emerald-300">
                      Pet Prompt {index + 1}
                    </Label>
                    {petPrompts.length > 1 && (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => removePetPrompt(index)}
                        className="text-xs h-6 w-6 p-0 text-red-400 hover:text-red-300"
                      >
                        <Minus size={12} />
                      </Button>
                    )}
                  </div>
                  <Textarea
                    rows={2}
                    value={prompt}
                    onChange={(e) => updatePetPrompt(index, e.target.value)}
                    className="resize-none text-sm bg-slate-700/50 border-emerald-500/30 text-white"
                    placeholder={`Pet transformation ${index + 1}...`}
                  />
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Color Customization Section */}
        <div className="border-t border-neutral-200 pt-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <Label className="text-sm font-medium text-secondary">Color Customization</Label>
              <p className="text-xs text-neutral-500 mt-1">Customize the color scheme for each method option</p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="space-y-2">
              <Label className="text-sm font-medium text-neutral-600">
                Camera Option Color
              </Label>
              <div className="flex items-center gap-3">
                <input
                  type="color"
                  value={customColors.cameraColor}
                  onChange={(e) => setCustomColors(prev => ({ ...prev, cameraColor: e.target.value }))}
                  className="w-12 h-12 rounded-lg border border-neutral-300 cursor-pointer"
                />
                <div className="flex-1">
                  <input
                    type="text"
                    value={customColors.cameraColor}
                    onChange={(e) => setCustomColors(prev => ({ ...prev, cameraColor: e.target.value }))}
                    className="w-full px-3 py-2 border border-neutral-300 rounded-md text-sm font-mono"
                    placeholder="#3b82f6"
                  />
                </div>
              </div>
            </div>

            <div className="space-y-2">
              <Label className="text-sm font-medium text-neutral-600">
                Upload Option Color
              </Label>
              <div className="flex items-center gap-3">
                <input
                  type="color"
                  value={customColors.uploadColor}
                  onChange={(e) => setCustomColors(prev => ({ ...prev, uploadColor: e.target.value }))}
                  className="w-12 h-12 rounded-lg border border-neutral-300 cursor-pointer"
                />
                <div className="flex-1">
                  <input
                    type="text"
                    value={customColors.uploadColor}
                    onChange={(e) => setCustomColors(prev => ({ ...prev, uploadColor: e.target.value }))}
                    className="w-full px-3 py-2 border border-neutral-300 rounded-md text-sm font-mono"
                    placeholder="#8b5cf6"
                  />
                </div>
              </div>
            </div>

            <div className="space-y-2">
              <Label className="text-sm font-medium text-neutral-600">
                Mobile Option Color
              </Label>
              <div className="flex items-center gap-3">
                <input
                  type="color"
                  value={customColors.mobileColor}
                  onChange={(e) => setCustomColors(prev => ({ ...prev, mobileColor: e.target.value }))}
                  className="w-12 h-12 rounded-lg border border-neutral-300 cursor-pointer"
                />
                <div className="flex-1">
                  <input
                    type="text"
                    value={customColors.mobileColor}
                    onChange={(e) => setCustomColors(prev => ({ ...prev, mobileColor: e.target.value }))}
                    className="w-full px-3 py-2 border border-neutral-300 rounded-md text-sm font-mono"
                    placeholder="#06b6d4"
                  />
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Text Customization Section */}
        <div className="border-t border-neutral-200 pt-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <Label className="text-sm font-medium text-secondary">Text Customization</Label>
              <p className="text-xs text-neutral-500 mt-1">Customize interface text labels and messages</p>
            </div>
          </div>

          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label className="text-sm font-medium text-neutral-600 mb-2 block">
                  Hero Title
                </Label>
                <Textarea
                  rows={2}
                  value={customTexts.heroTitle}
                  onChange={(e) => setCustomTexts(prev => ({ ...prev, heroTitle: e.target.value }))}
                  className="resize-none text-sm"
                  placeholder="Main hero title..."
                />
              </div>
              
              <div>
                <Label className="text-sm font-medium text-neutral-600 mb-2 block">
                  Hero Subtitle
                </Label>
                <Textarea
                  rows={2}
                  value={customTexts.heroSubtitle}
                  onChange={(e) => setCustomTexts(prev => ({ ...prev, heroSubtitle: e.target.value }))}
                  className="resize-none text-sm"
                  placeholder="Hero subtitle description..."
                />
              </div>
              
              <div>
                <Label className="text-sm font-medium text-neutral-600 mb-2 block">
                  Method Selection Title
                </Label>
                <Textarea
                  rows={2}
                  value={customTexts.methodSelectionTitle}
                  onChange={(e) => setCustomTexts(prev => ({ ...prev, methodSelectionTitle: e.target.value }))}
                  className="resize-none text-sm"
                  placeholder="Method selection title..."
                />
              </div>
              
              <div>
                <Label className="text-sm font-medium text-neutral-600 mb-2 block">
                  Camera Option Title
                </Label>
                <Textarea
                  rows={1}
                  value={customTexts.cameraOptionTitle}
                  onChange={(e) => setCustomTexts(prev => ({ ...prev, cameraOptionTitle: e.target.value }))}
                  className="resize-none text-sm"
                  placeholder="Camera option title..."
                />
              </div>
              
              <div>
                <Label className="text-sm font-medium text-neutral-600 mb-2 block">
                  Camera Option Description
                </Label>
                <Textarea
                  rows={1}
                  value={customTexts.cameraOptionDesc}
                  onChange={(e) => setCustomTexts(prev => ({ ...prev, cameraOptionDesc: e.target.value }))}
                  className="resize-none text-sm"
                  placeholder="Camera option description..."
                />
              </div>
              
              <div>
                <Label className="text-sm font-medium text-neutral-600 mb-2 block">
                  Upload Option Title
                </Label>
                <Textarea
                  rows={1}
                  value={customTexts.uploadOptionTitle}
                  onChange={(e) => setCustomTexts(prev => ({ ...prev, uploadOptionTitle: e.target.value }))}
                  className="resize-none text-sm"
                  placeholder="Upload option title..."
                />
              </div>
              
              <div>
                <Label className="text-sm font-medium text-neutral-600 mb-2 block">
                  Upload Option Description
                </Label>
                <Textarea
                  rows={1}
                  value={customTexts.uploadOptionDesc}
                  onChange={(e) => setCustomTexts(prev => ({ ...prev, uploadOptionDesc: e.target.value }))}
                  className="resize-none text-sm"
                  placeholder="Upload option description..."
                />
              </div>
              
              <div>
                <Label className="text-sm font-medium text-neutral-600 mb-2 block">
                  Mobile Option Title
                </Label>
                <Textarea
                  rows={1}
                  value={customTexts.mobileOptionTitle}
                  onChange={(e) => setCustomTexts(prev => ({ ...prev, mobileOptionTitle: e.target.value }))}
                  className="resize-none text-sm"
                  placeholder="Mobile option title..."
                />
              </div>
              
              <div>
                <Label className="text-sm font-medium text-neutral-600 mb-2 block">
                  Mobile Option Description
                </Label>
                <Textarea
                  rows={1}
                  value={customTexts.mobileOptionDesc}
                  onChange={(e) => setCustomTexts(prev => ({ ...prev, mobileOptionDesc: e.target.value }))}
                  className="resize-none text-sm"
                  placeholder="Mobile option description..."
                />
              </div>
            </div>
          </div>
        </div>

        {/* Interface Background Section */}
        <div className="border-t border-neutral-200 pt-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <Label className="text-sm font-medium text-secondary">Interface Background</Label>
              <p className="text-xs text-neutral-500 mt-1">Upload custom background for all Bravecto interface phases</p>
            </div>
          </div>

          <div className="space-y-4">
            <div>
              <Label className="text-sm font-medium text-neutral-600 mb-2 block">
                Background Image
              </Label>
              
              {interfaceBackgroundImage ? (
                <div className="relative group">
                  <img
                    src={interfaceBackgroundImage}
                    alt="Interface Background"
                    className="w-full h-32 object-cover rounded-lg border border-neutral-200"
                  />
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={removeInterfaceBackgroundImage}
                    className="absolute top-2 right-2 h-8 w-8 p-0 bg-red-500 hover:bg-red-600 text-white rounded-full"
                  >
                    <X size={14} />
                  </Button>
                </div>
              ) : (
                <Button
                  variant="outline"
                  onClick={() => interfaceBackgroundUploadRef.current?.click()}
                  className="w-full h-32 border-dashed border-neutral-300 hover:border-blue-400 hover:bg-blue-50 flex flex-col items-center justify-center gap-2"
                >
                  <Upload size={20} className="text-neutral-400" />
                  <span className="text-sm text-neutral-500">Upload Interface Background</span>
                  <span className="text-xs text-neutral-400">This will apply to all Bravecto phases</span>
                </Button>
              )}

              <input
                ref={interfaceBackgroundUploadRef}
                type="file"
                accept="image/*"
                onChange={handleInterfaceBackgroundUpload}
                className="hidden"
              />

              <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 mt-3">
                <div className="flex items-start gap-2">
                  <Image className="text-blue-500 mt-0.5" size={14} />
                  <div className="text-xs text-blue-700">
                    <div className="font-medium mb-1">Interface Background Info:</div>
                    <ul className="space-y-1">
                      <li>• Applies to all Bravecto interface phases (start, process, results)</li>
                      <li>• Replaces the default space gradient background</li>
                      <li>• Recommended size: 1920x1080 or higher</li>
                      <li>• Will be applied as background-image with proper scaling</li>
                    </ul>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* PNG Overlay Section */}
        <div className="border-t border-neutral-200 pt-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <Label className="text-sm font-medium text-secondary">PNG Overlay (Applied to all results)</Label>
              <p className="text-xs text-neutral-500 mt-1">Add a transparent PNG overlay to all generated variations</p>
            </div>
          </div>
          
          <div className="mt-2">
            {overlayImage ? (
              <div className="relative">
                <img src={overlayImage} alt="Overlay" className="w-full h-32 object-contain border border-neutral-200 rounded-lg bg-checkerboard" />
                <Button
                  onClick={() => {
                    onOverlayChange(null);
                    
                    // Remove from localStorage
                    const savedConfig = localStorage.getItem('bravecto-config');
                    if (savedConfig) {
                      const config = JSON.parse(savedConfig);
                      config.overlayImage = null;
                      localStorage.setItem('bravecto-config', JSON.stringify(config));
                    }
                  }}
                  size="sm"
                  variant="destructive"
                  className="absolute top-2 right-2"
                >
                  <X size={16} />
                </Button>
              </div>
            ) : (
              <div className="border-2 border-dashed border-gray-300 rounded-lg p-4 text-center hover:border-blue-400 hover:bg-blue-50 transition-colors">
                <Upload className="mx-auto mb-2 text-gray-400" size={24} />
                <p className="text-sm text-gray-600 mb-2">Upload PNG overlay</p>
                <input
                  ref={overlayUploadRef}
                  type="file"
                  accept="image/png"
                  onChange={handleOverlayUpload}
                  className="hidden"
                />
                <Button
                  onClick={() => overlayUploadRef.current?.click()}
                  size="sm"
                  variant="outline"
                >
                  Select PNG
                </Button>
              </div>
            )}
          </div>

          <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 mt-3">
            <div className="flex items-start gap-2">
              <Image className="text-blue-500 mt-0.5" size={14} />
              <div className="text-xs text-blue-700">
                <div className="font-medium mb-1">Overlay Info:</div>
                <ul className="space-y-1">
                  <li>• Use transparent PNG with alpha channel for best results</li>
                  <li>• Will be applied to all generated variations</li>
                  <li>• Great for watermarks, frames, or effects</li>
                  <li>• Overlay is composited after AI generation</li>
                </ul>
              </div>
            </div>
          </div>
        </div>

        {/* Background Replacement Section */}
        <div className="border-t border-neutral-200 pt-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <Label className="text-sm font-medium text-secondary">Background Replacement</Label>
              <p className="text-xs text-neutral-500 mt-1">Add 2 variations with custom backgrounds (preserves person & pets)</p>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setIncludeBackgroundReplacement(!includeBackgroundReplacement)}
              className={includeBackgroundReplacement ? "bg-emerald-50 border-emerald-200" : ""}
            >
              {includeBackgroundReplacement ? "Enabled" : "Enable"}
            </Button>
          </div>

          {includeBackgroundReplacement && (
            <div className="space-y-4">
              <div>
                <Label className="text-sm font-medium text-neutral-600 mb-2 block">
                  Upload Background Images ({backgroundImages.length}/2)
                </Label>
                
                <div className="grid grid-cols-2 gap-4 mb-4">
                  {backgroundImages.map((image, index) => (
                    <div key={index} className="relative group">
                      <img
                        src={image}
                        alt={`Background ${index + 1}`}
                        className="w-full h-24 object-cover rounded-lg border border-neutral-200"
                      />
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => removeBackgroundImage(index)}
                        className="absolute top-1 right-1 h-6 w-6 p-0 bg-red-500 hover:bg-red-600 text-white rounded-full opacity-0 group-hover:opacity-100 transition-opacity"
                      >
                        <X size={12} />
                      </Button>
                    </div>
                  ))}
                  
                  {backgroundImages.length < 2 && (
                    <Button
                      variant="outline"
                      onClick={() => backgroundUploadRef.current?.click()}
                      className="h-24 border-dashed border-neutral-300 hover:border-emerald-400 hover:bg-emerald-50 flex flex-col items-center justify-center gap-2"
                    >
                      <Upload size={16} className="text-neutral-400" />
                      <span className="text-xs text-neutral-500">Upload Background</span>
                    </Button>
                  )}
                </div>

                <input
                  ref={backgroundUploadRef}
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={handleBackgroundUpload}
                  className="hidden"
                />

                <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
                  <div className="flex items-start gap-2">
                    <Image className="text-blue-500 mt-0.5" size={14} />
                    <div className="text-xs text-blue-700">
                      <div className="font-medium mb-1">Background Replacement Info:</div>
                      <ul className="space-y-1">
                        <li>• Keeps the person and dog exactly as they are in the original photo</li>
                        <li>• Simply removes background and places subjects on your new backgrounds</li>
                        <li>• No AI transformation applied to people or pets</li>
                        <li>• Max 2 backgrounds = 2 additional variations</li>
                      </ul>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Share Background Section */}
        <div className="border-t border-neutral-200 pt-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <Label className="text-sm font-medium text-secondary">Share QR Background</Label>
              <p className="text-xs text-neutral-500 mt-1">Custom background for QR code shared images (1200x1800)</p>
            </div>
          </div>
          
          <div className="space-y-4">
            {/* Share Background Upload */}
            <div>
              {shareBackgroundImage ? (
                <div className="relative">
                  <img
                    src={shareBackgroundImage}
                    alt="Share background"
                    className="w-full h-48 object-cover rounded-lg border border-neutral-200"
                  />
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={removeShareBackgroundImage}
                    className="absolute top-2 right-2 h-8 w-8 p-0 bg-red-500 hover:bg-red-600 text-white rounded-full"
                  >
                    <X size={14} />
                  </Button>
                </div>
              ) : (
                <Button
                  variant="outline"
                  onClick={() => shareBackgroundUploadRef.current?.click()}
                  className="w-full h-32 border-dashed border-neutral-300 hover:border-blue-400 hover:bg-blue-50 flex flex-col items-center justify-center gap-2"
                >
                  <Upload size={20} className="text-neutral-400" />
                  <span className="text-sm text-neutral-500">Upload Share Background</span>
                  <span className="text-xs text-neutral-400">Recommended: 1200x1800 pixels</span>
                </Button>
              )}

              <input
                ref={shareBackgroundUploadRef}
                type="file"
                accept="image/*"
                onChange={handleShareBackgroundUpload}
                className="hidden"
              />
            </div>

            {/* Y Position Control */}
            <div>
              <Label className="text-sm font-medium text-secondary mb-2 block">
                Photo Y Position: {shareYPosition}px
              </Label>
              <div className="flex items-center gap-4">
                <input
                  type="range"
                  min="0"
                  max="400"
                  step="10"
                  value={shareYPosition}
                  onChange={(e) => setShareYPosition(e.target.value)}
                  className="flex-1 h-2 bg-slate-700 rounded-lg appearance-none cursor-pointer"
                />
                <input
                  type="number"
                  min="0"
                  max="400"
                  step="10"
                  value={shareYPosition}
                  onChange={(e) => setShareYPosition(e.target.value)}
                  className="w-20 px-2 py-1 bg-white border border-neutral-300 rounded text-sm"
                />
              </div>
              <p className="text-xs text-neutral-400 mt-1">Adjust vertical position to avoid covering logos</p>
            </div>

            <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
              <div className="flex items-start gap-2">
                <Image className="text-blue-500 mt-0.5" size={14} />
                <div className="text-xs text-blue-700">
                  <div className="font-medium mb-1">Share Background Info:</div>
                  <ul className="space-y-1">
                    <li>• This background appears when users scan the QR code</li>
                    <li>• AI photo will be placed at the Y position you specify</li>
                    <li>• Adjust Y position to prevent covering your branding/logos</li>
                    <li>• Default size: 1200x1800 (portrait orientation)</li>
                  </ul>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Model info */}
        <div className="bg-emerald-50 border border-emerald-200 rounded-lg p-4">
          <div className="flex items-center justify-between">
            <div>
              <div className="font-medium text-emerald-800">Flux Kontext Pro</div>
              <div className="text-sm text-emerald-600">Premium model for all variations</div>
            </div>
            <div className="text-xs px-2 py-1 bg-emerald-100 text-emerald-800 rounded">
              Paid
            </div>
          </div>
        </div>

        {/* Advanced settings */}
        <div className="space-y-4">
          <div>
            <Label htmlFor="aspect-ratio" className="text-sm font-medium text-secondary mb-2 block">
              Aspect Ratio
            </Label>
            <Select value={aspectRatio} onValueChange={setAspectRatio}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="match_input_image">Match Original</SelectItem>
                <SelectItem value="1:1">Square (1:1)</SelectItem>
                <SelectItem value="16:9">Widescreen (16:9)</SelectItem>
                <SelectItem value="4:3">Standard (4:3)</SelectItem>
                <SelectItem value="9:16">Portrait (9:16)</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div>
            <Label htmlFor="safety-tolerance" className="text-sm font-medium text-secondary mb-2 block">
              Conservative Level
            </Label>
            <Select value={safetyTolerance} onValueChange={setSafetyTolerance}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="0">Most Conservative</SelectItem>
                <SelectItem value="1">Conservative</SelectItem>
                <SelectItem value="2">Permissive</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* Action buttons */}
        <div className="flex gap-3">
          <Button
            onClick={async () => {
              try {
                // Save images separately to avoid localStorage quota issues
                try {
                  if (shareBackgroundImage) {
                    localStorage.setItem('share-background-image', shareBackgroundImage);
                  }
                  if (interfaceBackgroundImage) {
                    localStorage.setItem('interface-background-image', interfaceBackgroundImage);
                  }
                  if (backgroundImages && backgroundImages.length > 0) {
                    localStorage.setItem('background-images', JSON.stringify(backgroundImages));
                  }
                } catch (e) {
                  console.error('Failed to save images to localStorage:', e);
                }
                
                // Save config without large images
                try {
                  const localConfig = {
                    soloPrompts,
                    petPrompts,
                    aspectRatio,
                    safetyTolerance: parseInt(safetyTolerance) || 1,
                    selectedModel,
                    includeBackgroundReplacement,
                    shareYPosition: parseInt(shareYPosition) || 100,
                    customTexts,
                    customColors,
                    guidanceScale: parseFloat(guidanceScale) || 1.2,
                    numInferenceSteps: parseInt(numInferenceSteps) || 30,
                    seedValue: seedValue ? parseInt(seedValue) : null
                  };
                  localStorage.setItem('bravecto-config', JSON.stringify(localConfig));
                } catch (e) {
                  console.error('localStorage config save failed:', e);
                }

                // Save to database (excluding large images)
                const config = {
                  soloPrompts,
                  petPrompts,
                  aspectRatio,
                  safetyTolerance: parseInt(safetyTolerance) || 1,
                  selectedModel,
                  backgroundImages: [],
                  includeBackgroundReplacement,
                  interfaceBackgroundImage: "",
                  shareBackgroundImage: "",
                  shareYPosition: parseInt(shareYPosition) || 100,
                  customTexts,
                  customColors,
                  guidanceScale: parseFloat(guidanceScale) || 1.2,
                  numInferenceSteps: parseInt(numInferenceSteps) || 30,
                  seedValue: seedValue ? parseInt(seedValue) : null
                };

                const response = await fetch('/api/bravecto-config', {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify(config),
                });

                if (!response.ok) {
                  const errorText = await response.text();
                  console.error('Server error:', errorText);
                  throw new Error('Failed to save to database');
                }
                
                window.dispatchEvent(new CustomEvent('bravecto-config-updated'));
                
                toast({
                  title: "✅ Guardado Exitoso",
                  description: "Configuración guardada correctamente",
                });
              } catch (error) {
                console.error('Error saving configuration:', error);
                toast({
                  title: "❌ Error",
                  description: error instanceof Error ? error.message : "Error desconocido",
                  variant: "destructive",
                });
              }
            }}
            variant="outline"
            className="flex-1"
          >
            Guardar Configuración
          </Button>
          
          <Button
            onClick={handleProcessImages}
            disabled={!capturedImage || [...soloPrompts, ...petPrompts].filter((p: string) => p.trim()).length === 0 || isProcessing}
            className="flex-1 bg-gradient-to-r from-blue-500 to-purple-500 text-white font-medium hover:from-blue-600 hover:to-purple-600"
          >
            <Sparkles className="mr-2" size={16} />
            {isProcessing ? "Processing..." : `Generate ${[...soloPrompts, ...petPrompts].filter((p: string) => p.trim()).length} Variations`}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}