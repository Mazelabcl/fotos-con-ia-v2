/**
 * Gallery and download routes.
 */

import type { Express } from "express";
import { db } from "../db";
import { storage } from "../storage";
import { transformations, eventConfigurations, events } from "@shared/schema";
import { eq, and, desc, gte, lt, sql } from "drizzle-orm";
import { existsSync } from "fs";
import path, { join } from "path";
import archiver from 'archiver';
import { getImageBuffer, compositeBatch } from "../services";
import sharp from "sharp";

export function registerGalleryRoutes(app: Express) {

  // Get event dates with photo counts
  app.get("/api/event-gallery/dates", async (_req, res) => {
    try {
      const result = await db.execute(sql`
        SELECT DATE(created_at) as event_date, COUNT(*) as photo_count
        FROM transformations GROUP BY DATE(created_at)
        ORDER BY event_date DESC LIMIT 30
      `);
      res.json(result.rows);
    } catch (error) {
      console.error("Get event dates error:", error);
      res.status(500).json({ message: "Failed to fetch event dates" });
    }
  });

  // Get photos for a specific date
  app.get("/api/event-gallery/photos/:date", async (req, res) => {
    try {
      const { date } = req.params;
      const dateStart = new Date(date); dateStart.setHours(0, 0, 0, 0);
      const dateEnd = new Date(date); dateEnd.setHours(23, 59, 59, 999);

      const photos = await db.select({
        id: transformations.id,
        originalImageUrl: transformations.originalImageUrl,
        processedImageUrl: transformations.processedImageUrl,
        prompt: transformations.prompt,
        model: transformations.model,
        createdAt: transformations.createdAt
      })
        .from(transformations)
        .where(and(gte(transformations.createdAt, dateStart), lt(transformations.createdAt, dateEnd)))
        .orderBy(desc(transformations.createdAt));

      res.json(photos);
    } catch (error) {
      console.error("Get photos error:", error);
      res.status(500).json({ message: "Failed to fetch photos" });
    }
  });

  // Download photos as ZIP for a specific date
  app.get("/api/event-gallery/download-zip/:date", async (req, res) => {
    try {
      const { date } = req.params;
      const includeOriginals = req.query.originals === 'true';

      const dateStart = new Date(date); dateStart.setHours(0, 0, 0, 0);
      const dateEnd = new Date(date); dateEnd.setHours(23, 59, 59, 999);

      const photos = await db.select({
        id: transformations.id,
        originalImageUrl: transformations.originalImageUrl,
        processedImageUrl: transformations.processedImageUrl,
        compositeImageUrl: transformations.compositeImageUrl,
        createdAt: transformations.createdAt
      })
        .from(transformations)
        .where(and(gte(transformations.createdAt, dateStart), lt(transformations.createdAt, dateEnd)))
        .orderBy(desc(transformations.createdAt));

      if (photos.length === 0) return res.status(404).json({ message: "No photos found for this date" });

      const formattedDate = date.replace(/-/g, '');
      res.setHeader('Content-Type', 'application/zip');
      res.setHeader('Content-Disposition', `attachment; filename=evento_${formattedDate}_${photos.length}fotos.zip`);

      const archive = archiver('zip', { zlib: { level: 5 } });
      archive.pipe(res);

      let addedCount = 0;
      for (let i = 0; i < photos.length; i++) {
        const photo = photos[i];
        const photoNum = String(i + 1).padStart(3, '0');

        const finalUrl = photo.compositeImageUrl || photo.processedImageUrl || '';
        const finalBuffer = await getImageBuffer(finalUrl);
        if (finalBuffer) {
          archive.append(finalBuffer, { name: `foto_${photoNum}.jpg` });
          addedCount++;
        }

        if (includeOriginals) {
          const origBuffer = await getImageBuffer(photo.originalImageUrl || '');
          if (origBuffer) archive.append(origBuffer, { name: `original_${photoNum}.jpg` });
        }
      }

      await archive.finalize();
    } catch (error) {
      console.error("Download ZIP error:", error);
      if (!res.headersSent) res.status(500).json({ message: "Failed to create ZIP file" });
    }
  });

  // Get gallery data for admin panel
  app.get("/api/admin/gallery", async (req, res) => {
    try {
      const { date, configId, configType, limit = "50", offset = "0" } = req.query;
      const conditions: any[] = [];

      if (date) {
        const dateStart = new Date(date as string); dateStart.setHours(0, 0, 0, 0);
        const dateEnd = new Date(date as string); dateEnd.setHours(23, 59, 59, 999);
        conditions.push(gte(transformations.createdAt, dateStart));
        conditions.push(lt(transformations.createdAt, dateEnd));
      }
      if (configId) conditions.push(eq(transformations.configId, parseInt(configId as string)));
      if (configType) conditions.push(eq(transformations.configType, configType as string));

      const results = await db.select().from(transformations)
        .where(conditions.length > 0 ? and(...conditions) : undefined)
        .orderBy(desc(transformations.createdAt))
        .limit(parseInt(limit as string))
        .offset(parseInt(offset as string));

      const totalResult = await db.select({ count: sql`COUNT(*)` }).from(transformations)
        .where(conditions.length > 0 ? and(...conditions) : undefined);

      res.json({ photos: results, total: totalResult[0]?.count || 0 });
    } catch (error: any) {
      console.error("Admin gallery error:", error);
      res.status(500).json({ message: error.message || "Error al obtener galería" });
    }
  });

  // Public gallery by event code (eventConfigurations)
  app.get("/api/gallery/:eventCode", async (req, res) => {
    try {
      const { eventCode } = req.params;
      const [config] = await db.select().from(eventConfigurations).where(eq(eventConfigurations.eventCode, eventCode));
      if (!config) return res.status(404).json({ message: "Evento no encontrado" });

      const photos = await db.select().from(transformations)
        .where(eq(transformations.configId, config.id))
        .orderBy(desc(transformations.createdAt)).limit(200);

      res.json({
        eventName: config.name,
        photos: photos.map(p => ({
          id: p.id, processedImageUrl: p.processedImageUrl,
          compositeImageUrl: p.compositeImageUrl,
          participantName: p.participantName, createdAt: p.createdAt
        }))
      });
    } catch (error: any) {
      console.error("Public gallery error:", error);
      res.status(500).json({ message: error.message || "Error al obtener galería" });
    }
  });

  // Gallery by event code (events table)
  app.get("/api/gallery/event/:eventCode", async (req, res) => {
    try {
      const { eventCode } = req.params;
      const event = await storage.getEventByCode(eventCode);
      if (!event) return res.status(404).json({ message: "Evento no encontrado" });

      const photos = await db.select().from(transformations)
        .where(eq(transformations.eventId, event.id))
        .orderBy(desc(transformations.createdAt)).limit(200);

      res.json({
        event: { name: event.name, clientName: event.clientName, eventDate: event.eventDate },
        photos: photos.map(p => ({
          id: p.id, compositeImageUrl: p.compositeImageUrl,
          processedImageUrl: p.processedImageUrl,
          participantName: p.participantName, createdAt: p.createdAt
        })),
        total: photos.length
      });
    } catch (error) {
      console.error("Event gallery error:", error);
      res.status(500).json({ message: "Error al obtener galería" });
    }
  });

  // Download all photos from event as ZIP
  app.get("/api/gallery/event/:eventCode/download", async (req, res) => {
    try {
      const { eventCode } = req.params;
      const event = await storage.getEventByCode(eventCode);
      if (!event) return res.status(404).json({ message: "Evento no encontrado" });

      const photos = await db.select().from(transformations)
        .where(eq(transformations.eventId, event.id))
        .orderBy(desc(transformations.createdAt));

      if (photos.length === 0) return res.status(404).json({ message: "No hay fotos para descargar" });

      const archive = archiver('zip', { zlib: { level: 5 } });
      res.setHeader('Content-Type', 'application/zip');
      res.setHeader('Content-Disposition', `attachment; filename="${eventCode}-fotos.zip"`);
      archive.pipe(res);

      let photoIndex = 1;
      for (const photo of photos) {
        const imageUrl = photo.compositeImageUrl || photo.processedImageUrl;
        if (imageUrl?.startsWith('/')) {
          const imagePath = path.resolve(process.cwd(), '.' + imageUrl);
          if (existsSync(imagePath)) {
            const filename = photo.participantName
              ? `${String(photoIndex).padStart(3, '0')}-${photo.participantName.replace(/[^a-zA-Z0-9]/g, '_')}.jpg`
              : `foto-${String(photoIndex).padStart(3, '0')}.jpg`;
            archive.file(imagePath, { name: filename });
            photoIndex++;
          }
        }
      }

      await archive.finalize();
    } catch (error) {
      console.error("Download event gallery error:", error);
      if (!res.headersSent) res.status(500).json({ message: "Error al descargar galería" });
    }
  });

  // ─── Operator Downloads ──────────────────────────────────────────

  app.get("/api/operator-downloads/dates", async (_req, res) => {
    try {
      const result = await db.execute(sql`
        SELECT DATE(created_at) as date, COUNT(*) as count
        FROM transformations WHERE processed_image_url IS NOT NULL
        GROUP BY DATE(created_at) ORDER BY DATE(created_at) DESC LIMIT 30
      `);
      res.json(result.rows);
    } catch (error) {
      console.error("Get dates error:", error);
      res.status(500).json({ message: "Error al obtener fechas" });
    }
  });

  app.get("/api/operator-downloads/configs-for-date/:date", async (req, res) => {
    try {
      const { date } = req.params;
      const dateEnd = new Date(date); dateEnd.setHours(23, 59, 59, 999);

      const configs = await db.select({
        id: eventConfigurations.id,
        name: eventConfigurations.name,
        clientId: eventConfigurations.clientId,
        isActive: eventConfigurations.isActive,
        createdAt: eventConfigurations.createdAt,
        updatedAt: eventConfigurations.updatedAt
      })
        .from(eventConfigurations)
        .where(lt(eventConfigurations.createdAt, dateEnd))
        .orderBy(desc(eventConfigurations.updatedAt));

      const dateStart = new Date(date);
      const weekBefore = new Date(dateStart); weekBefore.setDate(weekBefore.getDate() - 7);
      const weekAfter = new Date(dateStart); weekAfter.setDate(weekAfter.getDate() + 7);

      const relevant = configs.filter(c => {
        const u = new Date(c.updatedAt);
        return u >= weekBefore && u <= weekAfter;
      });

      res.json(relevant.length > 0 ? relevant : configs.slice(0, 10));
    } catch (error) {
      console.error("Get configs error:", error);
      res.status(500).json({ message: "Error al obtener configuraciones" });
    }
  });

  app.get("/api/operator-downloads/:date/:configId", async (req, res) => {
    try {
      const { date, configId } = req.params;
      const dateStart = new Date(date); dateStart.setHours(0, 0, 0, 0);
      const dateEnd = new Date(date); dateEnd.setHours(23, 59, 59, 999);

      const photos = await db.select({
        id: transformations.id,
        processedImageUrl: transformations.processedImageUrl,
        createdAt: transformations.createdAt
      })
        .from(transformations)
        .where(and(gte(transformations.createdAt, dateStart), lt(transformations.createdAt, dateEnd)))
        .orderBy(desc(transformations.createdAt));

      if (photos.length === 0) return res.status(404).json({ message: "No hay fotos para esta fecha" });

      const [config] = await db.select().from(eventConfigurations).where(eq(eventConfigurations.id, parseInt(configId))).limit(1);
      if (!config) return res.status(404).json({ message: "Configuración no encontrada" });

      const experienceConfig = (config as any).experienceConfig || {};
      const careerBoxes = Array.isArray(config.careerBoxes) ? config.careerBoxes : [];
      const firstBox = careerBoxes[0] as any;
      const frameImage = experienceConfig.frameImage || firstBox?.boxImage || null;

      const defaultPosition = experienceConfig.defaultPosition || {};
      const configAny = config as any;
      const isPixelMode = defaultPosition.x !== undefined;
      const compositeX = isPixelMode ? defaultPosition.x : (configAny.positionX ?? 50);
      const compositeY = isPixelMode ? defaultPosition.y : (configAny.positionY ?? 50);
      const compositeScale = isPixelMode ? defaultPosition.scale : ((configAny.imageSize ?? 80) / 100);

      let frameBuffer: Buffer | null = null;
      if (frameImage) frameBuffer = await getImageBuffer(frameImage);

      if (!frameBuffer) {
        return res.status(400).json({
          message: "La configuración seleccionada no tiene una caja/marco configurado.",
          error: "NO_FRAME_IMAGE"
        });
      }

      const formattedDate = date.replace(/-/g, '');
      res.setHeader('Content-Type', 'application/zip');
      res.setHeader('Content-Disposition', `attachment; filename=evento_${formattedDate}_${photos.length}fotos_completo.zip`);

      const archive = archiver('zip', { zlib: { level: 5 } });
      archive.pipe(res);

      let addedCount = 0;
      for (let i = 0; i < photos.length; i++) {
        const photoNum = String(i + 1).padStart(3, '0');
        const processedBuffer = await getImageBuffer(photos[i].processedImageUrl || '');
        if (!processedBuffer) continue;

        archive.append(processedBuffer, { name: `originales/figura_${photoNum}.jpg` });

        const compositeBuffer = await compositeBatch({
          aiImageBuffer: processedBuffer,
          frameBuffer,
          usePixelPositioning: isPixelMode,
          x: compositeX,
          y: compositeY,
          scale: compositeScale,
        });

        if (compositeBuffer) {
          archive.append(compositeBuffer, { name: `con_caja/figura_${photoNum}_caja.jpg` });
        }
        addedCount++;
      }

      archive.on('error', (err) => {
        console.error('Archive error:', err);
        if (!res.headersSent) res.status(500).json({ message: "Error al crear el archivo ZIP" });
      });

      await archive.finalize();
    } catch (error) {
      console.error("Operator download error:", error);
      if (!res.headersSent) res.status(500).json({ message: "Error al crear el archivo ZIP" });
    }
  });
}
