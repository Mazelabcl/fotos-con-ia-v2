import { useState, useEffect, useCallback } from "react";
import { Link } from "wouter";
import { ArrowLeft, Camera, Video, CheckCircle, RotateCcw, QrCode, Loader2, Images } from "lucide-react";
import { Button } from "@/components/ui/button";
import CameraSection from "@/components/camera-section";
import FPVConfigPanel from "@/components/fpv-config-panel";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import QRCode from "qrcode";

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
}

type Step = "start" | "question" | "camera" | "processing" | "approve" | "composite" | "video-started";

export default function FormPhotoVideo() {
  const { toast } = useToast();
  const [step, setStep] = useState<Step>("start");
  const [config, setConfig] = useState<FPVConfig | null>(null);
  const [selectedAnswer, setSelectedAnswer] = useState<number>(-1);
  const [capturedImage, setCapturedImage] = useState<string | null>(null);
  const [processedImage, setProcessedImage] = useState<string | null>(null);
  const [compositeImage, setCompositeImage] = useState<string | null>(null);
  const [transformationId, setTransformationId] = useState<number | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isCompositing, setIsCompositing] = useState(false);
  const [isCreatingVideo, setIsCreatingVideo] = useState(false);
  const [qrCodeUrl, setQrCodeUrl] = useState<string | null>(null);
  const [backgroundImage, setBackgroundImage] = useState<string | null>(null);

  const currentAnswerConfig = config?.answerConfigs?.[selectedAnswer];

  const handleConfigLoaded = useCallback((loaded: any) => {
    setConfig(loaded);
    if (loaded.interfaceBackgroundImage) {
      setBackgroundImage(loaded.interfaceBackgroundImage);
    }
  }, []);

  const resetFlow = () => {
    setStep("start");
    setSelectedAnswer(-1);
    setCapturedImage(null);
    setProcessedImage(null);
    setCompositeImage(null);
    setTransformationId(null);
    setQrCodeUrl(null);
    setIsProcessing(false);
    setIsCompositing(false);
    setIsCreatingVideo(false);
  };

  const handleAnswerSelect = (index: number) => {
    setSelectedAnswer(index);
    setStep("camera");
  };

  const handleImageCaptured = (image: string) => {
    setCapturedImage(image);
  };

  const processImage = async () => {
    if (!capturedImage || !config || !currentAnswerConfig) return;
    setStep("processing");
    setIsProcessing(true);

    try {
      const res = await apiRequest("POST", "/api/process", {
        input_image: capturedImage,
        prompt: currentAnswerConfig.imagePrompt,
        model: config.selectedModel,
        aspect_ratio: config.aspectRatio,
        safety_tolerance: config.safetyTolerance,
        output_format: "jpg"
      });
      const data = await res.json();
      if (data.processedImageUrl) {
        let imgUrl = data.processedImageUrl;
        if (imgUrl.startsWith("http")) {
          const proxyRes = await fetch(imgUrl);
          const blob = await proxyRes.blob();
          imgUrl = await new Promise<string>((resolve) => {
            const reader = new FileReader();
            reader.onload = () => resolve(reader.result as string);
            reader.readAsDataURL(blob);
          });
        }
        setProcessedImage(imgUrl);
        setStep("approve");
      } else {
        throw new Error(data.message || "Processing failed");
      }
    } catch (err: any) {
      console.error("Process error:", err);
      toast({ title: "Error", description: err.message || "Error al procesar la imagen", variant: "destructive" });
      setStep("camera");
    } finally {
      setIsProcessing(false);
    }
  };

  useEffect(() => {
    if (capturedImage && step === "camera" && config && currentAnswerConfig?.imagePrompt) {
      processImage();
    }
  }, [capturedImage]);

  const handleApprove = async () => {
    if (!processedImage || !currentAnswerConfig) return;

    if (!currentAnswerConfig.backgroundImage) {
      toast({ title: "Sin fondo", description: "No hay imagen de fondo configurada para esta respuesta. Configure una en el panel.", variant: "destructive" });
      return;
    }

    setIsCompositing(true);
    try {
      const compositeRes = await apiRequest("POST", "/api/fpv-composite", {
        processedImage,
        backgroundImage: currentAnswerConfig.backgroundImage,
        positionX: currentAnswerConfig.positionX,
        positionY: currentAnswerConfig.positionY,
        imageSize: currentAnswerConfig.imageSize,
      });
      const compositeData = await compositeRes.json();
      setCompositeImage(compositeData.compositeImageUrl);

      const saveRes = await apiRequest("POST", "/api/save-transformation", {
        originalImageUrl: capturedImage || "",
        processedImageUrl: processedImage || "",
        compositeImageUrl: compositeData.compositeImageUrl || "",
        prompt: currentAnswerConfig.imagePrompt,
        model: config!.selectedModel,
        aspectRatio: config!.aspectRatio,
        safetyTolerance: String(config!.safetyTolerance),
        configType: "form-photo-video",
        configId: config!.id || null,
        selectedAnswer: selectedAnswer,
      });

      let savedData;
      try {
        savedData = await saveRes.json();
      } catch {
        savedData = {};
      }
      const tId = savedData?.id || savedData?.transformationId;
      if (tId) setTransformationId(tId);

      const shareUrl = tId
        ? `${window.location.origin}/fpv-share/${tId}`
        : window.location.origin;
      const qr = await QRCode.toDataURL(shareUrl, { width: 200, margin: 1 });
      setQrCodeUrl(qr);
      setStep("composite");
    } catch (err: any) {
      console.error("Composite error:", err);
      toast({ title: "Error", description: "Error al crear el composite", variant: "destructive" });
    } finally {
      setIsCompositing(false);
    }
  };

  const handleRetake = () => {
    setCapturedImage(null);
    setProcessedImage(null);
    setStep("camera");
  };

  const handleCreateVideo = async () => {
    if (!transformationId || !compositeImage || !currentAnswerConfig) return;

    if (!currentAnswerConfig.startFrameImage) {
      toast({ title: "Sin frame inicial", description: "No hay imagen de inicio de video configurada para esta respuesta.", variant: "destructive" });
      return;
    }
    if (!currentAnswerConfig.videoPrompt) {
      toast({ title: "Sin prompt", description: "No hay prompt de video configurado para esta respuesta.", variant: "destructive" });
      return;
    }

    setIsCreatingVideo(true);
    try {
      const res = await apiRequest("POST", "/api/fpv-create-video", {
        transformationId,
        startFrameImage: currentAnswerConfig.startFrameImage,
        compositeImage,
        videoPrompt: currentAnswerConfig.videoPrompt,
      });
      const data = await res.json();
      if (data.predictionId) {
        setStep("video-started");
        toast({ title: "Video en proceso", description: "El video se está generando. El usuario lo verá al escanear el QR." });
      }
    } catch (err: any) {
      console.error("Video error:", err);
      toast({ title: "Error", description: err.message || "Error al crear el video", variant: "destructive" });
    } finally {
      setIsCreatingVideo(false);
    }
  };

  const btnStyle = {
    backgroundColor: config?.buttonColor || "#6366f1",
    color: config?.buttonTextColor || "#ffffff",
  };
  const textColor = config?.fontColor || "#ffffff";

  return (
    <div
      className="min-h-screen flex flex-col"
      style={{
        backgroundImage: backgroundImage ? `url(${backgroundImage})` : undefined,
        backgroundSize: "cover",
        backgroundPosition: "center",
        backgroundColor: !backgroundImage ? "#1a1a2e" : undefined,
      }}
    >
      <FPVConfigPanel
        onConfigLoaded={handleConfigLoaded}
        onBackgroundImageChange={setBackgroundImage}
      />

      <div className="fixed top-4 right-4 z-40 flex gap-2">
        <Link href="/fpv-gallery">
          <Button variant="ghost" size="sm" className="bg-white/20 backdrop-blur text-white hover:bg-white/30">
            <Images size={16} className="mr-1" /> Galería
          </Button>
        </Link>
        <Link href="/">
          <Button variant="ghost" size="sm" className="bg-white/20 backdrop-blur text-white hover:bg-white/30">
            <ArrowLeft size={16} className="mr-1" /> Menú
          </Button>
        </Link>
      </div>

      <div className="flex-1 flex items-center justify-center p-4">
        {step === "start" && (
          <div className="text-center">
            <Button
              onClick={() => {
                if (!config) {
                  toast({ title: "Sin configuración", description: "Guarda una configuración primero", variant: "destructive" });
                  return;
                }
                setStep("question");
              }}
              className="text-3xl px-16 py-10 rounded-2xl shadow-2xl hover:scale-105 transition-transform"
              style={btnStyle}
            >
              INICIAR
            </Button>
          </div>
        )}

        {step === "question" && config && (
          <div className="w-full max-w-2xl mx-auto text-center space-y-6">
            <h2 className="text-3xl md:text-4xl font-bold" style={{ color: textColor }}>
              {config.question}
            </h2>
            <div className="grid grid-cols-2 gap-4">
              {config.answerConfigs.map((ac, i) => (
                <button
                  key={i}
                  onClick={() => handleAnswerSelect(i)}
                  className="relative rounded-2xl overflow-hidden shadow-lg hover:scale-[1.03] transition-transform active:scale-95 focus:outline-none focus:ring-4 focus:ring-white/50 aspect-video"
                >
                  {ac.answerImage ? (
                    <img
                      src={ac.answerImage}
                      alt={ac.answer}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div
                      className="w-full h-full flex items-center justify-center text-xl font-bold"
                      style={btnStyle}
                    >
                      {ac.answer}
                    </div>
                  )}
                </button>
              ))}
            </div>
            <Button variant="ghost" onClick={resetFlow} style={{ color: textColor }}>
              <ArrowLeft size={16} className="mr-2" /> Volver
            </Button>
          </div>
        )}

        {step === "camera" && (
          <div className="w-full max-w-2xl mx-auto">
            <CameraSection
              onImageCaptured={handleImageCaptured}
              capturedImage={capturedImage}
            />
            {capturedImage && !isProcessing && (
              <div className="flex justify-center gap-4 mt-4">
                <Button onClick={processImage} style={btnStyle} className="text-lg px-8 py-4">
                  <Camera size={20} className="mr-2" /> Procesar Foto
                </Button>
                <Button variant="outline" onClick={() => setCapturedImage(null)} className="text-lg px-8 py-4">
                  <RotateCcw size={20} className="mr-2" /> Tomar Otra
                </Button>
              </div>
            )}
          </div>
        )}

        {step === "processing" && (
          <div className="text-center space-y-6">
            <Loader2 className="w-16 h-16 animate-spin mx-auto" style={{ color: textColor }} />
            <p className="text-2xl font-medium" style={{ color: textColor }}>
              Procesando tu imagen...
            </p>
            <p className="text-lg opacity-70" style={{ color: textColor }}>
              Esto puede tomar unos segundos
            </p>
          </div>
        )}

        {step === "approve" && processedImage && (
          <div className="w-full max-w-3xl mx-auto text-center space-y-6">
            <h3 className="text-2xl font-bold" style={{ color: textColor }}>
              ¿Te gusta el resultado?
            </h3>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-sm mb-2" style={{ color: textColor }}>Original</p>
                <img src={capturedImage!} className="w-full rounded-xl shadow-lg" />
              </div>
              <div>
                <p className="text-sm mb-2" style={{ color: textColor }}>Transformada</p>
                <img src={processedImage} className="w-full rounded-xl shadow-lg" />
              </div>
            </div>
            <div className="flex justify-center gap-4">
              <Button
                onClick={handleApprove}
                disabled={isCompositing}
                className="text-xl px-10 py-6 rounded-xl"
                style={btnStyle}
              >
                {isCompositing ? (
                  <><Loader2 className="mr-2 animate-spin" size={20} /> Creando...</>
                ) : (
                  <><CheckCircle size={20} className="mr-2" /> Aprobar</>
                )}
              </Button>
              <Button
                onClick={handleRetake}
                variant="outline"
                className="text-xl px-10 py-6 rounded-xl bg-white/20 hover:bg-white/30"
                style={{ color: textColor }}
              >
                <RotateCcw size={20} className="mr-2" /> Retomar
              </Button>
            </div>
          </div>
        )}

        {(step === "composite" || step === "video-started") && compositeImage && (
          <div className="w-full max-w-xl mx-auto text-center space-y-6">
            <img src={compositeImage} className="w-full max-h-[60vh] object-contain rounded-xl shadow-2xl mx-auto" />

            <div className="flex items-center justify-center gap-8">
              {qrCodeUrl && (
                <div className="bg-white p-3 rounded-xl shadow-lg">
                  <img src={qrCodeUrl} className="w-32 h-32" />
                  <p className="text-xs text-gray-500 mt-1 text-center">Escanea para ver</p>
                </div>
              )}

              <div className="space-y-3">
                {step === "composite" && (
                  <Button
                    onClick={handleCreateVideo}
                    disabled={isCreatingVideo}
                    className="text-lg px-8 py-5 rounded-xl"
                    style={btnStyle}
                  >
                    {isCreatingVideo ? (
                      <><Loader2 className="mr-2 animate-spin" size={18} /> Iniciando video...</>
                    ) : (
                      <><Video size={18} className="mr-2" /> Crear Video</>
                    )}
                  </Button>
                )}
                {step === "video-started" && (
                  <div className="bg-green-500/20 border border-green-500/50 rounded-xl px-6 py-4 text-center">
                    <CheckCircle size={24} className="mx-auto mb-2" style={{ color: "#22c55e" }} />
                    <p className="font-medium" style={{ color: textColor }}>Video en proceso</p>
                    <p className="text-sm opacity-70" style={{ color: textColor }}>
                      El usuario verá el video al escanear el QR
                    </p>
                  </div>
                )}
                <Button
                  onClick={resetFlow}
                  variant="outline"
                  className="w-full text-lg py-4 rounded-xl bg-white/20 hover:bg-white/30"
                  style={{ color: textColor }}
                >
                  Siguiente Persona
                </Button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
