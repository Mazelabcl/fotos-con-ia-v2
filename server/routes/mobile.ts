/**
 * Mobile upload and video routes.
 */

import type { Express } from "express";
import type { Server } from "http";
import { WebSocketServer, WebSocket } from "ws";
import { storage } from "../storage";
import { pollPrediction } from "../services/polling";

// In-memory storage for mobile uploads
interface MobileUpload {
  id: string;
  imageData: string;
  timestamp: number;
  deviceInfo: string;
}

const mobileUploads: MobileUpload[] = [];
const wsConnections = new Set<WebSocket>();

async function pollVideoCompletion(predictionId: string, transformationId: number, replicateToken: string) {
  const { promises: fs } = await import('fs');
  const { join } = await import('path');

  const result = await pollPrediction(predictionId, {
    token: replicateToken,
    maxAttempts: 120,
    intervalMs: 5000,
    label: `video-${transformationId}`
  });

  if (result.status === "succeeded" && result.output) {
    const remoteVideoUrl = Array.isArray(result.output) ? result.output[0] : result.output;
    try {
      const videoResponse = await fetch(remoteVideoUrl);
      if (!videoResponse.ok) throw new Error(`Video fetch failed: ${videoResponse.status}`);

      const videoBuffer = Buffer.from(await videoResponse.arrayBuffer());
      if (videoBuffer.length < 1000) throw new Error(`Video too small (${videoBuffer.length} bytes)`);

      const videoFilename = `video-${transformationId}-${Date.now()}.mp4`;
      const videoPath = join(process.cwd(), 'public', 'uploads', videoFilename);
      await fs.writeFile(videoPath, videoBuffer);
      const localVideoUrl = `/uploads/${videoFilename}`;
      await storage.updateTransformationVideo(transformationId, localVideoUrl, "completed");
      console.log(`Video saved for transformation ${transformationId}: ${localVideoUrl}`);
    } catch (saveErr) {
      console.error("Failed to save video locally:", saveErr);
      await storage.updateTransformationVideo(transformationId, remoteVideoUrl, "completed");
    }
  } else {
    await storage.updateTransformationVideo(transformationId, null, "failed");
    console.error(`Video ${result.status} for transformation ${transformationId}: ${result.error}`);
  }
}

export function registerMobileRoutes(app: Express) {

  app.post("/api/mobile-upload", async (req, res) => {
    try {
      const { imageData, timestamp, deviceInfo } = req.body;
      if (!imageData?.startsWith('data:image/')) {
        return res.status(400).json({ message: "Invalid image data" });
      }

      const upload: MobileUpload = {
        id: `mobile-${Date.now()}-${Math.random().toString(36).substring(2)}`,
        imageData, timestamp: timestamp || Date.now(),
        deviceInfo: deviceInfo || 'Unknown device'
      };

      mobileUploads.unshift(upload);
      if (mobileUploads.length > 20) mobileUploads.splice(20);

      const message = JSON.stringify({ type: 'new-mobile-upload', data: upload });
      wsConnections.forEach(ws => {
        if (ws.readyState === WebSocket.OPEN) ws.send(message);
      });

      res.json({ success: true, uploadId: upload.id });
    } catch (error) {
      console.error("Mobile upload error:", error);
      res.status(500).json({ message: "Failed to upload image" });
    }
  });

  app.get("/api/mobile-uploads", (_req, res) => { res.json(mobileUploads); });

  app.delete("/api/mobile-uploads/:id", (req, res) => {
    const index = mobileUploads.findIndex(u => u.id === req.params.id);
    if (index !== -1) {
      mobileUploads.splice(index, 1);
      const message = JSON.stringify({ type: 'mobile-upload-deleted', data: { id: req.params.id } });
      wsConnections.forEach(ws => {
        if (ws.readyState === WebSocket.OPEN) ws.send(message);
      });
      res.json({ success: true });
    } else {
      res.status(404).json({ message: "Upload not found" });
    }
  });

  // ─── Video Generation ────────────────────────────────────────────

  app.post("/api/fpv-create-video", async (req, res) => {
    try {
      const { transformationId, startFrameImage, compositeImage, videoPrompt } = req.body;
      if (!startFrameImage || !compositeImage || !videoPrompt) {
        return res.status(400).json({ message: "Missing required fields" });
      }

      const replicateToken = process.env.REPLICATE_API_TOKEN || process.env.REPLICATE_TOKEN;
      if (!replicateToken) return res.status(500).json({ message: "Replicate API token not configured" });

      await storage.updateTransformationVideo(transformationId, null, "processing");

      const response = await fetch("https://api.replicate.com/v1/models/kwaivgi/kling-v2.5-turbo-pro/predictions", {
        method: "POST",
        headers: { "Authorization": `Token ${replicateToken}`, "Content-Type": "application/json" },
        body: JSON.stringify({
          input: { prompt: videoPrompt, start_image: startFrameImage, end_image: compositeImage, duration: 5, aspect_ratio: "9:16" }
        }),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({ message: "Unknown error" }));
        await storage.updateTransformationVideo(transformationId, null, "failed");
        return res.status(response.status).json({ message: errorData.detail || "Failed to start video generation" });
      }

      const prediction = await response.json();
      await storage.updateTransformationVideo(transformationId, null, "processing", prediction.id);

      // Poll in background
      pollVideoCompletion(prediction.id, transformationId, replicateToken);

      res.json({ predictionId: prediction.id, status: "processing" });
    } catch (error) {
      console.error("Video generation error:", error);
      res.status(500).json({ message: "Failed to start video generation" });
    }
  });

  app.get("/api/fpv-video-status/:transformationId", async (req, res) => {
    try {
      const transformation = await storage.getTransformation(parseInt(req.params.transformationId));
      if (!transformation) return res.status(404).json({ message: "Transformation not found" });
      res.json({
        videoStatus: transformation.videoStatus || "none",
        videoUrl: transformation.videoUrl,
        compositeImageUrl: transformation.compositeImageUrl,
        processedImageUrl: transformation.processedImageUrl
      });
    } catch (error) {
      res.status(500).json({ message: "Failed to check video status" });
    }
  });

  app.get("/api/fpv-share/:transformationId", async (req, res) => {
    try {
      const transformation = await storage.getTransformation(parseInt(req.params.transformationId));
      if (!transformation) return res.status(404).json({ message: "Not found" });
      res.json({
        id: transformation.id,
        compositeImageUrl: transformation.compositeImageUrl,
        videoUrl: transformation.videoUrl,
        videoStatus: transformation.videoStatus || "none",
        createdAt: transformation.createdAt
      });
    } catch (error) {
      res.status(500).json({ message: "Error loading share data" });
    }
  });
}

/** Setup WebSocket server on the HTTP server */
export function setupWebSocket(httpServer: Server) {
  const wss = new WebSocketServer({ server: httpServer, path: '/ws' });

  wss.on('connection', (ws: WebSocket) => {
    console.log('WebSocket client connected');
    wsConnections.add(ws);

    ws.send(JSON.stringify({ type: 'mobile-uploads', data: mobileUploads }));

    ws.on('close', () => { wsConnections.delete(ws); });
    ws.on('error', () => { wsConnections.delete(ws); });
  });
}
