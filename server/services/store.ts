import Redis from "ioredis";

type RecordValue = {
  code: string;
  password: string;
  key: string; // storage key
  originalName: string;
  contentType: string;
  size: number;
  createdAt: number;
  downloaded: boolean;
  ai?: {
    summary?: string;
    tags?: string[];
    imageDescription?: string;
    scanned?: "clean" | "malicious" | "unknown";
    scanDetails?: string;
  };
};

class MemoryStore {
  private map = new Map<string, { value: RecordValue; expiresAt: number }>();

  async setex(key: string, ttlSeconds: number, value: string) {
    const expiresAt = Date.now() + ttlSeconds * 1000;
    this.map.set(key, { value: JSON.parse(value), expiresAt });
  }
  async get(key: string): Promise<string | null> {
    const entry = this.map.get(key);
    if (!entry) return null;
    if (Date.now() > entry.expiresAt) {
      this.map.delete(key);
      return null;
    }
    return JSON.stringify(entry.value);
  }
  async del(key: string) {
    this.map.delete(key);
  }
}

export type FileRecord = RecordValue;

export function createStore() {
  const url = process.env.REDIS_URL || process.env.UPSTASH_REDIS_REST_URL;
  if (url) {
    const redis = new Redis(url);
    return {
      async setRecord(code: string, value: FileRecord, ttlSeconds: number) {
        await redis.setex(`file:${code}`, ttlSeconds, JSON.stringify(value));
      },
      async getRecord(code: string): Promise<FileRecord | null> {
        const v = await redis.get(`file:${code}`);
        return v ? (JSON.parse(v) as FileRecord) : null;
      },
      async deleteRecord(code: string) {
        await redis.del(`file:${code}`);
      },
    };
  }
  const mem = new MemoryStore();
  return {
    async setRecord(code: string, value: FileRecord, ttlSeconds: number) {
      await mem.setex(`file:${code}`, ttlSeconds, JSON.stringify(value));
    },
    async getRecord(code: string): Promise<FileRecord | null> {
      const v = await mem.get(`file:${code}`);
      return v ? (JSON.parse(v) as FileRecord) : null;
    },
    async deleteRecord(code: string) {
      await mem.del(`file:${code}`);
    },
  };
}
