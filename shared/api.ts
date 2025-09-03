/**
 * Shared code between client and server
 * Useful to share types between client and server
 * and/or small pure JS functions that can be used on both client and server
 */

/**
 * Example response type for /api/demo
 */
export interface DemoResponse {
  message: string;
}

export interface UploadResponse {
  code: string;
  password: string;
  expiresInHours: number;
  file: { name: string; size: number; contentType: string };
  ai?: { summary?: string; tags?: string[]; imageDescription?: string; scanned?: "clean" | "malicious" | "unknown"; scanDetails?: string };
}

export interface LookupResponse {
  code: string;
  file: { name: string; size: number; contentType: string };
  ai?: { summary?: string; tags?: string[]; imageDescription?: string; scanned?: "clean" | "malicious" | "unknown"; scanDetails?: string };
  expiresAt: number;
  downloaded: boolean;
}
