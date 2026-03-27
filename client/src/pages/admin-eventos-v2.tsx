/**
 * Admin Eventos V2 - Unified event management panel.
 *
 * Create an event → pick a flow type → configure everything → get a working URL.
 *
 * Flow types:
 * - aidentiy: Multiple prompts, user picks favorite
 * - action-figure: AI transform → bg removal → composite on box
 * - action-figure-items: Same + item selection step
 * - action-figure-items-name: Same + name input step
 * - iris-enhanced: AI transform eye → composite with frame overlay
 * - form-photo-video: Question form → AI transform → composite → optional video
 */

import { useState, useEffect, useCallback, useRef } from 'react';
import { ArrowLeft, Plus, Copy, ExternalLink, Trash2, Settings, Check, Upload, X, Eye, ChevronDown, ChevronUp, Palette, Image as ImageIcon, Type, Sliders, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ALL_MODELS, type ModelInfo } from '@/lib/models';

// ─── Types ─────────────────────────────────────────────────────────

type FlowType =
  | 'aidentiy'
  | 'action-figure'
  | 'action-figure-items'
  | 'action-figure-items-name'
  | 'iris-enhanced'
  | 'form-photo-video';

interface EventFormData {
  name: string;
  clientName: string;
  eventDate: string;
  flowType: FlowType;
  notes: string;
}

interface FlowConfig {
  // AI Processing
  prompts: string[];
  model: string;
  aspectRatio: string;
  safetyTolerance: number;
  // Styling
  interfaceBackgroundImage: string;
  buttonColor: string;
  buttonTextColor: string;
  // Compositing
  boxImage: string;        // background image for composite (action-figure box, iris frame)
  overlayImage: string;    // overlay on top
  positionX: number;
  positionY: number;
  imageSize: number;       // percentage for action-figure style
  // Iris-specific (pixel positioning)
  irisX: number;
  irisY: number;
  irisScale: number;
  // Share/Download branding
  shareBackgroundImage: string;
  shareOverlayImage: string;
  downloadBackgroundImage: string;
  downloadOverlayImage: string;
  // FPV specific
  question: string;
  answerConfigs: AnswerConfig[];
  // Custom texts
  heroTitle: string;
  heroSubtitle: string;
}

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

interface SavedEvent {
  id: number;
  name: string;
  clientName: string;
  eventDate: string;
  experienceType: string;
  configId: number | null;
  eventCode: string;
  status: string;
  notes: string | null;
}

// ─── Constants ─────────────────────────────────────────────────────

const FLOW_OPTIONS: { value: FlowType; label: string; description: string }[] = [
  { value: 'aidentiy', label: 'Identidad IA', description: 'Múltiples prompts, el usuario elige su favorito' },
  { value: 'action-figure', label: 'Action Figure', description: 'Foto → IA → quitar fondo → composite en caja' },
  { value: 'action-figure-items', label: 'Action Figure + Items', description: 'Igual que Action Figure + selección de items' },
  { value: 'action-figure-items-name', label: 'Action Figure + Items + Nombre', description: 'Igual + el participante ingresa su nombre' },
  { value: 'iris-enhanced', label: 'Iris Enhanced', description: 'Foto de ojo → IA → composite con marco/frame' },
  { value: 'form-photo-video', label: 'Form Photo Video', description: 'Formulario → foto → IA según respuesta → video opcional' },
];

const DEFAULT_CONFIG: FlowConfig = {
  prompts: ['Transform this person into a professional action figure, full body, plastic toy style, detailed packaging'],
  model: 'flux-kontext-pro',
  aspectRatio: 'match_input_image',
  safetyTolerance: 1,
  interfaceBackgroundImage: '',
  buttonColor: '#3b82f6',
  buttonTextColor: '#ffffff',
  boxImage: '',
  overlayImage: '',
  positionX: 50,
  positionY: 50,
  imageSize: 80,
  irisX: 630,
  irisY: 710,
  irisScale: 3.25,
  shareBackgroundImage: '',
  shareOverlayImage: '',
  downloadBackgroundImage: '',
  downloadOverlayImage: '',
  question: '¿Cuál es tu estilo?',
  answerConfigs: [
    { answer: 'Opción 1', answerImage: '', imagePrompt: '', videoPrompt: '', backgroundImage: '', startFrameImage: '', positionX: 50, positionY: 50, imageSize: 80 },
    { answer: 'Opción 2', answerImage: '', imagePrompt: '', videoPrompt: '', backgroundImage: '', startFrameImage: '', positionX: 50, positionY: 50, imageSize: 80 },
    { answer: 'Opción 3', answerImage: '', imagePrompt: '', videoPrompt: '', backgroundImage: '', startFrameImage: '', positionX: 50, positionY: 50, imageSize: 80 },
    { answer: 'Opción 4', answerImage: '', imagePrompt: '', videoPrompt: '', backgroundImage: '', startFrameImage: '', positionX: 50, positionY: 50, imageSize: 80 },
  ],
  heroTitle: '',
  heroSubtitle: '',
};

const EXPERIENCE_TYPE_MAP: Record<FlowType, string> = {
  'aidentiy': 'aidentiy',
  'action-figure': 'action-figure-enhanced',
  'action-figure-items': 'event-experience-items',
  'action-figure-items-name': 'event-experience-items-name',
  'iris-enhanced': 'iris-enhanced',
  'form-photo-video': 'form-photo-video',
};

// ─── Component ─────────────────────────────────────────────────────

export default function AdminEventosV2() {
  // List view
  const [events, setEvents] = useState<SavedEvent[]>([]);
  const [isLoadingEvents, setIsLoadingEvents] = useState(true);

  // Create/Edit view
  const [isCreating, setIsCreating] = useState(false);
  const [currentStep, setCurrentStep] = useState<'event-info' | 'flow-config'>('event-info');
  const [eventForm, setEventForm] = useState<EventFormData>({
    name: '', clientName: '', eventDate: new Date().toISOString().split('T')[0],
    flowType: 'action-figure', notes: '',
  });
  const [flowConfig, setFlowConfig] = useState<FlowConfig>({ ...DEFAULT_CONFIG });
  const [isSaving, setSaving] = useState(false);
  const [savedEventCode, setSavedEventCode] = useState<string | null>(null);

  // Section collapse state
  const [openSections, setOpenSections] = useState<Record<string, boolean>>({
    prompts: true, model: false, composite: false, styling: false, branding: false, fpv: false,
  });

  useEffect(() => { loadEvents(); }, []);

  const loadEvents = async () => {
    setIsLoadingEvents(true);
    try {
      const res = await fetch('/api/events');
      if (res.ok) setEvents(await res.json());
    } catch (e) { console.error(e); }
    finally { setIsLoadingEvents(false); }
  };

  const toggleSection = (key: string) => {
    setOpenSections(prev => ({ ...prev, [key]: !prev[key] }));
  };

  // ─── Image upload helper ─────────────────────────────────────────

  const uploadImage = async (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = async (e) => {
        try {
          const dataUrl = e.target?.result as string;
          const res = await fetch('/api/upload-image', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ imageData: dataUrl, prefix: 'event-config' }),
          });
          if (!res.ok) throw new Error('Upload failed');
          const { imageUrl } = await res.json();
          resolve(imageUrl);
        } catch (err) { reject(err); }
      };
      reader.readAsDataURL(file);
    });
  };

  const ImageUploadField = ({ label, value, onChange, hint }: {
    label: string; value: string; onChange: (url: string) => void; hint?: string;
  }) => {
    const inputRef = useRef<HTMLInputElement>(null!);
    return (
      <div className="space-y-1">
        <label className="text-sm font-medium text-white/80">{label}</label>
        {hint && <p className="text-xs text-white/40">{hint}</p>}
        <div className="flex gap-2 items-center">
          {value ? (
            <div className="relative group">
              <img src={value} alt={label} className="w-16 h-16 object-cover rounded-lg border border-white/20" />
              <button
                onClick={() => onChange('')}
                className="absolute -top-1 -right-1 w-5 h-5 bg-red-500 rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
              >
                <X size={12} className="text-white" />
              </button>
            </div>
          ) : null}
          <Button
            variant="outline" size="sm"
            onClick={() => inputRef.current?.click()}
            className="border-white/20 text-white/70 hover:bg-white/10"
          >
            <Upload size={14} className="mr-1" />
            {value ? 'Cambiar' : 'Subir'}
          </Button>
          <input ref={inputRef} type="file" accept="image/*" className="hidden"
            onChange={async (e) => {
              const file = e.target.files?.[0];
              if (file) {
                try {
                  const url = await uploadImage(file);
                  onChange(url);
                } catch { }
              }
            }}
          />
        </div>
      </div>
    );
  };

  // ─── Save event ──────────────────────────────────────────────────

  const handleSave = async () => {
    setSaving(true);
    try {
      const experienceType = EXPERIENCE_TYPE_MAP[eventForm.flowType];

      // Step 1: Save the flow-specific configuration
      let configId: number | null = null;
      let eventCode: string | null = null;

      if (eventForm.flowType === 'aidentiy') {
        const res = await fetch('/api/aidentiy-config', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: eventForm.name,
            prompts: flowConfig.prompts.filter(p => p.trim()),
            selectedModel: flowConfig.model,
            aspectRatio: flowConfig.aspectRatio,
            safetyTolerance: flowConfig.safetyTolerance,
            includeBackgroundReplacement: false,
            interfaceBackgroundImage: flowConfig.interfaceBackgroundImage || null,
            buttonColor: flowConfig.buttonColor,
            buttonTextColor: flowConfig.buttonTextColor,
            customTexts: {
              heroTitle: flowConfig.heroTitle || eventForm.name,
              heroSubtitle: flowConfig.heroSubtitle || '',
            },
            customColors: {},
            shareBackgroundImage: flowConfig.shareBackgroundImage || null,
            shareOverlayImage: flowConfig.shareOverlayImage || null,
            brandShares: !!(flowConfig.shareBackgroundImage || flowConfig.shareOverlayImage),
            downloadBackgroundImage: flowConfig.downloadBackgroundImage || null,
            downloadOverlayImage: flowConfig.downloadOverlayImage || null,
            brandDownloads: !!(flowConfig.downloadBackgroundImage || flowConfig.downloadOverlayImage),
            positionX: flowConfig.positionX,
            positionY: flowConfig.positionY,
            imageSize: flowConfig.imageSize,
          }),
        });
        const data = await res.json();
        configId = data.id;
        eventCode = data.eventCode;

      } else if (eventForm.flowType === 'form-photo-video') {
        const res = await fetch('/api/fpv-config', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: eventForm.name,
            question: flowConfig.question,
            answerConfigs: flowConfig.answerConfigs,
            selectedModel: flowConfig.model,
            aspectRatio: flowConfig.aspectRatio,
            safetyTolerance: flowConfig.safetyTolerance,
            fontColor: flowConfig.buttonTextColor,
            buttonColor: flowConfig.buttonColor,
            buttonTextColor: flowConfig.buttonTextColor,
            interfaceBackgroundImage: flowConfig.interfaceBackgroundImage || null,
          }),
        });
        const data = await res.json();
        configId = data.id;
        eventCode = data.eventCode;

      } else {
        // action-figure, action-figure-items, action-figure-items-name, iris-enhanced
        // All save to event-configurations
        const isIris = eventForm.flowType === 'iris-enhanced';

        const configPayload: any = {
          name: eventForm.name,
          clientId: eventForm.clientName,
          isActive: true,
          uiConfig: {
            backgroundImage: flowConfig.interfaceBackgroundImage || null,
            buttonColor: flowConfig.buttonColor,
            buttonTextColor: flowConfig.buttonTextColor,
            customTexts: {
              heroTitle: flowConfig.heroTitle || eventForm.name,
              heroSubtitle: flowConfig.heroSubtitle || '',
            },
          },
          experienceConfig: {
            workflows: [{
              id: 'main',
              name: eventForm.name,
              prompt: flowConfig.prompts[0] || '',
              model: flowConfig.model,
              aspectRatio: flowConfig.aspectRatio,
              safetyTolerance: flowConfig.safetyTolerance,
              type: isIris ? 'iris-enhanced' : 'action-figure-enhanced',
              boxImage: isIris ? '' : flowConfig.boxImage,
              overlayImage: flowConfig.overlayImage,
              positionX: flowConfig.positionX,
              positionY: flowConfig.positionY,
              figureSize: flowConfig.imageSize,
              ...(isIris && {
                frameImage: flowConfig.boxImage, // For iris, "boxImage" is the frame
                defaultPosition: {
                  x: flowConfig.irisX,
                  y: flowConfig.irisY,
                  scale: flowConfig.irisScale,
                },
              }),
            }],
            styles: flowConfig.prompts.map((p, i) => ({
              id: `style-${i}`,
              name: `Estilo ${i + 1}`,
              workflowId: 'main',
              prompt: p,
            })),
          },
          careerBoxes: [{
            id: 'default',
            name: eventForm.name,
            boxImage: flowConfig.boxImage,
          }],
        };

        const res = await fetch('/api/event-configurations', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(configPayload),
        });
        const data = await res.json();
        configId = data.id;
        eventCode = data.eventCode;
      }

      // If we didn't get an eventCode from config creation, create a separate event
      if (!eventCode) {
        const eventRes = await fetch('/api/events', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: eventForm.name,
            clientName: eventForm.clientName,
            eventDate: new Date(eventForm.eventDate).toISOString(),
            experienceType,
            configId,
            notes: eventForm.notes || null,
          }),
        });
        const eventData = await eventRes.json();
        eventCode = eventData.event?.eventCode;
      }

      setSavedEventCode(eventCode);
      loadEvents();

    } catch (err) {
      console.error('Save failed:', err);
      alert('Error al guardar. Revisa la consola.');
    } finally {
      setSaving(false);
    }
  };

  // ─── Render: Event List ──────────────────────────────────────────

  if (!isCreating) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-900 via-slate-900 to-gray-900 p-6">
        <div className="max-w-4xl mx-auto">
          {/* Header */}
          <div className="flex items-center justify-between mb-8">
            <div>
              <h1 className="text-3xl font-bold text-white">Gestión de Eventos</h1>
              <p className="text-white/50 text-sm mt-1">Crea y administra tus eventos con IA</p>
            </div>
            <Button
              onClick={() => { setIsCreating(true); setCurrentStep('event-info'); setSavedEventCode(null); setFlowConfig({ ...DEFAULT_CONFIG }); }}
              className="bg-blue-600 hover:bg-blue-500"
            >
              <Plus size={18} className="mr-2" />
              Nuevo Evento
            </Button>
          </div>

          {/* Event list */}
          {isLoadingEvents ? (
            <div className="text-center text-white/50 py-20">Cargando eventos...</div>
          ) : events.length === 0 ? (
            <div className="text-center py-20 text-white/40">
              <Sparkles size={48} className="mx-auto mb-4 opacity-50" />
              <p className="text-lg">No hay eventos aún</p>
              <p className="text-sm">Crea tu primer evento para comenzar</p>
            </div>
          ) : (
            <div className="space-y-3">
              {events.map(event => (
                <div key={event.id} className="bg-white/5 border border-white/10 rounded-xl p-4 flex items-center gap-4 hover:bg-white/10 transition-colors">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <h3 className="font-bold text-white truncate">{event.name}</h3>
                      <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                        event.status === 'active' ? 'bg-green-500/20 text-green-300' :
                        event.status === 'draft' ? 'bg-blue-500/20 text-blue-300' :
                        'bg-gray-500/20 text-gray-300'
                      }`}>
                        {event.status}
                      </span>
                    </div>
                    <div className="flex items-center gap-3 text-sm text-white/40">
                      <span>{event.clientName}</span>
                      <span>•</span>
                      <span>{event.experienceType}</span>
                      <span>•</span>
                      <span>{new Date(event.eventDate).toLocaleDateString('es-CL')}</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 flex-shrink-0">
                    <code className="text-xs bg-black/30 text-blue-300 px-2 py-1 rounded font-mono">
                      {event.eventCode}
                    </code>
                    <Button
                      variant="ghost" size="icon"
                      className="text-white/50 hover:text-white hover:bg-white/10"
                      onClick={() => {
                        const url = `${window.location.origin}/event/${event.eventCode}`;
                        navigator.clipboard.writeText(url);
                      }}
                      title="Copiar URL del evento"
                    >
                      <Copy size={16} />
                    </Button>
                    <Button
                      variant="ghost" size="icon"
                      className="text-white/50 hover:text-white hover:bg-white/10"
                      onClick={() => window.open(`/event/${event.eventCode}`, '_blank')}
                      title="Abrir evento"
                    >
                      <ExternalLink size={16} />
                    </Button>
                    <Button
                      variant="ghost" size="icon"
                      className="text-white/50 hover:text-white hover:bg-white/10"
                      onClick={() => window.open(`/gallery/event/${event.eventCode}`, '_blank')}
                      title="Ver galería"
                    >
                      <Eye size={16} />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Back link */}
          <div className="mt-8 text-center">
            <Button variant="ghost" className="text-white/40 hover:text-white" onClick={() => window.location.href = '/'}>
              <ArrowLeft size={16} className="mr-2" />
              Volver al menú
            </Button>
          </div>
        </div>
      </div>
    );
  }

  // ─── Render: Success ─────────────────────────────────────────────

  if (savedEventCode) {
    const eventUrl = `${window.location.origin}/event/${savedEventCode}`;
    const galleryUrl = `${window.location.origin}/gallery/event/${savedEventCode}`;
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-900 via-green-900/20 to-gray-900 flex items-center justify-center p-6">
        <div className="max-w-md w-full text-center space-y-6">
          <div className="w-16 h-16 bg-green-500/20 rounded-full flex items-center justify-center mx-auto">
            <Check size={32} className="text-green-400" />
          </div>
          <h2 className="text-2xl font-bold text-white">¡Evento Creado!</h2>
          <p className="text-white/60">{eventForm.name}</p>

          <div className="space-y-3">
            <div className="bg-black/30 rounded-xl p-4">
              <label className="text-xs text-white/40 block mb-1">URL del Evento (envía esto al operador)</label>
              <div className="flex items-center gap-2">
                <code className="text-sm text-blue-300 flex-1 truncate">{eventUrl}</code>
                <Button size="sm" variant="ghost" onClick={() => navigator.clipboard.writeText(eventUrl)}>
                  <Copy size={14} />
                </Button>
              </div>
            </div>
            <div className="bg-black/30 rounded-xl p-4">
              <label className="text-xs text-white/40 block mb-1">URL de la Galería (envía esto al cliente)</label>
              <div className="flex items-center gap-2">
                <code className="text-sm text-purple-300 flex-1 truncate">{galleryUrl}</code>
                <Button size="sm" variant="ghost" onClick={() => navigator.clipboard.writeText(galleryUrl)}>
                  <Copy size={14} />
                </Button>
              </div>
            </div>
          </div>

          <div className="flex gap-3 justify-center pt-4">
            <Button onClick={() => window.open(`/event/${savedEventCode}`, '_blank')} className="bg-blue-600 hover:bg-blue-500">
              <ExternalLink size={16} className="mr-2" />
              Probar Evento
            </Button>
            <Button variant="outline" className="border-white/20 text-white" onClick={() => { setIsCreating(false); setSavedEventCode(null); }}>
              Volver a la Lista
            </Button>
          </div>
        </div>
      </div>
    );
  }

  // ─── Render: Step 1 - Event Info ─────────────────────────────────

  if (currentStep === 'event-info') {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-900 via-slate-900 to-gray-900 p-6">
        <div className="max-w-2xl mx-auto">
          <Button variant="ghost" className="text-white/40 hover:text-white mb-6" onClick={() => setIsCreating(false)}>
            <ArrowLeft size={16} className="mr-2" />
            Cancelar
          </Button>

          <h2 className="text-2xl font-bold text-white mb-6">Nuevo Evento</h2>

          <div className="space-y-6">
            {/* Name */}
            <div>
              <label className="text-sm font-medium text-white/80 block mb-1">Nombre del Evento *</label>
              <input
                type="text" value={eventForm.name}
                onChange={e => setEventForm(f => ({ ...f, name: e.target.value }))}
                className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-3 text-white placeholder:text-white/30 focus:border-blue-500 focus:outline-none"
                placeholder="ej: Coca-Cola Navidad 2026"
              />
            </div>

            {/* Client */}
            <div>
              <label className="text-sm font-medium text-white/80 block mb-1">Cliente *</label>
              <input
                type="text" value={eventForm.clientName}
                onChange={e => setEventForm(f => ({ ...f, clientName: e.target.value }))}
                className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-3 text-white placeholder:text-white/30 focus:border-blue-500 focus:outline-none"
                placeholder="ej: Coca-Cola"
              />
            </div>

            {/* Date */}
            <div>
              <label className="text-sm font-medium text-white/80 block mb-1">Fecha del Evento</label>
              <input
                type="date" value={eventForm.eventDate}
                onChange={e => setEventForm(f => ({ ...f, eventDate: e.target.value }))}
                className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-3 text-white focus:border-blue-500 focus:outline-none"
              />
            </div>

            {/* Flow Type */}
            <div>
              <label className="text-sm font-medium text-white/80 block mb-2">Tipo de Experiencia *</label>
              <div className="grid grid-cols-1 gap-2">
                {FLOW_OPTIONS.map(opt => (
                  <button
                    key={opt.value}
                    onClick={() => setEventForm(f => ({ ...f, flowType: opt.value }))}
                    className={`text-left p-4 rounded-xl border transition-all ${
                      eventForm.flowType === opt.value
                        ? 'border-blue-500 bg-blue-500/10'
                        : 'border-white/10 bg-white/5 hover:bg-white/10'
                    }`}
                  >
                    <div className="font-medium text-white">{opt.label}</div>
                    <div className="text-xs text-white/40 mt-0.5">{opt.description}</div>
                  </button>
                ))}
              </div>
            </div>

            {/* Notes */}
            <div>
              <label className="text-sm font-medium text-white/80 block mb-1">Notas (opcional)</label>
              <input
                type="text" value={eventForm.notes}
                onChange={e => setEventForm(f => ({ ...f, notes: e.target.value }))}
                className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-3 text-white placeholder:text-white/30 focus:border-blue-500 focus:outline-none"
                placeholder="Notas para el operador..."
              />
            </div>

            {/* Next */}
            <Button
              onClick={() => setCurrentStep('flow-config')}
              disabled={!eventForm.name || !eventForm.clientName}
              className="w-full py-6 text-lg bg-blue-600 hover:bg-blue-500 disabled:opacity-30"
            >
              Configurar Experiencia →
            </Button>
          </div>
        </div>
      </div>
    );
  }

  // ─── Render: Step 2 - Flow Configuration ─────────────────────────

  const flowLabel = FLOW_OPTIONS.find(o => o.value === eventForm.flowType)?.label || '';
  const isIris = eventForm.flowType === 'iris-enhanced';
  const isFPV = eventForm.flowType === 'form-photo-video';
  const isActionFigure = eventForm.flowType.startsWith('action-figure');
  const isAidentiy = eventForm.flowType === 'aidentiy';
  const needsComposite = isActionFigure || isIris;

  const Section = ({ id, icon, title, children }: { id: string; icon: React.ReactNode; title: string; children: React.ReactNode }) => (
    <div className="border border-white/10 rounded-xl overflow-hidden">
      <button
        onClick={() => toggleSection(id)}
        className="w-full flex items-center gap-3 p-4 hover:bg-white/5 transition-colors"
      >
        {icon}
        <span className="font-medium text-white flex-1 text-left">{title}</span>
        {openSections[id] ? <ChevronUp size={16} className="text-white/40" /> : <ChevronDown size={16} className="text-white/40" />}
      </button>
      {openSections[id] && <div className="px-4 pb-4 space-y-4 border-t border-white/10 pt-4">{children}</div>}
    </div>
  );

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-slate-900 to-gray-900 p-6">
      <div className="max-w-2xl mx-auto">
        <Button variant="ghost" className="text-white/40 hover:text-white mb-4" onClick={() => setCurrentStep('event-info')}>
          <ArrowLeft size={16} className="mr-2" />
          Volver
        </Button>

        <div className="mb-6">
          <h2 className="text-2xl font-bold text-white">{eventForm.name}</h2>
          <p className="text-white/40 text-sm">{flowLabel} • {eventForm.clientName}</p>
        </div>

        <div className="space-y-3">
          {/* ── Prompts ── */}
          {!isFPV && (
            <Section id="prompts" icon={<Type size={18} className="text-purple-400" />} title={isAidentiy ? 'Prompts (uno por estilo)' : 'Prompt de transformación'}>
              {flowConfig.prompts.map((prompt, i) => (
                <div key={i} className="space-y-1">
                  <div className="flex items-center gap-2">
                    <label className="text-xs text-white/40">Prompt {flowConfig.prompts.length > 1 ? i + 1 : ''}</label>
                    {flowConfig.prompts.length > 1 && (
                      <button onClick={() => setFlowConfig(c => ({ ...c, prompts: c.prompts.filter((_, j) => j !== i) }))} className="text-red-400 hover:text-red-300">
                        <X size={12} />
                      </button>
                    )}
                  </div>
                  <textarea
                    value={prompt}
                    onChange={e => {
                      const newPrompts = [...flowConfig.prompts];
                      newPrompts[i] = e.target.value;
                      setFlowConfig(c => ({ ...c, prompts: newPrompts }));
                    }}
                    className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-white text-sm placeholder:text-white/30 focus:border-blue-500 focus:outline-none min-h-[80px] resize-y"
                    placeholder="Describe cómo debe transformar la IA la imagen..."
                  />
                </div>
              ))}
              {(isAidentiy || flowConfig.prompts.length < 6) && (
                <Button variant="outline" size="sm" className="border-white/20 text-white/60"
                  onClick={() => setFlowConfig(c => ({ ...c, prompts: [...c.prompts, ''] }))}>
                  <Plus size={14} className="mr-1" /> Agregar Prompt
                </Button>
              )}
            </Section>
          )}

          {/* ── FPV: Question & Answers ── */}
          {isFPV && (
            <Section id="fpv" icon={<Type size={18} className="text-purple-400" />} title="Pregunta y Respuestas">
              <div>
                <label className="text-xs text-white/40">Pregunta Principal</label>
                <input
                  type="text" value={flowConfig.question}
                  onChange={e => setFlowConfig(c => ({ ...c, question: e.target.value }))}
                  className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-white text-sm focus:border-blue-500 focus:outline-none"
                />
              </div>
              {flowConfig.answerConfigs.map((ac, i) => (
                <div key={i} className="bg-white/5 rounded-lg p-3 space-y-2">
                  <h4 className="text-sm font-medium text-white/70">Respuesta {i + 1}</h4>
                  <input
                    type="text" value={ac.answer} placeholder="Texto de la respuesta"
                    onChange={e => {
                      const updated = [...flowConfig.answerConfigs];
                      updated[i] = { ...updated[i], answer: e.target.value };
                      setFlowConfig(c => ({ ...c, answerConfigs: updated }));
                    }}
                    className="w-full bg-white/5 border border-white/10 rounded px-2 py-1 text-white text-sm focus:outline-none"
                  />
                  <textarea
                    value={ac.imagePrompt} placeholder="Prompt de transformación IA"
                    onChange={e => {
                      const updated = [...flowConfig.answerConfigs];
                      updated[i] = { ...updated[i], imagePrompt: e.target.value };
                      setFlowConfig(c => ({ ...c, answerConfigs: updated }));
                    }}
                    className="w-full bg-white/5 border border-white/10 rounded px-2 py-1 text-white text-sm focus:outline-none min-h-[60px]"
                  />
                  <ImageUploadField
                    label="Fondo del composite"
                    value={ac.backgroundImage}
                    onChange={url => {
                      const updated = [...flowConfig.answerConfigs];
                      updated[i] = { ...updated[i], backgroundImage: url };
                      setFlowConfig(c => ({ ...c, answerConfigs: updated }));
                    }}
                  />
                  <div className="grid grid-cols-3 gap-2">
                    <div>
                      <label className="text-xs text-white/40">Pos X %</label>
                      <input type="number" value={ac.positionX} min={0} max={100}
                        onChange={e => {
                          const updated = [...flowConfig.answerConfigs];
                          updated[i] = { ...updated[i], positionX: Number(e.target.value) };
                          setFlowConfig(c => ({ ...c, answerConfigs: updated }));
                        }}
                        className="w-full bg-white/5 border border-white/10 rounded px-2 py-1 text-white text-sm"
                      />
                    </div>
                    <div>
                      <label className="text-xs text-white/40">Pos Y %</label>
                      <input type="number" value={ac.positionY} min={0} max={100}
                        onChange={e => {
                          const updated = [...flowConfig.answerConfigs];
                          updated[i] = { ...updated[i], positionY: Number(e.target.value) };
                          setFlowConfig(c => ({ ...c, answerConfigs: updated }));
                        }}
                        className="w-full bg-white/5 border border-white/10 rounded px-2 py-1 text-white text-sm"
                      />
                    </div>
                    <div>
                      <label className="text-xs text-white/40">Tamaño %</label>
                      <input type="number" value={ac.imageSize} min={10} max={100}
                        onChange={e => {
                          const updated = [...flowConfig.answerConfigs];
                          updated[i] = { ...updated[i], imageSize: Number(e.target.value) };
                          setFlowConfig(c => ({ ...c, answerConfigs: updated }));
                        }}
                        className="w-full bg-white/5 border border-white/10 rounded px-2 py-1 text-white text-sm"
                      />
                    </div>
                  </div>
                </div>
              ))}
            </Section>
          )}

          {/* ── Model & AI Settings ── */}
          <Section id="model" icon={<Sliders size={18} className="text-blue-400" />} title="Modelo de IA">
            <div>
              <label className="text-xs text-white/40">Modelo</label>
              <select
                value={flowConfig.model}
                onChange={e => setFlowConfig(c => ({ ...c, model: e.target.value }))}
                className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-white text-sm focus:border-blue-500 focus:outline-none"
              >
                {ALL_MODELS.map(m => (
                  <option key={m.id} value={m.id} className="bg-gray-900">
                    {m.name} ({m.badge})
                  </option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs text-white/40">Aspect Ratio</label>
                <select
                  value={flowConfig.aspectRatio}
                  onChange={e => setFlowConfig(c => ({ ...c, aspectRatio: e.target.value }))}
                  className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-white text-sm focus:outline-none"
                >
                  <option value="match_input_image" className="bg-gray-900">Match Input</option>
                  <option value="1:1" className="bg-gray-900">1:1 (Cuadrado)</option>
                  <option value="9:16" className="bg-gray-900">9:16 (Vertical)</option>
                  <option value="16:9" className="bg-gray-900">16:9 (Horizontal)</option>
                  <option value="2:3" className="bg-gray-900">2:3</option>
                  <option value="3:2" className="bg-gray-900">3:2</option>
                </select>
              </div>
              <div>
                <label className="text-xs text-white/40">Safety Tolerance</label>
                <select
                  value={flowConfig.safetyTolerance}
                  onChange={e => setFlowConfig(c => ({ ...c, safetyTolerance: Number(e.target.value) }))}
                  className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-white text-sm focus:outline-none"
                >
                  {[0, 1, 2].map(v => <option key={v} value={v} className="bg-gray-900">{v}</option>)}
                </select>
              </div>
            </div>
          </Section>

          {/* ── Composite / Box / Frame ── */}
          {needsComposite && (
            <Section id="composite" icon={<ImageIcon size={18} className="text-green-400" />} title={isIris ? 'Frame / Marco' : 'Caja / Fondo del Composite'}>
              <ImageUploadField
                label={isIris ? 'Frame/Marco (PNG con transparencia, 1200x1800)' : 'Diseño de Caja (1200x1800)'}
                value={flowConfig.boxImage}
                onChange={url => setFlowConfig(c => ({ ...c, boxImage: url }))}
                hint={isIris ? 'El ojo procesado va DETRÁS de este frame' : 'La figura procesada se posiciona SOBRE esta caja'}
              />
              {!isIris && (
                <ImageUploadField
                  label="Overlay (opcional, PNG con transparencia)"
                  value={flowConfig.overlayImage}
                  onChange={url => setFlowConfig(c => ({ ...c, overlayImage: url }))}
                  hint="Se superpone por encima de todo (ej: plástico de la caja)"
                />
              )}

              {isIris ? (
                <div className="space-y-3">
                  <h4 className="text-sm text-white/60 font-medium">Posición del ojo (píxeles)</h4>
                  <div className="grid grid-cols-3 gap-3">
                    <div>
                      <label className="text-xs text-white/40">X (px)</label>
                      <input type="number" value={flowConfig.irisX} step={10}
                        onChange={e => setFlowConfig(c => ({ ...c, irisX: Number(e.target.value) }))}
                        className="w-full bg-white/5 border border-white/10 rounded px-2 py-1 text-white text-sm"
                      />
                    </div>
                    <div>
                      <label className="text-xs text-white/40">Y (px)</label>
                      <input type="number" value={flowConfig.irisY} step={10}
                        onChange={e => setFlowConfig(c => ({ ...c, irisY: Number(e.target.value) }))}
                        className="w-full bg-white/5 border border-white/10 rounded px-2 py-1 text-white text-sm"
                      />
                    </div>
                    <div>
                      <label className="text-xs text-white/40">Escala (x)</label>
                      <input type="number" value={flowConfig.irisScale} step={0.05} min={0.1} max={10}
                        onChange={e => setFlowConfig(c => ({ ...c, irisScale: Number(e.target.value) }))}
                        className="w-full bg-white/5 border border-white/10 rounded px-2 py-1 text-white text-sm"
                      />
                    </div>
                  </div>
                </div>
              ) : (
                <div className="space-y-3">
                  <h4 className="text-sm text-white/60 font-medium">Posición de la figura (%)</h4>
                  <div className="grid grid-cols-3 gap-3">
                    <div>
                      <label className="text-xs text-white/40">Pos X ({flowConfig.positionX}%)</label>
                      <input type="range" min={0} max={100} value={flowConfig.positionX}
                        onChange={e => setFlowConfig(c => ({ ...c, positionX: Number(e.target.value) }))}
                        className="w-full"
                      />
                    </div>
                    <div>
                      <label className="text-xs text-white/40">Pos Y ({flowConfig.positionY}%)</label>
                      <input type="range" min={0} max={100} value={flowConfig.positionY}
                        onChange={e => setFlowConfig(c => ({ ...c, positionY: Number(e.target.value) }))}
                        className="w-full"
                      />
                    </div>
                    <div>
                      <label className="text-xs text-white/40">Tamaño ({flowConfig.imageSize}%)</label>
                      <input type="range" min={10} max={100} value={flowConfig.imageSize}
                        onChange={e => setFlowConfig(c => ({ ...c, imageSize: Number(e.target.value) }))}
                        className="w-full"
                      />
                    </div>
                  </div>
                </div>
              )}
            </Section>
          )}

          {/* ── Styling ── */}
          <Section id="styling" icon={<Palette size={18} className="text-pink-400" />} title="Colores y Fondo">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs text-white/40">Color de Botones</label>
                <div className="flex items-center gap-2">
                  <input type="color" value={flowConfig.buttonColor}
                    onChange={e => setFlowConfig(c => ({ ...c, buttonColor: e.target.value }))}
                    className="w-8 h-8 rounded border-0 cursor-pointer"
                  />
                  <span className="text-sm text-white/60">{flowConfig.buttonColor}</span>
                </div>
              </div>
              <div>
                <label className="text-xs text-white/40">Color Texto Botones</label>
                <div className="flex items-center gap-2">
                  <input type="color" value={flowConfig.buttonTextColor}
                    onChange={e => setFlowConfig(c => ({ ...c, buttonTextColor: e.target.value }))}
                    className="w-8 h-8 rounded border-0 cursor-pointer"
                  />
                  <span className="text-sm text-white/60">{flowConfig.buttonTextColor}</span>
                </div>
              </div>
            </div>
            <ImageUploadField
              label="Fondo de la interfaz (opcional)"
              value={flowConfig.interfaceBackgroundImage}
              onChange={url => setFlowConfig(c => ({ ...c, interfaceBackgroundImage: url }))}
              hint="Imagen de fondo para la pantalla del evento (1080x1920 recomendado)"
            />
            <div>
              <label className="text-xs text-white/40">Título (pantalla de inicio)</label>
              <input type="text" value={flowConfig.heroTitle} placeholder={eventForm.name}
                onChange={e => setFlowConfig(c => ({ ...c, heroTitle: e.target.value }))}
                className="w-full bg-white/5 border border-white/10 rounded px-3 py-2 text-white text-sm focus:outline-none"
              />
            </div>
            <div>
              <label className="text-xs text-white/40">Subtítulo</label>
              <input type="text" value={flowConfig.heroSubtitle} placeholder="Crea tu imagen con IA"
                onChange={e => setFlowConfig(c => ({ ...c, heroSubtitle: e.target.value }))}
                className="w-full bg-white/5 border border-white/10 rounded px-3 py-2 text-white text-sm focus:outline-none"
              />
            </div>
          </Section>

          {/* ── Share/Download Branding ── */}
          {(isAidentiy || isActionFigure) && (
            <Section id="branding" icon={<ImageIcon size={18} className="text-yellow-400" />} title="Branding de Descarga/Compartir">
              <p className="text-xs text-white/30">Imágenes de fondo y overlay para cuando la persona descarga o comparte su foto (1200x1800)</p>
              <div className="grid grid-cols-2 gap-4">
                <ImageUploadField label="Fondo Descarga" value={flowConfig.downloadBackgroundImage}
                  onChange={url => setFlowConfig(c => ({ ...c, downloadBackgroundImage: url }))} />
                <ImageUploadField label="Overlay Descarga" value={flowConfig.downloadOverlayImage}
                  onChange={url => setFlowConfig(c => ({ ...c, downloadOverlayImage: url }))} />
                <ImageUploadField label="Fondo Compartir" value={flowConfig.shareBackgroundImage}
                  onChange={url => setFlowConfig(c => ({ ...c, shareBackgroundImage: url }))} />
                <ImageUploadField label="Overlay Compartir" value={flowConfig.shareOverlayImage}
                  onChange={url => setFlowConfig(c => ({ ...c, shareOverlayImage: url }))} />
              </div>
              {(isAidentiy) && (
                <div className="space-y-3">
                  <h4 className="text-sm text-white/60 font-medium">Posición de la imagen en share/download (%)</h4>
                  <div className="grid grid-cols-3 gap-3">
                    <div>
                      <label className="text-xs text-white/40">Pos X ({flowConfig.positionX}%)</label>
                      <input type="range" min={0} max={100} value={flowConfig.positionX}
                        onChange={e => setFlowConfig(c => ({ ...c, positionX: Number(e.target.value) }))} className="w-full" />
                    </div>
                    <div>
                      <label className="text-xs text-white/40">Pos Y ({flowConfig.positionY}%)</label>
                      <input type="range" min={0} max={100} value={flowConfig.positionY}
                        onChange={e => setFlowConfig(c => ({ ...c, positionY: Number(e.target.value) }))} className="w-full" />
                    </div>
                    <div>
                      <label className="text-xs text-white/40">Tamaño ({flowConfig.imageSize}%)</label>
                      <input type="range" min={10} max={100} value={flowConfig.imageSize}
                        onChange={e => setFlowConfig(c => ({ ...c, imageSize: Number(e.target.value) }))} className="w-full" />
                    </div>
                  </div>
                </div>
              )}
            </Section>
          )}

          {/* ── Save Button ── */}
          <div className="pt-4">
            <Button
              onClick={handleSave}
              disabled={isSaving}
              className="w-full py-6 text-lg bg-green-600 hover:bg-green-500 disabled:opacity-50"
            >
              {isSaving ? (
                <>
                  <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin mr-2" />
                  Guardando...
                </>
              ) : (
                <>
                  <Check size={20} className="mr-2" />
                  Crear Evento
                </>
              )}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
