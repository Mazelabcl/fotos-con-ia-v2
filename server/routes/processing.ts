/**
 * Image processing routes: AI transformation, background removal, compositing.
 */

import type { Express } from "express";
import { z } from "zod";
import { storage } from "../storage";
import {
  transformImage, transformImageBatch,
  removeBackground,
  compositePercentage, compositePixel, compositeDirectCenter,
  convertUrlToBase64, buildReplicateApiCall,
  REMBG_VERSION,
} from "../services";
import { pollPrediction } from "../services/polling";

export function registerProcessingRoutes(app: Express) {

  // Mock endpoint for testing UI
  app.post("/api/process-mock", async (_req, res) => {
    try {
      await new Promise(resolve => setTimeout(resolve, 3000));
      res.json({
        processedImageUrl: "https://replicate.delivery/pbxt/N55l5TWGh8mSlNzW8usReoaNhGbFwvLeZR3TX1NL4pd2Wtfv/replicate-prediction-f2d25rg6gnrma0cq257vdw2n4c.png",
        predictionId: "mock-prediction-id-" + Date.now()
      });
    } catch (error) {
      res.status(500).json({ message: "Mock processing failed" });
    }
  });

  // Process image with any AI model
  app.post("/api/process", async (req, res) => {
    try {
      const body = z.object({
        prompt: z.string(),
        input_image: z.string(),
        reference_image: z.string().optional(),
        reference_images: z.array(z.string()).optional(),
        model: z.string(),
        aspect_ratio: z.string(),
        safety_tolerance: z.number(),
        output_format: z.string(),
        systemInstruction: z.string().optional(),
        temperature: z.number().min(0).max(2).optional(),
        topP: z.number().min(0).max(1).optional(),
        maxOutputTokens: z.number().min(1).max(8192).optional(),
        stopSequences: z.array(z.string()).optional(),
      }).parse(req.body);

      const result = await transformImage({
        prompt: body.prompt,
        inputImage: body.input_image,
        referenceImage: body.reference_image,
        referenceImages: body.reference_images,
        model: body.model,
        aspectRatio: body.aspect_ratio,
        safetyTolerance: body.safety_tolerance,
        outputFormat: body.output_format,
        systemInstruction: body.systemInstruction,
        temperature: body.temperature,
        topP: body.topP,
        maxOutputTokens: body.maxOutputTokens,
        stopSequences: body.stopSequences,
      });

      // Save transformation to storage
      const permanentUrl = await convertUrlToBase64(result.imageUrl);
      try {
        await storage.createTransformation({
          prompt: body.prompt,
          originalImageUrl: body.input_image,
          processedImageUrl: permanentUrl,
          model: body.model,
          aspectRatio: body.aspect_ratio,
          safetyTolerance: body.safety_tolerance.toString(),
        });
      } catch (storageError) {
        console.error("Failed to save transformation:", storageError);
      }

      return res.json({
        processedImageUrl: result.imageUrl,
        processedImageUrls: result.imageUrls,
        predictionId: result.predictionId,
        ...(result.textResponse && { textResponse: result.textResponse }),
      });
    } catch (error: any) {
      console.error("Process image error:", error);
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid request data", errors: error.errors });
      }
      const status = error.status || 500;
      return res.status(status).json({
        message: error.message || "Internal server error",
        ...(error.requiresBilling && { requiresBilling: true }),
      });
    }
  });

  // Process multiple images in parallel (Bravecto / Identity)
  app.post("/api/process-bravecto", async (req, res) => {
    try {
      const body = z.object({
        prompts: z.array(z.string().min(1)).min(1).max(10),
        input_image: z.string().min(1),
        aspect_ratio: z.string().default("match_input_image"),
        safety_tolerance: z.number().min(0).max(2).default(1),
        background_images: z.array(z.string()).optional(),
        model: z.string().default("flux-kontext-pro"),
        guidance_scale: z.number().min(1.0).max(2.0).default(1.2),
        num_inference_steps: z.number().min(10).max(50).default(30),
        seed: z.number().optional(),
      }).parse(req.body);

      // Transform all prompts in parallel
      const inputs = body.prompts.map(prompt => ({
        prompt,
        inputImage: body.input_image,
        model: body.model,
        aspectRatio: body.aspect_ratio,
        safetyTolerance: body.safety_tolerance,
        guidanceScale: body.guidance_scale,
        numInferenceSteps: body.num_inference_steps,
        seed: body.seed,
        outputFormat: "jpg" as const,
      }));

      const results = await transformImageBatch(inputs);

      // Save transformations
      for (let i = 0; i < results.length; i++) {
        const permanentUrl = await convertUrlToBase64(results[i].imageUrl);
        try {
          await storage.createTransformation({
            originalImageUrl: body.input_image,
            processedImageUrl: permanentUrl,
            prompt: body.prompts[i] || "",
            model: body.model,
            aspectRatio: body.aspect_ratio,
            safetyTolerance: body.safety_tolerance.toString(),
          });
        } catch (e) {
          console.error(`Failed to save transformation ${i}:`, e);
        }
      }

      // Process background replacements if requested
      let bgResults: { imageUrl: string; predictionId: string }[] = [];
      if (body.background_images?.length) {
        const token = process.env.REPLICATE_API_TOKEN!;
        for (let i = 0; i < body.background_images.length; i++) {
          try {
            const bgRemoval = await removeBackground(body.input_image);
            const compositePath = await compositeDirectCenter(bgRemoval.imageUrl, body.background_images[i]);
            if (compositePath) {
              bgResults.push({ imageUrl: compositePath, predictionId: `composite-${Date.now()}-${i}` });
              try {
                await storage.createTransformation({
                  originalImageUrl: body.input_image,
                  processedImageUrl: compositePath,
                  prompt: `Background replacement ${i + 1}`,
                  model: "direct-composite",
                  aspectRatio: body.aspect_ratio,
                  safetyTolerance: body.safety_tolerance.toString(),
                });
              } catch (e) { console.error("Storage error:", e); }
            }
          } catch (e) {
            console.error(`Background replacement ${i + 1} failed:`, e);
          }
        }
      }

      const allUrls = [...results.map(r => r.imageUrl), ...bgResults.map(r => r.imageUrl)];
      const allIds = [...results.map(r => r.predictionId || ""), ...bgResults.map(r => r.predictionId)];

      return res.json({ processedImageUrls: allUrls, predictionIds: allIds });
    } catch (error: any) {
      console.error("Process Bravecto error:", error);
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid request data", errors: error.errors });
      }
      return res.status(500).json({ message: error.message || "Internal server error" });
    }
  });

  // Background removal
  app.post("/api/remove-background", async (req, res) => {
    try {
      const { input_image } = req.body;
      if (!input_image) return res.status(400).json({ message: "Input image is required" });

      const result = await removeBackground(input_image);
      return res.json({ processedImageUrl: result.imageUrl, predictionId: result.predictionId });
    } catch (error: any) {
      console.error("Background removal error:", error);
      return res.status(error.status || 500).json({
        message: error.message || "Internal server error",
        ...(error.requiresBilling && { requiresBilling: true }),
      });
    }
  });

  // Composite: iris style (pixel positioning with frame overlay)
  app.post("/api/composite-iris", async (req, res) => {
    try {
      const { processedImage, frameImage, settings } = req.body;
      if (!processedImage || !frameImage) {
        return res.status(400).json({ message: "Missing required images" });
      }

      const compositeBase64 = await compositePixel({
        foreground: processedImage,
        frame: frameImage,
        x: settings?.x ?? 600,
        y: settings?.y ?? 900,
        scale: settings?.scale ?? 1.0,
      });

      res.json({ compositeImage: compositeBase64 });
    } catch (error: any) {
      console.error("Iris composite error:", error);
      res.status(500).json({ message: "Failed to create composite", error: error.message });
    }
  });

  // Composite: FPV style (percentage positioning with bg removal)
  app.post("/api/fpv-composite", async (req, res) => {
    try {
      const { processedImage, backgroundImage, positionX, positionY, imageSize, skipBgRemoval } = req.body;
      if (!processedImage || !backgroundImage) {
        return res.status(400).json({ message: "Missing processedImage or backgroundImage" });
      }

      let subjectImage = processedImage;
      if (!skipBgRemoval) {
        const bgResult = await removeBackground(processedImage);
        subjectImage = bgResult.imageUrl;
      }

      const compositeUrl = await compositePercentage({
        foreground: subjectImage,
        background: backgroundImage,
        positionX, positionY, imageSize,
      });

      res.json({ compositeImageUrl: compositeUrl });
    } catch (error) {
      console.error("FPV composite error:", error);
      res.status(500).json({ message: "Failed to create composite image" });
    }
  });

  // Preview composite (no bg removal)
  app.post("/api/fpv-composite-preview", async (req, res) => {
    try {
      const { testImage, backgroundImage, positionX, positionY, imageSize } = req.body;
      if (!testImage || !backgroundImage) {
        return res.status(400).json({ message: "Missing testImage or backgroundImage" });
      }

      const previewUrl = await compositePercentage({
        foreground: testImage,
        background: backgroundImage,
        positionX, positionY, imageSize,
      });
      res.json({ previewUrl });
    } catch (error) {
      console.error("FPV preview error:", error);
      res.status(500).json({ message: "Failed to create preview" });
    }
  });

  // FPV background removal (preview)
  app.post("/api/fpv-remove-bg", async (req, res) => {
    try {
      const { image } = req.body;
      if (!image) return res.status(400).json({ message: "Missing image" });

      const { default: fsModule } = await import('fs');
      const { join } = await import('path');
      const result = await removeBackground(image);

      // Download and save locally for preview
      const imgResponse = await fetch(result.imageUrl);
      const imgBuffer = Buffer.from(await imgResponse.arrayBuffer());
      const filename = `rembg-preview-${Date.now()}.png`;
      const filePath = join(process.cwd(), 'public', 'uploads', filename);
      await fsModule.promises.writeFile(filePath, imgBuffer);

      return res.json({ removedBgUrl: `/uploads/${filename}` });
    } catch (error) {
      console.error("FPV bg removal error:", error);
      res.status(500).json({ message: "Failed to remove background" });
    }
  });

  // AI-powered subject detection
  app.post("/api/analyze-image", async (req, res) => {
    try {
      const { image } = z.object({ image: z.string() }).parse(req.body);

      if (!process.env.OPENAI_API_KEY) {
        return res.status(500).json({ message: "OpenAI API key not configured" });
      }

      const OpenAI = (await import('openai')).default;
      const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

      const base64Data = image.includes(',') ? image.split(',')[1] : image;

      const response = await openai.chat.completions.create({
        model: "gpt-4o",
        messages: [{
          role: "user",
          content: [
            { type: "text", text: "Analyze this image and identify the subjects in a very concise way. Focus on counting people and animals. Respond in this exact format: '1 man', '2 women', '1 woman and 1 dog', '3 people', etc. Be specific about gender when clear, use 'person/people' when unclear. Include animals if present." },
            { type: "image_url", image_url: { url: `data:image/jpeg;base64,${base64Data}`, detail: "low" } }
          ]
        }],
        max_tokens: 100,
        temperature: 0.1
      });

      const analysis = response.choices[0]?.message?.content?.trim() || "Unable to analyze image";
      res.json({ analysis, subjects: analysis.toLowerCase() });
    } catch (error: any) {
      console.error("Analyze image error:", error);
      res.status(500).json({ message: "Failed to analyze image", error: error.message });
    }
  });
}
