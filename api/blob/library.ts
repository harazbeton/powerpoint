import {
  type ApiRequest,
  type ApiResponse,
  type BlobLibraryItem,
  hasBlobStorageAuth,
  isValidVercelBlobUrl,
  LIBRARY_JSON_PATHNAME,
  readJsonBody,
  readLibraryJson,
  sendJson,
  upsertLibraryItem,
} from '../_lib/blobLibrary.js';

interface UpsertBody {
  id?: string;
  name?: string;
  pathname?: string;
  url?: string;
  downloadUrl?: string;
  contentType?: string;
  size?: number;
  uploadedAt?: string;
}

export default async function handler(req: ApiRequest, res: ApiResponse): Promise<void> {
  if (req.method === 'GET') {
    if (!hasBlobStorageAuth()) {
      sendJson(res, 200, { configured: false, items: [] });
      return;
    }

    try {
      const items = await readLibraryJson();
      sendJson(res, 200, { configured: true, items });
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'خطا در خواندن فهرست library.json از Vercel Blob.';
      sendJson(res, 500, { error: message, configured: true, items: [] });
    }
    return;
  }

  if (req.method === 'POST') {
    if (!hasBlobStorageAuth()) {
      sendJson(res, 503, {
        error: 'توکن BLOB_READ_WRITE_TOKEN روی سرور تنظیم نشده است.',
      });
      return;
    }

    try {
      const body = await readJsonBody<UpsertBody>(req);
      const name = typeof body.name === 'string' ? body.name.trim() : '';
      const pathname = typeof body.pathname === 'string' ? body.pathname.trim() : '';
      const url = typeof body.url === 'string' ? body.url.trim() : '';

      if (!name || !pathname || pathname === LIBRARY_JSON_PATHNAME || !isValidVercelBlobUrl(url)) {
        sendJson(res, 400, { error: 'اطلاعات فایل آپلودشده معتبر نیست.' });
        return;
      }

      const downloadUrl =
        typeof body.downloadUrl === 'string' && isValidVercelBlobUrl(body.downloadUrl)
          ? body.downloadUrl.trim()
          : url;
      const contentType =
        typeof body.contentType === 'string' && body.contentType.trim()
          ? body.contentType.trim()
          : 'application/octet-stream';
      const size =
        typeof body.size === 'number' && Number.isFinite(body.size) && body.size >= 0
          ? body.size
          : 0;
      const uploadedAt =
        typeof body.uploadedAt === 'string' && !Number.isNaN(Date.parse(body.uploadedAt))
          ? body.uploadedAt
          : new Date().toISOString();

      const item: BlobLibraryItem = {
        id:
          typeof body.id === 'string' && body.id.trim()
            ? body.id.trim()
            : `blob-${pathname}`,
        name,
        pathname,
        url,
        downloadUrl,
        contentType,
        size,
        uploadedAt,
      };

      const items = await upsertLibraryItem(item);
      sendJson(res, 200, { configured: true, item, items });
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'خطا در ثبت فایل در library.json.';
      sendJson(res, 500, { error: message });
    }
    return;
  }

  res.setHeader('Allow', 'GET, POST');
  sendJson(res, 405, { error: 'روش درخواست مجاز نیست.' });
}
