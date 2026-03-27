import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Download, Calendar, Settings, Loader2, ArrowLeft, Package } from "lucide-react";
import { useLocation } from "wouter";

interface DateCount {
  date: string;
  count: number;
}

interface EventConfig {
  id: number;
  name: string;
  clientId: string;
  isActive: boolean;
  updatedAt?: string;
}

export default function OperatorDownloads() {
  const [, setLocation] = useLocation();
  const [selectedDate, setSelectedDate] = useState<string>("");
  const [selectedConfig, setSelectedConfig] = useState<string>("");
  const [isDownloading, setIsDownloading] = useState(false);
  const [configs, setConfigs] = useState<EventConfig[]>([]);
  const [loadingConfigs, setLoadingConfigs] = useState(false);

  const { data: dates = [], isLoading: loadingDates } = useQuery<DateCount[]>({
    queryKey: ["/api/operator-downloads/dates"],
  });

  // Load configs when date changes
  useEffect(() => {
    if (!selectedDate) {
      setConfigs([]);
      return;
    }
    
    setLoadingConfigs(true);
    setSelectedConfig("");
    
    fetch(`/api/operator-downloads/configs-for-date/${selectedDate}`)
      .then(res => res.json())
      .then(data => {
        setConfigs(Array.isArray(data) ? data : []);
        setLoadingConfigs(false);
      })
      .catch(() => {
        setConfigs([]);
        setLoadingConfigs(false);
      });
  }, [selectedDate]);

  const handleDownload = async () => {
    if (!selectedDate || !selectedConfig) return;
    
    setIsDownloading(true);
    
    try {
      const response = await fetch(`/api/operator-downloads/${selectedDate}/${selectedConfig}`);
      
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        alert(errorData.message || "Error al descargar las fotos");
        setIsDownloading(false);
        return;
      }
      
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `evento_${selectedDate.replace(/-/g, "")}_completo.zip`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    } catch (error) {
      alert("Error de conexión al descargar");
    } finally {
      setIsDownloading(false);
    }
  };

  const selectedDateInfo = dates.find(d => d.date === selectedDate);

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 p-6">
      <div className="max-w-2xl mx-auto">
        <Button
          variant="ghost"
          className="mb-6 text-white hover:bg-white/10"
          onClick={() => setLocation("/")}
          data-testid="button-back"
        >
          <ArrowLeft className="w-4 h-4 mr-2" />
          Volver al menú
        </Button>

        <Card className="bg-black/40 border-purple-500/30 text-white">
          <CardHeader>
            <CardTitle className="flex items-center gap-3 text-2xl">
              <Package className="w-8 h-8 text-purple-400" />
              Descargas del Operador
            </CardTitle>
            <p className="text-gray-400 mt-2">
              Descarga todas las fotos del evento con la caja incluida
            </p>
          </CardHeader>

          <CardContent className="space-y-6">
            <div className="space-y-2">
              <label className="flex items-center gap-2 text-sm font-medium">
                <Calendar className="w-4 h-4" />
                Fecha del evento
              </label>
              <Select value={selectedDate} onValueChange={setSelectedDate}>
                <SelectTrigger 
                  className="bg-white/10 border-purple-500/30"
                  data-testid="select-date"
                >
                  <SelectValue placeholder={loadingDates ? "Cargando..." : "Selecciona una fecha"} />
                </SelectTrigger>
                <SelectContent>
                  {dates.map((item) => (
                    <SelectItem key={item.date} value={item.date}>
                      {new Date(item.date).toLocaleDateString("es-ES", {
                        weekday: "long",
                        year: "numeric",
                        month: "long",
                        day: "numeric"
                      })} ({item.count} fotos)
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <label className="flex items-center gap-2 text-sm font-medium">
                <Settings className="w-4 h-4" />
                Configuración del evento (para la caja)
              </label>
              <Select 
                value={selectedConfig} 
                onValueChange={setSelectedConfig}
                disabled={!selectedDate}
              >
                <SelectTrigger 
                  className="bg-white/10 border-purple-500/30"
                  data-testid="select-config"
                >
                  <SelectValue placeholder={
                    !selectedDate 
                      ? "Primero selecciona una fecha" 
                      : loadingConfigs 
                        ? "Cargando..." 
                        : configs.length === 0 
                          ? "No hay configuraciones para esta fecha"
                          : "Selecciona una configuración"
                  } />
                </SelectTrigger>
                <SelectContent>
                  {configs.map((config) => (
                    <SelectItem key={config.id} value={config.id.toString()}>
                      {config.name} {config.isActive && "(Activa)"} 
                      {config.clientId && <span className="text-gray-400 ml-2">• {config.clientId}</span>}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {selectedDate && configs.length > 0 && (
                <p className="text-xs text-gray-400">
                  Mostrando {configs.length} configuración(es) activa(s) alrededor de esa fecha
                </p>
              )}
            </div>

            {selectedDateInfo && (
              <div className="bg-purple-500/20 rounded-lg p-4 text-center">
                <p className="text-lg">
                  Se descargarán <span className="font-bold text-purple-300">{selectedDateInfo.count} fotos</span>
                </p>
                <p className="text-sm text-gray-400 mt-1">
                  El ZIP incluirá dos carpetas: "originales" y "con_caja"
                </p>
              </div>
            )}

            <Button
              onClick={handleDownload}
              disabled={!selectedDate || !selectedConfig || isDownloading}
              className="w-full py-6 text-lg bg-purple-600 hover:bg-purple-500"
              data-testid="button-download"
            >
              {isDownloading ? (
                <>
                  <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                  Generando ZIP...
                </>
              ) : (
                <>
                  <Download className="w-5 h-5 mr-2" />
                  Descargar Todas las Fotos
                </>
              )}
            </Button>

            <p className="text-xs text-gray-500 text-center">
              Nota: La descarga puede tardar varios minutos dependiendo de la cantidad de fotos.
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
