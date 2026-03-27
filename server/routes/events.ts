/**
 * Events management routes.
 */

import type { Express } from "express";
import { storage } from "../storage";
import { insertEventSchema } from "@shared/schema";

function generateEventCode(): string {
  const date = new Date();
  const dateStr = date.toISOString().slice(2, 10).replace(/-/g, '');
  const random = Math.random().toString(36).substring(2, 8).toUpperCase();
  return `EVT-${dateStr}-${random}`;
}

export function registerEventRoutes(app: Express) {

  app.get("/api/events", async (_req, res) => {
    try {
      res.json(await storage.getAllEvents());
    } catch (error) {
      console.error("Get events error:", error);
      res.status(500).json({ message: "Error al obtener eventos" });
    }
  });

  app.get("/api/events/active", async (_req, res) => {
    try {
      const event = await storage.getActiveEvent();
      if (!event) return res.status(404).json({ message: "No hay evento activo" });
      res.json(event);
    } catch (error) {
      console.error("Get active event error:", error);
      res.status(500).json({ message: "Error al obtener evento activo" });
    }
  });

  app.get("/api/events/:id", async (req, res) => {
    try {
      const event = await storage.getEvent(parseInt(req.params.id));
      if (!event) return res.status(404).json({ message: "Evento no encontrado" });
      res.json(event);
    } catch (error) {
      console.error("Get event error:", error);
      res.status(500).json({ message: "Error al obtener evento" });
    }
  });

  app.post("/api/events", async (req, res) => {
    try {
      const eventData = {
        ...req.body,
        eventCode: generateEventCode(),
        status: req.body.status || 'active',
        eventDate: req.body.eventDate ? new Date(req.body.eventDate) : new Date()
      };

      const parseResult = insertEventSchema.safeParse(eventData);
      if (!parseResult.success) {
        return res.status(400).json({ message: "Datos inválidos", errors: parseResult.error.errors });
      }

      const event = await storage.createEvent(parseResult.data);
      res.json({ success: true, event, message: "Evento creado correctamente" });
    } catch (error: any) {
      console.error("Create event error:", error);
      res.status(500).json({ message: error.message || "Error al crear evento" });
    }
  });

  app.patch("/api/events/:id", async (req, res) => {
    try {
      const updated = await storage.updateEvent(parseInt(req.params.id), req.body);
      if (!updated) return res.status(404).json({ message: "Evento no encontrado" });
      res.json({ success: true, event: updated, message: "Evento actualizado correctamente" });
    } catch (error: any) {
      console.error("Update event error:", error);
      res.status(500).json({ message: error.message || "Error al actualizar evento" });
    }
  });

  app.post("/api/events/:id/activate", async (req, res) => {
    try {
      await storage.setActiveEvent(parseInt(req.params.id));
      const event = await storage.getEvent(parseInt(req.params.id));
      res.json({ success: true, event, message: "Evento activado correctamente" });
    } catch (error: any) {
      console.error("Activate event error:", error);
      res.status(500).json({ message: error.message || "Error al activar evento" });
    }
  });
}
