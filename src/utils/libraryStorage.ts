export type LibraryFileCategory = 'audio' | 'video' | 'office' | 'document' | 'image';

export interface LibraryFileRecord {
  id: string;
  name: string;
  mimeType: string;
  extension: string;
  size: number;
  category: LibraryFileCategory;
  createdAt: number;
  blob?: Blob;
  builtInUrl?: string;
  isBuiltIn?: boolean;
}

const DB_NAME = 'stem_cells_file_library_v1';
const STORE_NAME = 'files';
const DB_VERSION = 1;

export const BUILT_IN_LIBRARY_FILES: LibraryFileRecord[] = [
  {
    id: 'builtin-article-pdf',
    name: 'مقاله اصلی - نقش سلول‌های بنیادی در درمان سرطان.pdf',
    mimeType: 'application/pdf',
    extension: 'pdf',
    size: 1620000,
    category: 'document',
    createdAt: 1,
    builtInUrl: '/assets/aistudio/____________________________________________________________c0330b05.pdf',
    isBuiltIn: true,
  },
  {
    id: 'builtin-closing-video',
    name: 'ویدئوی پایانی ارائه کلاس.mp4',
    mimeType: 'video/mp4',
    extension: 'mp4',
    size: 1480000,
    category: 'video',
    createdAt: 2,
    builtInUrl: '/assets/aistudio/5469a581735ab3c515ef0d8e3c1584ea73939165-720p_fca0a84f.mp4',
    isBuiltIn: true,
  },
  {
    id: 'builtin-cover-image',
    name: 'تصویر مشخصات استاد و اعضای گروه.jpg',
    mimeType: 'image/jpeg',
    extension: 'jpg',
    size: 195000,
    category: 'image',
    createdAt: 3,
    builtInUrl: '/assets/aistudio/photo_2026-12-07_20-19-55_ad4a3f1f.jpg',
    isBuiltIn: true,
  },
];

const AUDIO_EXTENSIONS = new Set(['mp3', 'wav', 'ogg', 'm4a', 'aac', 'flac', 'weba', 'opus']);
const VIDEO_EXTENSIONS = new Set(['mp4', 'webm', 'mov', 'm4v', 'avi', 'mkv', 'ogv']);
const OFFICE_EXTENSIONS = new Set([
  'doc',
  'docx',
  'xls',
  'xlsx',
  'ppt',
  'pptx',
  'csv',
  'odt',
  'ods',
  'odp',
  'rtf',
]);
const DOCUMENT_EXTENSIONS = new Set(['pdf', 'txt', 'md', 'json', 'xml', 'log', 'tex']);
const IMAGE_EXTENSIONS = new Set(['jpg', 'jpeg', 'png', 'webp', 'gif', 'svg', 'bmp']);

export function getFileExtension(name: string): string {
  const idx = name.lastIndexOf('.');
  if (idx === -1 || idx === name.length - 1) return '';
  return name.slice(idx + 1).toLowerCase();
}

export function classifyFile(name: string, mimeType: string): {
  extension: string;
  category: LibraryFileCategory;
} {
  const extension = getFileExtension(name);
  const mime = (mimeType || '').toLowerCase();

  if (AUDIO_EXTENSIONS.has(extension) || mime.startsWith('audio/')) {
    return { extension, category: 'audio' };
  }
  if (VIDEO_EXTENSIONS.has(extension) || mime.startsWith('video/')) {
    return { extension, category: 'video' };
  }
  if (
    OFFICE_EXTENSIONS.has(extension) ||
    mime.includes('wordprocessingml') ||
    mime.includes('spreadsheetml') ||
    mime.includes('presentationml') ||
    mime.includes('msword') ||
    mime.includes('ms-excel') ||
    mime.includes('ms-powerpoint')
  ) {
    return { extension, category: 'office' };
  }
  if (IMAGE_EXTENSIONS.has(extension) || mime.startsWith('image/')) {
    return { extension, category: 'image' };
  }
  if (DOCUMENT_EXTENSIONS.has(extension) || mime === 'application/pdf' || mime.startsWith('text/')) {
    return { extension, category: 'document' };
  }
  return { extension, category: 'document' };
}

export function getFileTypeLabel(category: LibraryFileCategory, extension: string): string {
  const ext = extension.toUpperCase();
  if (extension === 'doc' || extension === 'docx') return `Word (${ext})`;
  if (extension === 'xls' || extension === 'xlsx' || extension === 'csv') return `Excel (${ext})`;
  if (extension === 'ppt' || extension === 'pptx') return `PowerPoint (${ext})`;
  if (extension === 'pdf') return 'سند PDF';
  if (extension === 'txt' || extension === 'md' || extension === 'json') return `متن (${ext})`;
  if (category === 'audio') return ext ? `صوتی (${ext})` : 'فایل صوتی';
  if (category === 'video') return ext ? `ویدئویی (${ext})` : 'فایل ویدئویی';
  if (category === 'image') return ext ? `تصویر (${ext})` : 'تصویر';
  return ext ? `فایل (${ext})` : 'سند متنی';
}

export function formatFileSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '۰ بایت';
  if (bytes < 1024) return `${bytes} بایت`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} کیلوبایت`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} مگابایت`;
}

function openLibraryDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('مرورگر از حافظه محلی IndexedDB پشتیبانی نمی‌کند.'));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'id' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error('خطا در باز کردن حافظه کتابخانه فایل‌ها'));
  });
}

export async function getAllLibraryFiles(): Promise<LibraryFileRecord[]> {
  try {
    const db = await openLibraryDatabase();
    const userFiles = await new Promise<LibraryFileRecord[]>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.getAll();
      req.onsuccess = () => resolve((req.result as LibraryFileRecord[]) || []);
      req.onerror = () => reject(req.error || new Error('خطا در خواندن فایل‌های ذخیره شده'));
    });
    db.close();
    const sortedUserFiles = [...userFiles].sort((a, b) => b.createdAt - a.createdAt);
    return [...sortedUserFiles, ...BUILT_IN_LIBRARY_FILES];
  } catch {
    return [...BUILT_IN_LIBRARY_FILES];
  }
}

export async function saveLibraryFile(file: File): Promise<LibraryFileRecord> {
  const { extension, category } = classifyFile(file.name, file.type);
  const record: LibraryFileRecord = {
    id: `user-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    name: file.name,
    mimeType: file.type || 'application/octet-stream',
    extension,
    size: file.size,
    category,
    createdAt: Date.now(),
    blob: file,
    isBuiltIn: false,
  };

  try {
    const db = await openLibraryDatabase();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      store.put(record);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error || new Error('خطا در ذخیره فایل'));
    });
    db.close();
  } catch {
    // Even if IndexedDB is blocked in private mode, return the in-memory record for the current session.
  }

  return record;
}

export async function deleteLibraryFile(id: string): Promise<void> {
  if (id.startsWith('builtin-')) return;
  try {
    const db = await openLibraryDatabase();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      store.delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error || new Error('خطا در حذف فایل'));
    });
    db.close();
  } catch {
    // Ignore storage deletion failure gracefully
  }
}
