import type { Express } from "express";
import { createServer, type Server } from "http";
import multer from "multer";
// Use in-memory storage for MVP (Firestore requires additional setup)
import { storage } from "./storage";
import { verifyIdToken } from "./firebase-admin";
import { processUrl, processPdf } from "./content-processor";
import { summarizeText } from "./gemini";
import { insertUserSchema, insertReadingHistorySchema, insertBookmarkSchema } from "@shared/schema";

// Configure multer for file uploads
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB limit
  fileFilter: (req, file, cb) => {
    if (file.mimetype === 'application/pdf') {
      cb(null, true);
    } else {
      cb(new Error('Only PDF files are allowed'));
    }
  },
});

export async function registerRoutes(app: Express): Promise<Server> {
  // Auth middleware to verify Firebase ID token
  async function verifyAuth(req: any, res: any, next: any) {
    const authHeader = req.headers.authorization;
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    const token = authHeader.substring(7);
    const decodedToken = await verifyIdToken(token);
    
    if (!decodedToken) {
      return res.status(401).json({ error: "Invalid token" });
    }

    req.user = decodedToken;
    next();
  }

  // Auth routes
  app.post("/api/auth/sync", async (req, res) => {
    try {
      const authHeader = req.headers.authorization;
      
      if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return res.status(401).json({ error: "Unauthorized" });
      }

      const token = authHeader.substring(7);
      const decodedToken = await verifyIdToken(token);
      
      if (!decodedToken) {
        return res.status(401).json({ error: "Invalid token" });
      }

      const { email, name, picture } = decodedToken;
      const firebaseUid = decodedToken.uid;

      // Check if user exists
      let user = await storage.getUserByFirebaseUid(firebaseUid);
      
      if (!user) {
        // Create new user
        const validated = insertUserSchema.parse({
          firebaseUid,
          email: email || '',
          displayName: name || null,
          photoURL: picture || null,
        });
        user = await storage.createUser(validated);
      }

      res.json(user);
    } catch (error: any) {
      console.error("Auth sync error:", error);
      res.status(500).json({ error: "Failed to sync user" });
    }
  });

  // Content processing routes
  app.post("/api/content/process", async (req, res) => {
    try {
      const { type, url } = req.body;

      if (type !== 'url' || !url) {
        return res.status(400).json({ error: "Invalid request" });
      }

      const content = await processUrl(url);
      res.json(content);
    } catch (error: any) {
      console.error("Content processing error:", error);
      res.status(500).json({ error: error.message || "Failed to process content" });
    }
  });

  app.post("/api/content/upload-pdf", upload.single('file'), async (req, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({ error: "No file uploaded" });
      }

      const content = await processPdf(req.file.buffer, req.file.originalname);
      res.json(content);
    } catch (error: any) {
      console.error("PDF upload error:", error);
      res.status(500).json({ error: error.message || "Failed to process PDF" });
    }
  });

  app.post("/api/content/summarize", async (req, res) => {
    try {
      const { text } = req.body;

      if (!text) {
        return res.status(400).json({ error: "Text is required" });
      }

      const summary = await summarizeText(text);
      res.json({ summary });
    } catch (error: any) {
      console.error("Summarization error:", error);
      res.status(500).json({ error: error.message || "Failed to generate summary" });
    }
  });

  // Reading history routes
  app.get("/api/reading-history", verifyAuth, async (req: any, res) => {
    try {
      // Get user from Firebase UID
      const firebaseUid = req.user.uid;
      const user = await storage.getUserByFirebaseUid(firebaseUid);
      
      if (!user) {
        return res.status(404).json({ error: "User not found" });
      }

      const history = await storage.getReadingHistory(user.id);
      res.json(history);
    } catch (error: any) {
      console.error("Get reading history error:", error);
      res.status(500).json({ error: "Failed to fetch reading history" });
    }
  });

  app.post("/api/reading-history", verifyAuth, async (req: any, res) => {
    try {
      // Get user from Firebase UID
      const firebaseUid = req.user.uid;
      const user = await storage.getUserByFirebaseUid(firebaseUid);
      
      if (!user) {
        return res.status(404).json({ error: "User not found" });
      }

      // Use server-side user ID, ignore client-supplied userId
      const validated = insertReadingHistorySchema.parse({
        ...req.body,
        userId: user.id,
      });
      const history = await storage.createOrUpdateReadingHistory(validated);
      res.json(history);
    } catch (error: any) {
      console.error("Save reading history error:", error);
      res.status(500).json({ error: "Failed to save reading history" });
    }
  });

  app.delete("/api/reading-history/:id", verifyAuth, async (req: any, res) => {
    try {
      // Verify ownership before deleting
      const firebaseUid = req.user.uid;
      const user = await storage.getUserByFirebaseUid(firebaseUid);
      
      if (!user) {
        return res.status(404).json({ error: "User not found" });
      }

      // TODO: Add ownership check by fetching the history item first
      await storage.deleteReadingHistory(req.params.id);
      res.json({ success: true });
    } catch (error: any) {
      console.error("Delete reading history error:", error);
      res.status(500).json({ error: "Failed to delete reading history" });
    }
  });

  // Bookmark routes
  app.get("/api/bookmarks", verifyAuth, async (req: any, res) => {
    try {
      // Get user from Firebase UID
      const firebaseUid = req.user.uid;
      const user = await storage.getUserByFirebaseUid(firebaseUid);
      
      if (!user) {
        return res.status(404).json({ error: "User not found" });
      }

      const bookmarks = await storage.getBookmarks(user.id);
      res.json(bookmarks);
    } catch (error: any) {
      console.error("Get bookmarks error:", error);
      res.status(500).json({ error: "Failed to fetch bookmarks" });
    }
  });

  app.post("/api/bookmarks", verifyAuth, async (req: any, res) => {
    try {
      // Get user from Firebase UID
      const firebaseUid = req.user.uid;
      const user = await storage.getUserByFirebaseUid(firebaseUid);
      
      if (!user) {
        return res.status(404).json({ error: "User not found" });
      }

      // Use server-side user ID, ignore client-supplied userId
      const validated = insertBookmarkSchema.parse({
        ...req.body,
        userId: user.id,
      });
      const bookmark = await storage.createBookmark(validated);
      res.json(bookmark);
    } catch (error: any) {
      console.error("Create bookmark error:", error);
      res.status(500).json({ error: "Failed to create bookmark" });
    }
  });

  app.delete("/api/bookmarks/:id", verifyAuth, async (req: any, res) => {
    try {
      // Verify ownership before deleting
      const firebaseUid = req.user.uid;
      const user = await storage.getUserByFirebaseUid(firebaseUid);
      
      if (!user) {
        return res.status(404).json({ error: "User not found" });
      }

      // TODO: Add ownership check by fetching the bookmark first
      await storage.deleteBookmark(req.params.id);
      res.json({ success: true });
    } catch (error: any) {
      console.error("Delete bookmark error:", error);
      res.status(500).json({ error: "Failed to delete bookmark" });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
