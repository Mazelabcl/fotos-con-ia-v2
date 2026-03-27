/**
 * Transformation data routes: save, update, query transformations.
 */

import type { Express } from "express";
import { storage } from "../storage";
import { insertTransformationSchema } from "@shared/schema";
import { saveImageFromBase64 } from "../upload";

export function registerTransformationRoutes(app: Express) {

  // Get recent transformations
  app.get("/api/transformations", async (req, res) => {
    try {
      const limit = parseInt(req.query.limit as string) || 10;
      const offset = parseInt(req.query.offset as string) || 0;
      const order = req.query.order as string || 'desc';
      const result = await storage.getTransformationsWithPagination(limit, offset, order);
      res.json(result);
    } catch (error) {
      console.error("Get transformations error:", error);
      res.status(500).json({ message: "Failed to fetch transformations" });
    }
  });

  // Save transformation with metadata
  app.post("/api/save-transformation", async (req, res) => {
    try {
      const { originalImageUrl, processedImageUrl, compositeImageUrl, prompt, model, aspectRatio, safetyTolerance, configType, configId, selectedAnswer } = req.body;

      const saveIfBase64 = async (data: string | null | undefined, prefix: string): Promise<string> => {
        if (!data) return "";
        if (data.startsWith("data:image/")) {
          const filename = `${prefix}-${Date.now()}-${Math.random().toString(36).substring(2)}.jpg`;
          return await saveImageFromBase64(data, filename);
        }
        return data;
      };

      const savedOriginal = await saveIfBase64(originalImageUrl, "original");
      const savedProcessed = await saveIfBase64(processedImageUrl, "processed");
      const savedComposite = await saveIfBase64(compositeImageUrl, "composite");

      const transformation = await storage.createTransformation({
        originalImageUrl: savedOriginal,
        processedImageUrl: savedProcessed,
        compositeImageUrl: savedComposite || null,
        prompt: prompt || "",
        model: model || "flux-kontext-pro",
        aspectRatio: aspectRatio || "1:1",
        safetyTolerance: safetyTolerance || "1",
        configType: configType || null,
        configId: configId || null,
        selectedAnswer: selectedAnswer ?? null,
      });
      res.json({ id: transformation.id, transformationId: transformation.id });
    } catch (error) {
      console.error("Save transformation error:", error);
      res.status(500).json({ message: "Failed to save transformation" });
    }
  });

  // Save event transformation (with event auto-linking)
  app.post("/api/save-event-transformation", async (req, res) => {
    try {
      const parseResult = insertTransformationSchema.safeParse(req.body);
      if (!parseResult.success) {
        return res.status(400).json({ message: "Invalid request data", errors: parseResult.error.errors });
      }

      const data = parseResult.data;

      if (!data.eventId && data.configId && data.configType) {
        const event = await storage.getEventByConfig(data.configType, data.configId);
        if (event) {
          data.eventId = event.id;
          console.log(`Auto-linked transformation to event ${event.eventCode}`);
        }
      }

      const transformation = await storage.createTransformation(data);
      res.json({ success: true, id: transformation.id, eventId: transformation.eventId, message: "Transformación guardada correctamente" });
    } catch (error: any) {
      console.error("Save event transformation error:", error);
      res.status(500).json({ message: error.message || "Error al guardar transformación" });
    }
  });

  // Update transformation composite
  app.patch("/api/transformation/:id/composite", async (req, res) => {
    try {
      const { compositeImageUrl } = req.body;
      if (!compositeImageUrl) return res.status(400).json({ message: "Composite image URL is required" });

      const updated = await storage.updateTransformationComposite(parseInt(req.params.id), compositeImageUrl);
      if (!updated) return res.status(404).json({ message: "Transformación no encontrada" });

      res.json({ success: true, id: updated.id, message: "Composite guardado correctamente" });
    } catch (error: any) {
      console.error("Update composite error:", error);
      res.status(500).json({ message: error.message || "Error al actualizar composite" });
    }
  });

  // Save image to server (for QR code generation)
  app.post("/api/save-image", async (req, res) => {
    try {
      const { imageData } = req.body;
      if (!imageData || typeof imageData !== 'string') return res.status(400).json({ message: "Invalid image data" });

      const filename = `composite-${Date.now()}-${Math.random().toString(36).substring(2)}.png`;
      const imageUrl = await saveImageFromBase64(imageData, filename);
      res.json({ imageUrl });
    } catch (error) {
      console.error("Save image error:", error);
      res.status(500).json({ message: "Failed to save image" });
    }
  });
}
