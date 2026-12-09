import { head } from '@vercel/blob';
import { handleUpload, type HandleUploadBody } from '@vercel/blob/client';
import {
  type ApiRequest,
  type ApiResponse,
  getBlobToken,
  hasBlobStorageAuth,
  LIBRARY_JSON_PATHNAME,
  readJsonBody,
  sendJson,
  upsertLibraryItem,
} from '../_lib/blobLibrary.js';

interface UploadTokenPayload {
  originalName?: string;
  size?: number;
  contentType?: string;
}

export default async function handler(req: ApiRequest, res: ApiResponse): Promise<void> {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    sendJson(res, 405, { error: 'روش ارسال مجاز نیست.' });
    return;
  }

  if (!hasBlobStorageAuth()) {
    sendJson(res, 503, {
      error: 'توکن BLOB_READ_WRITE_TOKEN روی سرور تنظیم نشده است.',
    });
    return;
  }

  try {
    const body = await readJsonBody<HandleUploadBody>(req);
    const token = getBlobToken();

    const jsonResponse = await handleUpload({
      token,
      body,
      request: req,
      onBeforeGenerateToken: async (pathname, clientPayload) => {
        const cleanPath = pathname.replace(/^\/+/, '');
        if (!cleanPath || cleanPath === LIBRARY_JSON_PATHNAME || cleanPath.includes('..')) {
          throw new Error('مسیر نامعتبر برای آپلود فایل.');
        }

        let parsedPayload: UploadTokenPayload = {};
        if (clientPayload) {
          try {
            parsedPayload = JSON.parse(clientPayload) as UploadTokenPayload;
          } catch {
            parsedPayload = {};
          }
        }

        return {
          addRandomSuffix: true,
          maximumSizeInBytes: 100 * 1024 * 1024, // 100 MB limit for client uploads
          tokenPayload: JSON.stringify({
            originalName:
              typeof parsedPayload.originalName === 'string' && parsedPayload.originalName.trim()
                ? parsedPayload.originalName.trim()
                : cleanPath.split('/').pop() || cleanPath,
            size:
              typeof parsedPayload.size === 'number' && Number.isFinite(parsedPayload.size)
                ? parsedPayload.size
                : undefined,
            contentType:
              typeof parsedPayload.contentType === 'string'
                ? parsedPayload.contentType
                : undefined,
          }),
        };
      },
      onUploadCompleted: async ({ blob, tokenPayload }) => {
        let meta: UploadTokenPayload = {};
        if (tokenPayload) {
          try {
            meta = JSON.parse(tokenPayload) as UploadTokenPayload;
          } catch {
            meta = {};
          }
        }

        let resolvedSize = typeof meta.size === 'number' ? meta.size : 0;
        let uploadedAt = new Date().toISOString();
        if (resolvedSize <= 0) {
          try {
            const info = await head(blob.url, token ? { token } : undefined);
            resolvedSize = info.size;
            uploadedAt = info.uploadedAt.toISOString();
          } catch {
            // Best-effort metadata lookup; client POST /api/blob/library also persists full record
          }
        }

        const displayName =
          (typeof meta.originalName === 'string' && meta.originalName.trim()) ||
          decodeURIComponent(blob.pathname.split('/').pop() || blob.pathname);

        await upsertLibraryItem({
          id: `blob-${blob.pathname}`,
          name: displayName,
          pathname: blob.pathname,
          url: blob.url,
          downloadUrl: blob.downloadUrl || blob.url,
          contentType: meta.contentType || blob.contentType || 'application/octet-stream',
          size: resolvedSize,
          uploadedAt,
        });
      },
    });

    sendJson(res, 200, jsonResponse);
  } catch (err) {
    const message =
      err instanceof Error ? err.message : 'خطا در صدور توکن آپلود Vercel Blob.';
    sendJson(res, 400, { error: message });
  }
}
