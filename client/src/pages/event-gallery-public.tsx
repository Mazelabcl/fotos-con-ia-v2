import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { useParams } from "wouter";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { RefreshCw, Calendar, Users, Camera, Download, Share2, Check, Archive } from "lucide-react";

interface Photo {
  id: number;
  compositeImageUrl: string | null;
  processedImageUrl: string;
  participantName: string | null;
  createdAt: string;
}

interface EventGalleryData {
  event: {
    name: string;
    clientName: string;
    eventDate: string;
  };
  photos: Photo[];
  total: number;
}

export default function EventGalleryPublic() {
  const { eventCode } = useParams<{ eventCode: string }>();
  const [autoRefresh, setAutoRefresh] = useState(true);
  const [copied, setCopied] = useState(false);
  const [downloading, setDownloading] = useState(false);

  const { data, isLoading, error, refetch } = useQuery<EventGalleryData>({
    queryKey: ["/api/gallery/event", eventCode],
    queryFn: async () => {
      const res = await fetch(`/api/gallery/event/${eventCode}`);
      if (!res.ok) throw new Error("Evento no encontrado");
      return res.json();
    },
    refetchInterval: autoRefresh ? 10000 : false,
  });

  useEffect(() => {
    if (autoRefresh) {
      const interval = setInterval(() => refetch(), 10000);
      return () => clearInterval(interval);
    }
  }, [autoRefresh, refetch]);

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("es-ES", {
      weekday: "long",
      year: "numeric",
      month: "long",
      day: "numeric"
    });
  };

  const downloadImage = async (url: string, filename: string) => {
    try {
      const response = await fetch(url);
      const blob = await response.blob();
      const objectUrl = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = objectUrl;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(objectUrl);
    } catch (error) {
      console.error("Download error:", error);
    }
  };

  const copyShareLink = () => {
    const url = window.location.href;
    navigator.clipboard.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const downloadAllAsZip = async () => {
    if (!data || data.photos.length === 0) return;
    setDownloading(true);
    try {
      const response = await fetch(`/api/gallery/event/${eventCode}/download`);
      if (!response.ok) throw new Error("Error al descargar");
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `${eventCode}-fotos.zip`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    } catch (error) {
      console.error("Download all error:", error);
    } finally {
      setDownloading(false);
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 flex items-center justify-center">
        <div className="text-white text-center">
          <RefreshCw className="w-12 h-12 mx-auto mb-4 animate-spin" />
          <p>Cargando galería...</p>
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 flex items-center justify-center">
        <Card className="bg-black/40 border-red-500/30 text-white max-w-md">
          <CardContent className="p-8 text-center">
            <Camera className="w-16 h-16 mx-auto mb-4 text-gray-500" />
            <h2 className="text-xl font-bold mb-2">Evento no encontrado</h2>
            <p className="text-gray-400">El código de evento no existe o ha expirado.</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 p-4 md:p-6">
      <div className="max-w-7xl mx-auto">
        <Card className="bg-black/40 border-purple-500/30 text-white mb-6">
          <CardContent className="p-6">
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
              <div>
                <h1 className="text-2xl md:text-3xl font-bold mb-2">{data.event.name}</h1>
                <div className="flex flex-wrap items-center gap-4 text-sm text-gray-400">
                  <span className="flex items-center gap-1">
                    <Users className="w-4 h-4" />
                    {data.event.clientName}
                  </span>
                  <span className="flex items-center gap-1">
                    <Calendar className="w-4 h-4" />
                    {formatDate(data.event.eventDate)}
                  </span>
                  <span className="flex items-center gap-1">
                    <Camera className="w-4 h-4" />
                    {data.total} fotos
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={copyShareLink}
                  className={copied ? "bg-green-600/20 border-green-500" : "border-purple-500"}
                >
                  {copied ? <Check className="w-4 h-4 mr-2" /> : <Share2 className="w-4 h-4 mr-2" />}
                  {copied ? "¡Copiado!" : "Compartir"}
                </Button>
                {data.photos.length > 0 && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={downloadAllAsZip}
                    disabled={downloading}
                    className="border-blue-500 bg-blue-600/20"
                  >
                    <Archive className={`w-4 h-4 mr-2 ${downloading ? 'animate-pulse' : ''}`} />
                    {downloading ? "Descargando..." : "Descargar Todo"}
                  </Button>
                )}
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setAutoRefresh(!autoRefresh)}
                  className={autoRefresh ? "bg-green-600/20 border-green-500" : "border-gray-500"}
                >
                  <RefreshCw className={`w-4 h-4 mr-2 ${autoRefresh ? 'animate-spin' : ''}`} />
                  {autoRefresh ? "Auto ON" : "Auto OFF"}
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => refetch()}
                  className="border-purple-500"
                >
                  <RefreshCw className="w-4 h-4" />
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>

        {data.photos.length === 0 ? (
          <Card className="bg-black/40 border-purple-500/30 text-white">
            <CardContent className="py-16 text-center">
              <Camera className="w-16 h-16 mx-auto mb-4 text-gray-500" />
              <h3 className="text-xl font-semibold mb-2">Aún no hay fotos</h3>
              <p className="text-gray-400 mb-4">Las fotos aparecerán aquí en tiempo real mientras se toman en el evento</p>
              {autoRefresh && (
                <p className="text-sm text-purple-400 animate-pulse">
                  Actualizando automáticamente cada 10 segundos...
                </p>
              )}
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {data.photos.map((photo) => {
              const imageUrl = photo.compositeImageUrl || photo.processedImageUrl;
              return (
                <Card key={photo.id} className="bg-black/40 border-purple-500/30 overflow-hidden group">
                  <div className="relative aspect-[3/4]">
                    <img
                      src={imageUrl}
                      alt={photo.participantName || `Foto ${photo.id}`}
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() => downloadImage(imageUrl, `foto-${photo.id}.jpg`)}
                      >
                        <Download className="w-4 h-4 mr-1" />
                        Descargar
                      </Button>
                    </div>
                    {photo.participantName && (
                      <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/80 to-transparent p-3">
                        <p className="text-white text-sm font-medium truncate">{photo.participantName}</p>
                      </div>
                    )}
                  </div>
                </Card>
              );
            })}
          </div>
        )}

        <div className="mt-8 text-center text-gray-500 text-sm">
          <p>Esta galería se actualiza en tiempo real</p>
          <p className="mt-1">Código del evento: {eventCode}</p>
        </div>
      </div>
    </div>
  );
}
