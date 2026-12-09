import type { IncomingMessage, ServerResponse } from 'node:http';
import { BlobNotFoundError, get, put } from '@vercel/blob';

export interface BlobLibraryItem {
  id: string;
  name: string;
  pathname: string;
  url: string;
  downloadUrl: string;
  contentType: string;
  size: number;
  uploadedAt: string;
}

export interface ApiRequest extends IncomingMessage {
  body?: unknown;
  query?: Record<string, unknown>;
}

export interface ApiResponse extends ServerResponse {}

export const LIBRARY_JSON_PATHNAME = 'library.json';

export function hasBlobStorageAuth(): boolean {
  const token = process.env.BLOB_READ_WRITE_TOKEN?.trim();
  const oidcToken = process.env.VERCEL_OIDC_TOKEN?.trim();
  return Boolean(token || oidcToken);
}

export function getBlobToken(): string | undefined {
  return process.env.BLOB_READ_WRITE_TOKEN?.trim() || undefined;
}

export function sendJson(res: ApiResponse, statusCode: number, payload: unknown): void {
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(payload));
}

export async function readJsonBody<T = Record<string, unknown>>(req: ApiRequest): Promise<T> {
  if (req.body !== undefined && req.body !== null) {
    if (typeof req.body === 'string') {
      return (req.body.trim() ? JSON.parse(req.body) : {}) as T;
    }
    if (Buffer.isBuffer(req.body)) {
      const str = req.body.toString('utf8').trim();
      return (str ? JSON.parse(str) : {}) as T;
    }
    if (typeof req.body === 'object') {
      return req.body as T;
    }
  }

  const chunks: Buffer[] = [];
  for await (const chunk of req) {
    chunks.push(typeof chunk === 'string' ? Buffer.from(chunk) : Buffer.from(chunk));
  }
  const raw = Buffer.concat(chunks).toString('utf8').trim();
  if (!raw) return {} as T;
  return JSON.parse(raw) as T;
}

export function isValidVercelBlobUrl(value: unknown): value is string {
  if (typeof value !== 'string' || !value.trim()) return false;
  try {
    const parsed = new URL(value);
    if (parsed.protocol !== 'https:') return false;
    const host = parsed.hostname.toLowerCase();
    return host === 'blob.vercel-storage.com' || host.endsWith('.blob.vercel-storage.com');
  } catch {
    return false;
  }
}

function normalizeItem(raw: unknown): BlobLibraryItem | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  const url = typeof obj.url === 'string' ? obj.url.trim() : '';
  const pathname = typeof obj.pathname === 'string' ? obj.pathname.trim() : '';
  const name = typeof obj.name === 'string' ? obj.name.trim() : '';
  if (!isValidVercelBlobUrl(url) || !pathname || !name) return null;

  const downloadUrl =
    typeof obj.downloadUrl === 'string' && isValidVercelBlobUrl(obj.downloadUrl)
      ? obj.downloadUrl.trim()
      : url;
  const contentType =
    typeof obj.contentType === 'string' && obj.contentType.trim()
      ? obj.contentType.trim()
      : 'application/octet-stream';
  const size = typeof obj.size === 'number' && Number.isFinite(obj.size) && obj.size >= 0 ? obj.size : 0;
  const uploadedAt =
    typeof obj.uploadedAt === 'string' && !Number.isNaN(Date.parse(obj.uploadedAt))
      ? obj.uploadedAt
      : new Date().toISOString();
  const id =
    typeof obj.id === 'string' && obj.id.trim()
      ? obj.id.trim()
      : `blob-${pathname}`;

  return {
    id,
    name,
    pathname,
    url,
    downloadUrl,
    contentType,
    size,
    uploadedAt,
  };
}

export async function readLibraryJson(): Promise<BlobLibraryItem[]> {
  if (!hasBlobStorageAuth()) return [];
  const token = getBlobToken();

  try {
    const result = await get(LIBRARY_JSON_PATHNAME, {
      access: 'public',
      useCache: false,
      ...(token ? { token } : {}),
    });

    if (!result || result.statusCode !== 200 || !result.stream) {
      return [];
    }

    const data = await new Response(result.stream).json();
    if (!Array.isArray(data)) return [];

    return data
      .map(normalizeItem)
      .filter((item): item is BlobLibraryItem => item !== null)
      .sort((a, b) => Date.parse(b.uploadedAt) - Date.parse(a.uploadedAt));
  } catch (err) {
    if (err instanceof BlobNotFoundError) {
      return [];
    }
    const msg = err instanceof Error ? err.message.toLowerCase() : '';
    if (msg.includes('not found') || msg.includes('404')) {
      return [];
    }
    throw err;
  }
}

export async function writeLibraryJson(items: BlobLibraryItem[]): Promise<BlobLibraryItem[]> {
  const token = getBlobToken();
  const sorted = [...items].sort((a, b) => Date.parse(b.uploadedAt) - Date.parse(a.uploadedAt));

  await put(LIBRARY_JSON_PATHNAME, JSON.stringify(sorted, null, 2), {
    access: 'public',
    allowOverwrite: true,
    addRandomSuffix: false,
    contentType: 'application/json; charset=utf-8',
    cacheControlMaxAge: 60,
    ...(token ? { token } : {}),
  });

  return sorted;
}

export async function upsertLibraryItem(candidate: BlobLibraryItem): Promise<BlobLibraryItem[]> {
  const current = await readLibraryJson();
  const filtered = current.filter(
    (entry) => entry.url !== candidate.url && entry.pathname !== candidate.pathname
  );
  return writeLibraryJson([candidate, ...filtered]);
}

export async function removeLibraryItemByUrl(url: string): Promise<BlobLibraryItem[]> {
  const current = await readLibraryJson();
  const filtered = current.filter((entry) => entry.url !== url);
  return writeLibraryJson(filtered);
}
