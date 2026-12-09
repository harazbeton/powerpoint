import { BlobNotFoundError, del } from '@vercel/blob';
import {
  type ApiRequest,
  type ApiResponse,
  getBlobToken,
  hasBlobStorageAuth,
  isValidVercelBlobUrl,
  LIBRARY_JSON_PATHNAME,
  readJsonBody,
  removeLibraryItemByUrl,
  sendJson,
} from '../_lib/blobLibrary.js';

interface DeleteBody {
  url?: string;
}

export default async function handler(req: ApiRequest, res: ApiResponse): Promise<void> {
  if (req.method !== 'POST' && req.method !== 'DELETE') {
    res.setHeader('Allow', 'POST, DELETE');
    sendJson(res, 405, { error: 'روش حذف مجاز نیست.' });
    return;
  }

  if (!hasBlobStorageAuth()) {
    sendJson(res, 503, {
      error: 'توکن BLOB_READ_WRITE_TOKEN روی سرور تنظیم نشده است.',
    });
    return;
  }

  try {
    const queryUrl = typeof req.query?.url === 'string' ? req.query.url.trim() : '';
    let bodyUrl = '';
    if (req.method === 'POST' || !queryUrl) {
      const body = await readJsonBody<DeleteBody>(req).catch(() => ({} as DeleteBody));
      bodyUrl = typeof body.url === 'string' ? body.url.trim() : '';
    }

    const targetUrl = bodyUrl || queryUrl;
    if (!isValidVercelBlobUrl(targetUrl)) {
      sendJson(res, 400, { error: 'آدرس فایل Vercel Blob معتبر نیست.' });
      return;
    }

    const parsed = new URL(targetUrl);
    if (parsed.pathname.replace(/^\/+/, '') === LIBRARY_JSON_PATHNAME) {
      sendJson(res, 400, { error: 'امکان حذف مستقیم فایل فهرست library.json وجود ندارد.' });
      return;
    }

    const token = getBlobToken();
    try {
      await del(targetUrl, token ? { token } : undefined);
    } catch (err) {
      if (!(err instanceof BlobNotFoundError)) {
        const msg = err instanceof Error ? err.message.toLowerCase() : '';
        if (!msg.includes('not found') && !msg.includes('404')) {
          throw err;
        }
      }
    }

    const items = await removeLibraryItemByUrl(targetUrl);
    sendJson(res, 200, { configured: true, items });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : 'حذف فایل از Vercel Blob با خطا مواجه شد.';
    sendJson(res, 500, { error: message });
  }
}
