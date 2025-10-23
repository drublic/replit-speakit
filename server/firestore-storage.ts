import { adminDb } from "./firebase-admin";
import type { 
  User, 
  InsertUser,
  ReadingHistory,
  InsertReadingHistory,
  Bookmark,
  InsertBookmark,
} from "@shared/schema";
import { IStorage } from "./storage";

export class FirestoreStorage implements IStorage {
  private usersCollection = adminDb.collection("users");
  private historyCollection = adminDb.collection("reading_history");
  private bookmarksCollection = adminDb.collection("bookmarks");

  // User methods
  async getUser(id: string): Promise<User | undefined> {
    const doc = await this.usersCollection.doc(id).get();
    if (!doc.exists) return undefined;
    return { id: doc.id, ...doc.data() } as User;
  }

  async getUserByFirebaseUid(firebaseUid: string): Promise<User | undefined> {
    const snapshot = await this.usersCollection
      .where("firebaseUid", "==", firebaseUid)
      .limit(1)
      .get();
    
    if (snapshot.empty) return undefined;
    const doc = snapshot.docs[0];
    return { id: doc.id, ...doc.data() } as User;
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const docRef = await this.usersCollection.add({
      ...insertUser,
      createdAt: new Date(),
    });
    
    const user: User = {
      id: docRef.id,
      ...insertUser,
      createdAt: new Date(),
    };
    
    return user;
  }

  // Reading history methods
  async getReadingHistory(userId: string): Promise<ReadingHistory[]> {
    const snapshot = await this.historyCollection
      .where("userId", "==", userId)
      .orderBy("updatedAt", "desc")
      .get();
    
    return snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    } as ReadingHistory));
  }

  async createOrUpdateReadingHistory(insertHistory: InsertReadingHistory): Promise<ReadingHistory> {
    // Check if exists
    const snapshot = await this.historyCollection
      .where("userId", "==", insertHistory.userId)
      .where("title", "==", insertHistory.title)
      .limit(1)
      .get();
    
    const now = new Date();
    
    if (!snapshot.empty) {
      // Update existing
      const doc = snapshot.docs[0];
      await doc.ref.update({
        lastPosition: insertHistory.lastPosition,
        progress: insertHistory.progress,
        updatedAt: now,
      });
      
      const updated = await doc.ref.get();
      return { id: updated.id, ...updated.data() } as ReadingHistory;
    }
    
    // Create new
    const docRef = await this.historyCollection.add({
      ...insertHistory,
      createdAt: now,
      updatedAt: now,
    });
    
    return {
      id: docRef.id,
      ...insertHistory,
      createdAt: now,
      updatedAt: now,
    };
  }

  async deleteReadingHistory(id: string): Promise<void> {
    await this.historyCollection.doc(id).delete();
  }

  // Bookmark methods
  async getBookmarks(userId: string): Promise<Bookmark[]> {
    const snapshot = await this.bookmarksCollection
      .where("userId", "==", userId)
      .orderBy("createdAt", "desc")
      .get();
    
    return snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    } as Bookmark));
  }

  async createBookmark(insertBookmark: InsertBookmark): Promise<Bookmark> {
    const docRef = await this.bookmarksCollection.add({
      ...insertBookmark,
      createdAt: new Date(),
    });
    
    return {
      id: docRef.id,
      ...insertBookmark,
      createdAt: new Date(),
    };
  }

  async deleteBookmark(id: string): Promise<void> {
    await this.bookmarksCollection.doc(id).delete();
  }
}

export const firestoreStorage = new FirestoreStorage();
