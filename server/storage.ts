import { users, transformations, eventConfigurations, bravectoConfigurations, aidentiyConfigurations, formPhotoVideoConfigurations, events, type User, type InsertUser, type Transformation, type InsertTransformation, type EventConfiguration, type InsertEventConfiguration, type BravectoConfiguration, type InsertBravectoConfiguration, type AidentiyConfiguration, type InsertAidentiyConfiguration, type FormPhotoVideoConfiguration, type InsertFormPhotoVideoConfiguration, type Event, type InsertEvent } from "@shared/schema";
import { db } from "./db";
import { eq, desc, asc, count, and } from "drizzle-orm";

export interface IStorage {
  getUser(id: number): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  createTransformation(transformation: InsertTransformation): Promise<Transformation>;
  updateTransformationComposite(id: number, compositeImageUrl: string): Promise<Transformation | undefined>;
  getRecentTransformations(limit?: number): Promise<Transformation[]>;
  getTransformationsWithPagination(limit: number, offset: number, order: string): Promise<{transformations: Transformation[], total: number}>;
  saveEventConfiguration(config: InsertEventConfiguration): Promise<EventConfiguration>;
  getEventConfiguration(id: number): Promise<EventConfiguration | undefined>;
  getActiveEventConfiguration(): Promise<EventConfiguration | undefined>;
  updateEventConfiguration(id: number, config: Partial<InsertEventConfiguration>): Promise<EventConfiguration | undefined>;
  setActiveEventConfiguration(id: number): Promise<void>;
  saveBravectoConfiguration(config: InsertBravectoConfiguration): Promise<BravectoConfiguration>;
  getBravectoConfiguration(id: number): Promise<BravectoConfiguration | undefined>;
  getActiveBravectoConfiguration(): Promise<BravectoConfiguration | undefined>;
  updateBravectoConfiguration(id: number, config: Partial<InsertBravectoConfiguration>): Promise<BravectoConfiguration | undefined>;
  setActiveBravectoConfiguration(id: number): Promise<void>;
  saveAidentiyConfiguration(config: InsertAidentiyConfiguration): Promise<AidentiyConfiguration>;
  getAidentiyConfiguration(id: number): Promise<AidentiyConfiguration | undefined>;
  getActiveAidentiyConfiguration(): Promise<AidentiyConfiguration | undefined>;
  updateAidentiyConfiguration(id: number, config: Partial<InsertAidentiyConfiguration>): Promise<AidentiyConfiguration | undefined>;
  setActiveAidentiyConfiguration(id: number): Promise<void>;
  saveFormPhotoVideoConfiguration(config: InsertFormPhotoVideoConfiguration): Promise<FormPhotoVideoConfiguration>;
  getFormPhotoVideoConfiguration(id: number): Promise<FormPhotoVideoConfiguration | undefined>;
  getActiveFormPhotoVideoConfiguration(): Promise<FormPhotoVideoConfiguration | undefined>;
  updateFormPhotoVideoConfiguration(id: number, config: Partial<InsertFormPhotoVideoConfiguration>): Promise<FormPhotoVideoConfiguration | undefined>;
  setActiveFormPhotoVideoConfiguration(id: number): Promise<void>;
  updateTransformationVideo(id: number, videoUrl: string | null, videoStatus: string, videoPredictionId?: string): Promise<Transformation | undefined>;
  getTransformation(id: number): Promise<Transformation | undefined>;
  // Events
  createEvent(event: InsertEvent): Promise<Event>;
  getEvent(id: number): Promise<Event | undefined>;
  getEventByCode(code: string): Promise<Event | undefined>;
  getEventByConfig(configType: string, configId: number): Promise<Event | undefined>;
  getAllEvents(): Promise<Event[]>;
  getActiveEvent(): Promise<Event | undefined>;
  updateEvent(id: number, event: Partial<InsertEvent>): Promise<Event | undefined>;
  setActiveEvent(id: number): Promise<void>;
}

export class DatabaseStorage implements IStorage {
  async getUser(id: number): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user || undefined;
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.username, username));
    return user || undefined;
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const [user] = await db
      .insert(users)
      .values(insertUser)
      .returning();
    return user;
  }

  async createTransformation(insertTransformation: InsertTransformation): Promise<Transformation> {
    const [transformation] = await db
      .insert(transformations)
      .values(insertTransformation)
      .returning();
    return transformation;
  }

  async updateTransformationComposite(id: number, compositeImageUrl: string): Promise<Transformation | undefined> {
    const [updated] = await db
      .update(transformations)
      .set({ compositeImageUrl })
      .where(eq(transformations.id, id))
      .returning();
    return updated || undefined;
  }

  async getRecentTransformations(limit: number = 10): Promise<Transformation[]> {
    return await db
      .select()
      .from(transformations)
      .orderBy(desc(transformations.createdAt))
      .limit(limit);
  }

  async getTransformationsWithPagination(limit: number, offset: number, order: string): Promise<{transformations: Transformation[], total: number}> {
    const orderBy = order === 'desc' ? desc(transformations.createdAt) : asc(transformations.createdAt);
    
    const [transformationsList, totalResult] = await Promise.all([
      db
        .select()
        .from(transformations)
        .orderBy(orderBy)
        .limit(limit)
        .offset(offset),
      db
        .select({ count: count() })
        .from(transformations)
    ]);

    return {
      transformations: transformationsList,
      total: totalResult[0].count
    };
  }

  async saveEventConfiguration(config: InsertEventConfiguration): Promise<EventConfiguration> {
    const [eventConfig] = await db
      .insert(eventConfigurations)
      .values(config)
      .returning();
    return eventConfig;
  }

  async getEventConfiguration(id: number): Promise<EventConfiguration | undefined> {
    const [config] = await db.select().from(eventConfigurations).where(eq(eventConfigurations.id, id));
    return config || undefined;
  }

  async getActiveEventConfiguration(): Promise<EventConfiguration | undefined> {
    const [config] = await db.select().from(eventConfigurations).where(eq(eventConfigurations.isActive, true));
    return config || undefined;
  }

  async updateEventConfiguration(id: number, config: Partial<InsertEventConfiguration>): Promise<EventConfiguration | undefined> {
    const [updated] = await db
      .update(eventConfigurations)
      .set({ ...config, updatedAt: new Date() })
      .where(eq(eventConfigurations.id, id))
      .returning();
    return updated || undefined;
  }

  async setActiveEventConfiguration(id: number): Promise<void> {
    // First deactivate all configurations
    await db.update(eventConfigurations).set({ isActive: false });
    // Then activate the specified one
    await db.update(eventConfigurations).set({ isActive: true }).where(eq(eventConfigurations.id, id));
  }

  async saveBravectoConfiguration(config: InsertBravectoConfiguration): Promise<BravectoConfiguration> {
    const [bravectoConfig] = await db
      .insert(bravectoConfigurations)
      .values(config)
      .returning();
    return bravectoConfig;
  }

  async getBravectoConfiguration(id: number): Promise<BravectoConfiguration | undefined> {
    const [config] = await db.select().from(bravectoConfigurations).where(eq(bravectoConfigurations.id, id));
    return config || undefined;
  }

  async getActiveBravectoConfiguration(): Promise<BravectoConfiguration | undefined> {
    const [config] = await db.select().from(bravectoConfigurations).where(eq(bravectoConfigurations.isActive, true));
    return config || undefined;
  }

  async updateBravectoConfiguration(id: number, config: Partial<InsertBravectoConfiguration>): Promise<BravectoConfiguration | undefined> {
    const [updated] = await db
      .update(bravectoConfigurations)
      .set({ ...config, updatedAt: new Date() })
      .where(eq(bravectoConfigurations.id, id))
      .returning();
    return updated || undefined;
  }

  async setActiveBravectoConfiguration(id: number): Promise<void> {
    // First deactivate all configurations
    await db.update(bravectoConfigurations).set({ isActive: false });
    // Then activate the specified one
    await db.update(bravectoConfigurations).set({ isActive: true }).where(eq(bravectoConfigurations.id, id));
  }

  async saveAidentiyConfiguration(config: InsertAidentiyConfiguration): Promise<AidentiyConfiguration> {
    const [aidentiyConfig] = await db
      .insert(aidentiyConfigurations)
      .values(config)
      .returning();
    return aidentiyConfig;
  }

  async getAidentiyConfiguration(id: number): Promise<AidentiyConfiguration | undefined> {
    const [config] = await db.select().from(aidentiyConfigurations).where(eq(aidentiyConfigurations.id, id));
    return config || undefined;
  }

  async getActiveAidentiyConfiguration(): Promise<AidentiyConfiguration | undefined> {
    const [config] = await db.select().from(aidentiyConfigurations).where(eq(aidentiyConfigurations.isActive, true));
    return config || undefined;
  }

  async updateAidentiyConfiguration(id: number, config: Partial<InsertAidentiyConfiguration>): Promise<AidentiyConfiguration | undefined> {
    const [updated] = await db
      .update(aidentiyConfigurations)
      .set({ ...config, updatedAt: new Date() })
      .where(eq(aidentiyConfigurations.id, id))
      .returning();
    return updated || undefined;
  }

  async setActiveAidentiyConfiguration(id: number): Promise<void> {
    await db.update(aidentiyConfigurations).set({ isActive: false });
    await db.update(aidentiyConfigurations).set({ isActive: true }).where(eq(aidentiyConfigurations.id, id));
  }

  async saveFormPhotoVideoConfiguration(config: InsertFormPhotoVideoConfiguration): Promise<FormPhotoVideoConfiguration> {
    const [fpvConfig] = await db.insert(formPhotoVideoConfigurations).values(config).returning();
    return fpvConfig;
  }

  async getFormPhotoVideoConfiguration(id: number): Promise<FormPhotoVideoConfiguration | undefined> {
    const [config] = await db.select().from(formPhotoVideoConfigurations).where(eq(formPhotoVideoConfigurations.id, id));
    return config || undefined;
  }

  async getActiveFormPhotoVideoConfiguration(): Promise<FormPhotoVideoConfiguration | undefined> {
    const [config] = await db.select().from(formPhotoVideoConfigurations)
      .where(eq(formPhotoVideoConfigurations.isActive, true))
      .orderBy(desc(formPhotoVideoConfigurations.updatedAt))
      .limit(1);
    return config || undefined;
  }

  async updateFormPhotoVideoConfiguration(id: number, config: Partial<InsertFormPhotoVideoConfiguration>): Promise<FormPhotoVideoConfiguration | undefined> {
    const { createdAt, updatedAt, id: _id, ...safeConfig } = config as any;
    delete safeConfig.isActive;
    const [updated] = await db
      .update(formPhotoVideoConfigurations)
      .set({ ...safeConfig, updatedAt: new Date() })
      .where(eq(formPhotoVideoConfigurations.id, id))
      .returning();
    return updated || undefined;
  }

  async setActiveFormPhotoVideoConfiguration(id: number): Promise<void> {
    await db.update(formPhotoVideoConfigurations).set({ isActive: false });
    await db.update(formPhotoVideoConfigurations).set({ isActive: true }).where(eq(formPhotoVideoConfigurations.id, id));
  }

  async updateTransformationVideo(id: number, videoUrl: string | null, videoStatus: string, videoPredictionId?: string): Promise<Transformation | undefined> {
    const updateData: any = { videoStatus, videoUrl };
    if (videoPredictionId) updateData.videoPredictionId = videoPredictionId;
    const [updated] = await db
      .update(transformations)
      .set(updateData)
      .where(eq(transformations.id, id))
      .returning();
    return updated || undefined;
  }

  async getTransformation(id: number): Promise<Transformation | undefined> {
    const [t] = await db.select().from(transformations).where(eq(transformations.id, id));
    return t || undefined;
  }

  // Events management
  async createEvent(insertEvent: InsertEvent): Promise<Event> {
    const [event] = await db
      .insert(events)
      .values(insertEvent)
      .returning();
    return event;
  }

  async getEvent(id: number): Promise<Event | undefined> {
    const [event] = await db.select().from(events).where(eq(events.id, id));
    return event || undefined;
  }

  async getEventByCode(code: string): Promise<Event | undefined> {
    const [event] = await db.select().from(events).where(eq(events.eventCode, code));
    return event || undefined;
  }

  async getEventByConfig(configType: string, configId: number): Promise<Event | undefined> {
    const [event] = await db
      .select()
      .from(events)
      .where(and(
        eq(events.experienceType, configType),
        eq(events.configId, configId)
      ));
    return event || undefined;
  }

  async getAllEvents(): Promise<Event[]> {
    return await db.select().from(events).orderBy(desc(events.eventDate));
  }

  async getActiveEvent(): Promise<Event | undefined> {
    const [event] = await db.select().from(events).where(eq(events.status, 'active'));
    return event || undefined;
  }

  async updateEvent(id: number, event: Partial<InsertEvent>): Promise<Event | undefined> {
    const [updated] = await db
      .update(events)
      .set({ ...event, updatedAt: new Date() })
      .where(eq(events.id, id))
      .returning();
    return updated || undefined;
  }

  async setActiveEvent(id: number): Promise<void> {
    // First set all events to completed
    await db.update(events).set({ status: 'completed' }).where(eq(events.status, 'active'));
    // Then activate the specified one
    await db.update(events).set({ status: 'active' }).where(eq(events.id, id));
  }
}

export const storage = new DatabaseStorage();
