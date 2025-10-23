import { 
  type User, 
  type InsertUser,
  type ReadingHistory,
  type InsertReadingHistory,
  type Bookmark,
  type InsertBookmark,
} from "@shared/schema";
import { randomUUID } from "crypto";

export interface IStorage {
  // User methods
  getUser(id: string): Promise<User | undefined>;
  getUserByFirebaseUid(firebaseUid: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  
  // Reading history methods
  getReadingHistory(userId: string): Promise<ReadingHistory[]>;
  createOrUpdateReadingHistory(history: InsertReadingHistory): Promise<ReadingHistory>;
  deleteReadingHistory(id: string): Promise<void>;
  
  // Bookmark methods
  getBookmarks(userId: string): Promise<Bookmark[]>;
  createBookmark(bookmark: InsertBookmark): Promise<Bookmark>;
  deleteBookmark(id: string): Promise<void>;
}

export class MemStorage implements IStorage {
  private users: Map<string, User>;
  private readingHistory: Map<string, ReadingHistory>;
  private bookmarks: Map<string, Bookmark>;

  constructor() {
    this.users = new Map();
    this.readingHistory = new Map();
    this.bookmarks = new Map();
  }

  // User methods
  async getUser(id: string): Promise<User | undefined> {
    return this.users.get(id);
  }

  async getUserByFirebaseUid(firebaseUid: string): Promise<User | undefined> {
    return Array.from(this.users.values()).find(
      (user) => user.firebaseUid === firebaseUid,
    );
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const id = randomUUID();
    const user: User = { 
      ...insertUser, 
      id,
      createdAt: new Date(),
    };
    this.users.set(id, user);
    return user;
  }

  // Reading history methods
  async getReadingHistory(userId: string): Promise<ReadingHistory[]> {
    return Array.from(this.readingHistory.values())
      .filter((h) => h.userId === userId)
      .sort((a, b) => b.updatedAt.getTime() - a.updatedAt.getTime());
  }

  async createOrUpdateReadingHistory(insertHistory: InsertReadingHistory): Promise<ReadingHistory> {
    // Check if exists for this user + source
    const existing = Array.from(this.readingHistory.values()).find(
      (h) => h.userId === insertHistory.userId && 
             h.sourceUrl === insertHistory.sourceUrl &&
             h.title === insertHistory.title
    );

    if (existing) {
      // Update existing
      const updated: ReadingHistory = {
        ...existing,
        lastPosition: insertHistory.lastPosition,
        progress: insertHistory.progress,
        updatedAt: new Date(),
      };
      this.readingHistory.set(existing.id, updated);
      return updated;
    }

    // Create new
    const id = randomUUID();
    const history: ReadingHistory = {
      ...insertHistory,
      id,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    this.readingHistory.set(id, history);
    return history;
  }

  async deleteReadingHistory(id: string): Promise<void> {
    this.readingHistory.delete(id);
  }

  // Bookmark methods
  async getBookmarks(userId: string): Promise<Bookmark[]> {
    return Array.from(this.bookmarks.values())
      .filter((b) => b.userId === userId)
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
  }

  async createBookmark(insertBookmark: InsertBookmark): Promise<Bookmark> {
    const id = randomUUID();
    const bookmark: Bookmark = {
      ...insertBookmark,
      id,
      createdAt: new Date(),
    };
    this.bookmarks.set(id, bookmark);
    return bookmark;
  }

  async deleteBookmark(id: string): Promise<void> {
    this.bookmarks.delete(id);
  }
}

export const storage = new MemStorage();
