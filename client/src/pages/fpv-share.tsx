import { useState, useEffect } from "react";
import { useParams } from "wouter";
import { Loader2, Download, Share2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";

interface ShareData {
  id: number;
  compositeImageUrl: string | null;
  videoUrl: string | null;
  videoStatus: string;
  createdAt: string;
}

export default function FPVShare() {
  const params = useParams<{ transformationId: string }>();
  const [data, setData] = useState<ShareData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [pollCount, setPollCount] = useState(0);
  const [downloading, setDownloading] = useState<string | null>(null);

  const fetchData = async () => {
    try {
      const res = await fetch(`/api/fpv-share/${params.transformationId}`);
      if (!res.ok) throw new Error("Not found");
      const d = await res.json();
      setData(d);
      setError(null);
      return d;
    } catch (err) {
      setError("No se encontró el contenido");
      return null;
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [params.transformationId]);

  useEffect(() => {
    if (!data || data.videoStatus === "completed" || data.videoStatus === "failed") return;

    const interval = setInterval(async () => {
      if (pollCount > 180) {
        clearInterval(interval);
        return;
      }
      try {
        const res = await fetch(`/api/fpv-video-status/${params.transformationId}`);
        if (res.ok) {
          const status = await res.json();
          setData((prev) => prev ? { ...prev, videoUrl: status.videoUrl, videoStatus: status.videoStatus } : prev);
          setPollCount((c) => c + 1);
          if (status.videoStatus === "completed" || status.videoStatus === "failed") {
            clearInterval(interval);
          }
        }
      } catch {
        setPollCount((c) => c + 1);
      }
    }, 5000);

    return () => clearInterval(interval);
  }, [data?.videoStatus, params.transformationId]);

  const downloadFile = async (url: string, filename: string, type: string) => {
    setDownloading(type);
    try {
      const response = await fetch(url);
      const blob = await response.blob();
      const blobUrl = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = blobUrl;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      setTimeout(() => URL.revokeObjectURL(blobUrl), 1000);
    } catch {
      window.open(url, "_blank");
    } finally {
      setDownloading(null);
    }
  };

  const shareContent = async () => {
    const shareUrl = window.location.href;
    if (navigator.share) {
      try {
        const shareData: ShareData2 = {
          title: "Mi Experiencia",
          text: "¡Mira mi foto y video!",
          url: shareUrl,
        };
        if (data?.videoUrl) {
          try {
            const videoRes = await fetch(data.videoUrl);
            const videoBlob = await videoRes.blob();
            const videoFile = new File([videoBlob], `video-${data.id}.mp4`, { type: "video/mp4" });
            if (navigator.canShare && navigator.canShare({ files: [videoFile] })) {
              (shareData as any).files = [videoFile];
            }
          } catch {}
        }
        await navigator.share(shareData as any);
      } catch {}
    } else {
      try {
        await navigator.clipboard.writeText(shareUrl);
        alert("Link copiado al portapapeles");
      } catch {
        prompt("Copia este link:", shareUrl);
      }
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 to-indigo-900 flex items-center justify-center">
        <Loader2 className="w-12 h-12 animate-spin text-white" />
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 to-indigo-900 flex items-center justify-center text-white text-center p-4">
        <div>
          <p className="text-2xl font-bold mb-2">Contenido no encontrado</p>
          <p className="text-gray-300">Este enlace no es válido o ha expirado.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 to-indigo-900 flex flex-col items-center p-4 py-8">
      <h1 className="text-white text-2xl font-bold mb-6">Tu Experiencia</h1>

      {data.compositeImageUrl && (
        <div className="w-full max-w-md mb-6">
          <img
            src={data.compositeImageUrl}
            className="w-full rounded-2xl shadow-2xl"
            alt="Tu foto"
          />
          <Button
            onClick={() => downloadFile(data.compositeImageUrl!, `foto-${data.id}.jpg`, "image")}
            disabled={downloading === "image"}
            className="w-full mt-3 bg-white/20 hover:bg-white/30 text-white"
          >
            {downloading === "image" ? (
              <><Loader2 size={16} className="mr-2 animate-spin" /> Descargando...</>
            ) : (
              <><Download size={16} className="mr-2" /> Guardar Foto</>
            )}
          </Button>
        </div>
      )}

      {data.videoStatus === "processing" && (
        <div className="w-full max-w-md bg-white/10 backdrop-blur rounded-2xl p-6 text-center text-white">
          <Loader2 className="w-10 h-10 animate-spin mx-auto mb-4 text-indigo-400" />
          <p className="text-lg font-medium mb-2">Tu video está siendo procesado</p>
          <p className="text-sm text-gray-300 mb-4">Espera unos minutos, la página se actualizará automáticamente</p>
          <Progress value={Math.min(pollCount * 4, 90)} className="h-2" />
          <p className="text-xs text-gray-400 mt-2">Procesando... (~2-5 min)</p>
        </div>
      )}

      {data.videoStatus === "completed" && data.videoUrl && (
        <div className="w-full max-w-md">
          <video
            src={data.videoUrl}
            controls
            autoPlay
            loop
            playsInline
            className="w-full rounded-2xl shadow-2xl"
          />
          <div className="flex gap-2 mt-3">
            <Button
              onClick={() => downloadFile(data.videoUrl!, `video-${data.id}.mp4`, "video")}
              disabled={downloading === "video"}
              className="flex-1 bg-indigo-600 hover:bg-indigo-700 text-white"
            >
              {downloading === "video" ? (
                <><Loader2 size={16} className="mr-2 animate-spin" /> Descargando...</>
              ) : (
                <><Download size={16} className="mr-2" /> Guardar Video</>
              )}
            </Button>
            <Button
              onClick={shareContent}
              className="bg-green-600 hover:bg-green-700 text-white px-4"
            >
              <Share2 size={16} />
            </Button>
          </div>
        </div>
      )}

      {data.videoStatus === "failed" && (
        <div className="w-full max-w-md bg-red-500/20 border border-red-500/50 rounded-2xl p-6 text-center text-white">
          <p className="text-lg font-medium">Error al generar el video</p>
          <p className="text-sm text-gray-300 mt-2">Lo sentimos, ocurrió un error. Por favor intenta de nuevo.</p>
        </div>
      )}

      {data.videoStatus === "none" && (
        <div className="w-full max-w-md bg-white/10 rounded-2xl p-6 text-center text-white">
          <Loader2 size={32} className="mx-auto mb-3 text-gray-400 animate-spin" />
          <p className="text-gray-300">Esperando generación de video...</p>
          <p className="text-xs text-gray-500 mt-2">Esta página se actualizará automáticamente</p>
        </div>
      )}

      {data.videoStatus === "completed" && (
        <div className="mt-6 w-full max-w-md">
          <Button
            onClick={shareContent}
            className="w-full bg-gradient-to-r from-pink-500 to-violet-500 hover:from-pink-600 hover:to-violet-600 text-white text-lg py-6"
          >
            <Share2 size={20} className="mr-2" /> Compartir en Redes Sociales
          </Button>
        </div>
      )}
    </div>
  );
}

type ShareData2 = { title: string; text: string; url: string };
