import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { User } from 'firebase/auth';
import mammoth from 'mammoth';
import * as XLSX from 'xlsx';
import JSZip from 'jszip';
import {
  ChevronLeft,
  ChevronRight,
  Cloud,
  CloudUpload,
  Code2,
  Database,
  Download,
  Eye,
  FileAudio,
  FileSpreadsheet,
  FileText,
  FileVideo,
  FolderOpen,
  Globe,
  Image as ImageIcon,
  LogOut,
  Play,
  Plus,
  Presentation,
  RefreshCw,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { CLASS_SLIDES } from '../data/classSlides';
import { FULL_SLIDES } from '../data/fullSlides';
import { SlideCanvas } from './SlideCanvas';
import { GoogleSignInButton } from './GoogleSignInButton';
import { exportPresentationToPptx, exportPresentationToPptxBlob } from '../utils/exportPptx';
import {
  deleteDriveFile,
  downloadDriveFileBlob,
  DRIVE_FOLDER_NAME,
  DriveFileMeta,
  FIREBASE_AUTHORIZED_DOMAINS_URL,
  getDriveAccessToken,
  getDriveCurrentUser,
  initDriveAuth,
  listDriveFolderFiles,
  signInWithGoogleDrive,
  signOutGoogleDrive,
  uploadBlobToDriveFolder,
} from '../utils/googleDrive';
import {
  classifyFile,
  deleteLibraryFile,
  formatFileSize,
  getAllLibraryFiles,
  getFileTypeLabel,
  LibraryFileCategory,
  LibraryFileRecord,
  saveLibraryFile,
} from '../utils/libraryStorage';
import {
  BlobLibraryItem,
  deleteFromVercelBlob,
  fetchBlobLibrary,
  uploadFileToVercelBlob,
} from '../utils/vercelBlobLibrary';

interface ParsedPptxSlide {
  number: number;
  paragraphs: string[];
  tables: string[][][];
  imageUrls: string[];
  notes: string;
}

type ParsedContent =
  | { kind: 'session-pptx'; edition: 'class' | 'full' }
  | { kind: 'docx'; paragraphs: string[] }
  | { kind: 'spreadsheet'; sheets: { name: string; rows: string[][] }[] }
  | { kind: 'pptx'; slides: ParsedPptxSlide[] }
  | { kind: 'html'; html: string }
  | { kind: 'text'; text: string }
  | { kind: 'unsupported'; reason: string };

function getFileIcon(file: LibraryFileRecord, className = 'w-4 h-4') {
  if (file.category === 'audio') return <FileAudio className={className} />;
  if (file.category === 'video') return <FileVideo className={className} />;
  if (file.category === 'image') return <ImageIcon className={className} />;
  if (file.category === 'web') return <Globe className={className} />;
  if (file.extension === 'xls' || file.extension === 'xlsx' || file.extension === 'csv') {
    return <FileSpreadsheet className={className} />;
  }
  if (file.extension === 'ppt' || file.extension === 'pptx') {
    return <Presentation className={className} />;
  }
  return <FileText className={className} />;
}

function driveMetaToRecord(meta: DriveFileMeta): LibraryFileRecord {
  const { extension, category } = classifyFile(meta.name, meta.mimeType);
  return {
    id: `drive-${meta.id}`,
    name: meta.name,
    mimeType: meta.mimeType,
    extension,
    size: meta.size,
    category,
    createdAt: meta.modifiedTime ? new Date(meta.modifiedTime).getTime() : Date.now(),
    source: 'drive',
    driveFileId: meta.id,
    driveWebViewLink: meta.webViewLink,
    isBuiltIn: false,
  };
}

function blobMetaToRecord(meta: BlobLibraryItem): LibraryFileRecord {
  const { extension, category } = classifyFile(meta.name, meta.contentType);
  const parsedTime = meta.uploadedAt ? Date.parse(meta.uploadedAt) : NaN;
  return {
    id: meta.id || `blob-${meta.pathname}`,
    name: meta.name,
    mimeType: meta.contentType,
    extension,
    size: meta.size,
    category,
    createdAt: Number.isFinite(parsedTime) ? parsedTime : Date.now(),
    source: 'blob',
    blobUrl: meta.url,
    blobDownloadUrl: meta.downloadUrl || meta.url,
    blobPathname: meta.pathname,
    isBuiltIn: false,
  };
}

function getElementsText(node: Element): string {
  const tNodes = Array.from(node.getElementsByTagNameNS('*', 't'));
  if (tNodes.length > 0) {
    return tNodes.map((n) => n.textContent || '').join('').trim();
  }
  return (node.textContent || '').trim();
}

function resolveZipTarget(baseFolder: string, target: string): string {
  const clean = target.replace(/^\/+/, '');
  const parts = (baseFolder ? baseFolder.split('/') : []).concat(clean.split('/'));
  const resolved: string[] = [];
  for (const part of parts) {
    if (!part || part === '.') continue;
    if (part === '..') resolved.pop();
    else resolved.push(part);
  }
  return resolved.join('/');
}

async function parsePptxSlides(
  arrayBuffer: ArrayBuffer
): Promise<{ slides: ParsedPptxSlide[]; createdUrls: string[] }> {
  const zip = await JSZip.loadAsync(arrayBuffer);
  const slidePaths = Object.keys(zip.files)
    .filter((name) => /^ppt\/slides\/slide\d+\.xml$/i.test(name))
    .sort((a, b) => {
      const numA = parseInt(a.match(/slide(\d+)\.xml/i)?.[1] || '0', 10);
      const numB = parseInt(b.match(/slide(\d+)\.xml/i)?.[1] || '0', 10);
      return numA - numB;
    });

  const parser = new DOMParser();
  const slides: ParsedPptxSlide[] = [];
  const createdUrls: string[] = [];

  for (const path of slidePaths) {
    const slideNum = parseInt(path.match(/slide(\d+)\.xml/i)?.[1] || '0', 10);
    const xmlStr = await zip.files[path].async('string');
    const doc = parser.parseFromString(xmlStr, 'application/xml');

    const tableNodes = Array.from(doc.getElementsByTagNameNS('*', 'tbl'));
    const tableElementsSet = new Set<Element>(tableNodes);
    const tables: string[][][] = tableNodes.map((tbl) => {
      const rowNodes = Array.from(tbl.getElementsByTagNameNS('*', 'tr'));
      return rowNodes.map((tr) => {
        const cellNodes = Array.from(tr.getElementsByTagNameNS('*', 'tc'));
        return cellNodes.map((tc) => getElementsText(tc));
      });
    });

    const paragraphNodes = Array.from(doc.getElementsByTagNameNS('*', 'p'));
    const paragraphs: string[] = [];
    for (const pNode of paragraphNodes) {
      let insideTable = false;
      let parent = pNode.parentElement;
      while (parent) {
        if (tableElementsSet.has(parent)) {
          insideTable = true;
          break;
        }
        parent = parent.parentElement;
      }
      if (insideTable) continue;
      const line = getElementsText(pNode);
      if (line && !paragraphs.includes(line)) {
        paragraphs.push(line);
      }
    }

    if (paragraphs.length === 0) {
      const allT = Array.from(doc.getElementsByTagNameNS('*', 't'));
      const combined = allT
        .map((n) => (n.textContent || '').trim())
        .filter(Boolean);
      if (combined.length > 0) {
        paragraphs.push(...combined);
      }
    }

    const imageUrls: string[] = [];
    let notes = '';
    const relsPath = `ppt/slides/_rels/slide${slideNum}.xml.rels`;
    if (zip.files[relsPath]) {
      const relsXml = await zip.files[relsPath].async('string');
      const relsDoc = parser.parseFromString(relsXml, 'application/xml');
      const relationships = Array.from(relsDoc.getElementsByTagNameNS('*', 'Relationship'));

      for (const rel of relationships) {
        const type = rel.getAttribute('Type') || '';
        const target = rel.getAttribute('Target') || '';
        if (!target) continue;
        const zipTarget = resolveZipTarget('ppt/slides', target);
        const targetFile = zip.files[zipTarget];
        if (!targetFile) continue;

        if (type.endsWith('/image')) {
          const imgBytes = await targetFile.async('uint8array');
          const ext = zipTarget.split('.').pop()?.toLowerCase() || 'png';
          const mime =
            ext === 'jpg' || ext === 'jpeg'
              ? 'image/jpeg'
              : ext === 'svg'
              ? 'image/svg+xml'
              : ext === 'webp'
              ? 'image/webp'
              : `image/${ext}`;
          const copy = new Uint8Array(imgBytes);
          const url = URL.createObjectURL(new Blob([copy], { type: mime }));
          createdUrls.push(url);
          imageUrls.push(url);
        } else if (type.endsWith('/notesSlide')) {
          const notesXml = await targetFile.async('string');
          const notesDoc = parser.parseFromString(notesXml, 'application/xml');
          const noteLines = Array.from(notesDoc.getElementsByTagNameNS('*', 'p'))
            .map((p) => getElementsText(p))
            .filter((line) => line && !/^\d+$/.test(line));
          notes = noteLines.join('\n');
        }
      }
    }

    slides.push({ number: slideNum, paragraphs, tables, imageUrls, notes });
  }

  return { slides, createdUrls };
}

export const FileLibraryView: React.FC = () => {
  const [blobFiles, setBlobFiles] = useState<LibraryFileRecord[]>([]);
  const [blobConfigured, setBlobConfigured] = useState<boolean | null>(null);
  const [isSyncingBlob, setIsSyncingBlob] = useState<boolean>(false);
  const [blobError, setBlobError] = useState<string | null>(null);
  const [blobUploadProgress, setBlobUploadProgress] = useState<{
    fileName: string;
    percentage: number;
  } | null>(null);
  const [uploadingBlobIds, setUploadingBlobIds] = useState<Record<string, boolean>>({});
  const [pendingDeleteBlobFile, setPendingDeleteBlobFile] = useState<LibraryFileRecord | null>(
    null
  );
  const [isDeletingBlobFile, setIsDeletingBlobFile] = useState<boolean>(false);

  const [localFiles, setLocalFiles] = useState<LibraryFileRecord[]>([]);
  const [driveFiles, setDriveFiles] = useState<LibraryFileRecord[]>([]);
  const [isLoadingFiles, setIsLoadingFiles] = useState<boolean>(true);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [activeFileId, setActiveFileId] = useState<string | null>(null);
  const [activeObjectUrl, setActiveObjectUrl] = useState<string | null>(null);
  const [activeEffectiveCategory, setActiveEffectiveCategory] = useState<LibraryFileCategory | null>(
    null
  );
  const [activeEffectiveExt, setActiveEffectiveExt] = useState<string>('');
  const [parsedContent, setParsedContent] = useState<ParsedContent | null>(null);
  const [activeSheetIdx, setActiveSheetIdx] = useState<number>(0);
  const [pptxSlideIdx, setPptxSlideIdx] = useState<number>(0);
  const [pptxViewAll, setPptxViewAll] = useState<boolean>(false);
  const [htmlMode, setHtmlMode] = useState<'preview' | 'source'>('preview');
  const [isExecuting, setIsExecuting] = useState<boolean>(false);
  const [executionError, setExecutionError] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const [uploadNotice, setUploadNotice] = useState<string | null>(null);

  // Google Drive Auth & Sync State
  const [driveUser, setDriveUser] = useState<User | null>(() => getDriveCurrentUser());
  const [driveToken, setDriveToken] = useState<string | null>(() => getDriveAccessToken());
  const [isSigningInDrive, setIsSigningInDrive] = useState<boolean>(false);
  const [isSyncingDrive, setIsSyncingDrive] = useState<boolean>(false);
  const [driveError, setDriveError] = useState<string | null>(null);
  const [uploadingIds, setUploadingIds] = useState<Record<string, boolean>>({});
  const [pendingDeleteDriveFile, setPendingDeleteDriveFile] = useState<LibraryFileRecord | null>(
    null
  );
  const [isDeletingDriveFile, setIsDeletingDriveFile] = useState<boolean>(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const blobFileInputRef = useRef<HTMLInputElement>(null);
  const mobileStripRef = useRef<HTMLDivElement>(null);

  const files = useMemo(() => {
    return [...blobFiles, ...driveFiles, ...localFiles];
  }, [blobFiles, driveFiles, localFiles]);

  const syncBlobFiles = useCallback(async () => {
    setIsSyncingBlob(true);
    setBlobError(null);
    try {
      const res = await fetchBlobLibrary();
      setBlobConfigured(res.configured);
      const mapped = res.items.map(blobMetaToRecord);
      setBlobFiles(mapped);
      if (mapped.length > 0) {
        setSelectedId((prev) => prev || mapped[0].id);
      }
    } catch (err) {
      setBlobError(
        err instanceof Error ? err.message : 'خواندن فهرست library.json از Vercel Blob ناموفق بود.'
      );
    } finally {
      setIsSyncingBlob(false);
    }
  }, []);

  // Load Vercel Blob library.json + local IndexedDB + built-in files
  useEffect(() => {
    let mounted = true;
    Promise.all([
      fetchBlobLibrary()
        .then((res) => {
          if (!mounted) return [] as LibraryFileRecord[];
          setBlobConfigured(res.configured);
          const mapped = res.items.map(blobMetaToRecord);
          setBlobFiles(mapped);
          return mapped;
        })
        .catch((err) => {
          if (mounted) {
            setBlobError(
              err instanceof Error
                ? err.message
                : 'خواندن فهرست library.json از Vercel Blob ناموفق بود.'
            );
          }
          return [] as LibraryFileRecord[];
        }),
      getAllLibraryFiles().then((loaded) => {
        if (!mounted) return [] as LibraryFileRecord[];
        setLocalFiles(loaded);
        return loaded;
      }),
    ])
      .then(([loadedBlob, loadedLocal]) => {
        if (!mounted) return;
        const first = loadedBlob[0] || loadedLocal[0];
        if (first) {
          setSelectedId((prev) => prev || first.id);
        }
      })
      .finally(() => {
        if (mounted) setIsLoadingFiles(false);
      });
    return () => {
      mounted = false;
    };
  }, []);

  // Listen to Firebase Auth state (in-memory token only)
  useEffect(() => {
    const unsubscribe = initDriveAuth(
      (user, token) => {
        setDriveUser(user);
        setDriveToken(token);
      },
      () => {
        setDriveToken(null);
        setDriveUser(getDriveCurrentUser());
        setDriveFiles([]);
      }
    );
    return () => unsubscribe();
  }, []);

  const syncDriveFiles = useCallback(async (token: string) => {
    setIsSyncingDrive(true);
    setDriveError(null);
    try {
      const { files: remoteMeta } = await listDriveFolderFiles(token);
      setDriveFiles(remoteMeta.map(driveMetaToRecord));
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'همگام‌سازی پوشه گوگل درایو ناموفق بود.';
      setDriveError(msg);
      if (!getDriveAccessToken()) {
        setDriveToken(null);
      }
    } finally {
      setIsSyncingDrive(false);
    }
  }, []);

  useEffect(() => {
    if (driveToken) {
      void syncDriveFiles(driveToken);
    }
  }, [driveToken, syncDriveFiles]);

  const handleGoogleSignIn = async () => {
    setIsSigningInDrive(true);
    setDriveError(null);
    try {
      const res = await signInWithGoogleDrive();
      setDriveUser(res.user);
      setDriveToken(res.accessToken);
      setUploadNotice(
        `اتصال به گوگل درایو برقرار شد و پوشه «${DRIVE_FOLDER_NAME}» آماده ذخیره‌سازی است.`
      );
      setTimeout(() => setUploadNotice(null), 4000);
    } catch (err) {
      setDriveError(
        err instanceof Error ? err.message : 'ورود با حساب گوگل انجام نشد.'
      );
    } finally {
      setIsSigningInDrive(false);
    }
  };

  const handleGoogleSignOut = async () => {
    await signOutGoogleDrive();
    setDriveUser(null);
    setDriveToken(null);
    setDriveFiles([]);
    if (activeFileId?.startsWith('drive-')) {
      setActiveFileId(null);
    }
  };

  const selectedFile = useMemo(
    () => files.find((f) => f.id === selectedId) || null,
    [files, selectedId]
  );

  const activeFile = useMemo(
    () => files.find((f) => f.id === activeFileId) || null,
    [files, activeFileId]
  );

  const executeFile = useCallback((file: LibraryFileRecord) => {
    setSelectedId(file.id);
    setActiveFileId(file.id);
    setActiveSheetIdx(0);
    setPptxSlideIdx(0);
    setPptxViewAll(false);
    setHtmlMode('preview');
    setExecutionError(null);
  }, []);

  const resolveFileBlob = useCallback(
    async (
      file: LibraryFileRecord
    ): Promise<{ blob: Blob; ext: string; category: LibraryFileCategory }> => {
      if (file.blob) {
        return { blob: file.blob, ext: file.extension, category: file.category };
      }
      if (file.sessionEdition) {
        const targetSlides = file.sessionEdition === 'class' ? CLASS_SLIDES : FULL_SLIDES;
        const editionLabel =
          file.sessionEdition === 'class'
            ? 'نسخه ارائه کلاسی (۲۵ اسلاید)'
            : 'نسخه جامع مقاله (۳۴ اسلاید)';
        const blob = await exportPresentationToPptxBlob(targetSlides, editionLabel);
        return { blob, ext: 'pptx', category: 'office' };
      }
      if (file.builtInUrl) {
        const res = await fetch(file.builtInUrl);
        if (!res.ok) throw new Error('دریافت فایل داخلی با خطا مواجه شد.');
        const blob = await res.blob();
        return { blob, ext: file.extension, category: file.category };
      }
      if (file.blobUrl) {
        const res = await fetch(file.blobUrl);
        if (!res.ok) throw new Error('دریافت فایل از Vercel Blob با خطا مواجه شد.');
        const blob = await res.blob();
        setBlobFiles((prev) =>
          prev.map((item) => (item.id === file.id ? { ...item, blob } : item))
        );
        return { blob, ext: file.extension, category: file.category };
      }
      if (file.driveFileId) {
        const token = getDriveAccessToken();
        if (!token) {
          throw new Error('برای باز کردن فایل‌های گوگل درایو ابتدا وارد حساب گوگل شوید.');
        }
        const { blob, effectiveName, effectiveMimeType } = await downloadDriveFileBlob(
          token,
          file.driveFileId,
          file.mimeType,
          file.name
        );
        const classified = classifyFile(effectiveName, effectiveMimeType);
        // Cache downloaded blob in memory so reopening is instant
        setDriveFiles((prev) =>
          prev.map((item) => (item.id === file.id ? { ...item, blob } : item))
        );
        return {
          blob,
          ext: classified.extension || file.extension,
          category: classified.category,
        };
      }
      throw new Error('محتوای فایل در دسترس نیست.');
    },
    []
  );

  // Prepare object URL and parse Office / HTML / text documents whenever activeFile changes
  useEffect(() => {
    if (!activeFile) {
      setActiveObjectUrl(null);
      setActiveEffectiveCategory(null);
      setActiveEffectiveExt('');
      setParsedContent(null);
      setIsExecuting(false);
      setExecutionError(null);
      return;
    }

    let cancelled = false;
    let createdBlobUrl: string | null = null;
    const extraImageUrls: string[] = [];

    const prepare = async () => {
      setIsExecuting(true);
      setExecutionError(null);
      setParsedContent(null);

      try {
        if (activeFile.sessionEdition) {
          if (!cancelled) {
            setActiveEffectiveCategory('office');
            setActiveEffectiveExt('pptx');
            setParsedContent({ kind: 'session-pptx', edition: activeFile.sessionEdition });
            setIsExecuting(false);
          }
          return;
        }

        // Fast path for direct built-in or public Vercel Blob URL media
        const directMediaUrl = activeFile.builtInUrl || activeFile.blobUrl;
        if (
          directMediaUrl &&
          (activeFile.category === 'video' ||
            activeFile.category === 'audio' ||
            activeFile.category === 'image' ||
            activeFile.extension === 'pdf')
        ) {
          if (!cancelled) {
            setActiveEffectiveCategory(activeFile.category);
            setActiveEffectiveExt(activeFile.extension);
            setActiveObjectUrl(directMediaUrl);
            setIsExecuting(false);
          }
          return;
        }

        const { blob, ext, category } = await resolveFileBlob(activeFile);
        if (cancelled) return;

        setActiveEffectiveCategory(category);
        setActiveEffectiveExt(ext);

        if (category === 'video' || category === 'audio' || category === 'image' || ext === 'pdf') {
          createdBlobUrl = URL.createObjectURL(blob);
          setActiveObjectUrl(createdBlobUrl);
          setIsExecuting(false);
          return;
        }

        if (category === 'web' || ext === 'html' || ext === 'htm') {
          const html = await blob.text();
          if (!cancelled) {
            setParsedContent({ kind: 'html', html });
          }
        } else if (ext === 'docx') {
          const buffer = await blob.arrayBuffer();
          const result = await mammoth.extractRawText({ arrayBuffer: buffer });
          const paragraphs = result.value
            .split(/\r?\n/)
            .map((line) => line.trim())
            .filter(Boolean);
          if (!cancelled) {
            setParsedContent({ kind: 'docx', paragraphs });
          }
        } else if (ext === 'xlsx' || ext === 'xls' || ext === 'csv' || ext === 'ods') {
          const buffer = await blob.arrayBuffer();
          const workbook = XLSX.read(buffer, { type: 'array' });
          const sheets = workbook.SheetNames.map((sheetName) => {
            const ws = workbook.Sheets[sheetName];
            const rawRows = XLSX.utils.sheet_to_json<unknown[]>(ws, { header: 1, defval: '' });
            const rows = rawRows.slice(0, 400).map((row) =>
              (Array.isArray(row) ? row : []).map((cell) => String(cell ?? ''))
            );
            return { name: sheetName, rows };
          });
          if (!cancelled) {
            setParsedContent({ kind: 'spreadsheet', sheets });
          }
        } else if (ext === 'pptx' || ext === 'ppt') {
          const buffer = await blob.arrayBuffer();
          try {
            const { slides, createdUrls } = await parsePptxSlides(buffer);
            extraImageUrls.push(...createdUrls);
            if (!cancelled) {
              setParsedContent({ kind: 'pptx', slides });
            }
          } catch {
            if (!cancelled) {
              setParsedContent({
                kind: 'unsupported',
                reason:
                  ext === 'ppt'
                    ? 'فرمت قدیمی باینری .ppt مستقیماً در مرورگر باز نمی‌شود. لطفاً فایل را با فرمت .pptx یا PDF ذخیره کنید یا نسخه فعلی را دانلود نمایید.'
                    : 'ساختار این فایل پاورپوینت قابل خواندن نبود. می‌توانید فایل را دانلود کنید.',
              });
            }
          }
        } else if (
          ext === 'txt' ||
          ext === 'md' ||
          ext === 'json' ||
          ext === 'log' ||
          ext === 'xml' ||
          ext === 'tex' ||
          activeFile.mimeType.startsWith('text/')
        ) {
          let text = await blob.text();
          if (ext === 'json') {
            try {
              text = JSON.stringify(JSON.parse(text), null, 2);
            } catch {
              // Keep raw text
            }
          }
          if (!cancelled) {
            setParsedContent({ kind: 'text', text });
          }
        } else if (ext === 'doc') {
          if (!cancelled) {
            setParsedContent({
              kind: 'unsupported',
              reason:
                'پیش‌نمایش مستقیم فرمت قدیمی .doc در مرورگر پشتیبانی نمی‌شود. می‌توانید فایل را با فرمت .docx یا PDF بارگذاری کنید یا همین نسخه را دانلود نمایید.',
            });
          }
        } else {
          if (!cancelled) {
            setParsedContent({
              kind: 'unsupported',
              reason:
                'این نوع فایل قابلیت اجرای مستقیم در مرورگر ندارد. از دکمه «دانلود» برای دریافت فایل استفاده کنید.',
            });
          }
        }
      } catch (err) {
        if (!cancelled) {
          setExecutionError(
            err instanceof Error ? err.message : 'اجرای این فایل با خطا مواجه شد.'
          );
        }
      } finally {
        if (!cancelled) setIsExecuting(false);
      }
    };

    void prepare();

    return () => {
      cancelled = true;
      if (createdBlobUrl) {
        URL.revokeObjectURL(createdBlobUrl);
      }
      extraImageUrls.forEach((url) => URL.revokeObjectURL(url));
    };
  }, [activeFile, resolveFileBlob]);

  const handleUploadFiles = async (fileList: FileList | null, forceBlobUpload = false) => {
    if (!fileList || fileList.length === 0) return;
    const incoming = Array.from(fileList);
    const token = getDriveAccessToken();
    const savedLocal: LibraryFileRecord[] = [];
    const savedDrive: LibraryFileRecord[] = [];
    let latestBlobItems: BlobLibraryItem[] | null = null;
    let uploadedBlobCount = 0;
    let firstBlobId: string | null = null;

    setBlobError(null);

    for (const file of incoming) {
      let uploadedToBlob = false;

      if (blobConfigured || forceBlobUpload) {
        try {
          setBlobUploadProgress({ fileName: file.name, percentage: 0 });
          const { item, items } = await uploadFileToVercelBlob(
            file,
            file.name,
            file.type,
            (percentage) => {
              setBlobUploadProgress({ fileName: file.name, percentage });
            }
          );
          latestBlobItems = items;
          uploadedBlobCount += 1;
          uploadedToBlob = true;
          setBlobConfigured(true);
          if (!firstBlobId) firstBlobId = item.id;
        } catch (err) {
          setBlobError(
            err instanceof Error ? err.message : `آپلود «${file.name}» به Vercel Blob ناموفق بود.`
          );
        } finally {
          setBlobUploadProgress(null);
        }
      }

      // Always keep local IndexedDB copy if Blob isn't configured or failed (or if user explicitly uses local storage)
      if (!uploadedToBlob) {
        const localRec = await saveLibraryFile(file);
        savedLocal.push(localRec);
      }

      if (token) {
        try {
          const uploadedMeta = await uploadBlobToDriveFolder(
            token,
            file,
            file.name,
            file.type
          );
          const driveRec = driveMetaToRecord(uploadedMeta);
          driveRec.blob = file;
          savedDrive.push(driveRec);
        } catch (err) {
          setDriveError(
            err instanceof Error ? err.message : `آپلود «${file.name}» به گوگل درایو ناموفق بود.`
          );
        }
      }
    }

    if (latestBlobItems) {
      setBlobFiles(latestBlobItems.map(blobMetaToRecord));
    }
    if (savedLocal.length > 0) {
      setLocalFiles((prev) => [...savedLocal, ...prev]);
    }
    if (savedDrive.length > 0) {
      setDriveFiles((prev) => [...savedDrive, ...prev]);
    }

    if (uploadedBlobCount > 0 && savedDrive.length > 0) {
      if (firstBlobId) setSelectedId(firstBlobId);
      setUploadNotice(
        `${uploadedBlobCount} فایل مستقیم به Vercel Blob (library.json) و پوشه «${DRIVE_FOLDER_NAME}» گوگل درایو ارسال شد.`
      );
    } else if (uploadedBlobCount > 0) {
      if (firstBlobId) setSelectedId(firstBlobId);
      setUploadNotice(
        uploadedBlobCount === 1
          ? `فایل «${incoming[0].name}» با موفقیت به Vercel Blob آپلود و در library.json ثبت شد.`
          : `${uploadedBlobCount} فایل با موفقیت به Vercel Blob آپلود و در library.json ثبت شد.`
      );
    } else if (savedDrive.length > 0) {
      setSelectedId(savedDrive[0].id);
      setUploadNotice(
        savedDrive.length === 1
          ? `فایل «${savedDrive[0].name}» در کتابخانه و پوشه «${DRIVE_FOLDER_NAME}» گوگل درایو ذخیره شد.`
          : `${savedDrive.length} فایل در کتابخانه و پوشه «${DRIVE_FOLDER_NAME}» گوگل درایو ذخیره شد.`
      );
    } else if (savedLocal.length > 0) {
      setSelectedId(savedLocal[0].id);
      setUploadNotice(
        savedLocal.length === 1
          ? `فایل «${savedLocal[0].name}» به کتابخانه اضافه شد. برای اجرا روی نام آن دابل‌کلیک کنید.`
          : `${savedLocal.length} فایل جدید به کتابخانه اضافه شد.`
      );
    }
    setTimeout(() => setUploadNotice(null), 4500);
  };

  const handleUploadRecordToBlob = async (file: LibraryFileRecord, e?: React.MouseEvent) => {
    e?.stopPropagation();
    setUploadingBlobIds((prev) => ({ ...prev, [file.id]: true }));
    setBlobError(null);
    try {
      const { blob } = await resolveFileBlob(file);
      setBlobUploadProgress({ fileName: file.name, percentage: 0 });
      const { item, items } = await uploadFileToVercelBlob(
        blob,
        file.name,
        file.mimeType,
        (percentage) => {
          setBlobUploadProgress({ fileName: file.name, percentage });
        }
      );
      setBlobConfigured(true);
      setBlobFiles(items.map(blobMetaToRecord));
      setSelectedId(item.id);
      setUploadNotice(`فایل «${file.name}» در Vercel Blob و library.json ذخیره شد.`);
      setTimeout(() => setUploadNotice(null), 4500);
    } catch (err) {
      setBlobError(
        err instanceof Error ? err.message : `خطا در آپلود «${file.name}» به Vercel Blob.`
      );
    } finally {
      setBlobUploadProgress(null);
      setUploadingBlobIds((prev) => {
        const next = { ...prev };
        delete next[file.id];
        return next;
      });
    }
  };

  const handleUploadRecordToDrive = async (file: LibraryFileRecord, e?: React.MouseEvent) => {
    e?.stopPropagation();
    const token = getDriveAccessToken();
    if (!token) {
      setDriveError('برای ذخیره فایل در گوگل درایو ابتدا با حساب گوگل خود وارد شوید.');
      return;
    }

    setUploadingIds((prev) => ({ ...prev, [file.id]: true }));
    setDriveError(null);
    try {
      const { blob } = await resolveFileBlob(file);
      const uploadedMeta = await uploadBlobToDriveFolder(
        token,
        blob,
        file.name,
        file.mimeType
      );
      const driveRec = driveMetaToRecord(uploadedMeta);
      driveRec.blob = blob;
      setDriveFiles((prev) => [driveRec, ...prev.filter((d) => d.id !== driveRec.id)]);
      setUploadNotice(
        `فایل «${file.name}» در پوشه «${DRIVE_FOLDER_NAME}» گوگل درایو ذخیره شد.`
      );
      setTimeout(() => setUploadNotice(null), 4500);
    } catch (err) {
      setDriveError(
        err instanceof Error ? err.message : `خطا در آپلود «${file.name}» به گوگل درایو.`
      );
    } finally {
      setUploadingIds((prev) => {
        const next = { ...prev };
        delete next[file.id];
        return next;
      });
    }
  };

  const handleDeleteClick = async (file: LibraryFileRecord, e: React.MouseEvent) => {
    e.stopPropagation();
    if (file.source === 'blob' && file.blobUrl) {
      setPendingDeleteBlobFile(file);
      return;
    }
    if (file.driveFileId) {
      // Mandatory explicit confirmation modal before deleting user data from Google Drive
      setPendingDeleteDriveFile(file);
      return;
    }
    if (file.isBuiltIn) return;
    await deleteLibraryFile(file.id);
    setLocalFiles((prev) => prev.filter((item) => item.id !== file.id));
    if (activeFileId === file.id) setActiveFileId(null);
    if (selectedId === file.id) setSelectedId(null);
  };

  const confirmDeleteBlobFile = async () => {
    if (!pendingDeleteBlobFile?.blobUrl) return;
    setIsDeletingBlobFile(true);
    setBlobError(null);
    try {
      const removedId = pendingDeleteBlobFile.id;
      const updatedItems = await deleteFromVercelBlob(pendingDeleteBlobFile.blobUrl);
      setBlobFiles(updatedItems.map(blobMetaToRecord));
      if (activeFileId === removedId) setActiveFileId(null);
      if (selectedId === removedId) setSelectedId(null);
      setPendingDeleteBlobFile(null);
      setUploadNotice('فایل از Vercel Blob حذف و library.json به‌روزرسانی شد.');
      setTimeout(() => setUploadNotice(null), 3500);
    } catch (err) {
      setBlobError(
        err instanceof Error ? err.message : 'حذف فایل از Vercel Blob با خطا مواجه شد.'
      );
    } finally {
      setIsDeletingBlobFile(false);
    }
  };

  const confirmDeleteDriveFile = async () => {
    if (!pendingDeleteDriveFile?.driveFileId) return;
    const token = getDriveAccessToken();
    if (!token) {
      setPendingDeleteDriveFile(null);
      setDriveError('نشست گوگل درایو فعال نیست. لطفاً دوباره وارد شوید.');
      return;
    }

    setIsDeletingDriveFile(true);
    setDriveError(null);
    try {
      await deleteDriveFile(token, pendingDeleteDriveFile.driveFileId);
      const removedId = pendingDeleteDriveFile.id;
      setDriveFiles((prev) => prev.filter((item) => item.id !== removedId));
      if (activeFileId === removedId) setActiveFileId(null);
      if (selectedId === removedId) setSelectedId(null);
      setPendingDeleteDriveFile(null);
    } catch (err) {
      setDriveError(
        err instanceof Error ? err.message : 'حذف فایل از گوگل درایو با خطا مواجه شد.'
      );
    } finally {
      setIsDeletingDriveFile(false);
    }
  };

  const handleDownloadFile = async (file: LibraryFileRecord) => {
    if (file.sessionEdition) {
      const targetSlides = file.sessionEdition === 'class' ? CLASS_SLIDES : FULL_SLIDES;
      const editionLabel =
        file.sessionEdition === 'class'
          ? 'نسخه ارائه کلاسی (۲۵ اسلاید)'
          : 'نسخه جامع مقاله (۳۴ اسلاید)';
      await exportPresentationToPptx(targetSlides, editionLabel, file.name);
      return;
    }

    if (file.blobDownloadUrl || file.blobUrl) {
      const a = document.createElement('a');
      a.href = file.blobDownloadUrl || file.blobUrl || '';
      a.download = file.name;
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      return;
    }

    if (file.builtInUrl) {
      const a = document.createElement('a');
      a.href = file.builtInUrl;
      a.download = file.name;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      return;
    }

    try {
      const { blob } = await resolveFileBlob(file);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = file.name;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (err) {
      setExecutionError(err instanceof Error ? err.message : 'خطا در دانلود فایل.');
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    void handleUploadFiles(e.dataTransfer.files);
  };

  const triggerAddFile = () => {
    fileInputRef.current?.click();
  };

  const triggerBlobUpload = () => {
    blobFileInputRef.current?.click();
  };

  const displayCategory = activeEffectiveCategory || activeFile?.category;
  const displayExt = activeEffectiveExt || activeFile?.extension || '';

  return (
    <div
      className="flex flex-col gap-4"
      onDragOver={(e) => {
        e.preventDefault();
        setIsDragging(true);
      }}
      onDragLeave={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node)) {
          setIsDragging(false);
        }
      }}
      onDrop={handleDrop}
    >
      {/* Hidden Multi-Format File Picker (General) */}
      <input
        ref={fileInputRef}
        type="file"
        multiple
        accept="audio/*,video/*,.pdf,.html,.htm,.txt,.md,.csv,.json,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.odt,.ods,.odp,.xml,.log,image/*"
        className="hidden"
        onChange={(e) => {
          void handleUploadFiles(e.target.files, false);
          e.target.value = '';
        }}
      />

      {/* Hidden Direct Vercel Blob Upload Picker */}
      <input
        ref={blobFileInputRef}
        type="file"
        multiple
        accept="audio/*,video/*,.pdf,.html,.htm,.txt,.md,.csv,.json,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.odt,.ods,.odp,.xml,.log,image/*"
        className="hidden"
        onChange={(e) => {
          void handleUploadFiles(e.target.files, true);
          e.target.value = '';
        }}
      />

      {/* Vercel Blob Shared Cloud Library Bar (library.json) */}
      <div className="bg-white border border-slate-200 rounded-xl px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-9 h-9 rounded-lg bg-slate-900 text-teal-400 flex items-center justify-center shrink-0">
            <Database className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <div className="text-xs sm:text-sm font-bold text-slate-900 flex flex-wrap items-center gap-1.5">
              <span>فضای ابری Vercel Blob</span>
              <span aria-hidden="true" className="text-slate-300">·</span>
              <span className="font-scientific text-teal-800">library.json</span>
            </div>
            <div className="text-[11px] text-slate-500 truncate mt-0.5">
              {blobUploadProgress
                ? `در حال آپلود مستقیم «${blobUploadProgress.fileName}» (${blobUploadProgress.percentage}%)...`
                : blobConfigured === true
                ? `متصل · ${blobFiles.length} فایل در فهرست مشترک همه‌ی دستگاه‌ها`
                : blobConfigured === false
                ? 'فضای ابری Vercel Blob در این پیش‌نمایش محلی تنظیم نشده است (روی هاست ورسل فعال است)'
                : 'در حال بررسی وضعیت فضای ابری Vercel Blob...'}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={triggerBlobUpload}
            disabled={Boolean(blobUploadProgress)}
            className="min-h-[38px] px-3.5 rounded-lg bg-teal-700 hover:bg-teal-800 disabled:opacity-50 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <Upload className="w-3.5 h-3.5" />
            <span>
              {blobUploadProgress
                ? `آپلود ${blobUploadProgress.percentage}%`
                : 'آپلود به Vercel Blob'}
            </span>
          </button>
          <button
            type="button"
            onClick={() => void syncBlobFiles()}
            disabled={isSyncingBlob}
            className="min-h-[38px] px-3 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 disabled:opacity-50 text-xs font-semibold text-slate-800 flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isSyncingBlob ? 'animate-spin' : ''}`} />
            <span>{isSyncingBlob ? 'در حال بروزرسانی...' : 'بروزرسانی لیست'}</span>
          </button>
        </div>
      </div>

      {blobError && (
        <div className="bg-rose-50 border border-rose-200 rounded-xl px-4 py-3 text-xs text-rose-900 flex items-start justify-between gap-3">
          <div className="leading-relaxed">{blobError}</div>
          <button
            type="button"
            onClick={() => setBlobError(null)}
            className="text-rose-700 hover:text-rose-900 cursor-pointer shrink-0"
            aria-label="بستن خطای Blob"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Google Drive Folder Sync Bar (powerpoint1.vercel.app) */}
      <div className="bg-white border border-slate-200 rounded-xl px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-9 h-9 rounded-lg bg-teal-50 border border-teal-200 text-teal-700 flex items-center justify-center shrink-0">
            <Cloud className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <div className="text-xs sm:text-sm font-bold text-slate-900 flex flex-wrap items-center gap-1.5">
              <span>ذخیره‌سازی گوگل درایو</span>
              <span aria-hidden="true" className="text-slate-300">·</span>
              <span className="font-scientific text-teal-800">{DRIVE_FOLDER_NAME}</span>
            </div>
            <div className="text-[11px] text-slate-500 truncate mt-0.5">
              {driveToken && driveUser
                ? `متصل به ${driveUser.email || driveUser.displayName || 'حساب گوگل'} · ${driveFiles.length} فایل در پوشه درایو`
                : 'برای ذخیره و بارگیری خودکار فایل‌ها از پوشه powerpoint1.vercel.app به گوگل درایو متصل شوید'}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {driveToken ? (
            <>
              <button
                type="button"
                onClick={() => void syncDriveFiles(driveToken)}
                disabled={isSyncingDrive}
                className="min-h-[38px] px-3 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 disabled:opacity-50 text-xs font-semibold text-slate-800 flex items-center gap-1.5 cursor-pointer"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isSyncingDrive ? 'animate-spin' : ''}`} />
                <span>{isSyncingDrive ? 'در حال همگام‌سازی...' : 'بروزرسانی از درایو'}</span>
              </button>
              <button
                type="button"
                onClick={() => void handleGoogleSignOut()}
                className="min-h-[38px] px-3 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-medium text-slate-700 flex items-center gap-1.5 cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>خروج از گوگل</span>
              </button>
            </>
          ) : (
            <GoogleSignInButton
              onClick={() => void handleGoogleSignIn()}
              disabled={isSigningInDrive}
              label={isSigningInDrive ? 'در حال اتصال...' : 'Sign in with Google'}
            />
          )}
        </div>
      </div>

      {driveError && (
        <div className="bg-rose-50 border border-rose-200 rounded-xl px-4 py-3 text-xs text-rose-900 flex items-start justify-between gap-3">
          <div className="space-y-1.5 leading-relaxed">
            <div>{driveError}</div>
            {driveError.includes('auth/unauthorized-domain') && (
              <div>
                <a
                  href={FIREBASE_AUTHORIZED_DOMAINS_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 font-bold text-teal-800 underline hover:text-teal-950"
                >
                  باز کردن تنظیمات Authorized domains در Firebase Console
                </a>
              </div>
            )}
          </div>
          <button
            type="button"
            onClick={() => setDriveError(null)}
            className="text-rose-700 hover:text-rose-900 cursor-pointer shrink-0"
            aria-label="بستن خطا"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Main Presenter-style Grid (File List Column + Execution Stage) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5 items-start">
        {/* Mobile & Tablet Horizontal File List Strip (< lg) */}
        <div className="lg:hidden bg-white border border-slate-200 rounded-xl p-2.5">
          <div className="flex items-center justify-between gap-2 px-1 pb-2">
            <div className="flex items-center gap-2 min-w-0">
              <span className="text-xs font-bold text-slate-800 whitespace-nowrap">فهرست فایل‌ها</span>
              <span className="text-[11px] text-slate-500 tabular-nums whitespace-nowrap">
                {files.length} فایل
              </span>
            </div>
            <button
              type="button"
              onClick={triggerAddFile}
              className="min-h-[38px] px-3 rounded-lg bg-teal-700 hover:bg-teal-800 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>افزودن فایل</span>
            </button>
          </div>

          <div ref={mobileStripRef} className="flex items-center gap-2 overflow-x-auto pb-1">
            {files.map((file) => {
              const isRunning = activeFileId === file.id;
              const isSelected = selectedId === file.id;
              return (
                <div
                  key={file.id}
                  onClick={() => setSelectedId(file.id)}
                  onDoubleClick={() => executeFile(file)}
                  className={`min-h-[44px] px-3 py-2 rounded-lg border text-right shrink-0 transition-colors cursor-pointer flex items-center gap-2 ${
                    isRunning
                      ? 'bg-slate-900 text-white border-slate-900'
                      : isSelected
                      ? 'bg-teal-50 text-slate-900 border-teal-300'
                      : 'bg-slate-50 text-slate-800 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  <span className={isRunning ? 'text-teal-400' : 'text-teal-700'}>
                    {getFileIcon(file, 'w-4 h-4')}
                  </span>
                  <span className="text-xs font-medium max-w-[140px] truncate">{file.name}</span>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      executeFile(file);
                    }}
                    className={`px-2 py-1 rounded text-[11px] font-semibold cursor-pointer ${
                      isRunning
                        ? 'bg-teal-600 text-white'
                        : 'bg-white border border-slate-200 text-teal-800'
                    }`}
                    title="اجرای فایل"
                  >
                    اجرا
                  </button>
                  {file.blobUrl && (
                    <>
                      <a
                        href={file.blobDownloadUrl || file.blobUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        download={file.name}
                        onClick={(e) => e.stopPropagation()}
                        onDoubleClick={(e) => e.stopPropagation()}
                        className={`p-1.5 rounded ${
                          isRunning
                            ? 'text-teal-300 hover:bg-slate-800'
                            : 'text-teal-700 hover:bg-teal-100'
                        }`}
                        aria-label={`دانلود مستقیم ${file.name}`}
                        title="دانلود مستقیم از Vercel Blob"
                      >
                        <Download className="w-3.5 h-3.5" />
                      </a>
                      <button
                        type="button"
                        onClick={(e) => void handleDeleteClick(file, e)}
                        onDoubleClick={(e) => e.stopPropagation()}
                        className={`p-1.5 rounded cursor-pointer ${
                          isRunning
                            ? 'text-rose-300 hover:bg-slate-800'
                            : 'text-rose-600 hover:bg-rose-100'
                        }`}
                        aria-label="حذف فایل از Vercel Blob"
                        title="حذف فایل"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Desktop Vertical File List Sidebar (lg+) */}
        <aside
          className={`hidden lg:flex lg:col-span-3 bg-white border rounded-xl overflow-hidden flex-col max-h-[calc(100vh-220px)] transition-colors ${
            isDragging ? 'border-teal-600 ring-2 ring-teal-500/20' : 'border-slate-200'
          }`}
        >
          <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between gap-2 bg-slate-50">
            <div className="min-w-0">
              <h2 className="text-xs font-bold text-slate-800">فهرست فایل‌ها</h2>
              <span className="text-[11px] text-slate-500 tabular-nums">{files.length} فایل</span>
            </div>
            <button
              type="button"
              onClick={triggerAddFile}
              className="px-3 py-1.5 rounded-lg bg-teal-700 hover:bg-teal-800 text-white text-xs font-semibold flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>افزودن فایل</span>
            </button>
          </div>

          <div className="px-4 py-2 border-b border-slate-100 bg-slate-50/50 text-[11px] text-slate-500">
            برای اجرای فایل، روی نام آن دابل‌کلیک کنید
          </div>

          <div className="overflow-y-auto divide-y divide-slate-100 flex-1">
            {isLoadingFiles ? (
              <div className="p-6 text-center text-xs text-slate-500">در حال بارگذاری فایل‌ها...</div>
            ) : files.length === 0 ? (
              <div className="p-6 text-center text-xs text-slate-500">
                هنوز فایلی اضافه نشده است.
              </div>
            ) : (
              files.map((file, idx) => {
                const isRunning = activeFileId === file.id;
                const isSelected = selectedId === file.id;
                const isUploadingDrive = Boolean(uploadingIds[file.id]);
                const isUploadingBlob = Boolean(uploadingBlobIds[file.id]);
                const sourceLabel =
                  file.source === 'blob'
                    ? 'Vercel Blob'
                    : file.source === 'drive'
                    ? 'گوگل درایو'
                    : file.isBuiltIn
                    ? 'فایل جلسه'
                    : 'حافظه محلی';
                const uploadedDateLabel =
                  file.source === 'blob' && file.createdAt > 1000
                    ? new Intl.DateTimeFormat('fa-IR', {
                        month: '2-digit',
                        day: '2-digit',
                      }).format(new Date(file.createdAt))
                    : null;

                return (
                  <div
                    key={file.id}
                    onClick={() => setSelectedId(file.id)}
                    onDoubleClick={() => executeFile(file)}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') executeFile(file);
                    }}
                    title="برای اجرای فایل دابل‌کلیک کنید"
                    className={`w-full text-right px-4 py-2.5 flex items-start gap-2.5 transition-colors cursor-pointer select-none group ${
                      isRunning
                        ? 'bg-slate-900 text-white'
                        : isSelected
                        ? 'bg-teal-50/80 text-slate-900'
                        : 'bg-white text-slate-800 hover:bg-slate-50'
                    }`}
                  >
                    <span
                      className={`text-xs font-scientific font-bold tabular-nums mt-0.5 shrink-0 ${
                        isRunning ? 'text-teal-400' : 'text-slate-400'
                      }`}
                    >
                      {String(idx + 1).padStart(2, '0')}
                    </span>

                    <span
                      className={`mt-0.5 shrink-0 ${
                        isRunning ? 'text-teal-400' : 'text-teal-700'
                      }`}
                    >
                      {getFileIcon(file, 'w-4 h-4')}
                    </span>

                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-semibold truncate">{file.name}</div>
                      <div
                        className={`text-[10.5px] mt-0.5 flex flex-wrap items-center gap-1 tabular-nums ${
                          isRunning ? 'text-slate-300' : 'text-slate-500'
                        }`}
                      >
                        <span>{getFileTypeLabel(file.category, file.extension)}</span>
                        <span aria-hidden="true">·</span>
                        <span className={file.source === 'blob' && !isRunning ? 'text-teal-700 font-medium' : ''}>
                          {sourceLabel}
                        </span>
                        {file.size > 0 && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span>{formatFileSize(file.size)}</span>
                          </>
                        )}
                        {uploadedDateLabel && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span>{uploadedDateLabel}</span>
                          </>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      {file.blobUrl && (
                        <a
                          href={file.blobDownloadUrl || file.blobUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          download={file.name}
                          onClick={(e) => e.stopPropagation()}
                          onDoubleClick={(e) => e.stopPropagation()}
                          className={`p-1 rounded transition-colors ${
                            isRunning
                              ? 'text-teal-300 hover:text-white hover:bg-slate-800'
                              : 'text-teal-700 hover:text-teal-900 hover:bg-teal-50'
                          }`}
                          aria-label={`دانلود مستقیم ${file.name}`}
                          title="دانلود مستقیم از Vercel Blob"
                        >
                          <Download className="w-3.5 h-3.5" />
                        </a>
                      )}

                      {!file.blobUrl && blobConfigured && (
                        <button
                          type="button"
                          disabled={isUploadingBlob}
                          onClick={(e) => void handleUploadRecordToBlob(file, e)}
                          onDoubleClick={(e) => e.stopPropagation()}
                          className={`p-1 rounded transition-opacity cursor-pointer ${
                            isRunning
                              ? 'text-teal-300 hover:text-white hover:bg-slate-800'
                              : 'text-slate-400 hover:text-teal-700 hover:bg-teal-50 opacity-0 group-hover:opacity-100'
                          }`}
                          aria-label="آپلود به Vercel Blob"
                          title="ذخیره در Vercel Blob (library.json)"
                        >
                          <Upload
                            className={`w-3.5 h-3.5 ${isUploadingBlob ? 'animate-pulse' : ''}`}
                          />
                        </button>
                      )}

                      {driveToken && file.source !== 'drive' && (
                        <button
                          type="button"
                          disabled={isUploadingDrive}
                          onClick={(e) => void handleUploadRecordToDrive(file, e)}
                          onDoubleClick={(e) => e.stopPropagation()}
                          className={`p-1 rounded transition-opacity cursor-pointer ${
                            isRunning
                              ? 'text-teal-300 hover:text-white hover:bg-slate-800'
                              : 'text-slate-400 hover:text-teal-700 hover:bg-teal-50 opacity-0 group-hover:opacity-100'
                          }`}
                          aria-label="ذخیره در گوگل درایو"
                          title={`ذخیره در پوشه ${DRIVE_FOLDER_NAME}`}
                        >
                          <CloudUpload
                            className={`w-3.5 h-3.5 ${isUploadingDrive ? 'animate-pulse' : ''}`}
                          />
                        </button>
                      )}

                      {(!file.isBuiltIn || file.source === 'drive' || file.source === 'blob') && (
                        <button
                          type="button"
                          onClick={(e) => void handleDeleteClick(file, e)}
                          onDoubleClick={(e) => e.stopPropagation()}
                          className={`p-1 rounded transition-colors cursor-pointer ${
                            isRunning
                              ? 'text-slate-300 hover:text-white hover:bg-slate-800'
                              : file.source === 'blob'
                              ? 'text-slate-500 hover:text-rose-600 hover:bg-rose-50'
                              : 'text-slate-400 hover:text-rose-600 hover:bg-rose-50 opacity-0 group-hover:opacity-100'
                          }`}
                          aria-label="حذف فایل"
                          title="حذف فایل"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </aside>

        {/* Center File Execution Stage */}
        <div className="lg:col-span-9 flex flex-col gap-4">
          <div
            className={`w-full min-h-[440px] md:aspect-video rounded-xl border bg-white shadow-sm overflow-hidden flex flex-col transition-colors ${
              isDragging ? 'border-teal-600 ring-2 ring-teal-500/20' : 'border-slate-200'
            }`}
          >
            {!activeFile ? (
              <div className="flex-1 flex flex-col items-center justify-center p-6 sm:p-10 text-center bg-gradient-to-b from-slate-50/70 to-white">
                <div className="w-14 h-14 rounded-2xl bg-teal-50 border border-teal-200 text-teal-700 flex items-center justify-center mb-4">
                  <FolderOpen className="w-7 h-7" />
                </div>

                <h3 className="text-base sm:text-lg font-extrabold text-slate-900">
                  محیط اجرای فایل‌های کتابخانه
                </h3>
                <p className="text-xs sm:text-sm text-slate-600 max-w-lg mt-2 leading-relaxed">
                  فایل‌های صوتی، ویدئویی، صفحات HTML، پاورپوینت‌های جلسه و اسناد آفیس را اضافه کنید
                  و برای اجرای هر فایل، روی نام آن در فهرست کنار <strong>دابل‌کلیک</strong> کنید.
                </p>

                {selectedFile && (
                  <div className="mt-5 p-3.5 rounded-xl border border-slate-200 bg-slate-50 flex flex-wrap items-center justify-center gap-3 max-w-xl">
                    <div className="flex items-center gap-2 min-w-0 text-right">
                      <span className="text-teal-700 shrink-0">
                        {getFileIcon(selectedFile, 'w-4 h-4')}
                      </span>
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-slate-900 truncate max-w-[240px] sm:max-w-[320px]">
                          {selectedFile.name}
                        </div>
                        <div className="text-[11px] text-slate-500 tabular-nums">
                          {getFileTypeLabel(selectedFile.category, selectedFile.extension)} ·{' '}
                          {formatFileSize(selectedFile.size)}
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => executeFile(selectedFile)}
                      className="min-h-[38px] px-3.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
                    >
                      <Play className="w-3.5 h-3.5" />
                      <span>اجرای فایل</span>
                    </button>
                  </div>
                )}

                <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
                  <button
                    type="button"
                    onClick={triggerAddFile}
                    className="min-h-[42px] px-4 rounded-lg bg-teal-700 hover:bg-teal-800 text-white text-xs sm:text-sm font-semibold flex items-center gap-2 cursor-pointer"
                  >
                    <Upload className="w-4 h-4" />
                    <span>افزودن فایل جدید</span>
                  </button>
                </div>
              </div>
            ) : (
              <>
                {/* Active Executed File Header Bar */}
                <div className="bg-slate-900 text-white px-4 py-2.5 flex items-center justify-between gap-3 shrink-0">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="text-teal-400 shrink-0">
                      {getFileIcon(activeFile, 'w-4 h-4')}
                    </span>
                    <div className="min-w-0">
                      <div className="text-xs sm:text-sm font-bold truncate">{activeFile.name}</div>
                      <div className="text-[11px] text-slate-300 tabular-nums flex items-center gap-1.5">
                        <span>{getFileTypeLabel(activeFile.category, activeFile.extension)}</span>
                        <span aria-hidden="true">·</span>
                        <span>{formatFileSize(activeFile.size)}</span>
                        {activeFile.source === 'blob' && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="text-teal-300">Vercel Blob</span>
                          </>
                        )}
                        {activeFile.source === 'drive' && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="text-teal-300">گوگل درایو</span>
                          </>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {!activeFile.blobUrl && blobConfigured && (
                      <button
                        type="button"
                        disabled={Boolean(uploadingBlobIds[activeFile.id])}
                        onClick={() => void handleUploadRecordToBlob(activeFile)}
                        className="min-h-[34px] px-3 rounded-lg bg-teal-700 hover:bg-teal-600 disabled:opacity-60 text-white text-xs font-medium flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                      >
                        <Upload className="w-3.5 h-3.5" />
                        <span className="hidden sm:inline">
                          {uploadingBlobIds[activeFile.id] ? 'در حال آپلود...' : 'ذخیره در Blob'}
                        </span>
                      </button>
                    )}
                    {driveToken && activeFile.source !== 'drive' && (
                      <button
                        type="button"
                        disabled={Boolean(uploadingIds[activeFile.id])}
                        onClick={() => void handleUploadRecordToDrive(activeFile)}
                        className="min-h-[34px] px-3 rounded-lg bg-teal-700 hover:bg-teal-600 disabled:opacity-60 text-white text-xs font-medium flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                      >
                        <CloudUpload className="w-3.5 h-3.5" />
                        <span className="hidden sm:inline">
                          {uploadingIds[activeFile.id] ? 'در حال آپلود...' : 'ذخیره در درایو'}
                        </span>
                      </button>
                    )}
                    {activeFile.blobUrl ? (
                      <a
                        href={activeFile.blobDownloadUrl || activeFile.blobUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        download={activeFile.name}
                        className="min-h-[34px] px-3 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-100 text-xs font-medium flex items-center gap-1.5 whitespace-nowrap"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span className="hidden sm:inline">دانلود مستقیم</span>
                      </a>
                    ) : (
                      <button
                        type="button"
                        onClick={() => void handleDownloadFile(activeFile)}
                        className="min-h-[34px] px-3 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-100 text-xs font-medium flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span className="hidden sm:inline">دانلود</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setActiveFileId(null)}
                      className="min-h-[34px] px-2.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium flex items-center gap-1 cursor-pointer whitespace-nowrap"
                      aria-label="بستن نمایش فایل"
                    >
                      <X className="w-3.5 h-3.5" />
                      <span className="hidden sm:inline">بستن</span>
                    </button>
                  </div>
                </div>

                {/* Execution Canvas Body */}
                <div className="flex-1 min-h-0 overflow-auto bg-slate-50 flex flex-col">
                  {isExecuting ? (
                    <div className="flex-1 flex items-center justify-center p-8 text-xs sm:text-sm text-slate-600">
                      در حال بارگیری و اجرای فایل...
                    </div>
                  ) : executionError ? (
                    <div className="flex-1 flex flex-col items-center justify-center p-6 text-center gap-3">
                      <div className="text-sm font-semibold text-rose-700">{executionError}</div>
                      <button
                        type="button"
                        onClick={() => void handleDownloadFile(activeFile)}
                        className="min-h-[40px] px-4 rounded-lg bg-teal-700 hover:bg-teal-800 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                      >
                        <Download className="w-4 h-4" />
                        <span>دانلود فایل</span>
                      </button>
                    </div>
                  ) : parsedContent?.kind === 'session-pptx' ? (
                    (() => {
                      const sessionSlides =
                        parsedContent.edition === 'class' ? CLASS_SLIDES : FULL_SLIDES;
                      const editionLabel =
                        parsedContent.edition === 'class'
                          ? 'نسخه ارائه کلاسی (۲۵ اسلاید)'
                          : 'نسخه جامع مقاله (۳۴ اسلاید)';
                      const safeIdx = Math.min(pptxSlideIdx, sessionSlides.length - 1);
                      const slide = sessionSlides[safeIdx];
                      return (
                        <div className="flex-1 flex flex-col min-h-0 bg-slate-100">
                          <div className="px-4 py-2 bg-white border-b border-slate-200 flex items-center justify-between gap-2 shrink-0">
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => setPptxSlideIdx((i) => Math.max(0, i - 1))}
                                disabled={safeIdx === 0}
                                className="min-h-[34px] px-3 rounded-lg border border-slate-200 hover:bg-slate-50 disabled:opacity-40 text-xs font-semibold flex items-center gap-1 cursor-pointer"
                              >
                                <ChevronRight className="w-3.5 h-3.5" />
                                <span>قبلی</span>
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  setPptxSlideIdx((i) =>
                                    Math.min(sessionSlides.length - 1, i + 1)
                                  )
                                }
                                disabled={safeIdx === sessionSlides.length - 1}
                                className="min-h-[34px] px-3 rounded-lg bg-teal-700 hover:bg-teal-800 disabled:opacity-40 text-white text-xs font-semibold flex items-center gap-1 cursor-pointer"
                              >
                                <span>بعدی</span>
                                <ChevronLeft className="w-3.5 h-3.5" />
                              </button>
                            </div>
                            <span className="text-xs font-semibold text-slate-700 tabular-nums">
                              اسلاید {slide.number} از {sessionSlides.length}
                            </span>
                          </div>
                          <div className="flex-1 min-h-0 overflow-y-auto p-3 sm:p-4">
                            <div className="max-w-4xl mx-auto md:aspect-video rounded-xl border border-slate-200 bg-white shadow-sm overflow-hidden">
                              <SlideCanvas
                                slide={slide}
                                totalSlides={sessionSlides.length}
                                editionLabel={editionLabel}
                              />
                            </div>
                          </div>
                        </div>
                      );
                    })()
                  ) : displayCategory === 'video' && activeObjectUrl ? (
                    <div className="flex-1 bg-slate-950 flex items-center justify-center min-h-[320px]">
                      <video
                        key={activeFile.id}
                        src={activeObjectUrl}
                        controls
                        autoPlay
                        playsInline
                        className="w-full h-full max-h-full object-contain"
                      />
                    </div>
                  ) : displayCategory === 'audio' && activeObjectUrl ? (
                    <div className="flex-1 bg-gradient-to-br from-slate-900 via-slate-800 to-teal-950 text-white flex flex-col items-center justify-center p-6 sm:p-10 gap-5 min-h-[320px]">
                      <div className="w-16 h-16 rounded-2xl bg-teal-500/20 border border-teal-400/30 flex items-center justify-center text-teal-300">
                        <FileAudio className="w-8 h-8" />
                      </div>
                      <div className="text-center max-w-lg">
                        <div className="text-sm sm:text-base font-bold break-words">
                          {activeFile.name}
                        </div>
                        <div className="text-xs text-slate-300 mt-1 tabular-nums">
                          {getFileTypeLabel(activeFile.category, activeFile.extension)} ·{' '}
                          {formatFileSize(activeFile.size)}
                        </div>
                      </div>
                      <audio
                        key={activeFile.id}
                        src={activeObjectUrl}
                        controls
                        autoPlay
                        className="w-full max-w-xl"
                      />
                    </div>
                  ) : displayExt === 'pdf' && activeObjectUrl ? (
                    <iframe
                      key={activeFile.id}
                      src={activeObjectUrl}
                      title={activeFile.name}
                      className="w-full flex-1 min-h-[460px] border-0 bg-slate-100"
                    />
                  ) : displayCategory === 'image' && activeObjectUrl ? (
                    <div className="flex-1 bg-slate-100 flex items-center justify-center p-4 min-h-[320px]">
                      <img
                        src={activeObjectUrl}
                        alt={activeFile.name}
                        className="max-w-full max-h-full object-contain rounded-lg shadow-sm"
                      />
                    </div>
                  ) : parsedContent?.kind === 'html' ? (
                    <div className="flex-1 flex flex-col min-h-0 bg-white">
                      <div className="px-4 py-2 border-b border-slate-200 bg-slate-50 flex items-center justify-between gap-2 shrink-0">
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setHtmlMode('preview')}
                            className={`px-3 py-1.5 rounded-md text-xs font-semibold flex items-center gap-1.5 cursor-pointer ${
                              htmlMode === 'preview'
                                ? 'bg-slate-900 text-white'
                                : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-100'
                            }`}
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span>اجرای زنده صفحه (HTML)</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setHtmlMode('source')}
                            className={`px-3 py-1.5 rounded-md text-xs font-semibold flex items-center gap-1.5 cursor-pointer ${
                              htmlMode === 'source'
                                ? 'bg-slate-900 text-white'
                                : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-100'
                            }`}
                          >
                            <Code2 className="w-3.5 h-3.5" />
                            <span>کد منبع</span>
                          </button>
                        </div>
                        <span className="text-[11px] text-slate-500">محیط اجرای ایزوله</span>
                      </div>

                      {htmlMode === 'preview' ? (
                        <iframe
                          key={activeFile.id}
                          title={activeFile.name}
                          srcDoc={parsedContent.html}
                          sandbox="allow-scripts"
                          className="w-full flex-1 min-h-[440px] border-0 bg-white"
                        />
                      ) : (
                        <div className="p-4 overflow-auto flex-1 bg-slate-50">
                          <pre
                            dir="ltr"
                            className="max-w-4xl mx-auto bg-white border border-slate-200 rounded-xl p-4 text-xs text-slate-800 leading-6 whitespace-pre-wrap break-words font-mono"
                          >
                            {parsedContent.html}
                          </pre>
                        </div>
                      )}
                    </div>
                  ) : parsedContent?.kind === 'docx' ? (
                    <div className="p-4 sm:p-6 overflow-y-auto flex-1">
                      <article
                        dir="auto"
                        className="max-w-3xl mx-auto bg-white border border-slate-200 rounded-xl p-5 sm:p-8 shadow-sm space-y-3 text-slate-800 text-sm sm:text-[15px] leading-8"
                      >
                        {parsedContent.paragraphs.length === 0 ? (
                          <p className="text-slate-500 text-center">
                            متنی در این سند Word یافت نشد.
                          </p>
                        ) : (
                          parsedContent.paragraphs.map((p, i) => <p key={i}>{p}</p>)
                        )}
                      </article>
                    </div>
                  ) : parsedContent?.kind === 'spreadsheet' ? (
                    <div className="flex-1 flex flex-col min-h-0 bg-white">
                      {parsedContent.sheets.length > 1 && (
                        <div className="px-4 py-2 border-b border-slate-200 bg-slate-50 flex items-center gap-1.5 overflow-x-auto shrink-0">
                          {parsedContent.sheets.map((sh, idx) => (
                            <button
                              key={sh.name}
                              type="button"
                              onClick={() => setActiveSheetIdx(idx)}
                              className={`px-3 py-1.5 rounded-md text-xs font-semibold cursor-pointer whitespace-nowrap ${
                                activeSheetIdx === idx
                                  ? 'bg-slate-900 text-white'
                                  : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-100'
                              }`}
                            >
                              {sh.name}
                            </button>
                          ))}
                        </div>
                      )}
                      <div className="flex-1 overflow-auto p-3 sm:p-4">
                        {(() => {
                          const sheet = parsedContent.sheets[activeSheetIdx];
                          if (!sheet || sheet.rows.length === 0) {
                            return (
                              <div className="p-8 text-center text-xs text-slate-500">
                                این کاربرگ خالی است.
                              </div>
                            );
                          }
                          return (
                            <table
                              dir="auto"
                              className="w-full border-collapse text-xs text-slate-800 tabular-nums"
                            >
                              <tbody>
                                {sheet.rows.map((row, rIdx) => (
                                  <tr
                                    key={rIdx}
                                    className={
                                      rIdx === 0 ? 'bg-slate-100 font-bold' : 'even:bg-slate-50/50'
                                    }
                                  >
                                    <td className="border border-slate-200 px-2.5 py-1.5 text-slate-400 text-[11px] w-10 text-center">
                                      {rIdx + 1}
                                    </td>
                                    {row.map((cell, cIdx) => (
                                      <td
                                        key={cIdx}
                                        className="border border-slate-200 px-3 py-1.5 max-w-[260px] break-words"
                                      >
                                        {cell}
                                      </td>
                                    ))}
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          );
                        })()}
                      </div>
                    </div>
                  ) : parsedContent?.kind === 'pptx' ? (
                    parsedContent.slides.length === 0 ? (
                      <div className="flex-1 flex flex-col items-center justify-center p-8 text-center gap-3">
                        <p className="text-xs sm:text-sm text-slate-600">
                          اسلایدی در این فایل پاورپوینت یافت نشد.
                        </p>
                        <button
                          type="button"
                          onClick={() => void handleDownloadFile(activeFile)}
                          className="min-h-[38px] px-4 rounded-lg bg-teal-700 text-white text-xs font-semibold cursor-pointer"
                        >
                          دانلود فایل
                        </button>
                      </div>
                    ) : (
                      <div className="flex-1 flex flex-col min-h-0 bg-slate-100">
                        <div className="px-4 py-2 bg-white border-b border-slate-200 flex flex-wrap items-center justify-between gap-2 shrink-0">
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => setPptxSlideIdx((i) => Math.max(0, i - 1))}
                              disabled={pptxViewAll || pptxSlideIdx === 0}
                              className="min-h-[34px] px-3 rounded-lg border border-slate-200 hover:bg-slate-50 disabled:opacity-40 text-xs font-semibold flex items-center gap-1 cursor-pointer"
                            >
                              <ChevronRight className="w-3.5 h-3.5" />
                              <span>قبلی</span>
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                setPptxSlideIdx((i) =>
                                  Math.min(parsedContent.slides.length - 1, i + 1)
                                )
                              }
                              disabled={
                                pptxViewAll || pptxSlideIdx >= parsedContent.slides.length - 1
                              }
                              className="min-h-[34px] px-3 rounded-lg bg-teal-700 hover:bg-teal-800 disabled:opacity-40 text-white text-xs font-semibold flex items-center gap-1 cursor-pointer"
                            >
                              <span>بعدی</span>
                              <ChevronLeft className="w-3.5 h-3.5" />
                            </button>
                          </div>

                          <div className="flex items-center gap-2">
                            <span className="text-xs font-semibold text-slate-700 tabular-nums">
                              {pptxViewAll
                                ? `${parsedContent.slides.length} اسلاید`
                                : `اسلاید ${pptxSlideIdx + 1} از ${parsedContent.slides.length}`}
                            </span>
                            <button
                              type="button"
                              onClick={() => setPptxViewAll((v) => !v)}
                              className="px-3 py-1.5 rounded-md border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-medium text-slate-700 cursor-pointer"
                            >
                              {pptxViewAll ? 'نمای تک‌اسلاید' : 'نمایش همه اسلایدها'}
                            </button>
                          </div>
                        </div>

                        <div className="flex-1 overflow-y-auto p-4 space-y-4">
                          {(pptxViewAll
                            ? parsedContent.slides
                            : [
                                parsedContent.slides[
                                  Math.min(pptxSlideIdx, parsedContent.slides.length - 1)
                                ],
                              ]
                          ).map((sl) => (
                            <div
                              key={sl.number}
                              className="max-w-3xl mx-auto bg-white border border-slate-200 rounded-xl p-5 sm:p-6 shadow-sm space-y-4"
                            >
                              <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                                <span className="text-xs font-bold text-teal-700 tabular-nums">
                                  اسلاید {sl.number}
                                </span>
                              </div>

                              {sl.paragraphs.length > 0 && (
                                <div
                                  dir="auto"
                                  className="space-y-2 text-sm text-slate-800 leading-7"
                                >
                                  {sl.paragraphs.map((line, i) => (
                                    <p
                                      key={i}
                                      className={
                                        i === 0 ? 'text-base font-extrabold text-slate-900' : ''
                                      }
                                    >
                                      {line}
                                    </p>
                                  ))}
                                </div>
                              )}

                              {sl.imageUrls.length > 0 && (
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                  {sl.imageUrls.map((url, idx) => (
                                    <img
                                      key={idx}
                                      src={url}
                                      alt={`تصویر اسلاید ${sl.number}`}
                                      className="max-h-60 w-auto mx-auto rounded-lg border border-slate-200 object-contain"
                                    />
                                  ))}
                                </div>
                              )}

                              {sl.tables.length > 0 &&
                                sl.tables.map((tbl, tIdx) => (
                                  <div key={tIdx} className="overflow-x-auto">
                                    <table
                                      dir="auto"
                                      className="w-full border-collapse text-xs text-slate-800"
                                    >
                                      <tbody>
                                        {tbl.map((row, rIdx) => (
                                          <tr
                                            key={rIdx}
                                            className={rIdx === 0 ? 'bg-slate-100 font-bold' : ''}
                                          >
                                            {row.map((cell, cIdx) => (
                                              <td
                                                key={cIdx}
                                                className="border border-slate-200 px-2.5 py-1.5"
                                              >
                                                {cell}
                                              </td>
                                            ))}
                                          </tr>
                                        ))}
                                      </tbody>
                                    </table>
                                  </div>
                                ))}

                              {sl.paragraphs.length === 0 &&
                                sl.imageUrls.length === 0 &&
                                sl.tables.length === 0 && (
                                  <p className="text-xs text-slate-400">
                                    اسلاید خالی یا بدون متن و تصویر قابل استخراج
                                  </p>
                                )}

                              {sl.notes && (
                                <div className="pt-3 border-t border-slate-100 text-xs text-slate-600 leading-relaxed">
                                  <span className="font-bold text-slate-700">یادداشت اسلاید: </span>
                                  {sl.notes}
                                </div>
                              )}
                            </div>
                          ))}
                        </div>
                      </div>
                    )
                  ) : parsedContent?.kind === 'text' ? (
                    <div className="p-4 sm:p-6 overflow-y-auto flex-1">
                      <pre
                        dir="auto"
                        className="max-w-4xl mx-auto bg-white border border-slate-200 rounded-xl p-5 shadow-sm text-xs sm:text-sm text-slate-800 leading-7 whitespace-pre-wrap break-words font-sans"
                      >
                        {parsedContent.text}
                      </pre>
                    </div>
                  ) : (
                    <div className="flex-1 flex flex-col items-center justify-center p-6 text-center gap-3">
                      <p className="text-xs sm:text-sm text-slate-600 max-w-md leading-relaxed">
                        {parsedContent?.kind === 'unsupported'
                          ? parsedContent.reason
                          : 'این فایل آماده دانلود است.'}
                      </p>
                      <button
                        type="button"
                        onClick={() => void handleDownloadFile(activeFile)}
                        className="min-h-[40px] px-4 rounded-lg bg-teal-700 hover:bg-teal-800 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                      >
                        <Download className="w-4 h-4" />
                        <span>دانلود فایل</span>
                      </button>
                    </div>
                  )}
                </div>
              </>
            )}
          </div>

          {/* Bottom Library Details & Upload Panel */}
          <section className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <FolderOpen className="w-4 h-4 text-teal-700 shrink-0" />
                <h3 className="text-xs sm:text-sm font-bold text-slate-900">
                  کتابخانه فایل‌های صوتی، ویدئویی، وب (HTML) و آفیس
                </h3>
              </div>

              <div className="flex items-center gap-2">
                {selectedFile && !activeFile && (
                  <button
                    type="button"
                    onClick={() => executeFile(selectedFile)}
                    className="px-3 min-h-[38px] rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <Play className="w-3.5 h-3.5" />
                    <span>اجرای فایل انتخاب‌شده</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={triggerAddFile}
                  className="px-3.5 min-h-[38px] rounded-lg bg-teal-700 hover:bg-teal-800 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>افزودن فایل جدید</span>
                </button>
              </div>
            </div>

            {uploadNotice && (
              <div className="mt-3 rounded-lg border border-teal-200 bg-teal-50 px-3.5 py-2 text-xs text-teal-900">
                {uploadNotice}
              </div>
            )}

            <div className="mt-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-xs text-slate-600 leading-relaxed">
              <div>
                فرمت‌های قابل اجرا: صوتی (MP3, WAV, OGG, M4A) · ویدئویی (MP4, WebM, MOV) · وب
                (HTML) · آفیس و متنی (PowerPoint PPTX, Word DOCX, Excel XLSX/CSV, PDF, TXT, MD,
                JSON)
              </div>
              <div className="text-[11px] text-slate-500 whitespace-nowrap shrink-0">
                {blobConfigured
                  ? 'آپلود مستقیم به Vercel Blob و همگام‌سازی library.json در تمام دستگاه‌ها'
                  : driveToken
                  ? `ذخیره‌سازی هم‌زمان در پوشه ${DRIVE_FOLDER_NAME} گوگل درایو`
                  : 'فایل‌ها در حافظه مرورگر، Vercel Blob و گوگل درایو قابل نگهداری هستند'}
              </div>
            </div>
          </section>
        </div>
      </div>

      {/* Confirmation Dialog for Deleting a File from Vercel Blob */}
      {pendingDeleteBlobFile && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="blob-delete-title"
        >
          <div className="bg-white border border-slate-200 rounded-xl shadow-xl max-w-md w-full p-5 space-y-4">
            <h3 id="blob-delete-title" className="text-sm sm:text-base font-bold text-slate-900">
              حذف فایل از Vercel Blob
            </h3>
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
              آیا مطمئن هستید که می‌خواهید فایل{' '}
              <strong className="text-slate-900 break-all">«{pendingDeleteBlobFile.name}»</strong>{' '}
              را از فضای ابری Vercel Blob و فهرست{' '}
              <span className="font-scientific font-semibold text-teal-800">library.json</span>{' '}
              حذف کنید؟ این عملیات قابل بازگشت نیست.
            </p>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                disabled={isDeletingBlobFile}
                onClick={() => setPendingDeleteBlobFile(null)}
                className="min-h-[40px] px-4 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer"
              >
                انصراف
              </button>
              <button
                type="button"
                disabled={isDeletingBlobFile}
                onClick={() => void confirmDeleteBlobFile()}
                className="min-h-[40px] px-4 rounded-lg bg-rose-700 hover:bg-rose-800 disabled:opacity-60 text-white text-xs font-semibold cursor-pointer"
              >
                {isDeletingBlobFile ? 'در حال حذف...' : 'تأیید و حذف از Blob'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Mandatory User Confirmation Dialog for Deleting a Google Drive File */}
      {pendingDeleteDriveFile && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="drive-delete-title"
        >
          <div className="bg-white border border-slate-200 rounded-xl shadow-xl max-w-md w-full p-5 space-y-4">
            <h3 id="drive-delete-title" className="text-sm sm:text-base font-bold text-slate-900">
              حذف فایل از گوگل درایو
            </h3>
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
              آیا مطمئن هستید که می‌خواهید فایل{' '}
              <strong className="text-slate-900 break-all">«{pendingDeleteDriveFile.name}»</strong>{' '}
              را از پوشه{' '}
              <span className="font-scientific font-semibold text-teal-800">
                {DRIVE_FOLDER_NAME}
              </span>{' '}
              در گوگل درایو حذف کنید؟ این عملیات قابل بازگشت نیست.
            </p>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                disabled={isDeletingDriveFile}
                onClick={() => setPendingDeleteDriveFile(null)}
                className="min-h-[40px] px-4 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer"
              >
                انصراف
              </button>
              <button
                type="button"
                disabled={isDeletingDriveFile}
                onClick={() => void confirmDeleteDriveFile()}
                className="min-h-[40px] px-4 rounded-lg bg-rose-700 hover:bg-rose-800 disabled:opacity-60 text-white text-xs font-semibold cursor-pointer"
              >
                {isDeletingDriveFile ? 'در حال حذف...' : 'تأیید و حذف از درایو'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
