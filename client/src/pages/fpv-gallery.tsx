import { useState, useEffect, useCallback } from "react";
import { useLocation } from "wouter";
import { Download, ArrowLeft, Video, Image, Loader2, Calendar, RefreshCw, QrCode } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import QRCode from "qrcode";

interface GalleryItem {
  id: number;
  originalImageUrl: string | null;
  processedImageUrl: string | null;
  compositeImageUrl: string | null;
  videoUrl: string | null;
  videoStatus: string | null;
  selectedAnswer: string | null;
  createdAt: string;
}

export default function FPVGallery() {
  const [, setLocation] = useLocation();
  const [items, setItems] = useState<GalleryItem[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [downloading, setDownloading] = useState<number | null>(null);
  const [downloadingAll, setDownloadingAll] = useState(false);
  const [page, setPage] = useState(0);
  const [qrCodes, setQrCodes] = useState<{ [id: number]: string }>({});
  const [showQr, setShowQr] = useState<number | null>(null);
  const limit = 20;

  const fetchGallery = async (pageNum = 0) => {
    setLoading(true);
    try {
      const res = await fetch(`/api/admin/gallery?configType=form-photo-video&limit=${limit}&offset=${pageNum * limit}`);
      const data = await res.json();
      setItems(data.photos || []);
      setTotal(data.total || 0);
    } catch (err) {
      console.error("Gallery fetch error:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchGallery(page);
  }, [page]);

  const downloadFile = async (url: string, filename: string, itemId: number) => {
    setDownloading(itemId);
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

  const downloadAllPhotos = async () => {
    setDownloadingAll(true);
    try {
      const allRes = await fetch(`/api/admin/gallery?configType=form-photo-video&limit=500&offset=0`);
      const allData = await allRes.json();
      const photos = (allData.photos || []).filter((p: GalleryItem) => p.compositeImageUrl);

      for (let i = 0; i < photos.length; i++) {
        const item = photos[i];
        await new Promise(resolve => setTimeout(resolve, 300));
        try {
          const response = await fetch(item.compositeImageUrl);
          const blob = await response.blob();
          const blobUrl = URL.createObjectURL(blob);
          const link = document.createElement("a");
          link.href = blobUrl;
          link.download = `foto-${item.id}-${item.selectedAnswer || "sin-respuesta"}.jpg`;
          document.body.appendChild(link);
          link.click();
          document.body.removeChild(link);
          setTimeout(() => URL.revokeObjectURL(blobUrl), 500);
        } catch {}
      }
    } catch (err) {
      console.error("Download all error:", err);
    } finally {
      setDownloadingAll(false);
    }
  };

  const generateQR = useCallback(async (itemId: number) => {
    if (qrCodes[itemId]) {
      setShowQr(showQr === itemId ? null : itemId);
      return;
    }
    const baseUrl = window.location.origin;
    const shareUrl = `${baseUrl}/fpv-share/${itemId}`;
    try {
      const qrDataUrl = await QRCode.toDataURL(shareUrl, { width: 200, margin: 1 });
      setQrCodes(prev => ({ ...prev, [itemId]: qrDataUrl }));
      setShowQr(itemId);
    } catch (err) {
      console.error("QR generation error:", err);
    }
  }, [qrCodes, showQr]);

  const formatDate = (dateStr: string) => {
    const d = new Date(dateStr);
    return d.toLocaleDateString("es-MX", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
  };

  const totalPages = Math.ceil(Number(total) / limit);

  return (
    <div className="min-h-screen bg-gray-50 p-4">
      <div className="max-w-6xl mx-auto">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <Button variant="ghost" size="sm" onClick={() => setLocation("/form-photo-video")}>
              <ArrowLeft size={16} className="mr-1" /> Volver
            </Button>
            <h1 className="text-2xl font-bold text-gray-800">Galería Form-Photo-Video</h1>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={() => fetchGallery(page)}>
              <RefreshCw size={14} className="mr-1" /> Actualizar
            </Button>
            <Button
              size="sm"
              onClick={downloadAllPhotos}
              disabled={downloadingAll || items.length === 0}
              className="bg-indigo-600 hover:bg-indigo-700 text-white"
            >
              {downloadingAll ? (
                <><Loader2 size={14} className="mr-1 animate-spin" /> Descargando...</>
              ) : (
                <><Download size={14} className="mr-1" /> Descargar Todas ({total})</>
              )}
            </Button>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-sm border p-3 mb-4 flex items-center gap-4 text-sm text-gray-600">
          <span className="flex items-center gap-1"><Image size={14} /> {total} fotos</span>
          <span className="flex items-center gap-1"><Video size={14} /> {items.filter(i => i.videoStatus === "completed").length} videos listos</span>
          <span className="flex items-center gap-1"><Loader2 size={14} /> {items.filter(i => i.videoStatus === "processing").length} procesando</span>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-20">
            <Loader2 className="w-8 h-8 animate-spin text-indigo-500" />
          </div>
        ) : items.length === 0 ? (
          <div className="text-center py-20 text-gray-400">
            <Image size={48} className="mx-auto mb-3 opacity-50" />
            <p className="text-lg">No hay fotos generadas aún</p>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
              {items.map((item) => (
                <Card key={item.id} className="overflow-hidden group">
                  <div className="relative aspect-[2/3] bg-gray-100">
                    {item.compositeImageUrl ? (
                      <img
                        src={item.compositeImageUrl}
                        className="w-full h-full object-cover"
                        alt={`Foto ${item.id}`}
                        loading="lazy"
                      />
                    ) : item.processedImageUrl ? (
                      <img
                        src={item.processedImageUrl}
                        className="w-full h-full object-cover"
                        alt={`Procesada ${item.id}`}
                        loading="lazy"
                      />
                    ) : (
                      <div className="flex items-center justify-center h-full text-gray-300">
                        <Image size={32} />
                      </div>
                    )}
                    {item.videoStatus === "completed" && (
                      <div className="absolute top-2 right-2 bg-green-500 text-white text-[10px] px-1.5 py-0.5 rounded-full flex items-center gap-1">
                        <Video size={10} /> Video
                      </div>
                    )}
                    {item.videoStatus === "processing" && (
                      <div className="absolute top-2 right-2 bg-yellow-500 text-white text-[10px] px-1.5 py-0.5 rounded-full flex items-center gap-1">
                        <Loader2 size={10} className="animate-spin" /> Procesando
                      </div>
                    )}
                    {item.selectedAnswer && (
                      <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/70 to-transparent p-2">
                        <span className="text-white text-xs">{item.selectedAnswer}</span>
                      </div>
                    )}
                  </div>
                  <div className="p-2 space-y-1">
                    <p className="text-[10px] text-gray-400 flex items-center gap-1">
                      <Calendar size={10} /> {formatDate(item.createdAt)}
                    </p>
                    <div className="flex gap-1">
                      {item.compositeImageUrl && (
                        <Button
                          size="sm"
                          variant="outline"
                          className="flex-1 h-7 text-xs"
                          disabled={downloading === item.id}
                          onClick={() => downloadFile(item.compositeImageUrl!, `foto-${item.id}.jpg`, item.id)}
                        >
                          {downloading === item.id ? <Loader2 size={10} className="animate-spin" /> : <><Download size={10} className="mr-1" /> Foto</>}
                        </Button>
                      )}
                      {item.videoStatus === "completed" && item.videoUrl && (
                        <Button
                          size="sm"
                          variant="outline"
                          className="flex-1 h-7 text-xs"
                          disabled={downloading === -item.id}
                          onClick={() => downloadFile(item.videoUrl!, `video-${item.id}.mp4`, -item.id)}
                        >
                          {downloading === -item.id ? <Loader2 size={10} className="animate-spin" /> : <><Download size={10} className="mr-1" /> Video</>}
                        </Button>
                      )}
                      <Button
                        size="sm"
                        variant="outline"
                        className="h-7 text-xs px-2"
                        onClick={() => generateQR(item.id)}
                        title="Ver QR para compartir"
                      >
                        <QrCode size={12} />
                      </Button>
                    </div>
                    {showQr === item.id && qrCodes[item.id] && (
                      <div className="mt-2 p-2 bg-white border rounded-lg shadow-md text-center">
                        <img src={qrCodes[item.id]} className="mx-auto w-32 h-32" alt="QR Code" />
                        <p className="text-[9px] text-gray-500 mt-1 break-all">{window.location.origin}/fpv-share/{item.id.toString()}</p>
                        <Button
                          size="sm"
                          variant="ghost"
                          className="h-5 text-[10px] mt-1"
                          onClick={() => setShowQr(null)}
                        >
                          Cerrar
                        </Button>
                      </div>
                    )}
                  </div>
                </Card>
              ))}
            </div>

            {totalPages > 1 && (
              <div className="flex justify-center gap-2 mt-6">
                <Button variant="outline" size="sm" disabled={page === 0} onClick={() => setPage(p => p - 1)}>
                  Anterior
                </Button>
                <span className="flex items-center text-sm text-gray-500 px-3">
                  Página {page + 1} de {totalPages}
                </span>
                <Button variant="outline" size="sm" disabled={page >= totalPages - 1} onClick={() => setPage(p => p + 1)}>
                  Siguiente
                </Button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
