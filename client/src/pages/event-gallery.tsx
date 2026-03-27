import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { 
  ArrowLeft, 
  Calendar, 
  Download, 
  Image as ImageIcon, 
  Loader2,
  ZoomIn,
  X
} from "lucide-react";
import { Link } from "wouter";

interface EventDate {
  event_date: string;
  photo_count: string;
}

interface Photo {
  id: number;
  originalImageUrl: string;
  processedImageUrl: string;
  prompt: string;
  model: string;
  createdAt: string;
}

export default function EventGallery() {
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [includeOriginals, setIncludeOriginals] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);
  const [previewImage, setPreviewImage] = useState<string | null>(null);
  const { toast } = useToast();

  const { data: eventDates, isLoading: loadingDates } = useQuery<EventDate[]>({
    queryKey: ["/api/event-gallery/dates"],
  });

  const { data: photos, isLoading: loadingPhotos } = useQuery<Photo[]>({
    queryKey: [`/api/event-gallery/photos/${selectedDate}`],
    enabled: !!selectedDate,
  });

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr + "T00:00:00");
    return date.toLocaleDateString("es-ES", {
      weekday: "long",
      year: "numeric",
      month: "long",
      day: "numeric",
    });
  };

  const handleDownloadZip = async () => {
    if (!selectedDate) return;
    
    setIsDownloading(true);
    try {
      const url = `/api/event-gallery/download-zip/${selectedDate}${includeOriginals ? '?originals=true' : ''}`;
      
      const response = await fetch(url);
      if (!response.ok) {
        throw new Error("Error al descargar el archivo");
      }

      const blob = await response.blob();
      const downloadUrl = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = downloadUrl;
      a.download = `evento_${selectedDate.replace(/-/g, '')}_${photos?.length || 0}fotos.zip`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(downloadUrl);

      toast({
        title: "Descarga completada",
        description: `Se descargaron ${photos?.length || 0} fotos del evento.`,
      });
    } catch (error) {
      toast({
        title: "Error",
        description: "No se pudo descargar el archivo ZIP.",
        variant: "destructive",
      });
    } finally {
      setIsDownloading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-900 to-slate-800 text-white">
      <div className="container mx-auto px-4 py-8">
        <div className="flex items-center gap-4 mb-8">
          <Link href="/main-menu">
            <Button variant="ghost" className="text-white hover:bg-white/10" data-testid="button-back">
              <ArrowLeft className="w-5 h-5 mr-2" />
              Volver
            </Button>
          </Link>
          <h1 className="text-3xl font-bold">Galería de Eventos</h1>
        </div>

        <div className="grid lg:grid-cols-3 gap-8">
          <Card className="bg-slate-800/50 border-slate-700 lg:col-span-1">
            <CardHeader>
              <CardTitle className="text-white flex items-center gap-2">
                <Calendar className="w-5 h-5" />
                Fechas de Eventos
              </CardTitle>
            </CardHeader>
            <CardContent>
              <ScrollArea className="h-[500px] pr-4">
                {loadingDates ? (
                  <div className="space-y-3">
                    {[1, 2, 3, 4, 5].map((i) => (
                      <Skeleton key={i} className="h-16 bg-slate-700" />
                    ))}
                  </div>
                ) : eventDates && eventDates.length > 0 ? (
                  <div className="space-y-2">
                    {eventDates.map((event) => (
                      <button
                        key={event.event_date}
                        onClick={() => setSelectedDate(event.event_date)}
                        className={`w-full p-4 rounded-lg text-left transition-all ${
                          selectedDate === event.event_date
                            ? "bg-blue-600 text-white"
                            : "bg-slate-700/50 hover:bg-slate-700 text-slate-200"
                        }`}
                        data-testid={`button-date-${event.event_date}`}
                      >
                        <div className="font-medium">{formatDate(event.event_date)}</div>
                        <div className="text-sm opacity-75 flex items-center gap-1 mt-1">
                          <ImageIcon className="w-4 h-4" />
                          {event.photo_count} fotos
                        </div>
                      </button>
                    ))}
                  </div>
                ) : (
                  <div className="text-center text-slate-400 py-8">
                    <ImageIcon className="w-12 h-12 mx-auto mb-4 opacity-50" />
                    <p>No hay eventos registrados</p>
                  </div>
                )}
              </ScrollArea>
            </CardContent>
          </Card>

          <Card className="bg-slate-800/50 border-slate-700 lg:col-span-2">
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle className="text-white flex items-center gap-2">
                <ImageIcon className="w-5 h-5" />
                {selectedDate ? `Fotos del ${formatDate(selectedDate)}` : "Selecciona una fecha"}
              </CardTitle>
              {selectedDate && photos && photos.length > 0 && (
                <div className="flex items-center gap-4">
                  <label className="flex items-center gap-2 text-sm text-slate-300 cursor-pointer">
                    <Checkbox
                      checked={includeOriginals}
                      onCheckedChange={(checked) => setIncludeOriginals(checked === true)}
                      className="border-slate-500"
                      data-testid="checkbox-include-originals"
                    />
                    Incluir originales
                  </label>
                  <Button
                    onClick={handleDownloadZip}
                    disabled={isDownloading}
                    className="bg-green-600 hover:bg-green-700"
                    data-testid="button-download-zip"
                  >
                    {isDownloading ? (
                      <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                    ) : (
                      <Download className="w-5 h-5 mr-2" />
                    )}
                    Descargar ZIP ({photos.length} fotos)
                  </Button>
                </div>
              )}
            </CardHeader>
            <CardContent>
              {!selectedDate ? (
                <div className="text-center text-slate-400 py-16">
                  <Calendar className="w-16 h-16 mx-auto mb-4 opacity-50" />
                  <p className="text-lg">Selecciona una fecha del evento para ver las fotos</p>
                </div>
              ) : loadingPhotos ? (
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                  {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
                    <Skeleton key={i} className="aspect-[3/4] bg-slate-700 rounded-lg" />
                  ))}
                </div>
              ) : photos && photos.length > 0 ? (
                <ScrollArea className="h-[600px]">
                  <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 pr-4">
                    {photos.map((photo) => (
                      <div
                        key={photo.id}
                        className="relative group cursor-pointer"
                        onClick={() => setPreviewImage(photo.processedImageUrl)}
                        data-testid={`photo-${photo.id}`}
                      >
                        <div className="aspect-[3/4] rounded-lg overflow-hidden bg-slate-700">
                          <img
                            src={photo.processedImageUrl}
                            alt={`Foto ${photo.id}`}
                            className="w-full h-full object-cover transition-transform group-hover:scale-105"
                          />
                        </div>
                        <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity rounded-lg flex items-center justify-center">
                          <ZoomIn className="w-8 h-8 text-white" />
                        </div>
                        <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/80 to-transparent p-2 rounded-b-lg">
                          <div className="text-xs text-white/80 truncate">
                            {new Date(photo.createdAt).toLocaleTimeString("es-ES", {
                              hour: "2-digit",
                              minute: "2-digit",
                            })}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </ScrollArea>
              ) : (
                <div className="text-center text-slate-400 py-16">
                  <ImageIcon className="w-16 h-16 mx-auto mb-4 opacity-50" />
                  <p className="text-lg">No hay fotos para esta fecha</p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      {previewImage && (
        <div
          className="fixed inset-0 bg-black/90 z-50 flex items-center justify-center p-4"
          onClick={() => setPreviewImage(null)}
        >
          <button
            className="absolute top-4 right-4 text-white hover:text-gray-300 transition-colors"
            onClick={() => setPreviewImage(null)}
            data-testid="button-close-preview"
          >
            <X className="w-8 h-8" />
          </button>
          <img
            src={previewImage}
            alt="Vista previa"
            className="max-w-full max-h-[90vh] object-contain rounded-lg"
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      )}
    </div>
  );
}
