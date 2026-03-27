/**
 * AI Image Transformation Service
 *
 * Single entry point for transforming images with any supported AI model.
 * Handles model-specific input formats, prompt injection, and polling.
 */

import { GoogleGenAI } from '@google/genai';
import { promises as fs } from 'fs';
import { join } from 'path';
import {
  buildReplicateApiCall,
  injectReferencePrompt,
  TEXT_ONLY_MODELS,
  REFERENCE_GUIDED_MODELS,
  FLUX2_MODELS,
} from './models';
import { runReplicatePrediction, type PollOptions } from './polling';

export interface TransformImageInput {
  prompt: string;
  inputImage: string;          // base64 data URL or URL
  referenceImage?: string;
  referenceImages?: string[];
  model: string;
  aspectRatio?: string;
  safetyTolerance?: number;
  outputFormat?: string;
  // Advanced params
  guidanceScale?: number;
  numInferenceSteps?: number;
  seed?: number;
  // Gemini-specific
  systemInstruction?: string;
  temperature?: number;
  topP?: number;
  maxOutputTokens?: number;
  stopSequences?: string[];
}

export interface TransformImageResult {
  imageUrl: string;           // URL of the processed image
  imageUrls?: string[];       // For models that return multiple
  predictionId?: string;
  textResponse?: string;      // For Gemini
}

function getReplicateToken(): string {
  const token = process.env.REPLICATE_API_TOKEN;
  if (!token) throw Object.assign(new Error("Replicate API token not configured"), { status: 500 });
  return token;
}

function buildInputImages(input: TransformImageInput): string[] {
  const images: string[] = [];
  if (input.inputImage) images.push(input.inputImage);
  if (input.referenceImages?.length) images.push(...input.referenceImages);
  else if (input.referenceImage) images.push(input.referenceImage);
  return images;
}

function mapAspectRatio(ar: string, supportedSet?: string[]): string {
  if (ar === "square") return "1:1";
  if (supportedSet && supportedSet.includes(ar)) return ar;
  return ar || "2:3";
}

const REFERENCE_PREFIX = "Using the exact person shown in image 1 as the subject (preserve their face, skin tone, hair and body proportions),";

/** Build model-specific API input */
function buildApiInput(input: TransformImageInput): { modelKey: string; apiInput: any } {
  const model = input.model;
  const images = buildInputImages(input);

  // OpenAI GPT-Image via Replicate
  if (model === "openai-gpt-image-1" || model === "gpt-image-1-5") {
    const openaiKey = process.env.OPENAI_API_KEY;
    if (!openaiKey) throw Object.assign(new Error("OpenAI API key not configured"), { status: 500 });

    const supportedAR = ["1:1", "3:2", "2:3"];
    let ar = "1:1";
    if (["16:9", "3:2"].includes(input.aspectRatio || "")) ar = "3:2";
    else if (["9:16", "2:3"].includes(input.aspectRatio || "")) ar = "2:3";

    return {
      modelKey: model,
      apiInput: {
        openai_api_key: openaiKey,
        prompt: input.prompt,
        aspect_ratio: ar,
        quality: "auto",
        number_of_images: 1,
        output_format: "png",
        ...(images.length > 0 && { input_images: images }),
      }
    };
  }

  // Text-only models (no image input)
  if (TEXT_ONLY_MODELS.has(model)) {
    const ar = input.aspectRatio || "1:1";

    if (["imagen-4", "imagen-4-ultra", "imagen-4-fast"].includes(model)) {
      const supported = ["1:1", "9:16", "16:9", "3:4", "4:3"];
      const imagenAR = supported.includes(ar) ? ar : (ar === "square" ? "1:1" : "3:4");
      return {
        modelKey: model,
        apiInput: {
          prompt: input.prompt,
          aspect_ratio: imagenAR,
          output_format: input.outputFormat === "png" ? "png" : "jpg",
          safety_filter_level: "block_only_high"
        }
      };
    }

    return {
      modelKey: model,
      apiInput: {
        prompt: input.prompt,
        aspect_ratio: ar === "square" ? "1:1" : ar,
        output_format: input.outputFormat === "png" ? "png" : "jpg"
      }
    };
  }

  // Reference-guided models (nano-banana family, seedream)
  if (REFERENCE_GUIDED_MODELS.has(model)) {
    const supported = ["1:1","3:2","2:3","3:4","4:3","4:5","5:4","9:16","16:9","21:9","match_input_image"];
    const ar = supported.includes(input.aspectRatio || "") ? input.aspectRatio! : (input.aspectRatio === "square" ? "1:1" : "2:3");
    const prompt = images.length > 0 ? injectReferencePrompt(input.prompt, REFERENCE_PREFIX) : input.prompt;

    return {
      modelKey: model,
      apiInput: {
        prompt,
        aspect_ratio: ar,
        output_format: input.outputFormat === "png" ? "png" : "jpg",
        ...(images.length > 0 && { image_input: images }),
        ...(model === "nano-banana-pro" && { resolution: "2K", safety_filter_level: "block_only_high" }),
        ...(model.startsWith("seedream") && { size: "2K" })
      }
    };
  }

  // Flux 2 family (reference-guided with input_images)
  if (FLUX2_MODELS.has(model)) {
    let ar = "2:3";
    if (["1:1", "square"].includes(input.aspectRatio || "")) ar = "1:1";
    else if (["16:9", "3:2"].includes(input.aspectRatio || "")) ar = "3:2";
    else if (["9:16", "2:3"].includes(input.aspectRatio || "")) ar = "2:3";
    else if (input.aspectRatio === "match_input_image") ar = "match_input_image";

    const prompt = images.length > 0 ? injectReferencePrompt(input.prompt, REFERENCE_PREFIX) : input.prompt;

    return {
      modelKey: model,
      apiInput: {
        prompt,
        input_images: images.length > 0 ? images : undefined,
        aspect_ratio: ar,
        resolution: "2 MP",
        safety_tolerance: Math.min(5, Math.max(1, (input.safetyTolerance || 1) + 2)),
        output_format: "webp",
        output_quality: 90,
        ...(model === "flux-2-flex" && { steps: 30, guidance: 7.5 }),
      }
    };
  }

  // Pruna P-Image-Edit
  if (model === "pruna-p-image-edit") {
    let ar = "match_input_image";
    const supported = ["1:1", "16:9", "9:16", "4:3", "3:4", "match_input_image"];
    if (supported.includes(input.aspectRatio || "")) ar = input.aspectRatio!;
    else if (input.aspectRatio === "square") ar = "1:1";

    return {
      modelKey: model,
      apiInput: {
        prompt: input.prompt,
        images: images.length > 0 ? images : undefined,
        aspect_ratio: ar,
        turbo: true,
        disable_safety_checker: (input.safetyTolerance || 1) >= 2
      }
    };
  }

  // Multi-image Kontext Max
  if (model === "multi-image-kontext-max" && input.referenceImage) {
    return {
      modelKey: model,
      apiInput: {
        prompt: input.prompt,
        input_image_1: input.inputImage,
        input_image_2: input.referenceImage,
        aspect_ratio: input.aspectRatio
      }
    };
  }

  // Qwen Image (img2img)
  if (model === "qwen-image") {
    const ar = input.aspectRatio === "square" ? "1:1" : (input.aspectRatio || "1:1");
    return {
      modelKey: model,
      apiInput: {
        prompt: input.prompt,
        image: input.inputImage,
        aspect_ratio: ar,
        strength: 0.85,
        guidance: 3,
        image_size: "optimize_for_quality",
        go_fast: true
      }
    };
  }

  // Default: Kontext Pro/Max and other direct-edit models
  return {
    modelKey: model,
    apiInput: {
      prompt: input.prompt,
      input_image: input.inputImage,
      aspect_ratio: input.aspectRatio || "match_input_image",
      safety_tolerance: input.safetyTolerance ?? 1,
      output_format: input.outputFormat || "jpg",
      ...(input.guidanceScale && { guidance_scale: input.guidanceScale }),
      ...(input.numInferenceSteps && { num_inference_steps: input.numInferenceSteps }),
      ...(input.seed && { seed: input.seed }),
    }
  };
}

/**
 * Transform an image using AI. Works with any supported model.
 */
export async function transformImage(input: TransformImageInput): Promise<TransformImageResult> {
  // Handle Gemini separately (not Replicate)
  if (input.model === "gemini-nano-banana") {
    return transformWithGemini(input);
  }

  // Handle Replicate Nano Banana separately (different response format)
  if (input.model === "replicate-nano-banana") {
    return transformWithReplicateNanoBanana(input);
  }

  const token = getReplicateToken();
  const { modelKey, apiInput } = buildApiInput(input);
  const { url, body } = buildReplicateApiCall(modelKey, apiInput);

  console.log(`AI Transform: model=${modelKey}, endpoint=${url}`);

  const result = await runReplicatePrediction(url, body, {
    token,
    maxAttempts: 120,
    intervalMs: 3000,
    label: `transform-${modelKey}`
  });

  if (result.status !== "succeeded" || !result.output) {
    throw Object.assign(
      new Error(result.error || "Image processing failed"),
      { status: result.status === "timeout" ? 408 : 500 }
    );
  }

  // Output can be string or array
  const outputUrl = Array.isArray(result.output) ? result.output[0] : result.output;
  const outputUrls = Array.isArray(result.output) ? result.output : [result.output];

  return {
    imageUrl: outputUrl,
    imageUrls: outputUrls,
    predictionId: result.id
  };
}

/** Transform multiple images in parallel (for Identity/Bravecto flows) */
export async function transformImageBatch(
  inputs: TransformImageInput[]
): Promise<TransformImageResult[]> {
  const results = await Promise.allSettled(
    inputs.map(input => transformImage(input))
  );

  const successful: TransformImageResult[] = [];
  results.forEach((result, i) => {
    if (result.status === "fulfilled") {
      successful.push(result.value);
    } else {
      console.error(`Batch transform ${i + 1} failed:`, result.reason.message);
    }
  });

  if (successful.length === 0) {
    throw new Error("All image transformations failed");
  }

  return successful;
}

// --- Private helpers ---

async function transformWithReplicateNanoBanana(input: TransformImageInput): Promise<TransformImageResult> {
  const token = getReplicateToken();
  const images = buildInputImages(input);

  const supported = ["1:1","3:2","2:3","3:4","4:3","4:5","5:4","9:16","16:9","21:9"];
  let ar = supported.includes(input.aspectRatio || "") ? input.aspectRatio! : "2:3";
  if (input.aspectRatio === "square") ar = "1:1";

  const prompt = images.length > 0
    ? injectReferencePrompt(input.prompt, REFERENCE_PREFIX)
    : input.prompt;

  const apiInput: any = {
    prompt,
    output_format: input.outputFormat === "png" ? "png" : "jpg",
    aspect_ratio: ar,
    ...(images.length > 0 && { image_input: images })
  };

  const result = await runReplicatePrediction(
    "https://api.replicate.com/v1/models/google/nano-banana/predictions",
    { input: apiInput },
    { token, maxAttempts: 120, intervalMs: 1000, label: "nano-banana" }
  );

  if (result.status !== "succeeded" || !result.output) {
    throw Object.assign(new Error(result.error || "Nano Banana processing failed"), { status: 500 });
  }

  const outputUrl = Array.isArray(result.output) ? result.output[0] : result.output;
  return { imageUrl: outputUrl, imageUrls: [outputUrl], predictionId: result.id };
}

async function transformWithGemini(input: TransformImageInput): Promise<TransformImageResult> {
  const apiKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY;
  if (!apiKey) throw Object.assign(new Error("Gemini API key not configured"), { status: 500 });

  const genAI = new GoogleGenAI({ apiKey });
  const contents: any[] = [input.prompt];

  // Add images
  const addImage = async (src: string) => {
    let data: string;
    if (src.startsWith('data:image')) {
      data = src.split(',')[1];
    } else if (src.startsWith('http')) {
      const resp = await fetch(src);
      data = Buffer.from(await resp.arrayBuffer()).toString('base64');
    } else {
      data = src;
    }
    contents.push({ inlineData: { mimeType: "image/png", data } });
  };

  if (input.inputImage) await addImage(input.inputImage);
  if (input.referenceImages?.length) {
    for (const ref of input.referenceImages) await addImage(ref);
  } else if (input.referenceImage) {
    await addImage(input.referenceImage);
  }

  const generationConfig: any = { responseModalities: ["TEXT", "IMAGE"] };
  if (input.temperature !== undefined) generationConfig.temperature = input.temperature;
  if (input.topP !== undefined) generationConfig.topP = input.topP;
  if (input.maxOutputTokens !== undefined) generationConfig.maxOutputTokens = input.maxOutputTokens;

  const requestPayload: any = {
    model: "gemini-2.5-flash-image-preview",
    contents,
    config: generationConfig,
    ...(input.systemInstruction && { systemInstruction: input.systemInstruction }),
  };

  const response = await genAI.models.generateContent(requestPayload);

  let imageUrl: string | null = null;
  let textResponse = "";

  if (response.candidates?.[0]?.content?.parts) {
    for (const part of response.candidates[0].content.parts) {
      if (part.text) textResponse = part.text;
      else if (part.inlineData?.data) {
        const buffer = Buffer.from(part.inlineData.data, "base64");
        const fileName = `gemini-${Date.now()}-${Math.random().toString(36).substring(2, 9)}.png`;
        const filePath = join(process.cwd(), 'public', 'uploads', fileName);
        await fs.writeFile(filePath, buffer);
        imageUrl = `/uploads/${fileName}`;
      }
    }
  }

  if (!imageUrl) throw new Error("Gemini did not generate an image. Try adjusting your prompt.");

  return { imageUrl, imageUrls: [imageUrl], textResponse };
}
