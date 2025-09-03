import fs from "fs";
import path from "path";
import { S3Client, PutObjectCommand, GetObjectCommand, DeleteObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import * as admin from "firebase-admin";

export interface StoredFileMeta {
  key: string;
  bucket?: string;
  contentType: string;
  size: number;
  originalName: string;
}

export interface StorageProvider {
  put: (key: string, buffer: Buffer, contentType: string) => Promise<void>;
  getSignedDownloadUrl: (key: string, expiresInSeconds: number) => Promise<string>;
  delete: (key: string) => Promise<void>;
  localPath?: (key: string) => string | undefined;
}

function createS3Client() {
  const region = process.env.AWS_REGION || process.env.AWS_DEFAULT_REGION;
  const accessKeyId = process.env.AWS_ACCESS_KEY_ID;
  const secretAccessKey = process.env.AWS_SECRET_ACCESS_KEY;
  if (!region || !accessKeyId || !secretAccessKey) return null;
  return new S3Client({ region, credentials: { accessKeyId, secretAccessKey } });
}

export function createStorage(): StorageProvider {
  // Firebase Storage (if configured)
  const fbProjectId = process.env.FIREBASE_PROJECT_ID;
  const fbClientEmail = process.env.FIREBASE_CLIENT_EMAIL;
  let fbPrivateKey = process.env.FIREBASE_PRIVATE_KEY;
  const fbBucket = process.env.FIREBASE_STORAGE_BUCKET;
  if (fbProjectId && fbClientEmail && fbPrivateKey && fbBucket) {
    if (!admin.apps.length) {
      if (fbPrivateKey.startsWith('"') && fbPrivateKey.endsWith('"')) {
        fbPrivateKey = fbPrivateKey.slice(1, -1);
      }
      fbPrivateKey = fbPrivateKey.replace(/\\n/g, "\n");
      admin.initializeApp({
        credential: admin.credential.cert({ projectId: fbProjectId, clientEmail: fbClientEmail, privateKey: fbPrivateKey }),
        storageBucket: fbBucket,
      });
    }
    const bucket = admin.storage().bucket();
    return {
      async put(key, buffer, contentType) {
        const file = bucket.file(key);
        await file.save(buffer, { contentType, public: false });
      },
      async getSignedDownloadUrl(key, expiresInSeconds) {
        const file = bucket.file(key);
        const [url] = await file.getSignedUrl({ action: "read", expires: Date.now() + expiresInSeconds * 1000 });
        return url;
      },
      async delete(key) {
        const file = bucket.file(key);
        await file.delete({ ignoreNotFound: true }).catch(() => {});
      },
    };
  }

  // AWS S3 (if configured)
  const s3 = createS3Client();
  const bucket = process.env.AWS_S3_BUCKET;
  if (s3 && bucket) {
    return {
      async put(key, buffer, contentType) {
        await s3.send(new PutObjectCommand({ Bucket: bucket, Key: key, Body: buffer, ContentType: contentType }));
      },
      async getSignedDownloadUrl(key, expiresInSeconds) {
        const command = new GetObjectCommand({ Bucket: bucket, Key: key });
        return getSignedUrl(s3, command, { expiresIn: expiresInSeconds });
      },
      async delete(key) {
        await s3.send(new DeleteObjectCommand({ Bucket: bucket, Key: key }));
      },
    };
  }

  // Local fallback
  const baseDir = path.join(process.cwd(), "uploads");
  if (!fs.existsSync(baseDir)) fs.mkdirSync(baseDir, { recursive: true });
  return {
    async put(key, buffer, _contentType) {
      const filePath = path.join(baseDir, key);
      const dir = path.dirname(filePath);
      if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
      await fs.promises.writeFile(filePath, buffer);
    },
    async getSignedDownloadUrl(key) {
      return `/api/download/${encodeURIComponent(key)}`;
    },
    async delete(key) {
      const p = path.join(baseDir, key);
      if (fs.existsSync(p)) await fs.promises.unlink(p).catch(() => {});
    },
    localPath(key) {
      return path.join(baseDir, key);
    },
  };
}
