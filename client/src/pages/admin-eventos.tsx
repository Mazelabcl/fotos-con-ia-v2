import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Calendar, ArrowLeft, Plus, Copy, Check, Play, Pause, ExternalLink, Users, Camera } from "lucide-react";
import { useLocation } from "wouter";
import { queryClient, apiRequest } from "@/lib/queryClient";

interface Event {
  id: number;
  name: string;
  clientName: string;
  eventDate: string;
  experienceType: string;
  configId: number | null;
  eventCode: string;
  status: string;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
}

const EXPERIENCE_TYPES = [
  { value: "event-experience-items-name", label: "Experiencia con Items y Nombre" },
  { value: "iris-enhanced", label: "Iris Enhanced" },
  { value: "action-figure-enhanced", label: "Action Figure Enhanced" },
  { value: "bravecto", label: "Bravecto" },
  { value: "aidentiy", label: "Aidentiy" },
];

export default function AdminEventos() {
  const [, setLocation] = useLocation();
  const [copiedCode, setCopiedCode] = useState<string | null>(null);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [newEvent, setNewEvent] = useState({
    name: "",
    clientName: "",
    eventDate: new Date().toISOString().split("T")[0],
    experienceType: "event-experience-items-name",
    notes: ""
  });

  const { data: events = [], isLoading, refetch } = useQuery<Event[]>({
    queryKey: ["/api/events"],
  });

  const [createError, setCreateError] = useState<string | null>(null);

  const createEventMutation = useMutation({
    mutationFn: async (eventData: typeof newEvent) => {
      setCreateError(null);
      const response = await apiRequest("POST", "/api/events", {
        ...eventData,
        eventDate: new Date(eventData.eventDate).toISOString()
      });
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/events"] });
      setShowCreateForm(false);
      setNewEvent({
        name: "",
        clientName: "",
        eventDate: new Date().toISOString().split("T")[0],
        experienceType: "event-experience-items-name",
        notes: ""
      });
    },
    onError: (error: Error) => {
      console.error("Error creating event:", error);
      setCreateError(error.message || "Error al crear el evento");
    },
  });

  const activateEventMutation = useMutation({
    mutationFn: async (eventId: number) => {
      return apiRequest("POST", `/api/events/${eventId}/activate`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/events"] });
    },
  });

  const copyToClipboard = (code: string) => {
    const url = `${window.location.origin}/gallery/event/${code}`;
    navigator.clipboard.writeText(url);
    setCopiedCode(code);
    setTimeout(() => setCopiedCode(null), 2000);
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "active":
        return <span className="px-2 py-1 bg-green-500/20 text-green-400 rounded-full text-xs font-medium">Activo</span>;
      case "completed":
        return <span className="px-2 py-1 bg-gray-500/20 text-gray-400 rounded-full text-xs font-medium">Completado</span>;
      case "cancelled":
        return <span className="px-2 py-1 bg-red-500/20 text-red-400 rounded-full text-xs font-medium">Cancelado</span>;
      default:
        return <span className="px-2 py-1 bg-blue-500/20 text-blue-400 rounded-full text-xs font-medium">{status}</span>;
    }
  };

  const getExperienceLabel = (type: string) => {
    return EXPERIENCE_TYPES.find(e => e.value === type)?.label || type;
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("es-ES", {
      weekday: "long",
      year: "numeric",
      month: "long",
      day: "numeric"
    });
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 p-6">
      <div className="max-w-6xl mx-auto">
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
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="flex items-center gap-3 text-2xl">
                  <Calendar className="w-8 h-8 text-purple-400" />
                  Gestión de Eventos
                </CardTitle>
                <CardDescription className="text-gray-400 mt-2">
                  Crea y administra eventos para organizar las fotos por cliente y fecha
                </CardDescription>
              </div>
              <Button
                onClick={() => setShowCreateForm(!showCreateForm)}
                className="bg-purple-600 hover:bg-purple-700"
              >
                <Plus className="w-4 h-4 mr-2" />
                Nuevo Evento
              </Button>
            </div>
          </CardHeader>

          {showCreateForm && (
            <CardContent className="border-t border-purple-500/30">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-4 bg-white/5 rounded-lg">
                <div className="space-y-2">
                  <label className="text-sm font-medium">Nombre del Evento</label>
                  <Input
                    placeholder="Ej: Conferencia Anual 2026"
                    value={newEvent.name}
                    onChange={(e) => setNewEvent({ ...newEvent, name: e.target.value })}
                    className="bg-white/10 border-purple-500/30"
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-medium">Cliente</label>
                  <Input
                    placeholder="Ej: Medtronic"
                    value={newEvent.clientName}
                    onChange={(e) => setNewEvent({ ...newEvent, clientName: e.target.value })}
                    className="bg-white/10 border-purple-500/30"
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-medium">Fecha del Evento</label>
                  <Input
                    type="date"
                    value={newEvent.eventDate}
                    onChange={(e) => setNewEvent({ ...newEvent, eventDate: e.target.value })}
                    className="bg-white/10 border-purple-500/30"
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-medium">Tipo de Experiencia</label>
                  <Select
                    value={newEvent.experienceType}
                    onValueChange={(value) => setNewEvent({ ...newEvent, experienceType: value })}
                  >
                    <SelectTrigger className="bg-white/10 border-purple-500/30">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {EXPERIENCE_TYPES.map((type) => (
                        <SelectItem key={type.value} value={type.value}>
                          {type.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2 md:col-span-2">
                  <label className="text-sm font-medium">Notas (opcional)</label>
                  <Input
                    placeholder="Notas adicionales sobre el evento..."
                    value={newEvent.notes}
                    onChange={(e) => setNewEvent({ ...newEvent, notes: e.target.value })}
                    className="bg-white/10 border-purple-500/30"
                  />
                </div>

                {createError && (
                  <div className="md:col-span-2 p-3 bg-red-500/20 border border-red-500/50 rounded-lg text-red-300 text-sm">
                    {createError}
                  </div>
                )}

                <div className="md:col-span-2 flex gap-3 justify-end">
                  <Button
                    variant="outline"
                    onClick={() => {
                      setShowCreateForm(false);
                      setCreateError(null);
                    }}
                    className="border-gray-500"
                  >
                    Cancelar
                  </Button>
                  <Button
                    onClick={() => createEventMutation.mutate(newEvent)}
                    disabled={!newEvent.name || !newEvent.clientName || createEventMutation.isPending}
                    className="bg-green-600 hover:bg-green-700"
                  >
                    {createEventMutation.isPending ? "Creando..." : "Crear Evento"}
                  </Button>
                </div>
              </div>
            </CardContent>
          )}
        </Card>

        {isLoading ? (
          <div className="text-center py-12 text-gray-400">Cargando eventos...</div>
        ) : events.length === 0 ? (
          <Card className="bg-black/40 border-purple-500/30 text-white">
            <CardContent className="py-12 text-center">
              <Calendar className="w-16 h-16 mx-auto mb-4 text-gray-500" />
              <h3 className="text-xl font-semibold mb-2">No hay eventos</h3>
              <p className="text-gray-400 mb-4">Crea tu primer evento para comenzar a organizar las fotos</p>
              <Button onClick={() => setShowCreateForm(true)} className="bg-purple-600 hover:bg-purple-700">
                <Plus className="w-4 h-4 mr-2" />
                Crear Evento
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-4">
            {events.map((event) => (
              <Card key={event.id} className={`bg-black/40 border-purple-500/30 text-white ${event.status === 'active' ? 'ring-2 ring-green-500/50' : ''}`}>
                <CardContent className="p-6">
                  <div className="flex items-start justify-between">
                    <div className="space-y-2">
                      <div className="flex items-center gap-3">
                        <h3 className="text-xl font-bold">{event.name}</h3>
                        {getStatusBadge(event.status)}
                      </div>
                      <div className="flex items-center gap-4 text-sm text-gray-400">
                        <span className="flex items-center gap-1">
                          <Users className="w-4 h-4" />
                          {event.clientName}
                        </span>
                        <span className="flex items-center gap-1">
                          <Calendar className="w-4 h-4" />
                          {formatDate(event.eventDate)}
                        </span>
                        <span className="flex items-center gap-1">
                          <Camera className="w-4 h-4" />
                          {getExperienceLabel(event.experienceType)}
                        </span>
                      </div>
                      {event.notes && (
                        <p className="text-sm text-gray-500">{event.notes}</p>
                      )}
                    </div>

                    <div className="flex items-center gap-2">
                      {event.status !== 'active' && (
                        <Button
                          size="sm"
                          onClick={() => activateEventMutation.mutate(event.id)}
                          disabled={activateEventMutation.isPending}
                          className="bg-green-600 hover:bg-green-700"
                        >
                          <Play className="w-4 h-4 mr-1" />
                          Activar
                        </Button>
                      )}
                      
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => copyToClipboard(event.eventCode)}
                        className="border-purple-500/50"
                      >
                        {copiedCode === event.eventCode ? (
                          <>
                            <Check className="w-4 h-4 mr-1 text-green-400" />
                            Copiado
                          </>
                        ) : (
                          <>
                            <Copy className="w-4 h-4 mr-1" />
                            Copiar Link
                          </>
                        )}
                      </Button>

                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => window.open(`/gallery/event/${event.eventCode}`, '_blank')}
                        className="border-purple-500/50"
                      >
                        <ExternalLink className="w-4 h-4 mr-1" />
                        Ver Galería
                      </Button>
                    </div>
                  </div>

                  <div className="mt-4 pt-4 border-t border-purple-500/20 flex items-center justify-between text-xs text-gray-500">
                    <span>Código: {event.eventCode}</span>
                    <span>Creado: {new Date(event.createdAt).toLocaleDateString()}</span>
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
