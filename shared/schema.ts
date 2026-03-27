import { pgTable, text, serial, timestamp, json, boolean, integer } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  username: text("username").notNull().unique(),
  password: text("password").notNull(),
});

export const transformations = pgTable("transformations", {
  id: serial("id").primaryKey(),
  originalImageUrl: text("original_image_url").notNull(),
  processedImageUrl: text("processed_image_url").notNull(),
  compositeImageUrl: text("composite_image_url"),
  videoUrl: text("video_url"),
  videoStatus: text("video_status"),
  videoPredictionId: text("video_prediction_id"),
  selectedAnswer: integer("selected_answer"),
  prompt: text("prompt").notNull(),
  model: text("model").notNull(),
  aspectRatio: text("aspect_ratio").notNull(),
  safetyTolerance: text("safety_tolerance").notNull(),
  configId: integer("config_id"),
  configType: text("config_type"),
  participantName: text("participant_name"),
  selectedItems: json("selected_items"),
  eventId: integer("event_id"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// Events table - top-level event management
export const events = pgTable("events", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(), // "Medtronic Conference 2026"
  clientName: text("client_name").notNull(), // "Medtronic"
  eventDate: timestamp("event_date").notNull(),
  experienceType: text("experience_type").notNull(), // "event-experience-items-name", "iris-enhanced", etc.
  configId: integer("config_id"), // Optional: link to specific configuration
  eventCode: text("event_code").notNull().unique(), // "EVT-260114-XXXX" for public gallery
  status: text("status").notNull().default("active"), // "active", "completed", "cancelled"
  notes: text("notes"), // Optional notes for operator
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

// Keep existing schema but store minimal data
export const eventConfigurations = pgTable("event_configurations", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  uiConfig: json("ui_config").notNull(),
  experienceConfig: json("experience_config").notNull(),
  careerBoxes: json("career_boxes").notNull(), // Only essential box data
  isActive: boolean("is_active").default(false),
  clientId: text("client_id"), // New field for client isolation
  eventCode: text("event_code"), // Unique code for public gallery access
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const bravectoConfigurations = pgTable("bravecto_configurations", {
  id: serial("id").primaryKey(),
  name: text("name").notNull().default("Default Configuration"),
  soloPrompts: json("solo_prompts").notNull(),
  petPrompts: json("pet_prompts").notNull(),
  aspectRatio: text("aspect_ratio").notNull().default("match_input_image"),
  safetyTolerance: integer("safety_tolerance").notNull().default(1),
  selectedModel: text("selected_model").notNull().default("flux-kontext-pro"),
  backgroundImages: json("background_images").notNull().default("[]"),
  includeBackgroundReplacement: boolean("include_background_replacement").notNull().default(false),
  interfaceBackgroundImage: text("interface_background_image"),
  customTexts: json("custom_texts").notNull().default("{}"),
  customColors: json("custom_colors").notNull().default("{}"),
  // Advanced generation parameters
  guidanceScale: json("guidance_scale").notNull().default("1.2"),
  numInferenceSteps: integer("num_inference_steps").notNull().default(30),
  seedValue: integer("seed_value"),
  isActive: boolean("is_active").default(false),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const aidentiyConfigurations = pgTable("aidentiy_configurations", {
  id: serial("id").primaryKey(),
  name: text("name").notNull().default("Default Configuration"),
  prompts: json("prompts").notNull(),
  aspectRatio: text("aspect_ratio").notNull().default("match_input_image"),
  safetyTolerance: integer("safety_tolerance").notNull().default(1),
  selectedModel: text("selected_model").notNull().default("flux-kontext-pro"),
  includeBackgroundReplacement: boolean("include_background_replacement").notNull().default(false),
  // Interface styling (1080x1920)
  interfaceBackgroundImage: text("interface_background_image"),
  customTexts: json("custom_texts").notNull().default("{}"),
  customColors: json("custom_colors").notNull().default("{}"),
  buttonColor: text("button_color").notNull().default("#3b82f6"),
  buttonTextColor: text("button_text_color").notNull().default("#ffffff"),
  // Download branding (1200x1800)
  downloadBackgroundImage: text("download_background_image"),
  downloadOverlayImage: text("download_overlay_image"),
  brandDownloads: boolean("brand_downloads").notNull().default(false),
  // Share branding (1200x1800)
  shareBackgroundImage: text("share_background_image"),
  shareOverlayImage: text("share_overlay_image"),
  brandShares: boolean("brand_shares").notNull().default(true),
  // Positioning settings (percentage-based)
  positionX: integer("position_x").notNull().default(50),
  positionY: integer("position_y").notNull().default(50),
  imageSize: integer("image_size").notNull().default(80),
  // Advanced generation parameters
  guidanceScale: json("guidance_scale").notNull().default("1.2"),
  numInferenceSteps: integer("num_inference_steps").notNull().default(30),
  seedValue: integer("seed_value"),
  isActive: boolean("is_active").default(false),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const formPhotoVideoConfigurations = pgTable("form_photo_video_configurations", {
  id: serial("id").primaryKey(),
  name: text("name").notNull().default("Default Configuration"),
  question: text("question").notNull().default("¿Cuál es tu estilo?"),
  answerConfigs: json("answer_configs").notNull().default(JSON.stringify([
    { answer: "Opción 1", answerImage: "", imagePrompt: "", videoPrompt: "", backgroundImage: "", startFrameImage: "", positionX: 50, positionY: 50, imageSize: 80 },
    { answer: "Opción 2", answerImage: "", imagePrompt: "", videoPrompt: "", backgroundImage: "", startFrameImage: "", positionX: 50, positionY: 50, imageSize: 80 },
    { answer: "Opción 3", answerImage: "", imagePrompt: "", videoPrompt: "", backgroundImage: "", startFrameImage: "", positionX: 50, positionY: 50, imageSize: 80 },
    { answer: "Opción 4", answerImage: "", imagePrompt: "", videoPrompt: "", backgroundImage: "", startFrameImage: "", positionX: 50, positionY: 50, imageSize: 80 },
  ])),
  selectedModel: text("selected_model").notNull().default("flux-kontext-pro"),
  aspectRatio: text("aspect_ratio").notNull().default("match_input_image"),
  safetyTolerance: integer("safety_tolerance").notNull().default(1),
  fontColor: text("font_color").notNull().default("#ffffff"),
  buttonColor: text("button_color").notNull().default("#6366f1"),
  buttonTextColor: text("button_text_color").notNull().default("#ffffff"),
  interfaceBackgroundImage: text("interface_background_image"),
  isActive: boolean("is_active").default(false),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const insertUserSchema = createInsertSchema(users).pick({
  username: true,
  password: true,
});

export const insertTransformationSchema = createInsertSchema(transformations).pick({
  originalImageUrl: true,
  processedImageUrl: true,
  compositeImageUrl: true,
  videoUrl: true,
  videoStatus: true,
  videoPredictionId: true,
  selectedAnswer: true,
  prompt: true,
  model: true,
  aspectRatio: true,
  safetyTolerance: true,
  configId: true,
  configType: true,
  participantName: true,
  selectedItems: true,
  eventId: true,
});

export const insertEventSchema = createInsertSchema(events).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertEventConfigurationSchema = createInsertSchema(eventConfigurations).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertBravectoConfigurationSchema = createInsertSchema(bravectoConfigurations).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertAidentiyConfigurationSchema = createInsertSchema(aidentiyConfigurations).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertFormPhotoVideoConfigurationSchema = createInsertSchema(formPhotoVideoConfigurations).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof users.$inferSelect;
export type InsertTransformation = z.infer<typeof insertTransformationSchema>;
export type Transformation = typeof transformations.$inferSelect;
export type EventConfiguration = typeof eventConfigurations.$inferSelect;
export type InsertEventConfiguration = z.infer<typeof insertEventConfigurationSchema>;
export type BravectoConfiguration = typeof bravectoConfigurations.$inferSelect;
export type InsertBravectoConfiguration = z.infer<typeof insertBravectoConfigurationSchema>;
export type AidentiyConfiguration = typeof aidentiyConfigurations.$inferSelect;
export type InsertAidentiyConfiguration = z.infer<typeof insertAidentiyConfigurationSchema>;
export type FormPhotoVideoConfiguration = typeof formPhotoVideoConfigurations.$inferSelect;
export type InsertFormPhotoVideoConfiguration = z.infer<typeof insertFormPhotoVideoConfigurationSchema>;
export type Event = typeof events.$inferSelect;
export type InsertEvent = z.infer<typeof insertEventSchema>;
