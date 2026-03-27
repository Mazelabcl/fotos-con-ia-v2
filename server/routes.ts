/**
 * Route registration - delegates to modular route files.
 *
 * Previously this was a single 3,748-line file. Now each concern
 * is in its own module under server/routes/.
 */

import type { Express } from "express";
import { createServer, type Server } from "http";
import { registerProcessingRoutes } from "./routes/processing";
import { registerConfigurationRoutes } from "./routes/configurations";
import { registerGalleryRoutes } from "./routes/gallery";
import { registerEventRoutes } from "./routes/events";
import { registerSharingRoutes } from "./routes/sharing";
import { registerTransformationRoutes } from "./routes/transformations";
import { registerMobileRoutes, setupWebSocket } from "./routes/mobile";

export async function registerRoutes(app: Express): Promise<Server> {
  // Register all route modules
  registerProcessingRoutes(app);
  registerConfigurationRoutes(app);
  registerGalleryRoutes(app);
  registerEventRoutes(app);
  registerSharingRoutes(app);
  registerTransformationRoutes(app);
  registerMobileRoutes(app);

  // Create HTTP server and setup WebSocket
  const httpServer = createServer(app);
  setupWebSocket(httpServer);

  return httpServer;
}
