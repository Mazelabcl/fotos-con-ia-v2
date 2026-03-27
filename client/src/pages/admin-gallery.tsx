import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Download, Calendar, Settings, ArrowLeft, Image, User, Package, RefreshCw, ExternalLink, Copy, Check } from "lucide-react";
import { useLocation } from "wouter";

interface Photo {
  id: number;
  originalImageUrl: string;
  processedImageUrl: string;
  compositeImageUrl: string | null;
  participantName: string | null;
  selectedItems: any;
  configId: number | null;
  configType: string | null;
  createdAt: string;
}

interface GalleryResponse {
  photos: Photo[];
  total: number;
}

interface EventConfig {
  id: number;
  name: string;
  clientId: string;
  eventCode: string | null;
}

export default function AdminGallery() {
  const [, setLocation] = useLocation();
  const [selectedDate, setSelectedDate] = useState<string>("");
  const [selectedConfig, setSelectedConfig] = useState<string>("");
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  const { data: configs = [] } = useQuery<EventConfig[]>({
    queryKey: ["/api/event-configurations"],
  });

  const { data: galleryData, isLoading, refetch } = useQuery<GalleryResponse>({
    queryKey: ["/api/admin/gallery", selectedDate, selectedConfig],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (selectedDate) params.set("date", selectedDate);
      if (selectedConfig) params.set("configId", selectedConfig);
      params.set("limit", "100");
      
      const res = await fetch(`/api/admin/gallery?${params}`);
      return res.json();
    },
  });

  const photos = galleryData?.photos || [];
  const total = galleryData?.total || 0;

  const copyToClipboard = (code: string) => {
    const url = `${window.location.origin}/gallery/${code}`;
    navigator.clipboard.writeText(url);
    setCopiedCode(code);
    setTimeout(() => setCopiedCode(null), 2000);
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

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 p-6">
      <div className="max-w-7xl mx-auto">
        <Button
          variant="ghost"
          className="mb-6 text-white hover:bg-white/10"
          onClick={() => setLocation("/")}
        >
          <ArrowLeft className="w-4 h-4 mr-2" />
          Volver al menú
        </Button>

        <Card className="bg-black/40 border-purple-500/30 text-white mb-6">
          <CardHeader>
            <CardTitle className="flex items-center gap-3 text-2xl">
              <Image className="w-8 h-8 text-purple-400" />
              Galería de Administrador
            </CardTitle>
            <p className="text-gray-400 mt-2">
              Ver y descargar todas las fotos de eventos
            </p>
          </CardHeader>

          <CardContent className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="space-y-2">
                <label className="flex items-center gap-2 text-sm font-medium">
                  <Calendar className="w-4 h-4" />
                  Filtrar por fecha
                </label>
                <Input
                  type="date"
                  value={selectedDate}
                  onChange={(e) => setSelectedDate(e.target.value)}
                  className="bg-white/10 border-purple-500/30 text-white"
                />
              </div>

              <div className="space-y-2">
                <label className="flex items-center gap-2 text-sm font-medium">
                  <Settings className="w-4 h-4" />
                  Filtrar por configuración
                </label>
                <Select value={selectedConfig} onValueChange={setSelectedConfig}>
                  <SelectTrigger className="bg-white/10 border-purple-500/30">
                    <SelectValue placeholder="Todas las configuraciones" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="">Todas</SelectItem>
                    {configs.map((config) => (
                      <SelectItem key={config.id} value={config.id.toString()}>
                        {config.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="flex items-end">
                <Button
                  onClick={() => refetch()}
                  className="w-full bg-purple-600 hover:bg-purple-500"
                >
                  <RefreshCw className="w-4 h-4 mr-2" />
                  Actualizar
                </Button>
              </div>
            </div>

            <div className="bg-purple-500/20 rounded-lg p-4">
              <p className="text-center text-lg">
                Mostrando <span className="font-bold text-purple-300">{photos.length}</span> de{" "}
                <span className="font-bold text-purple-300">{total}</span> fotos
              </p>
            </div>

            {configs.filter(c => c.eventCode).length > 0 && (
              <div className="bg-blue-500/20 rounded-lg p-4">
                <h3 className="font-semibold mb-3 flex items-center gap-2">
                  <ExternalLink className="w-4 h-4" />
                  Enlaces públicos para clientes
                </h3>
                <div className="space-y-2">
                  {configs.filter(c => c.eventCode).map(config => (
                    <div key={config.id} className="flex items-center justify-between bg-white/5 rounded p-2">
                      <span>{config.name}</span>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => copyToClipboard(config.eventCode!)}
                        className="text-xs"
                      >
                        {copiedCode === config.eventCode ? (
                          <><Check className="w-3 h-3 mr-1" /> Copiado</>
                        ) : (
                          <><Copy className="w-3 h-3 mr-1" /> Copiar enlace</>
                        )}
                      </Button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {isLoading ? (
          <div className="text-center text-white py-12">
            <RefreshCw className="w-8 h-8 animate-spin mx-auto mb-4" />
            Cargando fotos...
          </div>
        ) : photos.length === 0 ? (
          <div className="text-center text-gray-400 py-12">
            <Image className="w-16 h-16 mx-auto mb-4 opacity-50" />
            No hay fotos para mostrar
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {photos.map((photo) => (
              <Card key={photo.id} className="bg-black/40 border-purple-500/30 overflow-hidden">
                <div className="relative aspect-[3/4]">
                  <img
                    src={photo.compositeImageUrl || photo.processedImageUrl}
                    alt={`Foto ${photo.id}`}
                    className="w-full h-full object-cover"
                  />
                  {photo.compositeImageUrl && (
                    <div className="absolute top-2 right-2 bg-green-500 text-white text-xs px-2 py-1 rounded">
                      <Package className="w-3 h-3 inline mr-1" />
                      Con caja
                    </div>
                  )}
                </div>
                <CardContent className="p-3 text-white">
                  {photo.participantName && (
                    <p className="flex items-center gap-1 text-sm mb-2">
                      <User className="w-3 h-3" />
                      {photo.participantName}
                    </p>
                  )}
                  <p className="text-xs text-gray-400 mb-2">
                    {new Date(photo.createdAt).toLocaleString("es-ES")}
                  </p>
                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      className="flex-1 text-xs"
                      onClick={() => downloadImage(
                        photo.processedImageUrl,
                        `foto_${photo.id}_ai.jpg`
                      )}
                    >
                      <Download className="w-3 h-3 mr-1" />
                      AI
                    </Button>
                    {photo.compositeImageUrl && (
                      <Button
                        size="sm"
                        className="flex-1 text-xs bg-purple-600 hover:bg-purple-500"
                        onClick={() => downloadImage(
                          photo.compositeImageUrl!,
                          `foto_${photo.id}_composite.jpg`
                        )}
                      >
                        <Download className="w-3 h-3 mr-1" />
                        Caja
                      </Button>
                    )}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
