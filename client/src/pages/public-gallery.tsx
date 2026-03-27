import { useQuery } from "@tanstack/react-query";
import { useParams } from "wouter";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Download, Image, User, RefreshCw, Camera } from "lucide-react";

interface Photo {
  id: number;
  processedImageUrl: string;
  compositeImageUrl: string | null;
  participantName: string | null;
  createdAt: string;
}

interface GalleryResponse {
  eventName: string;
  photos: Photo[];
}

export default function PublicGallery() {
  const params = useParams<{ eventCode: string }>();
  const eventCode = params.eventCode;

  const { data, isLoading, error, refetch } = useQuery<GalleryResponse>({
    queryKey: ["/api/gallery", eventCode],
    queryFn: async () => {
      const res = await fetch(`/api/gallery/${eventCode}`);
      if (!res.ok) throw new Error("Evento no encontrado");
      return res.json();
    },
    refetchInterval: 10000,
  });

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

  if (error) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 flex items-center justify-center p-6">
        <Card className="bg-black/40 border-red-500/30 text-white p-8 text-center">
          <Camera className="w-16 h-16 mx-auto mb-4 text-red-400" />
          <h1 className="text-2xl font-bold mb-2">Evento no encontrado</h1>
          <p className="text-gray-400">
            El código del evento no es válido o ha expirado.
          </p>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 p-4 md:p-6">
      <div className="max-w-7xl mx-auto">
        <div className="text-center mb-8">
          <h1 className="text-3xl md:text-4xl font-bold text-white mb-2">
            {data?.eventName || "Cargando..."}
          </h1>
          <p className="text-gray-400">
            Galería de fotos del evento
          </p>
          <Button
            variant="outline"
            size="sm"
            onClick={() => refetch()}
            className="mt-4"
          >
            <RefreshCw className="w-4 h-4 mr-2" />
            Actualizar
          </Button>
        </div>

        {isLoading ? (
          <div className="text-center text-white py-12">
            <RefreshCw className="w-8 h-8 animate-spin mx-auto mb-4" />
            Cargando fotos...
          </div>
        ) : !data?.photos?.length ? (
          <div className="text-center text-gray-400 py-12">
            <Image className="w-16 h-16 mx-auto mb-4 opacity-50" />
            <p className="text-xl">Aún no hay fotos</p>
            <p className="text-sm mt-2">Las fotos aparecerán aquí en tiempo real</p>
          </div>
        ) : (
          <>
            <div className="bg-purple-500/20 rounded-lg p-4 mb-6 text-center">
              <p className="text-white text-lg">
                <span className="font-bold text-purple-300">{data.photos.length}</span> fotos del evento
              </p>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 md:gap-4">
              {data.photos.map((photo) => (
                <Card key={photo.id} className="bg-black/40 border-purple-500/30 overflow-hidden">
                  <div className="relative aspect-[3/4]">
                    <img
                      src={photo.compositeImageUrl || photo.processedImageUrl}
                      alt={photo.participantName || `Foto ${photo.id}`}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <CardContent className="p-3 text-white">
                    {photo.participantName && (
                      <p className="flex items-center gap-1 text-sm mb-2 truncate">
                        <User className="w-3 h-3 flex-shrink-0" />
                        {photo.participantName}
                      </p>
                    )}
                    <Button
                      size="sm"
                      className="w-full bg-purple-600 hover:bg-purple-500 text-xs"
                      onClick={() => downloadImage(
                        photo.compositeImageUrl || photo.processedImageUrl,
                        `${photo.participantName || `foto_${photo.id}`}.jpg`
                      )}
                    >
                      <Download className="w-3 h-3 mr-1" />
                      Descargar
                    </Button>
                  </CardContent>
                </Card>
              ))}
            </div>
          </>
        )}

        <div className="text-center mt-8 text-gray-500 text-sm">
          Las fotos se actualizan automáticamente cada 10 segundos
        </div>
      </div>
    </div>
  );
}
