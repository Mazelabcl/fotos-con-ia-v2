/**
 * AI Model registry and Replicate API helpers.
 * Single source of truth for all supported models.
 */

// Models that use a specific version hash (POST /v1/predictions with version field)
export const MODEL_VERSION_HASHES: Record<string, string> = {
  "flux-kontext-pro": "15589a1a9e6b240d246752fc688267b847db4858910cc390794703384b6a5443",
  "rembg": "cjwbw/rembg:fb8af171cfa1616ddcf1242c093f9c46bcada5ad4cf6f2fbe8b81b330ec5c003",
};

// Models that use the model-based endpoint (POST /v1/models/{owner}/{model}/predictions)
export const MODEL_PATHS: Record<string, string> = {
  "flux-kontext-max": "black-forest-labs/flux-kontext-max",
  "flux-2-max": "black-forest-labs/flux-2-max",
  "flux-2-pro": "black-forest-labs/flux-2-pro",
  "flux-2-flex": "black-forest-labs/flux-2-flex",
  "flux-2-klein-4b": "black-forest-labs/flux-2-klein-4b",
  "flux-1-1-pro-ultra": "black-forest-labs/flux-1.1-pro-ultra",
  "flux-pro": "black-forest-labs/flux-pro",
  "flux-dev": "black-forest-labs/flux-dev",
  "flux-schnell": "black-forest-labs/flux-schnell",
  "multi-image-kontext-max": "flux-kontext-apps/multi-image-kontext-max",
  "openai-gpt-image-1": "openai/gpt-image-1",
  "gpt-image-1-5": "openai/gpt-image-1.5",
  "replicate-nano-banana": "google/nano-banana",
  "nano-banana-pro": "google/nano-banana-pro",
  "imagen-4": "google/imagen-4",
  "imagen-4-ultra": "google/imagen-4-ultra",
  "imagen-4-fast": "google/imagen-4-fast",
  "pruna-p-image-edit": "prunaai/p-image-edit",
  "pruna-p-image": "prunaai/p-image",
  "z-image-turbo": "prunaai/z-image-turbo",
  "pruna-flux-fast": "prunaai/flux-fast",
  "seedream-4": "bytedance/seedream-4",
  "seedream-5-lite": "bytedance/seedream-5-lite",
  "recraft-v4-pro": "recraft-ai/recraft-v4-pro",
  "recraft-v4-pro-svg": "recraft-ai/recraft-v4-pro-svg",
  "qwen-image": "qwen/qwen-image",
};

export const MODEL_VERSIONS: Record<string, string> = {
  ...MODEL_VERSION_HASHES,
  ...Object.fromEntries(Object.entries(MODEL_PATHS).map(([k, v]) => [k, v])),
  "gemini-nano-banana": "gemini-2.5-flash-image-preview",
};

/** Build correct Replicate API URL and body for a given model key */
export function buildReplicateApiCall(modelKey: string, apiInput: any): { url: string; body: any } {
  if (MODEL_PATHS[modelKey]) {
    return {
      url: `https://api.replicate.com/v1/models/${MODEL_PATHS[modelKey]}/predictions`,
      body: { input: apiInput }
    };
  }
  const version = MODEL_VERSION_HASHES[modelKey] || MODEL_VERSION_HASHES["flux-kontext-pro"];
  return {
    url: "https://api.replicate.com/v1/predictions",
    body: { version, input: apiInput }
  };
}

export function getModelVersion(modelKey: string): string {
  return MODEL_VERSIONS[modelKey as keyof typeof MODEL_VERSIONS] || MODEL_VERSION_HASHES["flux-kontext-pro"];
}

// Reference-guided models need prompt injection so they actually use the input image
const IMAGE_REF_KEYWORDS = [
  "reference image", "imagen de referencia", "image 1", "imagen 1",
  "provided image", "imagen adjunta", "input image", "the person from",
  "la persona de", "la foto", "the photo"
];

export function injectReferencePrompt(prompt: string, prefix: string): string {
  const lower = prompt.toLowerCase();
  const alreadyReferenced = IMAGE_REF_KEYWORDS.some(kw => lower.includes(kw));
  if (alreadyReferenced) return prompt;
  return `${prefix} ${prompt}`;
}

/** Which models are text-to-image only (no input image parameter) */
export const TEXT_ONLY_MODELS = new Set([
  "imagen-4", "imagen-4-ultra", "imagen-4-fast",
  "z-image-turbo", "pruna-flux-fast", "recraft-v4-pro", "recraft-v4-pro-svg"
]);

/** Which models use image_input array (reference-guided) */
export const REFERENCE_GUIDED_MODELS = new Set([
  "replicate-nano-banana", "nano-banana-pro", "seedream-4", "seedream-5-lite"
]);

/** Which models use input_images array (Flux 2 family) */
export const FLUX2_MODELS = new Set([
  "flux-2-max", "flux-2-pro", "flux-2-flex"
]);

export const REMBG_VERSION = "fb8af171cfa1616ddcf1242c093f9c46bcada5ad4cf6f2fbe8b81b330ec5c003";
