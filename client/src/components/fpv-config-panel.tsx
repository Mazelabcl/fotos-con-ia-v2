import { useState, useEffect, useRef, useCallback } from "react";
import { Settings, Save, Upload, Trash2, ChevronDown, ChevronUp, Palette, Eye, ImageIcon, Loader } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Slider } from "@/components/ui/slider";
import { useToast } from "@/hooks/use-toast";
import ModelSelector from "@/components/model-selector";
import { apiRequest } from "@/lib/queryClient";

interface AnswerConfig {
  answer: string;
  answerImage: string;
  imagePrompt: string;
  videoPrompt: string;
  backgroundImage: string;
  startFrameImage: string;
  positionX: number;
  positionY: number;
  imageSize: number;
}

interface FPVConfig {
  id?: number;
  name: string;
  question: string;
  answerConfigs: AnswerConfig[];
  selectedModel: string;
  aspectRatio: string;
  safetyTolerance: number;
  fontColor: string;
  buttonColor: string;
  buttonTextColor: string;
  interfaceBackgroundImage: string | null;
  eventCode?: string;
  galleryUrl?: string;
}

const DEFAULT_ANSWER_CONFIG: AnswerConfig = {
  answer: "",
  answerImage: "",
  imagePrompt: "",
  videoPrompt: "",
  backgroundImage: "",
  startFrameImage: "",
  positionX: 50,
  positionY: 50,
  imageSize: 80,
};

interface Props {
  onConfigLoaded?: (config: FPVConfig) => void;
  onBackgroundImageChange?: (img: string | null) => void;
}

export default function FPVConfigPanel({ onConfigLoaded, onBackgroundImageChange }: Props) {
  const { toast } = useToast();
  const [isOpen, setIsOpen] = useState(false);
  const [config, setConfig] = useState<FPVConfig>({
    name: "Default Configuration",
    question: "¿Cuál es tu estilo?",
    answerConfigs: [
      { ...DEFAULT_ANSWER_CONFIG, answer: "Opción 1" },
      { ...DEFAULT_ANSWER_CONFIG, answer: "Opción 2" },
      { ...DEFAULT_ANSWER_CONFIG, answer: "Opción 3" },
      { ...DEFAULT_ANSWER_CONFIG, answer: "Opción 4" },
    ],
    selectedModel: "flux-kontext-pro",
    aspectRatio: "match_input_image",
    safetyTolerance: 1,
    fontColor: "#ffffff",
    buttonColor: "#6366f1",
    buttonTextColor: "#ffffff",
    interfaceBackgroundImage: null,
  });
  const [activeAnswerTab, setActiveAnswerTab] = useState("0");
  const [isSaving, setIsSaving] = useState(false);
  const [testImage, setTestImage] = useState<string>("");
  const [previewImage, setPreviewImage] = useState<string>("");
  const [isGeneratingPreview, setIsGeneratingPreview] = useState(false);
  const [removeBgPreview, setRemoveBgPreview] = useState(false);
  const [bgRemovedTestImage, setBgRemovedTestImage] = useState<string>("");
  const previewTimerRef = useRef<any>(null);
  const fileRefs = useRef<{ [key: string]: HTMLInputElement | null }>({});

  useEffect(() => {
    loadConfig();
  }, []);

  const loadConfig = async () => {
    try {
      const res = await fetch("/api/fpv-config");
      const data = await res.json();
      if (data && data.id) {
        const answerConfigs = typeof data.answerConfigs === "string"
          ? JSON.parse(data.answerConfigs)
          : data.answerConfigs || config.answerConfigs;
        const loaded = { ...config, ...data, answerConfigs };
        setConfig(loaded);
        onConfigLoaded?.(loaded);
        if (loaded.interfaceBackgroundImage) {
          onBackgroundImageChange?.(loaded.interfaceBackgroundImage);
        }
      }
    } catch (err) {
      console.error("Failed to load FPV config:", err);
    }
  };

  const saveConfig = async () => {
    setIsSaving(true);
    try {
      const payload = {
        ...config,
        answerConfigs: config.answerConfigs,
      };
      let res;
      if (config.id) {
        res = await apiRequest("PUT", `/api/fpv-config/${config.id}`, payload);
      } else {
        res = await apiRequest("POST", "/api/fpv-config", payload);
      }
      const saved = await res.json();
      const answerConfigs = typeof saved.answerConfigs === "string"
        ? JSON.parse(saved.answerConfigs)
        : saved.answerConfigs;
      setConfig({ ...config, ...saved, answerConfigs });
      onConfigLoaded?.({ ...config, ...saved, answerConfigs });
      toast({ title: "Configuración guardada", description: saved.eventCode ? `Evento: ${saved.eventCode}` : "Guardada exitosamente" });
    } catch (err) {
      console.error("Save error:", err);
      toast({ title: "Error", description: "No se pudo guardar la configuración", variant: "destructive" });
    } finally {
      setIsSaving(false);
    }
  };

  const updateAnswerConfig = (index: number, field: keyof AnswerConfig, value: any) => {
    const newConfigs = [...config.answerConfigs];
    newConfigs[index] = { ...newConfigs[index], [field]: value };
    setConfig({ ...config, answerConfigs: newConfigs });
  };

  const uploadImageToServer = async (base64Data: string): Promise<string> => {
    try {
      const res = await apiRequest("POST", "/api/fpv-upload-image", { image: base64Data });
      const data = await res.json();
      return data.imageUrl || base64Data;
    } catch (err) {
      console.error("Image upload error, using base64 fallback:", err);
      return base64Data;
    }
  };

  const handleImageUpload = (key: string, callback: (data: string) => void, saveToServer: boolean = true) => {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = "image/*";
    input.onchange = async (e) => {
      const file = (e.target as HTMLInputElement).files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = async () => {
        const base64 = reader.result as string;
        if (saveToServer) {
          const serverUrl = await uploadImageToServer(base64);
          callback(serverUrl);
        } else {
          callback(base64);
        }
      };
      reader.readAsDataURL(file);
    };
    input.click();
  };

  const generatePreview = useCallback(async (answer: AnswerConfig, subjectImg: string) => {
    if (!subjectImg || !answer.backgroundImage) {
      setPreviewImage("");
      return;
    }
    setIsGeneratingPreview(true);
    try {
      const res = await apiRequest("POST", "/api/fpv-composite-preview", {
        testImage: subjectImg,
        backgroundImage: answer.backgroundImage,
        positionX: answer.positionX,
        positionY: answer.positionY,
        imageSize: answer.imageSize,
      });
      const data = await res.json();
      setPreviewImage(data.previewUrl || "");
    } catch (err) {
      console.error("Preview error:", err);
    } finally {
      setIsGeneratingPreview(false);
    }
  }, []);

  const removeBackground = useCallback(async (imageData: string) => {
    setIsGeneratingPreview(true);
    try {
      const res = await apiRequest("POST", "/api/fpv-remove-bg", { image: imageData });
      const data = await res.json();
      if (data.removedBgUrl) {
        setBgRemovedTestImage(data.removedBgUrl);
        return data.removedBgUrl;
      }
    } catch (err) {
      console.error("Background removal error:", err);
    } finally {
      setIsGeneratingPreview(false);
    }
    return null;
  }, []);

  const getEffectiveTestImage = useCallback(() => {
    if (removeBgPreview && bgRemovedTestImage) return bgRemovedTestImage;
    return testImage;
  }, [removeBgPreview, bgRemovedTestImage, testImage]);

  const debouncedPreview = useCallback((answer: AnswerConfig) => {
    if (previewTimerRef.current) clearTimeout(previewTimerRef.current);
    const img = removeBgPreview && bgRemovedTestImage ? bgRemovedTestImage : testImage;
    previewTimerRef.current = setTimeout(() => generatePreview(answer, img), 300);
  }, [generatePreview, removeBgPreview, bgRemovedTestImage, testImage]);

  const answerIdx = parseInt(activeAnswerTab);
  const currentAnswer = config.answerConfigs[answerIdx] || DEFAULT_ANSWER_CONFIG;

  return (
    <div className="fixed top-4 left-4 z-50">
      <Button
        onClick={() => setIsOpen(!isOpen)}
        variant="outline"
        size="sm"
        className="bg-white/90 backdrop-blur-sm shadow-lg"
      >
        <Settings size={16} className="mr-2" />
        Config
        {isOpen ? <ChevronUp size={14} className="ml-1" /> : <ChevronDown size={14} className="ml-1" />}
      </Button>

      {isOpen && (
        <div className="absolute top-12 left-0 w-[480px] max-h-[85vh] overflow-y-auto bg-white rounded-xl shadow-2xl border border-gray-200">
          <div className="p-4 border-b bg-gradient-to-r from-indigo-500 to-purple-500 rounded-t-xl">
            <h3 className="text-white font-bold text-lg">Form-Photo-Video Config</h3>
            {config.eventCode && (
              <p className="text-white/80 text-xs mt-1">Evento: {config.eventCode}</p>
            )}
          </div>

          <Tabs defaultValue="form" className="p-4">
            <TabsList className="grid w-full grid-cols-4 mb-4">
              <TabsTrigger value="form">Formulario</TabsTrigger>
              <TabsTrigger value="answers">Respuestas</TabsTrigger>
              <TabsTrigger value="style">Estilo</TabsTrigger>
              <TabsTrigger value="model">Modelo</TabsTrigger>
            </TabsList>

            <TabsContent value="form" className="space-y-4">
              <div>
                <Label>Nombre de Configuración</Label>
                <Input
                  value={config.name}
                  onChange={(e) => setConfig({ ...config, name: e.target.value })}
                  placeholder="Nombre del evento"
                />
              </div>
              <div>
                <Label>Pregunta</Label>
                <Input
                  value={config.question}
                  onChange={(e) => setConfig({ ...config, question: e.target.value })}
                  placeholder="¿Cuál es tu estilo?"
                />
              </div>
              <div className="space-y-3">
                <Label>Respuestas (imágenes de selección)</Label>
                {config.answerConfigs.map((ac, i) => (
                  <div key={i} className="flex items-center gap-2 border rounded-lg p-2">
                    <span className="text-xs text-gray-500 w-6">#{i + 1}</span>
                    <Input
                      value={ac.answer}
                      onChange={(e) => updateAnswerConfig(i, "answer", e.target.value)}
                      placeholder={`Nombre opción ${i + 1}`}
                      className="flex-1"
                    />
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => handleImageUpload(`answer-img-${i}`, (data) => updateAnswerConfig(i, "answerImage", data))}
                    >
                      <Upload size={12} className="mr-1" /> Imagen
                    </Button>
                    {ac.answerImage && (
                      <>
                        <img src={ac.answerImage} className="h-10 w-16 object-cover rounded border" />
                        <Button size="sm" variant="ghost" onClick={() => updateAnswerConfig(i, "answerImage", "")}>
                          <Trash2 size={12} />
                        </Button>
                      </>
                    )}
                  </div>
                ))}
              </div>
            </TabsContent>

            <TabsContent value="answers" className="space-y-4">
              <div>
                <Label className="text-sm font-medium mb-2 block">Selecciona respuesta para configurar:</Label>
                <div className="grid grid-cols-4 gap-1">
                  {config.answerConfigs.map((ac, i) => (
                    <Button
                      key={i}
                      size="sm"
                      variant={activeAnswerTab === String(i) ? "default" : "outline"}
                      onClick={() => setActiveAnswerTab(String(i))}
                      className="text-xs"
                    >
                      {ac.answer || `#${i + 1}`}
                    </Button>
                  ))}
                </div>
              </div>

              <Card>
                <CardHeader className="py-3">
                  <CardTitle className="text-sm">
                    Configuración: {currentAnswer.answer || `Respuesta ${answerIdx + 1}`}
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div>
                    <Label>Prompt de Imagen</Label>
                    <Textarea
                      value={currentAnswer.imagePrompt}
                      onChange={(e) => updateAnswerConfig(answerIdx, "imagePrompt", e.target.value)}
                      placeholder="Transform this person into..."
                      rows={3}
                    />
                  </div>
                  <div>
                    <Label>Prompt de Video</Label>
                    <Textarea
                      value={currentAnswer.videoPrompt}
                      onChange={(e) => updateAnswerConfig(answerIdx, "videoPrompt", e.target.value)}
                      placeholder="The person moves and poses..."
                      rows={2}
                    />
                  </div>

                  <div>
                    <Label>Imagen de Fondo (Composite)</Label>
                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleImageUpload(`bg-${answerIdx}`, (data) => updateAnswerConfig(answerIdx, "backgroundImage", data))}
                      >
                        <Upload size={14} className="mr-1" /> Subir
                      </Button>
                      {currentAnswer.backgroundImage && (
                        <>
                          <img src={currentAnswer.backgroundImage} className="h-10 w-10 object-cover rounded border" />
                          <Button size="sm" variant="ghost" onClick={() => updateAnswerConfig(answerIdx, "backgroundImage", "")}>
                            <Trash2 size={14} />
                          </Button>
                        </>
                      )}
                    </div>
                  </div>

                  <div>
                    <Label>Imagen Inicio Video (Start Frame)</Label>
                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleImageUpload(`sf-${answerIdx}`, (data) => updateAnswerConfig(answerIdx, "startFrameImage", data))}
                      >
                        <Upload size={14} className="mr-1" /> Subir
                      </Button>
                      {currentAnswer.startFrameImage && (
                        <>
                          <img src={currentAnswer.startFrameImage} className="h-10 w-10 object-cover rounded border" />
                          <Button size="sm" variant="ghost" onClick={() => updateAnswerConfig(answerIdx, "startFrameImage", "")}>
                            <Trash2 size={14} />
                          </Button>
                        </>
                      )}
                    </div>
                  </div>

                  <div className="space-y-3">
                    <Label>Posición del sujeto en composite</Label>
                    <div>
                      <span className="text-xs text-gray-500">Posición X: {currentAnswer.positionX}%</span>
                      <Slider
                        value={[currentAnswer.positionX]}
                        onValueChange={([v]) => {
                          updateAnswerConfig(answerIdx, "positionX", v);
                          debouncedPreview({ ...currentAnswer, positionX: v });
                        }}
                        min={0} max={100} step={1}
                      />
                    </div>
                    <div>
                      <span className="text-xs text-gray-500">Posición Y: {currentAnswer.positionY}%</span>
                      <Slider
                        value={[currentAnswer.positionY]}
                        onValueChange={([v]) => {
                          updateAnswerConfig(answerIdx, "positionY", v);
                          debouncedPreview({ ...currentAnswer, positionY: v });
                        }}
                        min={0} max={100} step={1}
                      />
                    </div>
                    <div>
                      <span className="text-xs text-gray-500">Tamaño: {currentAnswer.imageSize}%</span>
                      <Slider
                        value={[currentAnswer.imageSize]}
                        onValueChange={([v]) => {
                          updateAnswerConfig(answerIdx, "imageSize", v);
                          debouncedPreview({ ...currentAnswer, imageSize: v });
                        }}
                        min={10} max={100} step={1}
                      />
                    </div>
                  </div>

                  <div className="space-y-2 border-t pt-3">
                    <Label className="flex items-center gap-1"><Eye size={14} /> Vista Previa Composite</Label>
                    <div className="flex gap-2 items-center flex-wrap">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleImageUpload(`test-${answerIdx}`, async (data) => {
                          setTestImage(data);
                          setBgRemovedTestImage("");
                          if (removeBgPreview) {
                            const removed = await removeBackground(data);
                            if (removed && currentAnswer.backgroundImage) {
                              generatePreview(currentAnswer, removed);
                            }
                          } else {
                            generatePreview(currentAnswer, data);
                          }
                        }, false)}
                      >
                        <ImageIcon size={14} className="mr-1" /> Subir Imagen de Prueba
                      </Button>
                      {testImage && (
                        <>
                          <Button
                            size="sm"
                            variant={removeBgPreview ? "default" : "outline"}
                            disabled={isGeneratingPreview}
                            onClick={async () => {
                              const newVal = !removeBgPreview;
                              setRemoveBgPreview(newVal);
                              if (newVal && testImage) {
                                if (!bgRemovedTestImage) {
                                  const removed = await removeBackground(testImage);
                                  if (removed && currentAnswer.backgroundImage) {
                                    generatePreview(currentAnswer, removed);
                                  }
                                } else if (currentAnswer.backgroundImage) {
                                  generatePreview(currentAnswer, bgRemovedTestImage);
                                }
                              } else if (!newVal && testImage && currentAnswer.backgroundImage) {
                                generatePreview(currentAnswer, testImage);
                              }
                            }}
                          >
                            {isGeneratingPreview && removeBgPreview ? (
                              <><Loader size={12} className="mr-1 animate-spin" /> Removiendo...</>
                            ) : (
                              <>{removeBgPreview ? "✓ " : ""}Remover Fondo</>
                            )}
                          </Button>
                          <Button size="sm" variant="ghost" onClick={() => { setTestImage(""); setPreviewImage(""); setBgRemovedTestImage(""); setRemoveBgPreview(false); }}>
                            <Trash2 size={14} />
                          </Button>
                        </>
                      )}
                    </div>
                    {removeBgPreview && bgRemovedTestImage && (
                      <p className="text-[10px] text-green-600">✓ Fondo removido — los sliders actualizan solo el composite (rápido)</p>
                    )}
                    {!currentAnswer.backgroundImage && testImage && (
                      <p className="text-xs text-yellow-600">Sube una imagen de fondo (Background) primero para ver la vista previa</p>
                    )}
                    {isGeneratingPreview && (
                      <div className="flex items-center gap-2 text-xs text-gray-500">
                        <div className="w-3 h-3 border-2 border-gray-400 border-t-transparent rounded-full animate-spin" />
                        Generando vista previa...
                      </div>
                    )}
                    {previewImage && (
                      <div className="relative">
                        <img src={previewImage} className="w-full rounded-lg border shadow-sm" alt="Preview" />
                        <span className="absolute top-1 right-1 bg-black/60 text-white text-[10px] px-1.5 py-0.5 rounded">Vista Previa</span>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="style" className="space-y-4">
              <div>
                <Label>Color de Texto</Label>
                <div className="flex gap-2 items-center">
                  <input
                    type="color"
                    value={config.fontColor}
                    onChange={(e) => setConfig({ ...config, fontColor: e.target.value })}
                    className="w-10 h-10 rounded cursor-pointer"
                  />
                  <Input
                    value={config.fontColor}
                    onChange={(e) => setConfig({ ...config, fontColor: e.target.value })}
                    className="w-28"
                  />
                </div>
              </div>
              <div>
                <Label>Color de Botones</Label>
                <div className="flex gap-2 items-center">
                  <input
                    type="color"
                    value={config.buttonColor}
                    onChange={(e) => setConfig({ ...config, buttonColor: e.target.value })}
                    className="w-10 h-10 rounded cursor-pointer"
                  />
                  <Input
                    value={config.buttonColor}
                    onChange={(e) => setConfig({ ...config, buttonColor: e.target.value })}
                    className="w-28"
                  />
                </div>
              </div>
              <div>
                <Label>Color Texto Botones</Label>
                <div className="flex gap-2 items-center">
                  <input
                    type="color"
                    value={config.buttonTextColor}
                    onChange={(e) => setConfig({ ...config, buttonTextColor: e.target.value })}
                    className="w-10 h-10 rounded cursor-pointer"
                  />
                  <Input
                    value={config.buttonTextColor}
                    onChange={(e) => setConfig({ ...config, buttonTextColor: e.target.value })}
                    className="w-28"
                  />
                </div>
              </div>
              <div>
                <Label>Imagen de Fondo (Interfaz)</Label>
                <div className="flex gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => handleImageUpload("interface-bg", (data) => {
                      setConfig({ ...config, interfaceBackgroundImage: data });
                      onBackgroundImageChange?.(data);
                    })}
                  >
                    <Upload size={14} className="mr-1" /> Subir Fondo
                  </Button>
                  {config.interfaceBackgroundImage && (
                    <Button size="sm" variant="ghost" onClick={() => {
                      setConfig({ ...config, interfaceBackgroundImage: null });
                      onBackgroundImageChange?.(null);
                    }}>
                      <Trash2 size={14} />
                    </Button>
                  )}
                </div>
                {config.interfaceBackgroundImage && (
                  <img src={config.interfaceBackgroundImage} className="mt-2 h-20 rounded border object-cover" />
                )}
              </div>
            </TabsContent>

            <TabsContent value="model" className="space-y-4">
              <ModelSelector
                selectedModel={config.selectedModel}
                onModelChange={(model) => setConfig({ ...config, selectedModel: model })}
              />
            </TabsContent>
          </Tabs>

          <div className="p-4 border-t">
            <Button onClick={saveConfig} disabled={isSaving} className="w-full" style={{ backgroundColor: config.buttonColor }}>
              <Save size={16} className="mr-2" />
              {isSaving ? "Guardando..." : "Guardar Configuración"}
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
