import "dotenv/config";
import express from "express";
import cors from "cors";
import { handleDemo } from "./routes/demo";
import { uploadHandlers, lookupFile, downloadFile, previewFile } from "./routes/files";

export function createServer() {
  const app = express();

  // Middleware
  app.use(cors());
  app.use(express.json());
  app.use(express.urlencoded({ extended: true }));

  // Example API routes
  app.get("/api/ping", (_req, res) => {
    const ping = process.env.PING_MESSAGE ?? "ping";
    res.json({ message: ping });
  });

  app.get("/api/demo", handleDemo);

  // SwiftShare AI API
  app.post("/api/upload", ...uploadHandlers);
  app.post("/api/lookup", lookupFile);
  app.get("/api/preview/:code", previewFile);
  app.get("/api/download/:code", downloadFile);

  return app;
}
