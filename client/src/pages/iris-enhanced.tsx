import { useState, useRef, useEffect } from "react";
import { Link } from "wouter";
import { Settings, Upload, Download, Printer, ArrowLeft, Move, Sparkles, Home, Camera, Palette, Save, FolderOpen, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Slider } from "@/components/ui/slider";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { processImage } from "@/lib/api";
import InteractiveShader from "@/components/ui/crystal-shader";
import { GlareCard } from "@/components/ui/glare-card";
import { EvervaultCard } from "@/components/ui/evervault-card";

const CLIENT_CONFIG = {
  id: "iris-enhanced",
  name: "Iris Enhanced"
};

type WorkflowState = 'home' | 'upload' | 'loading' | 'result';

interface SavedConfig {
  id: number;
  name: string;
  clientId: string;
  isActive: boolean;
}

export default function IrisEnhanced() {
  const { toast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  
  const [state, setState] = useState<WorkflowState>('home');
  const [showConfig, setShowConfig] = useState(false);
  const [capturedImage, setCapturedImage] = useState<string | null>(null);
  const [processedImage, setProcessedImage] = useState<string | null>(null);
  const [finalComposite, setFinalComposite] = useState<string | null>(null);
  const [loadingProgress, setLoadingProgress] = useState(0);
  
  // Configuration states
  const [frameImage, setFrameImage] = useState<string | null>(null);
  const [prompt, setPrompt] = useState("iris eye macro HDR studio photography, extreme close-up of human eye, detailed iris patterns, sharp focus on iris texture, dramatic lighting, black background, professional medical photography, high contrast, crystalline detail");
  const [selectedModel, setSelectedModel] = useState("nano-banana-gemini");
  const [temperature, setTemperature] = useState(1);
  const [topP, setTopP] = useState(0.95);
  const [maxTokens, setMaxTokens] = useState(8192);
  const [defaultPosition, setDefaultPosition] = useState({
    x: 630,
    y: 710,
    scale: 3.25
  });
  const [compositeSettings, setCompositeSettings] = useState({
    x: 630,
    y: 710,
    scale: 3.25
  });
  
  // Database persistence states
  const [configName, setConfigName] = useState("Iris Enhanced Config");
  const [savedConfigs, setSavedConfigs] = useState<SavedConfig[]>([]);
  const [isSaving, setIsSaving] = useState(false);

  // Real-time preview canvas update
  useEffect(() => {
    if (!canvasRef.current || !processedImage || !frameImage || state !== 'result') return;

    const updatePreview = async () => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      canvas.width = 400;
      canvas.height = 600;

      try {
        const irisImg = document.createElement('img');
        const frameImg = document.createElement('img');
        
        irisImg.crossOrigin = 'anonymous';
        frameImg.crossOrigin = 'anonymous';

        await Promise.all([
          new Promise((resolve) => {
            irisImg.onload = resolve;
            irisImg.src = processedImage;
          }),
          new Promise((resolve) => {
            frameImg.onload = resolve;
            frameImg.src = frameImage;
          })
        ]);

        ctx.clearRect(0, 0, canvas.width, canvas.height);

        const { x, y, scale } = compositeSettings;
        const previewScale = canvas.width / 1200;
        
        const irisAspectRatio = irisImg.width / irisImg.height;
        let irisWidth = 800 * scale * previewScale;
        let irisHeight = irisWidth / irisAspectRatio;
        
        if (irisHeight > 1200 * scale * previewScale) {
          irisHeight = 1200 * scale * previewScale;
          irisWidth = irisHeight * irisAspectRatio;
        }
        
        const irisXPos = (x * previewScale) - irisWidth / 2;
        const irisYPos = (y * previewScale) - irisHeight / 2;

        ctx.drawImage(irisImg, irisXPos, irisYPos, irisWidth, irisHeight);
        ctx.drawImage(frameImg, 0, 0, canvas.width, canvas.height);
      } catch (error) {
        console.error("Preview update error:", error);
      }
    };

    updatePreview();
  }, [compositeSettings, processedImage, frameImage, state]);

  // Load active configuration on mount
  useEffect(() => {
    loadActiveConfiguration();
  }, []);

  const loadActiveConfiguration = async () => {
    try {
      console.log("🔄 Loading configuration for", CLIENT_CONFIG.name);
      
      const response = await fetch('/api/event-configurations/active?client=' + CLIENT_CONFIG.id);
      if (response.ok) {
        const config = await response.json();
        console.log("✅ Found saved configuration:", config.name);
        
        // Load saved values
        if (config.experienceConfig) {
          const exp = config.experienceConfig;
          if (exp.prompt) setPrompt(exp.prompt);
          if (exp.model) setSelectedModel(exp.model);
          if (exp.frameImage) setFrameImage(exp.frameImage);
          if (exp.defaultPosition) {
            setDefaultPosition(exp.defaultPosition);
            setCompositeSettings(exp.defaultPosition);
          }
          if (exp.temperature !== undefined) setTemperature(exp.temperature);
          if (exp.topP !== undefined) setTopP(exp.topP);
          if (exp.maxTokens !== undefined) setMaxTokens(exp.maxTokens);
        }
        setConfigName(config.name);
        
        toast({
          title: "Configuración cargada",
          description: `"${config.name}" cargada desde la base de datos`,
        });
      } else {
        console.log("❌ No saved configuration found, using defaults");
      }
    } catch (error) {
      console.error("Error loading configuration:", error);
    }
  };

  const saveConfiguration = async () => {
    setIsSaving(true);
    try {
      console.log("💾 Saving Iris Enhanced configuration...");
      
      // Upload frame image to permanent storage if it's base64
      let permanentFrameImage = frameImage;
      if (frameImage?.startsWith('data:image/')) {
        console.log("📷 Uploading frame image to permanent storage...");
        const uploadResponse = await fetch('/api/upload-image', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ imageData: frameImage, prefix: 'iris_frame' })
        });
        if (uploadResponse.ok) {
          const { imageUrl } = await uploadResponse.json();
          permanentFrameImage = imageUrl;
          console.log("✅ Frame image saved permanently");
        }
      }
      
      const configData = {
        name: configName,
        uiConfig: {},
        experienceConfig: {
          prompt,
          model: selectedModel,
          frameImage: permanentFrameImage,
          defaultPosition,
          temperature,
          topP,
          maxTokens
        },
        careerBoxes: [],
        isActive: true,
        clientId: CLIENT_CONFIG.id
      };
      
      const response = await fetch('/api/event-configurations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(configData)
      });
      
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }
      
      toast({
        title: "Configuración guardada",
        description: `"${configName}" guardada en la base de datos`,
      });
      
      loadSavedConfigurations();
    } catch (error: any) {
      console.error("Save error:", error);
      toast({
        title: "Error al guardar",
        description: error.message || "No se pudo guardar la configuración",
        variant: "destructive"
      });
    } finally {
      setIsSaving(false);
    }
  };

  const loadSavedConfigurations = async () => {
    try {
      const response = await fetch('/api/event-configurations');
      if (response.ok) {
        const configs = await response.json();
        // Filter to only show iris-enhanced configs
        const irisConfigs = configs.filter((c: SavedConfig) => c.clientId === CLIENT_CONFIG.id);
        setSavedConfigs(irisConfigs);
      }
    } catch (error) {
      console.error("Failed to load configurations:", error);
    }
  };

  const loadConfiguration = async (configId: number) => {
    try {
      const response = await fetch(`/api/event-configurations/${configId}`);
      if (response.ok) {
        const config = await response.json();
        
        if (config.experienceConfig) {
          const exp = config.experienceConfig;
          if (exp.prompt) setPrompt(exp.prompt);
          if (exp.model) setSelectedModel(exp.model);
          if (exp.frameImage) setFrameImage(exp.frameImage);
          if (exp.defaultPosition) {
            setDefaultPosition(exp.defaultPosition);
            setCompositeSettings(exp.defaultPosition);
          }
          if (exp.temperature !== undefined) setTemperature(exp.temperature);
          if (exp.topP !== undefined) setTopP(exp.topP);
          if (exp.maxTokens !== undefined) setMaxTokens(exp.maxTokens);
        }
        setConfigName(config.name);
        
        // Mark as active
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
    }
  };

  const deleteConfiguration = async (configId: number) => {
    try {
      const response = await fetch(`/api/event-configurations/${configId}`, {
        method: 'DELETE'
      });
      if (response.ok) {
        toast({
          title: "Configuración eliminada",
          description: "La configuración ha sido eliminada",
        });
        loadSavedConfigurations();
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "No se pudo eliminar la configuración",
        variant: "destructive"
      });
    }
  };

  const handleStart = () => {
    setState('upload');
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file && file.type.startsWith("image/")) {
      const reader = new FileReader();
      reader.onload = (event) => {
        setCapturedImage(event.target?.result as string);
        setState('loading');
        processImageWithAI(event.target?.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const processImageWithAI = async (imageData: string) => {
    if (!frameImage) {
      // Use a default frame if none configured
      toast({
        title: "Marco no configurado",
        description: "Usando configuración por defecto. Configure marco en ajustes.",
        variant: "destructive",
      });
      return;
    }

    // Reset to default position when starting new processing
    setCompositeSettings(defaultPosition);

    try {
      setLoadingProgress(10);
      
      console.log('Processing with params:', {
        model: selectedModel,
        prompt: prompt.substring(0, 100) + '...',
        temperature: selectedModel.includes("nano-banana") ? temperature : 'N/A',
        topP: selectedModel.includes("nano-banana") ? topP : 'N/A',
        maxTokens: selectedModel.includes("nano-banana") ? maxTokens : 'N/A',
      });

      const result = await processImage({
        input_image: imageData,
        prompt,
        model: selectedModel,
        aspect_ratio: "3:4",
        reference_images: [],
        safety_tolerance: 1,
        output_format: "jpg",
        systemInstruction: selectedModel.includes("nano-banana") ? 
          "You are an expert in macro photography and artistic eye imagery." : undefined,
        temperature: selectedModel.includes("nano-banana") ? temperature : undefined,
        topP: selectedModel.includes("nano-banana") ? topP : undefined,
        maxOutputTokens: selectedModel.includes("nano-banana") ? maxTokens : undefined
      });

      console.log('Processing result:', result);

      setLoadingProgress(70);

      const imageUrl = 'processedImageUrl' in result ? 
        result.processedImageUrl : '';
      
      setProcessedImage(imageUrl);
      
      // Auto-composite
      await createComposite(imageUrl);
      
      setLoadingProgress(100);
      setTimeout(() => setState('result'), 500);
    } catch (error) {
      console.error("Processing error:", error);
      toast({
        title: "Error de captura",
        description: "Por favor intenta de nuevo",
        variant: "destructive",
      });
      setState('upload');
    }
  };

  const createComposite = async (processedImg: string) => {
    if (!frameImage) return;

    try {
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      
      canvas.width = 1200;
      canvas.height = 1800;

      if (!ctx) throw new Error('Canvas context not available');

      const irisImg = document.createElement('img');
      const frameImg = document.createElement('img');
      
      irisImg.crossOrigin = 'anonymous';
      frameImg.crossOrigin = 'anonymous';
      
      await Promise.all([
        new Promise((resolve, reject) => {
          irisImg.onload = resolve;
          irisImg.onerror = reject;
          irisImg.src = processedImg;
        }),
        new Promise((resolve, reject) => {
          frameImg.onload = resolve;
          frameImg.onerror = reject;
          frameImg.src = frameImage;
        })
      ]);

      ctx.clearRect(0, 0, canvas.width, canvas.height);

      const { x, y, scale } = compositeSettings;
      
      const irisAspectRatio = irisImg.width / irisImg.height;
      let irisWidth = 800 * scale;
      let irisHeight = irisWidth / irisAspectRatio;
      
      if (irisHeight > 1200 * scale) {
        irisHeight = 1200 * scale;
        irisWidth = irisHeight * irisAspectRatio;
      }
      
      const irisXPos = x - irisWidth / 2;
      const irisYPos = y - irisHeight / 2;

      ctx.drawImage(irisImg, irisXPos, irisYPos, irisWidth, irisHeight);
      ctx.drawImage(frameImg, 0, 0, 1200, 1800);

      const compositeDataUrl = canvas.toDataURL('image/png');
      setFinalComposite(compositeDataUrl);
    } catch (error) {
      console.error("Compositing error:", error);
    }
  };

  const handlePrint = () => {
    if (finalComposite) {
      const printWindow = window.open('', '_blank');
      if (printWindow) {
        printWindow.document.write(`
          <html>
            <head><title>Iris Composition</title></head>
            <body style="margin:0;padding:0;display:flex;justify-content:center;align-items:center;min-height:100vh;">
              <img src="${finalComposite}" style="max-width:100%;max-height:100vh;"/>
            </body>
          </html>
        `);
        printWindow.document.close();
        printWindow.print();
      }
    }
  };

  const handleDownload = () => {
    if (finalComposite) {
      const link = document.createElement('a');
      link.href = finalComposite;
      link.download = 'iris-composition.png';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    }
  };

  const recomposite = async () => {
    if (processedImage) {
      await createComposite(processedImage);
    }
  };

  const handleFrameUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file && file.type === "image/png") {
      const reader = new FileReader();
      reader.onload = (event) => {
        setFrameImage(event.target?.result as string);
        toast({
          title: "Frame uploaded",
          description: "PNG frame loaded successfully",
        });
      };
      reader.readAsDataURL(file);
    } else {
      toast({
        title: "Invalid file",
        description: "Please upload a PNG image",
        variant: "destructive",
      });
    }
  };

  return (
    <div className="min-h-screen relative overflow-hidden">
      {/* Crystal Shader Background */}
      <InteractiveShader
        cellDensity={6.0}
        animationSpeed={0.15}
        warpFactor={0.4}
        mouseInfluence={0.12}
      />

      {/* Config Button */}
      <Button
        onClick={() => setShowConfig(!showConfig)}
        className="fixed top-6 left-6 z-50 bg-black/20 backdrop-blur-md border border-white/20 hover:bg-black/30"
        size="lg"
      >
        <Settings className="mr-2" size={20} />
        Config
      </Button>

      {/* Back to Menu Button */}
      <Link href="/">
        <Button
          className="fixed top-6 right-6 z-50 bg-black/20 backdrop-blur-md border border-white/20 hover:bg-black/30"
          size="lg"
        >
          <Home className="mr-2" size={20} />
          Menú Principal
        </Button>
      </Link>

      {/* Main Content */}
      <div className="relative z-10 min-h-screen flex items-center justify-center p-6">
        
        {/* Home State */}
        {state === 'home' && (
          <div className="text-center">
            <div className="mb-8">
              <h1 className="text-6xl font-bold text-white mb-4 drop-shadow-lg">
                Iris Studio
              </h1>
              <p className="text-xl text-white/80 drop-shadow">
                Fotografía macro profesional de iris con tecnología óptica avanzada
              </p>
            </div>
            <Button
              onClick={handleStart}
              size="lg"
              className="bg-white/10 backdrop-blur-md text-white border border-white/20 hover:bg-white/20 text-2xl px-12 py-6 rounded-2xl"
            >
              <Sparkles className="mr-3" size={24} />
              Iniciar
            </Button>
          </div>
        )}

        {/* Upload State */}
        {state === 'upload' && (
          <div className="max-w-md">
            <div className="bg-black/20 backdrop-blur-md border border-white/20 rounded-3xl p-8 text-center relative overflow-hidden">
              {/* Glare background effect */}
              <div className="absolute inset-0 opacity-30 pointer-events-none">
                <GlareCard className="h-full">
                  <div></div>
                </GlareCard>
              </div>
              
              <div className="text-center text-white relative z-20">
                <Camera className="mx-auto text-white mb-4" size={48} />
                <h2 className="text-2xl font-semibold text-white mb-2">
                  Captura de Iris
                </h2>
                <p className="text-white/70 mb-6">
                  Posiciona tu rostro para fotografía macro del iris
                </p>
                
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleImageUpload}
                  className="hidden"
                />
                
                <Button
                  onClick={(e) => {
                    e.stopPropagation();
                    console.log('Button clicked, triggering file input');
                    fileInputRef.current?.click();
                  }}
                  size="lg"
                  className="w-full bg-white/20 backdrop-blur-md text-white border border-white/40 hover:bg-white/30 py-6 text-lg relative z-50"
                >
                  <Camera className="mr-2" size={20} />
                  Iniciar Captura
                </Button>
              </div>
            </div>
          </div>
        )}

        {/* Loading State */}
        {state === 'loading' && (
          <div className="max-w-md">
            <div className="bg-black/20 backdrop-blur-md border border-white/20 rounded-3xl p-8 text-center relative overflow-hidden">
              {/* Animated background effect */}
              <div className="absolute inset-0 opacity-20">
                <EvervaultCard text="" />
              </div>
              
              <div className="text-center text-white relative z-20">
                <div className="animate-pulse rounded-full h-16 w-16 bg-gradient-to-r from-teal-400 to-cyan-400 mx-auto mb-4 flex items-center justify-center">
                  <Palette className="text-white" size={32} />
                </div>
                <h2 className="text-2xl font-semibold text-white mb-2">
                  Optimizando Imagen...
                </h2>
                <div className="text-white/70 mb-4 space-y-1">
                  {loadingProgress < 30 && <p>Aplicando corrección de color...</p>}
                  {loadingProgress >= 30 && loadingProgress < 70 && <p>Ajustando enfoque y definición...</p>}
                  {loadingProgress >= 70 && <p>Finalizando composición macro...</p>}
                </div>
                <div className="w-full bg-white/10 rounded-full h-2">
                  <div 
                    className="bg-gradient-to-r from-teal-400 to-cyan-400 h-2 rounded-full transition-all duration-500" 
                    style={{ width: `${loadingProgress}%` }}
                  />
                </div>
                <p className="text-white/50 text-sm mt-2">{loadingProgress}%</p>
              </div>
            </div>
          </div>
        )}

        {/* Result State */}
        {state === 'result' && (
          <div className="max-w-6xl w-full grid lg:grid-cols-2 gap-8 items-center">
            
            {/* Final Result */}
            <div className="text-center">
              <div className="bg-black/20 backdrop-blur-md border border-white/20 rounded-2xl p-6 mb-6">
                {finalComposite ? (
                  <img
                    src={finalComposite}
                    alt="Final composition"
                    className="w-full max-w-md mx-auto rounded-lg"
                  />
                ) : (
                  <div className="w-full h-96 bg-white/10 rounded-lg flex items-center justify-center">
                    <p className="text-white/50">Generando composición...</p>
                  </div>
                )}
              </div>
              
              <div className="flex gap-4 justify-center">
                <Button
                  onClick={handlePrint}
                  size="lg"
                  className="bg-green-500/20 backdrop-blur-md text-white border border-green-500/40 hover:bg-green-500/30"
                  disabled={!finalComposite}
                >
                  <Printer className="mr-2" size={20} />
                  Imprimir
                </Button>
                <Button
                  onClick={handleDownload}
                  size="lg"
                  className="bg-blue-500/20 backdrop-blur-md text-white border border-blue-500/40 hover:bg-blue-500/30"
                  disabled={!finalComposite}
                >
                  <Download className="mr-2" size={20} />
                  Descargar
                </Button>
              </div>
              
              <div className="mt-4">
                <Button
                  onClick={() => {
                    setState('home');
                    setCapturedImage(null);
                    setProcessedImage(null);
                    setFinalComposite(null);
                    setLoadingProgress(0);
                  }}
                  size="lg"
                  className="bg-white/10 backdrop-blur-md text-white border border-white/20 hover:bg-white/20"
                >
                  <Camera className="mr-2" size={20} />
                  Nueva Captura
                </Button>
              </div>
            </div>

            {/* Position Controls */}
            <div className="bg-black/20 backdrop-blur-md border border-white/20 rounded-2xl p-6">
              <div className="mb-6">
                <h3 className="text-xl font-semibold text-white mb-4">
                  <Move className="inline mr-2" size={20} />
                  Ajustar Posición
                </h3>
              </div>
              
              <div className="space-y-4">
                <div>
                  <Label className="text-white mb-2 block">X: {compositeSettings.x}px</Label>
                  <Slider
                    value={[compositeSettings.x]}
                    onValueChange={(value) => {
                      const newSettings = {...compositeSettings, x: value[0]};
                      setCompositeSettings(newSettings);
                      recomposite();
                    }}
                    max={1200}
                    min={0}
                    step={5}
                    className="w-full"
                  />
                </div>

                <div>
                  <Label className="text-white mb-2 block">Y: {compositeSettings.y}px</Label>
                  <Slider
                    value={[compositeSettings.y]}
                    onValueChange={(value) => {
                      const newSettings = {...compositeSettings, y: value[0]};
                      setCompositeSettings(newSettings);
                      recomposite();
                    }}
                    max={1800}
                    min={0}
                    step={5}
                    className="w-full"
                  />
                </div>

                <div>
                  <Label className="text-white mb-2 block">Escala: {compositeSettings.scale.toFixed(2)}x</Label>
                  <Slider
                    value={[compositeSettings.scale]}
                    onValueChange={(value) => {
                      const newSettings = {...compositeSettings, scale: value[0]};
                      setCompositeSettings(newSettings);
                      recomposite();
                    }}
                    max={10}
                    min={0.1}
                    step={0.05}
                    className="w-full"
                  />
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Configuration Panel */}
      {showConfig && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-40 flex items-center justify-center p-6">
          <Card className="bg-black/80 backdrop-blur-md border border-white/20 max-w-2xl w-full max-h-[80vh] overflow-y-auto">
            <CardContent className="p-6">
              <div className="flex justify-between items-center mb-6">
                <h2 className="text-2xl font-semibold text-white">Configuración Avanzada</h2>
                <Button
                  onClick={() => setShowConfig(false)}
                  variant="ghost"
                  size="sm"
                  className="text-white hover:bg-white/10"
                >
                  ✕
                </Button>
              </div>

              <div className="space-y-6">
                {/* Save/Load Configuration Section */}
                <div className="border-b border-white/20 pb-6">
                  <h3 className="text-lg font-semibold text-white mb-4">Persistencia de Configuración</h3>
                  
                  <div className="space-y-4">
                    <div>
                      <Label className="text-white mb-2 block">Nombre de Configuración</Label>
                      <Input
                        value={configName}
                        onChange={(e) => setConfigName(e.target.value)}
                        placeholder="Mi Configuración Iris"
                        className="bg-white/10 border-white/20 text-white"
                      />
                    </div>
                    
                    <div className="flex gap-2">
                      <Button
                        onClick={saveConfiguration}
                        disabled={isSaving}
                        className="flex-1 bg-green-600 hover:bg-green-700"
                      >
                        <Save className="w-4 h-4 mr-2" />
                        {isSaving ? "Guardando..." : "Guardar en BDD"}
                      </Button>
                      <Button
                        onClick={loadSavedConfigurations}
                        variant="outline"
                        className="flex-1 border-white/30 text-white hover:bg-white/10"
                      >
                        <FolderOpen className="w-4 h-4 mr-2" />
                        Ver Guardadas
                      </Button>
                    </div>
                    
                    {savedConfigs.length > 0 && (
                      <div className="mt-4 space-y-2">
                        <Label className="text-white text-sm">Configuraciones Guardadas:</Label>
                        {savedConfigs.map((config) => (
                          <div key={config.id} className="flex items-center gap-2 p-2 bg-white/5 rounded border border-white/10">
                            <span className="flex-1 text-white text-sm">{config.name}</span>
                            {config.isActive && (
                              <span className="px-2 py-0.5 bg-green-500/20 text-green-300 text-xs rounded">Activa</span>
                            )}
                            <Button
                              onClick={() => loadConfiguration(config.id)}
                              size="sm"
                              variant="ghost"
                              className="text-blue-400 hover:text-blue-300 hover:bg-blue-500/10"
                            >
                              Cargar
                            </Button>
                            <Button
                              onClick={() => deleteConfiguration(config.id)}
                              size="sm"
                              variant="ghost"
                              className="text-red-400 hover:text-red-300 hover:bg-red-500/10"
                            >
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                {/* Frame Upload */}
                <div>
                  <Label className="text-white mb-2 block">Marco PNG (con transparencia)</Label>
                  <Input
                    type="file"
                    accept="image/png"
                    onChange={handleFrameUpload}
                    className="bg-white/10 border-white/20 text-white"
                  />
                  {frameImage && (
                    <div className="mt-2 p-2 bg-green-500/20 border border-green-500/40 rounded text-green-300">
                      ✓ Marco cargado
                    </div>
                  )}
                </div>

                {/* Prompt */}
                <div>
                  <Label className="text-white mb-2 block">Prompt de Transformación</Label>
                  <Textarea
                    value={prompt}
                    onChange={(e) => setPrompt(e.target.value)}
                    rows={4}
                    className="bg-white/10 border-white/20 text-white"
                  />
                </div>

                {/* Model Selection */}
                <div>
                  <Label className="text-white mb-2 block">Modelo IA</Label>
                  <Select value={selectedModel} onValueChange={setSelectedModel}>
                    <SelectTrigger className="bg-white/10 border-white/20 text-white">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="nano-banana-gemini">Gemini Nano Banana</SelectItem>
                      <SelectItem value="flux-kontext-pro">Flux Kontext Pro</SelectItem>
                      <SelectItem value="flux-2-max">Flux 2 Max (NEW)</SelectItem>
                      <SelectItem value="flux-2-pro">Flux 2 Pro (NEW)</SelectItem>
                      <SelectItem value="pruna-p-image-edit">Pruna P-Image (FAST)</SelectItem>
                      <SelectItem value="flux-dev">Flux Dev</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                {/* Default Position Settings */}
                <div className="border-t border-white/20 pt-6">
                  <h3 className="text-lg font-semibold text-white mb-4">Posición Inicial por Defecto</h3>
                  
                  <div className="space-y-4">
                    <div>
                      <Label className="text-white mb-2 block">X por defecto: {defaultPosition.x}px</Label>
                      <Slider
                        value={[defaultPosition.x]}
                        onValueChange={(value) => setDefaultPosition({...defaultPosition, x: value[0]})}
                        max={1200}
                        min={0}
                        step={5}
                        className="w-full"
                      />
                    </div>

                    <div>
                      <Label className="text-white mb-2 block">Y por defecto: {defaultPosition.y}px</Label>
                      <Slider
                        value={[defaultPosition.y]}
                        onValueChange={(value) => setDefaultPosition({...defaultPosition, y: value[0]})}
                        max={1800}
                        min={0}
                        step={5}
                        className="w-full"
                      />
                    </div>

                    <div>
                      <Label className="text-white mb-2 block">Escala por defecto: {defaultPosition.scale.toFixed(2)}x</Label>
                      <Slider
                        value={[defaultPosition.scale]}
                        onValueChange={(value) => setDefaultPosition({...defaultPosition, scale: value[0]})}
                        max={10}
                        min={0.1}
                        step={0.05}
                        className="w-full"
                      />
                    </div>
                  </div>
                </div>

                {/* Advanced Parameters */}
                {selectedModel.includes("nano-banana") && (
                  <div className="border-t border-white/20 pt-6">
                    <h3 className="text-lg font-semibold text-white mb-4">Parámetros Avanzados IA</h3>
                    
                    <div className="space-y-4">
                      <div>
                        <Label className="text-white mb-2 block">Temperature: {temperature.toFixed(2)}</Label>
                        <Slider
                          value={[temperature]}
                          onValueChange={(value) => setTemperature(value[0])}
                          max={2}
                          min={0}
                          step={0.1}
                          className="w-full"
                        />
                      </div>

                      <div>
                        <Label className="text-white mb-2 block">Top P: {topP.toFixed(2)}</Label>
                        <Slider
                          value={[topP]}
                          onValueChange={(value) => setTopP(value[0])}
                          max={1}
                          min={0}
                          step={0.05}
                          className="w-full"
                        />
                      </div>

                      <div>
                        <Label className="text-white mb-2 block">Max Tokens: {maxTokens}</Label>
                        <Slider
                          value={[maxTokens]}
                          onValueChange={(value) => setMaxTokens(value[0])}
                          max={8192}
                          min={512}
                          step={512}
                          className="w-full"
                        />
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      )}

    </div>
  );
}