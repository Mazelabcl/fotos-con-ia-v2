export interface ModelInfo {
  id: string;
  name: string;
  badge: string;
  badgeStyle: string;
  description: string;
  group: string;
  textToImageOnly?: boolean;
}

export const ALL_MODELS: ModelInfo[] = [
  // ─── Legacy / Proven ────────────────────────────────────────────────
  {
    id: "flux-kontext-pro",
    name: "Flux Kontext Pro",
    badge: "Legacy",
    badgeStyle: "bg-gray-500 text-white",
    description: "Modelo probado y estable. Default recomendado para eventos.",
    group: "legacy",
  },

  // ─── Calidad / Quality ──────────────────────────────────────────────
  {
    id: "flux-kontext-max",
    name: "Flux Kontext Max",
    badge: "Max",
    badgeStyle: "bg-purple-600 text-white",
    description: "Mayor calidad que Pro, mejor tipografía. BFL.",
    group: "calidad",
  },
  {
    id: "flux-2-max",
    name: "Flux 2 Max",
    badge: "Calidad",
    badgeStyle: "bg-indigo-600 text-white",
    description: "Generación guiada por referencia. Usa la foto como guía visual, no edita directamente — necesita más tiempo que Kontext.",
    group: "calidad",
  },
  {
    id: "flux-1-1-pro-ultra",
    name: "Flux 1.1 Pro Ultra",
    badge: "Calidad",
    badgeStyle: "bg-indigo-600 text-white",
    description: "Flux 1.1 Pro en máxima resolución.",
    group: "calidad",
  },
  {
    id: "imagen-4-ultra",
    name: "Imagen 4 Ultra",
    badge: "Txt→Img",
    badgeStyle: "bg-yellow-600 text-white",
    description: "Google Imagen 4 Ultra — solo texto→imagen, NO usa la foto capturada.",
    group: "calidad",
    textToImageOnly: true,
  },
  {
    id: "recraft-v4-pro",
    name: "Recraft V4 Pro",
    badge: "Txt→Img",
    badgeStyle: "bg-yellow-600 text-white",
    description: "Recraft V4 Pro — solo texto→imagen, NO usa la foto capturada.",
    group: "calidad",
    textToImageOnly: true,
  },
  {
    id: "gpt-image-1-5",
    name: "GPT Image 1.5",
    badge: "Premium",
    badgeStyle: "bg-yellow-600 text-white",
    description: "OpenAI GPT Image 1.5 — máxima coherencia visual.",
    group: "calidad",
  },
  {
    id: "nano-banana-pro",
    name: "Nano Banana Pro",
    badge: "Calidad",
    badgeStyle: "bg-indigo-600 text-white",
    description: "Google Nano Banana Pro — fusión multi-imagen de alta calidad. Resolución 2K. Soporta hasta 14 fotos de referencia.",
    group: "calidad",
  },

  // ─── Rápido / Fast ──────────────────────────────────────────────────
  {
    id: "flux-2-pro",
    name: "Flux 2 Pro",
    badge: "Pro",
    badgeStyle: "bg-blue-600 text-white",
    description: "Generación guiada por referencia. Soporta hasta 8 fotos de referencia — no edita directamente como Kontext.",
    group: "rapido",
  },
  {
    id: "flux-2-flex",
    name: "Flux 2 Flex",
    badge: "Rápido",
    badgeStyle: "bg-green-600 text-white",
    description: "Generación guiada por referencia con control de pasos. Usa la foto como guía visual.",
    group: "rapido",
  },
  {
    id: "flux-2-klein-4b",
    name: "Flux 2 Klein 4B",
    badge: "Rápido",
    badgeStyle: "bg-green-600 text-white",
    description: "Modelo pequeño de BFL — rápido y económico.",
    group: "rapido",
  },
  {
    id: "imagen-4",
    name: "Imagen 4",
    badge: "Txt→Img",
    badgeStyle: "bg-yellow-600 text-white",
    description: "Google Imagen 4 — solo texto→imagen, NO usa la foto capturada.",
    group: "rapido",
    textToImageOnly: true,
  },
  {
    id: "imagen-4-fast",
    name: "Imagen 4 Fast",
    badge: "Txt→Img",
    badgeStyle: "bg-yellow-600 text-white",
    description: "Google Imagen 4 Fast — solo texto→imagen, NO usa la foto capturada.",
    group: "rapido",
    textToImageOnly: true,
  },
  {
    id: "seedream-5-lite",
    name: "Seedream 5 Lite",
    badge: "Rápido",
    badgeStyle: "bg-green-600 text-white",
    description: "ByteDance Seedream 5 Lite — generación guiada por referencia multi-imagen.",
    group: "rapido",
  },

  // ─── Flash / Ultra Fast ─────────────────────────────────────────────
  {
    id: "z-image-turbo",
    name: "Z-Image Turbo",
    badge: "Txt→Img",
    badgeStyle: "bg-yellow-600 text-white",
    description: "Pruna Z-Image Turbo — solo texto→imagen, NO usa la foto capturada.",
    group: "flash",
    textToImageOnly: true,
  },
  {
    id: "pruna-flux-fast",
    name: "Flux Fast (Pruna)",
    badge: "Txt→Img",
    badgeStyle: "bg-yellow-600 text-white",
    description: "Flux acelerado por Pruna — solo texto→imagen, NO usa la foto capturada.",
    group: "flash",
    textToImageOnly: true,
  },
  {
    id: "pruna-p-image-edit",
    name: "P-Image Edit",
    badge: "Flash ⚡",
    badgeStyle: "bg-orange-500 text-white",
    description: "Pruna P-Image Edit — <1 segundo, ~$0.01 por imagen.",
    group: "flash",
  },

  // ─── Económico / Budget ─────────────────────────────────────────────
  {
    id: "pruna-p-image",
    name: "P-Image",
    badge: "Económico",
    badgeStyle: "bg-teal-600 text-white",
    description: "Pruna P-Image — versión base, muy bajo costo.",
    group: "economico",
  },
  {
    id: "flux-pro",
    name: "Flux Pro",
    badge: "Económico",
    badgeStyle: "bg-teal-600 text-white",
    description: "Flux Pro original — buena relación precio-calidad.",
    group: "economico",
  },
  {
    id: "flux-dev",
    name: "Flux Dev",
    badge: "Económico",
    badgeStyle: "bg-teal-600 text-white",
    description: "Modelo open-weight de desarrollo.",
    group: "economico",
  },
  {
    id: "flux-schnell",
    name: "Flux Schnell",
    badge: "Económico",
    badgeStyle: "bg-teal-600 text-white",
    description: "Generación rápida, bajo costo.",
    group: "economico",
  },

  // ─── Experimental ───────────────────────────────────────────────────
  {
    id: "seedream-4",
    name: "Seedream 4",
    badge: "Experimental",
    badgeStyle: "bg-red-500 text-white",
    description: "ByteDance Seedream 4 — generación guiada por referencia multi-imagen.",
    group: "experimental",
  },
  {
    id: "recraft-v4-pro-svg",
    name: "Recraft V4 Pro SVG",
    badge: "Txt→Img",
    badgeStyle: "bg-yellow-600 text-white",
    description: "Recraft SVG — salida vectorial, solo texto→imagen.",
    group: "experimental",
    textToImageOnly: true,
  },
  {
    id: "qwen-image",
    name: "Qwen Image",
    badge: "Experimental",
    badgeStyle: "bg-red-500 text-white",
    description: "Qwen/Alibaba — img2img directo con control de fuerza. Edita la foto input.",
    group: "experimental",
  },
  {
    id: "gemini-nano-banana",
    name: "Gemini Nano Banana",
    badge: "Experimental",
    badgeStyle: "bg-red-500 text-white",
    description: "Google Gemini — API directa, requiere billing de Google.",
    group: "experimental",
  },
  {
    id: "replicate-nano-banana",
    name: "Nano Banana (Replicate)",
    badge: "Experimental",
    badgeStyle: "bg-red-500 text-white",
    description: "Google Nano Banana via Replicate — fusión multi-imagen. Acepta hasta 14 fotos de referencia simultáneas.",
    group: "experimental",
  },
];

export const MODEL_GROUP_LABELS: Record<string, string> = {
  legacy: "Legacy",
  calidad: "Calidad",
  rapido: "Rápido",
  flash: "Flash",
  economico: "Económico",
  experimental: "Experimental",
};

export function getModelInfo(id: string): ModelInfo | undefined {
  return ALL_MODELS.find((m) => m.id === id);
}

export function getModelDisplayName(id: string): string {
  const m = getModelInfo(id);
  return m ? m.name : id;
}
