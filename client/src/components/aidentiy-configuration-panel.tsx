import { useState, useEffect, useRef } from "react";
import { Settings, Zap, Upload, X, Plus, Trash2, Image as ImageIcon, AlignCenter, ArrowUp, ArrowDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { useAidentiyConfig } from "@/hooks/use-aidentiy-config";
import ModelSelector from "@/components/model-selector";


interface AidentiyConfigurationPanelProps {
  capturedImage: string | null;
  onProcessingStart: () => void;
  onProcessingComplete: (results: string[]) => void;
  onProcessingError: () => void;
  onProcessingProgress: (progress: { [key: number]: boolean }) => void;
}

export default function AidentiyConfigurationPanel({
  capturedImage,
  onProcessingStart,
  onProcessingComplete,
  onProcessingError,
  onProcessingProgress,
}: AidentiyConfigurationPanelProps) {
  const { config, reload } = useAidentiyConfig();
  const { toast } = useToast();
  
  // State
  const [prompts, setPrompts] = useState<string[]>(config.prompts);
  const [selectedModel, setSelectedModel] = useState(config.selectedModel);
  const [aspectRatio, setAspectRatio] = useState(config.aspectRatio);
  const [safetyTolerance, setSafetyTolerance] = useState(config.safetyTolerance.toString());
  const [includeBackgroundReplacement, setIncludeBackgroundReplacement] = useState(config.includeBackgroundReplacement);
  
  // Interface styling
  const [interfaceBackgroundImage, setInterfaceBackgroundImage] = useState<string | null>(config.interfaceBackgroundImage);
  const [buttonColor, setButtonColor] = useState(config.buttonColor);
  const [buttonTextColor, setButtonTextColor] = useState(config.buttonTextColor);
  const [heroTitleColor, setHeroTitleColor] = useState(config.customColors?.heroTitleColor || "#ffffff");
  const [heroSubtitleColor, setHeroSubtitleColor] = useState(config.customColors?.heroSubtitleColor || "#ffffff");
  
  // Custom texts
  const [heroTitle, setHeroTitle] = useState(config.customTexts.heroTitle || "Transformación AI");
  const [heroSubtitle, setHeroSubtitle] = useState(config.customTexts.heroSubtitle || "Crea imágenes profesionales con IA");
  const [startButton, setStartButton] = useState(config.customTexts.startButton || "Comenzar");
  const [methodSelectionTitle, setMethodSelectionTitle] = useState(config.customTexts.methodSelectionTitle || "Elige cómo capturar");
  const [cameraOptionTitle, setCameraOptionTitle] = useState(config.customTexts.cameraOptionTitle || "Cámara");
  const [uploadOptionTitle, setUploadOptionTitle] = useState(config.customTexts.uploadOptionTitle || "Subir Foto");
  const [mobileOptionTitle, setMobileOptionTitle] = useState(config.customTexts.mobileOptionTitle || "Fotos Móvil");
  const [backButton, setBackButton] = useState(config.customTexts.backButton || "Atrás");
  const [processingTitle, setProcessingTitle] = useState(config.customTexts.processingTitle || "Creando Magia...");
  const [processingSubtitle, setProcessingSubtitle] = useState(config.customTexts.processingSubtitle || "La IA está transformando tu imagen");
  
  // Download branding
  const [downloadBackgroundImage, setDownloadBackgroundImage] = useState<string | null>(config.downloadBackgroundImage);
  const [downloadOverlayImage, setDownloadOverlayImage] = useState<string | null>(config.downloadOverlayImage);
  const [brandDownloads, setBrandDownloads] = useState(config.brandDownloads);
  
  // Share branding
  const [shareBackgroundImage, setShareBackgroundImage] = useState<string | null>(config.shareBackgroundImage);
  const [shareOverlayImage, setShareOverlayImage] = useState<string | null>(config.shareOverlayImage);
  const [brandShares, setBrandShares] = useState(config.brandShares);
  
  // Positioning
  const [positionX, setPositionX] = useState(config.positionX);
  const [positionY, setPositionY] = useState(config.positionY);
  const [imageSize, setImageSize] = useState(config.imageSize);
  
  const [isProcessing, setIsProcessing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  
  // Track captured image aspect ratio for preview
  const [capturedImageAspectRatio, setCapturedImageAspectRatio] = useState<number>(1);

  // File input refs
  const interfaceBackgroundInputRef = useRef<HTMLInputElement>(null);
  const downloadBackgroundInputRef = useRef<HTMLInputElement>(null);
  const downloadOverlayInputRef = useRef<HTMLInputElement>(null);
  const shareBackgroundInputRef = useRef<HTMLInputElement>(null);
  const shareOverlayInputRef = useRef<HTMLInputElement>(null);

  // Update local state when config changes
  useEffect(() => {
    setPrompts(config.prompts);
    setSelectedModel(config.selectedModel);
    setAspectRatio(config.aspectRatio);
    setSafetyTolerance(config.safetyTolerance.toString());
    setIncludeBackgroundReplacement(config.includeBackgroundReplacement);
    setInterfaceBackgroundImage(config.interfaceBackgroundImage);
    setButtonColor(config.buttonColor);
    setButtonTextColor(config.buttonTextColor);
    setHeroTitleColor(config.customColors?.heroTitleColor || "#ffffff");
    setHeroSubtitleColor(config.customColors?.heroSubtitleColor || "#ffffff");
    setHeroTitle(config.customTexts.heroTitle || "Transformación AI");
    setHeroSubtitle(config.customTexts.heroSubtitle || "Crea imágenes profesionales con IA");
    setStartButton(config.customTexts.startButton || "Comenzar");
    setMethodSelectionTitle(config.customTexts.methodSelectionTitle || "Elige cómo capturar");
    setCameraOptionTitle(config.customTexts.cameraOptionTitle || "Cámara");
    setUploadOptionTitle(config.customTexts.uploadOptionTitle || "Subir Foto");
    setMobileOptionTitle(config.customTexts.mobileOptionTitle || "Fotos Móvil");
    setBackButton(config.customTexts.backButton || "Atrás");
    setProcessingTitle(config.customTexts.processingTitle || "Creando Magia...");
    setProcessingSubtitle(config.customTexts.processingSubtitle || "La IA está transformando tu imagen");
    setDownloadBackgroundImage(config.downloadBackgroundImage);
    setDownloadOverlayImage(config.downloadOverlayImage);
    setBrandDownloads(config.brandDownloads);
    setShareBackgroundImage(config.shareBackgroundImage);
    setShareOverlayImage(config.shareOverlayImage);
    setBrandShares(config.brandShares);
    setPositionX(config.positionX);
    setPositionY(config.positionY);
    setImageSize(config.imageSize);
  }, [config]);

  // Calculate captured image aspect ratio for preview
  useEffect(() => {
    if (!capturedImage) {
      setCapturedImageAspectRatio(1);
      return;
    }

    const img = new Image();
    img.onload = () => {
      const ar = img.width / img.height;
      setCapturedImageAspectRatio(ar);
    };
    img.onerror = () => {
      setCapturedImageAspectRatio(1); // Default to square on error
    };
    img.src = capturedImage;
  }, [capturedImage]);

  const handleImageUpload = (
    event: React.ChangeEvent<HTMLInputElement>,
    setter: (value: string | null) => void,
    maxSize: number = 10
  ) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      toast({
        title: "Invalid File",
        description: "Please select an image file",
        variant: "destructive",
      });
      return;
    }

    if (file.size > maxSize * 1024 * 1024) {
      toast({
        title: "File Too Large",
        description: `Please select an image under ${maxSize}MB`,
        variant: "destructive",
      });
      return;
    }

    const reader = new FileReader();
    reader.onload = (e) => {
      const dataUrl = e.target?.result as string;
      setter(dataUrl);
      toast({
        title: "Image Uploaded",
        description: "Image uploaded successfully",
      });
    };
    reader.readAsDataURL(file);
  };

  const handleSaveConfiguration = async () => {
    setIsSaving(true);
    try {
      const configData = {
        name: "Aidentiy Configuration",
        prompts,
        aspectRatio,
        safetyTolerance: parseInt(safetyTolerance),
        selectedModel,
        includeBackgroundReplacement,
        interfaceBackgroundImage,
        buttonColor,
        buttonTextColor,
        customTexts: {
          heroTitle,
          heroSubtitle,
          startButton,
          methodSelectionTitle,
          cameraOptionTitle,
          uploadOptionTitle,
          mobileOptionTitle,
          backButton,
          processingTitle,
          processingSubtitle,
        },
        customColors: {
          ...config.customColors,
          heroTitleColor,
          heroSubtitleColor,
        },
        downloadBackgroundImage,
        downloadOverlayImage,
        brandDownloads,
        shareBackgroundImage,
        shareOverlayImage,
        brandShares,
        positionX,
        positionY,
        imageSize,
        guidanceScale: config.guidanceScale,
        numInferenceSteps: config.numInferenceSteps,
        seedValue: config.seedValue,
      };

      const response = await fetch('/api/aidentiy-config', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(configData),
      });

      if (response.ok) {
        toast({
          title: "Configuration Saved",
          description: "Your settings have been saved successfully",
        });
        await reload();
        window.dispatchEvent(new Event('aidentiy-config-updated'));
      } else {
        throw new Error('Failed to save configuration');
      }
    } catch (error) {
      console.error('Error saving configuration:', error);
      toast({
        title: "Save Failed",
        description: "Failed to save configuration. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleGenerate = async () => {
    if (!capturedImage) {
      toast({
        title: "No Image",
        description: "Please capture or upload an image first",
        variant: "destructive",
      });
      return;
    }

    if (prompts.length === 0) {
      toast({
        title: "No Prompts",
        description: "Please add at least one prompt",
        variant: "destructive",
      });
      return;
    }

    setIsProcessing(true);
    onProcessingStart();

    try {
      const response = await fetch('/api/process-bravecto', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompts: prompts,
          input_image: capturedImage,
          aspect_ratio: aspectRatio,
          safety_tolerance: Number(safetyTolerance),
          model: selectedModel,
        }),
      });

      if (!response.ok) {
        throw new Error('Failed to process images');
      }

      const data = await response.json();
      const results = data.processedImageUrls || [];

      onProcessingComplete(results);
      toast({
        title: "Success!",
        description: `Generated ${results.length} image${results.length > 1 ? 's' : ''}`,
      });
    } catch (error) {
      console.error('Processing error:', error);
      onProcessingError();
      toast({
        title: "Processing Failed",
        description: "Failed to generate images. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsProcessing(false);
    }
  };

  const addPrompt = () => {
    setPrompts([...prompts, ""]);
  };

  const removePrompt = (index: number) => {
    setPrompts(prompts.filter((_, i) => i !== index));
  };

  const updatePrompt = (index: number, value: string) => {
    const newPrompts = [...prompts];
    newPrompts[index] = value;
    setPrompts(newPrompts);
  };

  const applyPreset = (preset: 'center' | 'top' | 'bottom') => {
    switch (preset) {
      case 'center':
        setPositionX(50);
        setPositionY(50);
        setImageSize(80);
        break;
      case 'top':
        setPositionX(50);
        setPositionY(30);
        setImageSize(75);
        break;
      case 'bottom':
        setPositionX(50);
        setPositionY(70);
        setImageSize(75);
        break;
    }
    toast({
      title: "Preset Applied",
      description: `Applied ${preset} positioning preset`,
    });
  };

  return (
    <div className="bg-white rounded-lg p-6 border border-neutral-200 shadow-sm">
      <div className="flex items-center mb-6">
        <div className="w-10 h-10 bg-gradient-to-r from-blue-500 to-purple-500 rounded-lg flex items-center justify-center mr-3">
          <Settings className="text-white" size={20} />
        </div>
        <div>
          <h3 className="text-lg font-semibold text-secondary">Configuration</h3>
          <p className="text-neutral-500 text-sm">Configure prompts, branding, and positioning</p>
        </div>
      </div>

      <Tabs defaultValue="prompts" className="w-full">
        <TabsList className="grid grid-cols-5 w-full mb-6">
          <TabsTrigger value="prompts" className="text-xs" data-testid="tab-prompts">Prompts</TabsTrigger>
          <TabsTrigger value="interface" className="text-xs" data-testid="tab-interface">Interface</TabsTrigger>
          <TabsTrigger value="download" className="text-xs" data-testid="tab-download">Download</TabsTrigger>
          <TabsTrigger value="share" className="text-xs" data-testid="tab-share">Share</TabsTrigger>
          <TabsTrigger value="positioning" className="text-xs" data-testid="tab-positioning">Position</TabsTrigger>
        </TabsList>

        {/* Prompts Tab */}
        <TabsContent value="prompts" className="space-y-4">
          <div>
            <div className="flex justify-between items-center mb-3">
              <Label>Prompts ({prompts.length})</Label>
              <Button
                size="sm"
                variant="outline"
                onClick={addPrompt}
                data-testid="button-add-prompt"
              >
                <Plus size={14} className="mr-1" />
                Add Prompt
              </Button>
            </div>
            
            <div className="space-y-2 max-h-64 overflow-y-auto">
              {prompts.map((prompt, index) => (
                <div key={index} className="flex gap-2">
                  <Textarea
                    value={prompt}
                    onChange={(e) => updatePrompt(index, e.target.value)}
                    placeholder={`Prompt ${index + 1}`}
                    className="min-h-[60px]"
                    data-testid={`input-prompt-${index}`}
                  />
                  <Button
                    size="icon"
                    variant="ghost"
                    onClick={() => removePrompt(index)}
                    disabled={prompts.length === 1}
                    data-testid={`button-remove-prompt-${index}`}
                  >
                    <Trash2 size={16} />
                  </Button>
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-3">
            <ModelSelector value={selectedModel} onChange={setSelectedModel} label="AI Model" />

            <div>
              <Label htmlFor="aspectRatio">Aspect Ratio</Label>
              <Select value={aspectRatio} onValueChange={setAspectRatio}>
                <SelectTrigger id="aspectRatio" data-testid="select-aspect-ratio">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="match_input_image">Match Input</SelectItem>
                  <SelectItem value="1:1">Square (1:1)</SelectItem>
                  <SelectItem value="16:9">Landscape (16:9)</SelectItem>
                  <SelectItem value="9:16">Portrait (9:16)</SelectItem>
                  <SelectItem value="4:3">Classic (4:3)</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="flex items-center justify-between">
              <Label htmlFor="backgroundReplacement">Background Replacement</Label>
              <Switch
                id="backgroundReplacement"
                checked={includeBackgroundReplacement}
                onCheckedChange={setIncludeBackgroundReplacement}
                data-testid="switch-background-replacement"
              />
            </div>
          </div>
        </TabsContent>

        {/* Interface Tab */}
        <TabsContent value="interface" className="space-y-4">
          <div>
            <Label>Interface Background (1080x1920)</Label>
            <p className="text-xs text-neutral-500 mb-2">Customize the background of the Aidentiy interface</p>
            
            {interfaceBackgroundImage && (
              <div className="relative mb-3">
                <img
                  src={interfaceBackgroundImage}
                  alt="Interface background"
                  className="w-full h-32 object-cover rounded-lg"
                />
                <Button
                  size="sm"
                  variant="destructive"
                  className="absolute top-2 right-2"
                  onClick={() => setInterfaceBackgroundImage(null)}
                  data-testid="button-remove-interface-background"
                >
                  <X size={14} />
                </Button>
              </div>
            )}
            
            <input
              ref={interfaceBackgroundInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => handleImageUpload(e, setInterfaceBackgroundImage)}
            />
            <Button
              variant="outline"
              onClick={() => interfaceBackgroundInputRef.current?.click()}
              className="w-full"
              data-testid="button-upload-interface-background"
            >
              <Upload size={16} className="mr-2" />
              {interfaceBackgroundImage ? 'Change' : 'Upload'} Interface Background
            </Button>
          </div>

          <div className="space-y-3 pt-4 border-t">
            <h3 className="font-medium">Button Colors</h3>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label htmlFor="buttonColor">Button Color</Label>
                <div className="flex gap-2">
                  <Input
                    id="buttonColor"
                    type="color"
                    value={buttonColor}
                    onChange={(e) => setButtonColor(e.target.value)}
                    className="w-16 h-10 cursor-pointer"
                    data-testid="input-button-color"
                  />
                  <Input
                    type="text"
                    value={buttonColor}
                    onChange={(e) => setButtonColor(e.target.value)}
                    placeholder="#3b82f6"
                    className="flex-1"
                  />
                </div>
              </div>
              <div>
                <Label htmlFor="buttonTextColor">Button Text Color</Label>
                <div className="flex gap-2">
                  <Input
                    id="buttonTextColor"
                    type="color"
                    value={buttonTextColor}
                    onChange={(e) => setButtonTextColor(e.target.value)}
                    className="w-16 h-10 cursor-pointer"
                    data-testid="input-button-text-color"
                  />
                  <Input
                    type="text"
                    value={buttonTextColor}
                    onChange={(e) => setButtonTextColor(e.target.value)}
                    placeholder="#ffffff"
                    className="flex-1"
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="space-y-3 pt-4 border-t">
            <h3 className="font-medium">Hero Text Colors</h3>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label htmlFor="heroTitleColor">Title Color</Label>
                <div className="flex gap-2">
                  <Input
                    id="heroTitleColor"
                    type="color"
                    value={heroTitleColor}
                    onChange={(e) => setHeroTitleColor(e.target.value)}
                    className="w-16 h-10 cursor-pointer"
                    data-testid="input-hero-title-color"
                  />
                  <Input
                    type="text"
                    value={heroTitleColor}
                    onChange={(e) => setHeroTitleColor(e.target.value)}
                    placeholder="#ffffff"
                    className="flex-1"
                  />
                </div>
              </div>
              <div>
                <Label htmlFor="heroSubtitleColor">Subtitle Color</Label>
                <div className="flex gap-2">
                  <Input
                    id="heroSubtitleColor"
                    type="color"
                    value={heroSubtitleColor}
                    onChange={(e) => setHeroSubtitleColor(e.target.value)}
                    className="w-16 h-10 cursor-pointer"
                    data-testid="input-hero-subtitle-color"
                  />
                  <Input
                    type="text"
                    value={heroSubtitleColor}
                    onChange={(e) => setHeroSubtitleColor(e.target.value)}
                    placeholder="#ffffff"
                    className="flex-1"
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="space-y-3 pt-4 border-t">
            <h3 className="font-medium">Custom Text (Spanish)</h3>
            <div className="space-y-2">
              <div>
                <Label htmlFor="heroTitle">Hero Title</Label>
                <Input
                  id="heroTitle"
                  value={heroTitle}
                  onChange={(e) => setHeroTitle(e.target.value)}
                  placeholder="Transformación AI"
                  data-testid="input-hero-title"
                />
              </div>
              <div>
                <Label htmlFor="heroSubtitle">Hero Subtitle</Label>
                <Input
                  id="heroSubtitle"
                  value={heroSubtitle}
                  onChange={(e) => setHeroSubtitle(e.target.value)}
                  placeholder="Crea imágenes profesionales con IA"
                  data-testid="input-hero-subtitle"
                />
              </div>
              <div>
                <Label htmlFor="startButton">Start Button</Label>
                <Input
                  id="startButton"
                  value={startButton}
                  onChange={(e) => setStartButton(e.target.value)}
                  placeholder="Comenzar"
                  data-testid="input-start-button"
                />
              </div>
              <div>
                <Label htmlFor="methodSelectionTitle">Capture Method Title</Label>
                <Input
                  id="methodSelectionTitle"
                  value={methodSelectionTitle}
                  onChange={(e) => setMethodSelectionTitle(e.target.value)}
                  placeholder="Elige cómo capturar"
                  data-testid="input-method-selection-title"
                />
              </div>
              <div className="grid grid-cols-3 gap-2">
                <div>
                  <Label htmlFor="cameraOptionTitle">Camera</Label>
                  <Input
                    id="cameraOptionTitle"
                    value={cameraOptionTitle}
                    onChange={(e) => setCameraOptionTitle(e.target.value)}
                    placeholder="Cámara"
                    data-testid="input-camera-option"
                  />
                </div>
                <div>
                  <Label htmlFor="uploadOptionTitle">Upload</Label>
                  <Input
                    id="uploadOptionTitle"
                    value={uploadOptionTitle}
                    onChange={(e) => setUploadOptionTitle(e.target.value)}
                    placeholder="Subir Foto"
                    data-testid="input-upload-option"
                  />
                </div>
                <div>
                  <Label htmlFor="mobileOptionTitle">Mobile</Label>
                  <Input
                    id="mobileOptionTitle"
                    value={mobileOptionTitle}
                    onChange={(e) => setMobileOptionTitle(e.target.value)}
                    placeholder="Fotos Móvil"
                    data-testid="input-mobile-option"
                  />
                </div>
              </div>
              <div>
                <Label htmlFor="backButton">Back Button</Label>
                <Input
                  id="backButton"
                  value={backButton}
                  onChange={(e) => setBackButton(e.target.value)}
                  placeholder="Atrás"
                  data-testid="input-back-button"
                />
              </div>
              <div>
                <Label htmlFor="processingTitle">Processing Title</Label>
                <Input
                  id="processingTitle"
                  value={processingTitle}
                  onChange={(e) => setProcessingTitle(e.target.value)}
                  placeholder="Creando Magia..."
                  data-testid="input-processing-title"
                />
              </div>
              <div>
                <Label htmlFor="processingSubtitle">Processing Subtitle</Label>
                <Input
                  id="processingSubtitle"
                  value={processingSubtitle}
                  onChange={(e) => setProcessingSubtitle(e.target.value)}
                  placeholder="La IA está transformando tu imagen"
                  data-testid="input-processing-subtitle"
                />
              </div>
            </div>
          </div>
        </TabsContent>

        {/* Download Tab */}
        <TabsContent value="download" className="space-y-4">
          <div className="flex items-center justify-between p-3 bg-blue-50 rounded-lg">
            <div>
              <Label htmlFor="brandDownloads" className="font-medium">Enable Download Branding</Label>
              <p className="text-xs text-neutral-500">Add background and overlay to downloads</p>
            </div>
            <Switch
              id="brandDownloads"
              checked={brandDownloads}
              onCheckedChange={setBrandDownloads}
              data-testid="switch-brand-downloads"
            />
          </div>

          <div className={brandDownloads ? '' : 'opacity-50 pointer-events-none'}>
            <Label>Download Background (1200x1800)</Label>
            <p className="text-xs text-neutral-500 mb-2">Background image for downloads</p>
            
            {downloadBackgroundImage && (
              <div className="relative mb-3">
                <img
                  src={downloadBackgroundImage}
                  alt="Download background"
                  className="w-full h-32 object-cover rounded-lg"
                />
                <Button
                  size="sm"
                  variant="destructive"
                  className="absolute top-2 right-2"
                  onClick={() => setDownloadBackgroundImage(null)}
                  data-testid="button-remove-download-background"
                >
                  <X size={14} />
                </Button>
              </div>
            )}
            
            <input
              ref={downloadBackgroundInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => handleImageUpload(e, setDownloadBackgroundImage)}
            />
            <Button
              variant="outline"
              onClick={() => downloadBackgroundInputRef.current?.click()}
              className="w-full mb-4"
              data-testid="button-upload-download-background"
            >
              <Upload size={16} className="mr-2" />
              {downloadBackgroundImage ? 'Change' : 'Upload'} Background
            </Button>

            <Label>Download Overlay (1200x1800)</Label>
            <p className="text-xs text-neutral-500 mb-2">Overlay image for downloads</p>
            
            {downloadOverlayImage && (
              <div className="relative mb-3">
                <img
                  src={downloadOverlayImage}
                  alt="Download overlay"
                  className="w-full h-32 object-cover rounded-lg"
                />
                <Button
                  size="sm"
                  variant="destructive"
                  className="absolute top-2 right-2"
                  onClick={() => setDownloadOverlayImage(null)}
                  data-testid="button-remove-download-overlay"
                >
                  <X size={14} />
                </Button>
              </div>
            )}
            
            <input
              ref={downloadOverlayInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => handleImageUpload(e, setDownloadOverlayImage)}
            />
            <Button
              variant="outline"
              onClick={() => downloadOverlayInputRef.current?.click()}
              className="w-full"
              data-testid="button-upload-download-overlay"
            >
              <Upload size={16} className="mr-2" />
              {downloadOverlayImage ? 'Change' : 'Upload'} Overlay
            </Button>
          </div>
        </TabsContent>

        {/* Share Tab */}
        <TabsContent value="share" className="space-y-4">
          <div className="flex items-center justify-between p-3 bg-purple-50 rounded-lg">
            <div>
              <Label htmlFor="brandShares" className="font-medium">Enable Share Branding</Label>
              <p className="text-xs text-neutral-500">Add background and overlay to shares</p>
            </div>
            <Switch
              id="brandShares"
              checked={brandShares}
              onCheckedChange={setBrandShares}
              data-testid="switch-brand-shares"
            />
          </div>

          <div className={brandShares ? '' : 'opacity-50 pointer-events-none'}>
            <Label>Share Background (1200x1800)</Label>
            <p className="text-xs text-neutral-500 mb-2">Background image for shares</p>
            
            {shareBackgroundImage && (
              <div className="relative mb-3">
                <img
                  src={shareBackgroundImage}
                  alt="Share background"
                  className="w-full h-32 object-cover rounded-lg"
                />
                <Button
                  size="sm"
                  variant="destructive"
                  className="absolute top-2 right-2"
                  onClick={() => setShareBackgroundImage(null)}
                  data-testid="button-remove-share-background"
                >
                  <X size={14} />
                </Button>
              </div>
            )}
            
            <input
              ref={shareBackgroundInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => handleImageUpload(e, setShareBackgroundImage)}
            />
            <Button
              variant="outline"
              onClick={() => shareBackgroundInputRef.current?.click()}
              className="w-full mb-4"
              data-testid="button-upload-share-background"
            >
              <Upload size={16} className="mr-2" />
              {shareBackgroundImage ? 'Change' : 'Upload'} Background
            </Button>

            <Label>Share Overlay (1200x1800)</Label>
            <p className="text-xs text-neutral-500 mb-2">Overlay image for shares</p>
            
            {shareOverlayImage && (
              <div className="relative mb-3">
                <img
                  src={shareOverlayImage}
                  alt="Share overlay"
                  className="w-full h-32 object-cover rounded-lg"
                />
                <Button
                  size="sm"
                  variant="destructive"
                  className="absolute top-2 right-2"
                  onClick={() => setShareOverlayImage(null)}
                  data-testid="button-remove-share-overlay"
                >
                  <X size={14} />
                </Button>
              </div>
            )}
            
            <input
              ref={shareOverlayInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => handleImageUpload(e, setShareOverlayImage)}
            />
            <Button
              variant="outline"
              onClick={() => shareOverlayInputRef.current?.click()}
              className="w-full"
              data-testid="button-upload-share-overlay"
            >
              <Upload size={16} className="mr-2" />
              {shareOverlayImage ? 'Change' : 'Upload'} Overlay
            </Button>
          </div>
        </TabsContent>

        {/* Positioning Tab */}
        <TabsContent value="positioning" className="space-y-6">
          <div>
            <Label>Quick Presets</Label>
            <div className="grid grid-cols-3 gap-2 mt-2">
              <Button
                variant="outline"
                onClick={() => applyPreset('top')}
                data-testid="button-preset-top"
              >
                <ArrowUp size={16} className="mr-1" />
                Top
              </Button>
              <Button
                variant="outline"
                onClick={() => applyPreset('center')}
                data-testid="button-preset-center"
              >
                <AlignCenter size={16} className="mr-1" />
                Center
              </Button>
              <Button
                variant="outline"
                onClick={() => applyPreset('bottom')}
                data-testid="button-preset-bottom"
              >
                <ArrowDown size={16} className="mr-1" />
                Bottom
              </Button>
            </div>
          </div>

          <div>
            <Label>Horizontal Position: {positionX}%</Label>
            <Slider
              value={[positionX]}
              onValueChange={([value]) => setPositionX(value)}
              min={0}
              max={100}
              step={1}
              className="mt-2"
              data-testid="slider-position-x"
            />
            <p className="text-xs text-neutral-500 mt-1">Left (0%) ← → Right (100%)</p>
          </div>

          <div>
            <Label>Vertical Position: {positionY}%</Label>
            <Slider
              value={[positionY]}
              onValueChange={([value]) => setPositionY(value)}
              min={0}
              max={100}
              step={1}
              className="mt-2"
              data-testid="slider-position-y"
            />
            <p className="text-xs text-neutral-500 mt-1">Top (0%) ← → Bottom (100%)</p>
          </div>

          <div>
            <Label>Image Size: {imageSize}%</Label>
            <Slider
              value={[imageSize]}
              onValueChange={([value]) => setImageSize(value)}
              min={10}
              max={500}
              step={1}
              className="mt-2"
              data-testid="slider-image-size"
            />
            <p className="text-xs text-neutral-500 mt-1">Small (10%) ← → Large (500%)</p>
          </div>

          <div className="bg-neutral-50 p-4 rounded-lg">
            <div className="flex items-center gap-2 mb-2">
              <ImageIcon size={16} className="text-neutral-600" />
              <span className="text-sm font-medium">Preview Positioning</span>
            </div>
            <div className="relative w-full bg-neutral-200 rounded-lg overflow-hidden" style={{ paddingBottom: '150%' }}>
              {/* Background Image */}
              {shareBackgroundImage && (
                <img
                  src={shareBackgroundImage}
                  alt="Background"
                  className="absolute inset-0 w-full h-full object-contain"
                />
              )}
              
              {/* Sample positioned image - matches selected aspect ratio */}
              {/* Calculate preview dimensions matching composeImage logic */}
              {(() => {
                // Parse aspect ratio
                let ar: number;
                if (aspectRatio === 'match_input_image') {
                  // Use captured image's actual aspect ratio
                  ar = capturedImageAspectRatio;
                } else {
                  // Parse configured aspect ratio
                  const [w, h] = aspectRatio.split(':').map(Number);
                  ar = w / h;
                }
                
                // Canvas sizing logic (matches composeImage)
                const baseSize = 1000;
                let scaledWidth, scaledHeight;
                
                if (ar >= 1) {
                  // Landscape or square
                  scaledWidth = (baseSize * imageSize) / 100;
                  scaledHeight = scaledWidth / ar;
                } else {
                  // Portrait
                  scaledHeight = (baseSize * imageSize) / 100;
                  scaledWidth = scaledHeight * ar;
                }
                
                // Convert to preview percentages (canvas is 1200x1800)
                const previewWidthPct = (scaledWidth / 1200) * 100;
                const previewHeightPct = (scaledHeight / 1800) * 100;
                
                return (
                  <div
                    className="absolute bg-gradient-to-br from-blue-400 to-purple-400 rounded-lg shadow-lg flex items-center justify-center text-white font-bold text-xs"
                    style={{
                      left: `${positionX}%`,
                      top: `${positionY}%`,
                      width: `${previewWidthPct}%`,
                      height: `${previewHeightPct}%`,
                      transform: 'translate(-50%, -50%)',
                    }}
                  >
                    AI
                  </div>
                );
              })()}
              
              {/* Overlay Image */}
              {shareOverlayImage && (
                <img
                  src={shareOverlayImage}
                  alt="Overlay"
                  className="absolute inset-0 w-full h-full object-contain pointer-events-none"
                />
              )}
              
              {!shareBackgroundImage && !shareOverlayImage && (
                <div className="absolute inset-0 flex items-center justify-center text-neutral-400 text-sm">
                  Upload background/overlay to preview
                </div>
              )}
            </div>
            <p className="text-xs text-neutral-500 mt-2">
              This preview shows how your AI image will be positioned relative to the background and overlay
            </p>
          </div>
        </TabsContent>
      </Tabs>

      {/* Action Buttons */}
      <div className="flex gap-3 mt-6">
        <Button
          onClick={handleSaveConfiguration}
          variant="outline"
          disabled={isSaving}
          className="flex-1"
          data-testid="button-save-config"
        >
          <Settings size={16} className="mr-2" />
          {isSaving ? 'Saving...' : 'Save Configuration'}
        </Button>
        <Button
          onClick={handleGenerate}
          disabled={!capturedImage || isProcessing}
          className="flex-1 bg-gradient-to-r from-blue-500 to-purple-500 hover:from-blue-600 hover:to-purple-600"
          data-testid="button-generate"
        >
          <Zap size={16} className="mr-2" />
          {isProcessing ? 'Generating...' : 'Generate'}
        </Button>
      </div>
    </div>
  );
}
