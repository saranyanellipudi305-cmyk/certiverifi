import express from "express";
import { createServer as createViteServer } from "vite";
import sqlite3 from "better-sqlite3";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import multer from "multer";
import path from "path";
import fs from "fs";
import crypto from "crypto";
import dotenv from "dotenv";

dotenv.config();

declare global {
  namespace Express {
    interface Request {
      user?: any;
    }
  }
}

const db = new sqlite3("database.db");
const JWT_SECRET = process.env.JWT_SECRET || "super-secret-key";
const PORT = 3000;

// Initialize Database
db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    email TEXT UNIQUE,
    password TEXT,
    name TEXT
  );

  CREATE TABLE IF NOT EXISTS certificates (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    userId INTEGER,
    recipientName TEXT,
    issueDate TEXT,
    certificateType TEXT,
    certificateId TEXT UNIQUE,
    fileHash TEXT,
    verificationHash TEXT,
    aiAnalysis TEXT,
    isVerified BOOLEAN DEFAULT 0,
    createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(userId) REFERENCES users(id)
  );

  CREATE TABLE IF NOT EXISTS feedback (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    userId INTEGER,
    email TEXT,
    message TEXT,
    rating INTEGER,
    createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(userId) REFERENCES users(id)
  );
`);

const app = express();
app.use(express.json({ limit: '50mb' }));

const storage = multer.memoryStorage();
const upload = multer({ storage });

// Auth Middleware
const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];
  if (!token) return res.sendStatus(401);

  jwt.verify(token, JWT_SECRET, (err, user) => {
    if (err) return res.sendStatus(403);
    req.user = user;
    next();
  });
};

// API Routes
app.post("/api/auth/signup", async (req, res) => {
  const { email, password, name } = req.body;
  const hashedPassword = await bcrypt.hash(password, 10);
  try {
    const result = db.prepare("INSERT INTO users (email, password, name) VALUES (?, ?, ?)")
      .run(email, hashedPassword, name);
    const token = jwt.sign({ id: result.lastInsertRowid, email, name }, JWT_SECRET);
    res.json({ token, user: { id: result.lastInsertRowid, email, name } });
  } catch (e) {
    res.status(400).json({ error: "Email already exists" });
  }
});

app.post("/api/auth/login", async (req, res) => {
  const { email, password } = req.body;
  const user = db.prepare("SELECT * FROM users WHERE email = ?").get(email);
  if (!user || !(await bcrypt.compare(password, user.password))) {
    return res.status(401).json({ error: "Invalid credentials" });
  }
  const token = jwt.sign({ id: user.id, email: user.email, name: user.name }, JWT_SECRET);
  res.json({ token, user: { id: user.id, email: user.email, name: user.name } });
});

app.get("/api/certificates", (req, res) => {
  const certs = db.prepare("SELECT certificates.*, users.name as issuerName FROM certificates JOIN users ON certificates.userId = users.id ORDER BY createdAt DESC").all();
  res.json(certs);
});

app.post("/api/certificates/upload", authenticateToken, async (req, res) => {
  const { recipientName, certificateType, certificateId, aiAnalysis, fileHash } = req.body;
  
  try {
    const verificationHash = crypto.createHash("sha256").update(certificateId + Date.now()).digest("hex");

    const result = db.prepare(`
      INSERT INTO certificates (userId, recipientName, certificateType, certificateId, fileHash, verificationHash, aiAnalysis, isVerified)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `).run(req.user.id, recipientName, certificateType, certificateId, fileHash, verificationHash, aiAnalysis, 1);

    res.json({ id: result.lastInsertRowid, verificationHash });
  } catch (e) {
    console.error(e);
    res.status(400).json({ error: "Certificate ID already exists or failed to process" });
  }
});

app.post("/api/feedback", async (req, res) => {
  const { userId, email, message, rating } = req.body;
  try {
    db.prepare("INSERT INTO feedback (userId, email, message, rating) VALUES (?, ?, ?, ?)")
      .run(userId || null, email, message, rating);
    res.json({ success: true });
  } catch (e) {
    res.status(400).json({ error: "Failed to submit feedback" });
  }
});

// Vite middleware for development
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.join(__dirname, "dist")));
    app.get("*", (req, res) => {
      res.sendFile(path.join(__dirname, "dist", "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
