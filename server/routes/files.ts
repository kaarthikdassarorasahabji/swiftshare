import type { RequestHandler } from "express";
import multer from "multer";
import { nanoid } from "nanoid";
import { createStorage } from "../services/storage";
import { createStore, type FileRecord } from "../services/store";
import { generateSummaryAndTags, describeImageWithVision } from "../services/ai";
import { scanWithVirusTotal } from "../services/security";
import fs from "fs";

const uploadMw = multer({ storage: multer.memoryStorage(), limits: { fileSize: 100 * 1024 * 1024 } });
const storage = createStorage();
const store = createStore();

function genCode(): string {
  return Math.floor(100000 + Math.random() * 900000).toString();
}
function genPassword(): string {
  return nanoid(10);
}

const uploadHandler: RequestHandler = async (req, res) => {
  try {
    // @ts-ignore
    const file = req.file as Express.Multer.File | undefined;
    if (!file) return res.status(400).json({ error: "No file uploaded" });

    const code = genCode();
    const password = genPassword();
    const key = `${code}/${file.originalname}`;

    const scan = await scanWithVirusTotal(file.buffer, file.originalname);
    if (scan.status === "malicious") {
      return res.status(400).json({ error: "File flagged as malicious", details: scan.details });
    }

    await storage.put(key, file.buffer, file.mimetype);

    let summary: string | undefined;
    let tags: string[] | undefined;
    let imageDescription: string | undefined;

    if (file.mimetype.startsWith("text/")) {
      const text = file.buffer.toString("utf-8");
      const gen = await generateSummaryAndTags({ text, filename: file.originalname, mimetype: file.mimetype });
      summary = gen.summary;
      tags = gen.tags;
    } else if (file.mimetype.startsWith("image/")) {
      const base64 = file.buffer.toString("base64");
      imageDescription = await describeImageWithVision(base64);
      const gen = await generateSummaryAndTags({ filename: file.originalname, mimetype: file.mimetype });
      summary = gen.summary;
      tags = gen.tags;
    } else {
      const gen = await generateSummaryAndTags({ filename: file.originalname, mimetype: file.mimetype });
      summary = gen.summary;
      tags = gen.tags;
    }

    const record: FileRecord = {
      code,
      password,
      key,
      originalName: file.originalname,
      contentType: file.mimetype,
      size: file.size,
      createdAt: Date.now(),
      downloaded: false,
      ai: {
        summary,
        tags,
        imageDescription,
        scanned: scan.status,
        scanDetails: scan.details,
      },
    };

    await store.setRecord(code, record, 60 * 60 * 24);

    res.json({
      code,
      password,
      expiresInHours: 24,
      file: {
        name: file.originalname,
        size: file.size,
        contentType: file.mimetype,
      },
      ai: record.ai,
    });
  } catch (e: any) {
    res.status(500).json({ error: e?.message || "Upload failed" });
  }
};

export const uploadHandlers: RequestHandler[] = [uploadMw.single("file") as unknown as RequestHandler, uploadHandler];

export const lookupFile: RequestHandler = async (req, res) => {
  const { code, password } = req.body as { code?: string; password?: string };
  if (!code || !password) return res.status(400).json({ error: "Missing code or password" });
  const record = await store.getRecord(code);
  if (!record) return res.status(404).json({ error: "Not found or expired" });
  if (record.password !== password) return res.status(401).json({ error: "Invalid credentials" });
  res.json({
    code: record.code,
    file: { name: record.originalName, size: record.size, contentType: record.contentType },
    ai: record.ai,
    expiresAt: record.createdAt + 24 * 60 * 60 * 1000,
    downloaded: record.downloaded,
  });
};

export const previewFile: RequestHandler = async (req, res) => {
  const code = req.params.code;
  const record = await store.getRecord(code);
  if (!record) return res.status(404).json({ error: "Not found or expired" });
  res.json({
    file: { name: record.originalName, size: record.size, contentType: record.contentType },
    ai: record.ai,
    expiresAt: record.createdAt + 24 * 60 * 60 * 1000,
    downloaded: record.downloaded,
  });
};

export const downloadFile: RequestHandler = async (req, res) => {
  try {
    const code = req.params.code;
    const password = (req.query.password as string) || (req.body && (req.body as any).password);
    if (!code || !password) return res.status(400).json({ error: "Missing code or password" });
    const record = await store.getRecord(code);
    if (!record) return res.status(404).json({ error: "Not found or expired" });
    if (record.password !== password) return res.status(401).json({ error: "Invalid credentials" });

    if (record.ai?.scanned === "malicious") {
      return res.status(403).json({ error: "File blocked due to malware detection" });
    }

    const signed = await storage.getSignedDownloadUrl(record.key, 60);
    if (signed.startsWith("/api/download/")) {
      const localPath = (storage as any).localPath?.(record.key);
      if (!localPath || !fs.existsSync(localPath)) return res.status(404).json({ error: "File not found" });
      res.setHeader("Content-Type", record.contentType);
      res.setHeader("Content-Disposition", `attachment; filename=\"${encodeURIComponent(record.originalName)}\"`);
      const stream = fs.createReadStream(localPath);
      stream.pipe(res);
      stream.on("close", async () => {
        await storage.delete(record.key).catch(() => {});
        await store.deleteRecord(code).catch(() => {});
      });
      return;
    }
    res.redirect(signed);
    await storage.delete(record.key).catch(() => {});
    await store.deleteRecord(code).catch(() => {});
  } catch (e: any) {
    res.status(500).json({ error: e?.message || "Download failed" });
  }
};
