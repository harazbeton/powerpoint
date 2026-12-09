import { upload } from '@vercel/blob/client';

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

export interface FetchBlobLibraryResult {
  configured: boolean;
  items: BlobLibraryItem[];
}

function buildSafeBlobPathname(fileName: string): string {
  const cleaned = fileName
    .trim()
    .replace(/[/\\?#%]+/g, '_')
    .replace(/\s+/g, '-')
    .replace(/\.{2,}/g, '.');
  return `library/${cleaned || `file-${Date.now()}`}`;
}

export async function fetchBlobLibrary(): Promise<FetchBlobLibraryResult> {
  const res = await fetch('/api/blob/library', {
    method: 'GET',
    cache: 'no-store',
  });
  const data = (await res.json().catch(() => ({}))) as {
    configured?: boolean;
    items?: BlobLibraryItem[];
    error?: string;
  };
  if (!res.ok) {
    throw new Error(data.error || 'دریافت فهرست فایل‌های Vercel Blob ناموفق بود.');
  }
  return {
    configured: Boolean(data.configured),
    items: Array.isArray(data.items) ? data.items : [],
  };
}

export async function uploadFileToVercelBlob(
  file: Blob,
  fileName: string,
  mimeType?: string,
  onProgress?: (percentage: number) => void
): Promise<{ item: BlobLibraryItem; items: BlobLibraryItem[] }> {
  const effectiveType = mimeType || file.type || 'application/octet-stream';
  const pathname = buildSafeBlobPathname(fileName);

  const blob = await upload(pathname, file, {
    access: 'public',
    handleUploadUrl: '/api/blob/upload',
    multipart: file.size > 4 * 1024 * 1024,
    contentType: effectiveType,
    clientPayload: JSON.stringify({
      originalName: fileName,
      size: file.size,
      contentType: effectiveType,
    }),
    onUploadProgress: (event) => {
      if (onProgress && typeof event.percentage === 'number') {
        onProgress(Math.round(event.percentage));
      }
    },
  });

  const item: BlobLibraryItem = {
    id: `blob-${blob.pathname}`,
    name: fileName,
    pathname: blob.pathname,
    url: blob.url,
    downloadUrl: blob.downloadUrl || blob.url,
    contentType: effectiveType || blob.contentType || 'application/octet-stream',
    size: file.size,
    uploadedAt: new Date().toISOString(),
  };

  const res = await fetch('/api/blob/library', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(item),
  });
  const data = (await res.json().catch(() => ({}))) as {
    item?: BlobLibraryItem;
    items?: BlobLibraryItem[];
    error?: string;
  };

  if (!res.ok) {
    throw new Error(data.error || 'فایل آپلود شد اما ثبت در library.json ناموفق بود.');
  }

  return {
    item: data.item || item,
    items: Array.isArray(data.items) ? data.items : [item],
  };
}

export async function deleteFromVercelBlob(url: string): Promise<BlobLibraryItem[]> {
  const res = await fetch('/api/blob/delete', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ url }),
  });
  const data = (await res.json().catch(() => ({}))) as {
    items?: BlobLibraryItem[];
    error?: string;
  };

  if (!res.ok) {
    throw new Error(data.error || 'حذف فایل از Vercel Blob ناموفق بود.');
  }

  return Array.isArray(data.items) ? data.items : [];
}
