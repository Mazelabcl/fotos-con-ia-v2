/**
 * Configuration routes: CRUD for all configuration types.
 */

import type { Express } from "express";
import { db } from "../db";
import { storage } from "../storage";
import { eventConfigurations, events, bravectoConfigurations, aidentiyConfigurations, formPhotoVideoConfigurations } from "@shared/schema";
import { eq, and, desc } from "drizzle-orm";
import { saveImageFromBase64 } from "../upload";

export function registerConfigurationRoutes(app: Express) {

  // ─── Image Upload ────────────────────────────────────────────────

  app.post("/api/upload-image", async (req, res) => {
    try {
      const { imageData, prefix = 'config' } = req.body;
      if (!imageData) return res.status(400).json({ message: "No image data provided" });
      const imageUrl = await saveImageFromBase64(imageData, prefix);
      res.json({ imageUrl });
    } catch (error) {
      console.error("Image upload error:", error);
      res.status(500).json({ message: "Failed to upload image" });
    }
  });

  app.post("/api/fpv-upload-image", async (req, res) => {
    try {
      const { image } = req.body;
      if (!image || !image.startsWith('data:')) {
        return res.status(400).json({ message: "Missing or invalid image data" });
      }
      const filename = `fpv-config-${Date.now()}-${Math.random().toString(36).substring(2, 8)}.jpg`;
      const savedPath = await saveImageFromBase64(image, filename);
      res.json({ imageUrl: savedPath });
    } catch (error) {
      console.error("FPV image upload error:", error);
      res.status(500).json({ message: "Failed to upload image" });
    }
  });

  // ─── Event Configurations ────────────────────────────────────────

  app.post("/api/event-configurations", async (req, res) => {
    try {
      const configData = { ...req.body };

      if (!configData.eventCode) {
        const randomPart = Math.random().toString(36).substring(2, 8).toUpperCase();
        const datePart = new Date().toISOString().slice(2, 10).replace(/-/g, '');
        configData.eventCode = `EVT-${datePart}-${randomPart}`;
      }

      const result = await db.transaction(async (tx) => {
        if (configData.isActive && configData.clientId) {
          await tx.update(eventConfigurations)
            .set({ isActive: false })
            .where(and(eq(eventConfigurations.isActive, true), eq(eventConfigurations.clientId, configData.clientId)));
        } else if (configData.isActive) {
          await tx.update(eventConfigurations).set({ isActive: false }).where(eq(eventConfigurations.isActive, true));
        }

        const [configuration] = await tx.insert(eventConfigurations).values({ ...configData, updatedAt: new Date() }).returning();

        const eventCode = configData.eventCode || `EVT-${new Date().toISOString().slice(2, 10).replace(/-/g, '')}-${Math.random().toString(36).substring(2, 8).toUpperCase()}`;
        const [event] = await tx.insert(events).values({
          name: configData.name || `Evento ${configuration.id}`,
          clientName: configData.clientId || 'Sin cliente',
          eventDate: new Date(),
          experienceType: 'event-experience',
          configId: configuration.id,
          eventCode,
          status: configData.isActive ? 'active' : 'draft',
          notes: null
        }).returning();

        return { configuration, event };
      });

      res.json({
        id: result.configuration.id,
        name: result.configuration.name,
        eventCode: result.event.eventCode,
        galleryUrl: `/gallery/event/${result.event.eventCode}`,
        message: "Configuration saved successfully"
      });
    } catch (error) {
      console.error("Save config error:", error);
      res.status(500).json({ message: error instanceof Error ? error.message : "Failed to save configuration" });
    }
  });

  app.get("/api/event-configurations", async (req, res) => {
    try {
      const clientId = req.query.client as string;
      const fields = {
        id: eventConfigurations.id,
        name: eventConfigurations.name,
        clientId: eventConfigurations.clientId,
        isActive: eventConfigurations.isActive,
        eventCode: eventConfigurations.eventCode,
        createdAt: eventConfigurations.createdAt,
        updatedAt: eventConfigurations.updatedAt
      };

      const configurations = clientId
        ? await db.select(fields).from(eventConfigurations).where(eq(eventConfigurations.clientId, clientId)).orderBy(desc(eventConfigurations.updatedAt))
        : await db.select(fields).from(eventConfigurations).orderBy(desc(eventConfigurations.updatedAt));

      res.json(configurations);
    } catch (error) {
      console.error("Get configurations error:", error);
      res.status(500).json({ message: "Failed to fetch configurations" });
    }
  });

  app.get("/api/event-configurations/active", async (req, res) => {
    try {
      const clientId = req.query.client as string;

      if (clientId) {
        const [clientConfig] = await db.select().from(eventConfigurations)
          .where(and(eq(eventConfigurations.isActive, true), eq(eventConfigurations.clientId, clientId)))
          .limit(1);
        if (clientConfig) return res.json(clientConfig);
        return res.status(404).json({ message: `No active configuration found for ${clientId}` });
      }

      const [activeConfig] = await db.select().from(eventConfigurations).where(eq(eventConfigurations.isActive, true)).limit(1);
      if (!activeConfig) return res.status(404).json({ message: "No active configuration found" });
      res.json(activeConfig);
    } catch (error) {
      console.error("Get active config error:", error);
      res.status(500).json({ message: "Failed to fetch active configuration" });
    }
  });

  app.get("/api/event-configurations/:id", async (req, res) => {
    try {
      const [config] = await db.select().from(eventConfigurations).where(eq(eventConfigurations.id, parseInt(req.params.id))).limit(1);
      if (!config) return res.status(404).json({ message: "Configuration not found" });
      res.json(config);
    } catch (error) {
      console.error("Get config error:", error);
      res.status(500).json({ message: "Failed to fetch configuration" });
    }
  });

  app.put("/api/event-configurations/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const updateData = req.body;

      const result = await db.transaction(async (tx) => {
        if (updateData.isActive && updateData.clientId) {
          await tx.update(eventConfigurations).set({ isActive: false })
            .where(and(eq(eventConfigurations.isActive, true), eq(eventConfigurations.clientId, updateData.clientId)));
        } else if (updateData.isActive) {
          await tx.update(eventConfigurations).set({ isActive: false }).where(eq(eventConfigurations.isActive, true));
        }

        const [configuration] = await tx.update(eventConfigurations)
          .set({ ...updateData, updatedAt: new Date() })
          .where(eq(eventConfigurations.id, id))
          .returning();
        return configuration;
      });

      if (!result) return res.status(404).json({ message: "Configuration not found" });
      res.json(result);
    } catch (error) {
      console.error("Update config error:", error);
      res.status(500).json({ message: "Failed to update configuration" });
    }
  });

  app.delete("/api/event-configurations/:id", async (req, res) => {
    try {
      const [deleted] = await db.delete(eventConfigurations).where(eq(eventConfigurations.id, parseInt(req.params.id))).returning();
      if (!deleted) return res.status(404).json({ message: "Configuration not found" });
      res.json({ message: "Configuration deleted successfully" });
    } catch (error) {
      console.error("Delete config error:", error);
      res.status(500).json({ message: "Failed to delete configuration" });
    }
  });

  // ─── Bravecto Configurations ─────────────────────────────────────

  app.post("/api/bravecto-config", async (req, res) => {
    try {
      const config = req.body;
      const existingActive = await storage.getActiveBravectoConfiguration();
      if (existingActive) await storage.updateBravectoConfiguration(existingActive.id, { isActive: false });

      const savedConfig = await storage.saveBravectoConfiguration({ ...config, isActive: true });

      const eventCode = `EVT-BRV-${savedConfig.id}-${Math.random().toString(36).substring(2, 6).toUpperCase()}`;
      const event = await storage.createEvent({
        name: config.name || `Bravecto ${savedConfig.id}`,
        clientName: 'Bravecto', eventDate: new Date(), experienceType: 'bravecto',
        configId: savedConfig.id, eventCode, status: 'active', notes: null
      });

      res.json({ ...savedConfig, eventCode: event.eventCode, galleryUrl: `/gallery/event/${event.eventCode}` });
    } catch (error) {
      console.error("Save bravecto config error:", error);
      res.status(500).json({ message: "Failed to save configuration" });
    }
  });

  app.get("/api/bravecto-config", async (_req, res) => {
    try { res.json(await storage.getActiveBravectoConfiguration()); }
    catch (error) { res.status(500).json({ message: "Failed to load configuration" }); }
  });

  app.put("/api/bravecto-config/:id", async (req, res) => {
    try {
      const updated = await storage.updateBravectoConfiguration(parseInt(req.params.id), req.body);
      if (updated) res.json(updated);
      else res.status(404).json({ message: "Configuration not found" });
    } catch (error) {
      res.status(500).json({ message: "Failed to update configuration" });
    }
  });

  // ─── Aidentiy Configurations ─────────────────────────────────────

  app.post("/api/aidentiy-config", async (req, res) => {
    try {
      const config = req.body;
      const existingActive = await storage.getActiveAidentiyConfiguration();
      if (existingActive) await storage.updateAidentiyConfiguration(existingActive.id, { isActive: false });

      const savedConfig = await storage.saveAidentiyConfiguration({ ...config, isActive: true });

      const eventCode = `EVT-AID-${savedConfig.id}-${Math.random().toString(36).substring(2, 6).toUpperCase()}`;
      const event = await storage.createEvent({
        name: config.name || `Aidentiy ${savedConfig.id}`,
        clientName: 'Aidentiy', eventDate: new Date(), experienceType: 'aidentiy',
        configId: savedConfig.id, eventCode, status: 'active', notes: null
      });

      res.json({ ...savedConfig, eventCode: event.eventCode, galleryUrl: `/gallery/event/${event.eventCode}` });
    } catch (error) {
      console.error("Save aidentiy config error:", error);
      res.status(500).json({ message: "Failed to save configuration" });
    }
  });

  app.get("/api/aidentiy-config", async (_req, res) => {
    try { res.json(await storage.getActiveAidentiyConfiguration()); }
    catch (error) { res.status(500).json({ message: "Failed to load configuration" }); }
  });

  app.put("/api/aidentiy-config/:id", async (req, res) => {
    try {
      const updated = await storage.updateAidentiyConfiguration(parseInt(req.params.id), req.body);
      if (updated) res.json(updated);
      else res.status(404).json({ message: "Configuration not found" });
    } catch (error) {
      res.status(500).json({ message: "Failed to update configuration" });
    }
  });

  // ─── Form-Photo-Video Configurations ─────────────────────────────

  app.post("/api/fpv-config", async (req, res) => {
    try {
      const config = req.body;
      await db.update(formPhotoVideoConfigurations).set({ isActive: false });
      const savedConfig = await storage.saveFormPhotoVideoConfiguration({ ...config, isActive: true });

      const eventCode = `EVT-FPV-${savedConfig.id}-${Math.random().toString(36).substring(2, 6).toUpperCase()}`;
      const event = await storage.createEvent({
        name: config.name || `Form-Photo-Video ${savedConfig.id}`,
        clientName: 'Form-Photo-Video', eventDate: new Date(), experienceType: 'form-photo-video',
        configId: savedConfig.id, eventCode, status: 'active', notes: null
      });

      res.json({ ...savedConfig, eventCode: event.eventCode, galleryUrl: `/gallery/event/${event.eventCode}` });
    } catch (error) {
      console.error("Save FPV config error:", error);
      res.status(500).json({ message: "Failed to save configuration" });
    }
  });

  app.get("/api/fpv-config", async (_req, res) => {
    try {
      let config = await storage.getActiveFormPhotoVideoConfiguration();
      if (!config) {
        const [latest] = await db.select().from(formPhotoVideoConfigurations).orderBy(desc(formPhotoVideoConfigurations.id)).limit(1);
        if (latest) {
          await db.update(formPhotoVideoConfigurations).set({ isActive: false });
          await db.update(formPhotoVideoConfigurations).set({ isActive: true }).where(eq(formPhotoVideoConfigurations.id, latest.id));
          config = { ...latest, isActive: true };
        }
      }
      res.json(config || null);
    } catch (error) {
      res.status(500).json({ message: "Failed to load configuration" });
    }
  });

  app.put("/api/fpv-config/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const updated = await storage.updateFormPhotoVideoConfiguration(id, req.body);
      if (updated) {
        await db.update(formPhotoVideoConfigurations).set({ isActive: false });
        await db.update(formPhotoVideoConfigurations).set({ isActive: true }).where(eq(formPhotoVideoConfigurations.id, id));
        res.json({ ...updated, isActive: true });
      } else {
        res.status(404).json({ message: "Configuration not found" });
      }
    } catch (error) {
      res.status(500).json({ message: "Failed to update configuration" });
    }
  });
}
