/**
 * Sharing and shareable image routes.
 */

import type { Express } from "express";
import { promises as fs } from "fs";
import { join } from "path";
import { storage } from "../storage";
import { createShareablePolaroid, createShareableBranded } from "../services";

export function registerSharingRoutes(app: Express) {

  // Create shareable polaroid image with QR code
  app.post("/api/create-shareable-polaroid", async (req, res) => {
    try {
      const { aiImageUrl, shareBackgroundImage, shareYPosition } = req.body;
      if (!aiImageUrl) return res.status(400).json({ message: "AI image URL is required" });

      let yPos: number | undefined;
      if (shareYPosition !== undefined && shareYPosition !== null) {
        const parsed = typeof shareYPosition === 'number' ? shareYPosition : parseInt(shareYPosition);
        if (!isNaN(parsed)) yPos = parsed;
      }

      const result = await createShareablePolaroid(aiImageUrl, req, {
        backgroundImage: shareBackgroundImage,
        yPosition: yPos,
      });

      return res.json(result);
    } catch (error: any) {
      console.error("Shareable polaroid error:", error);
      return res.status(500).json({ message: error.message || "Failed to create shareable polaroid" });
    }
  });

  // Create shareable aidentiy image with QR code
  app.post("/api/create-shareable-aidentiy", async (req, res) => {
    try {
      const { aiImageUrl } = req.body;
      if (!aiImageUrl) return res.status(400).json({ message: "AI image URL is required" });

      const config = await storage.getActiveAidentiyConfiguration();
      if (!config) return res.status(404).json({ message: "No active Aidentiy configuration found" });

      const result = await createShareableBranded(aiImageUrl, {
        brandShares: config.brandShares,
        shareBackgroundImage: config.shareBackgroundImage,
        shareOverlayImage: config.shareOverlayImage,
        positionX: config.positionX,
        positionY: config.positionY,
        imageSize: config.imageSize,
      }, req);

      return res.json(result);
    } catch (error: any) {
      console.error("Shareable aidentiy error:", error);
      return res.status(500).json({ message: error.message || "Failed to create shareable image" });
    }
  });

  // Serve shared images
  app.get("/shared/:filename", async (req, res) => {
    try {
      const { filename } = req.params;
      const tempPath = join(process.cwd(), 'temp', filename);
      await fs.access(tempPath);
      res.setHeader('Content-Type', 'image/jpeg');
      res.setHeader('Cache-Control', 'public, max-age=86400');
      res.sendFile(tempPath);
    } catch (error) {
      res.status(404).json({ message: "Shared image not found" });
    }
  });
}
