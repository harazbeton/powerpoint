import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import mammoth from 'mammoth';
import * as XLSX from 'xlsx';
import JSZip from 'jszip';
import {
  Download,
  FileAudio,
  FileSpreadsheet,
  FileText,
  FileVideo,
  FolderOpen,
  Image as ImageIcon,
  Play,
  Plus,
  Presentation,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  deleteLibraryFile,
  formatFileSize,
  getAllLibraryFiles,
  getFileTypeLabel,
  LibraryFileRecord,
  saveLibraryFile,
} from '../utils/libraryStorage';

type ParsedContent =
  | { kind: 'docx'; paragraphs: string[] }
  | { kind: 'spreadsheet'; sheets: { name: string; rows: string[][] }[] }
  | { kind: 'pptx'; slides: { number: number; paragraphs: string[] }[] }
  | { kind: 'text'; text: string }
  | { kind: 'unsupported'; reason: string };

function getFileIcon(file: LibraryFileRecord, className = 'w-4 h-4') {
  if (file.category === 'audio') return <FileAudio className={className} />;
  if (file.category === 'video') return <FileVideo className={className} />;
  if (file.category === 'image') return <ImageIcon className={className} />;
  if (file.extension === 'xls' || file.extension === 'xlsx' || file.extension === 'csv') {
    return <FileSpreadsheet className={className} />;
  }
  if (file.extension === 'ppt' || file.extension === 'pptx') {
    return <Presentation className={className} />;
  }
  return <FileText className={className} />;
}

async function getBlobForFile(file: LibraryFileRecord): Promise<Blob> {
  if (file.blob) return file.blob;
  if (file.builtInUrl) {
    const res = await fetch(file.builtInUrl);
    if (!res.ok) throw new Error('دریافت فایل داخلی با خطا مواجه شد.');
    return await res.blob();
  }
  throw new Error('محتوای فایل در دسترس نیست.');
}

async function parsePptxSlides(arrayBuffer: ArrayBuffer): Promise<{ number: number; paragraphs: string[] }[]> {
  const zip = await JSZip.loadAsync(arrayBuffer);
  const slidePaths = Object.keys(zip.files)
    .filter((name) => /^ppt\/slides\/slide\d+\.xml$/i.test(name))
    .sort((a, b) => {
      const numA = parseInt(a.match(/slide(\d+)\.xml/i)?.[1] || '0', 10);
      const numB = parseInt(b.match(/slide(\d+)\.xml/i)?.[1] || '0', 10);
      return numA - numB;
    });

  const parser = new DOMParser();
  const slides: { number: number; paragraphs: string[] }[] = [];

  for (const path of slidePaths) {
    const slideNum = parseInt(path.match(/slide(\d+)\.xml/i)?.[1] || '0', 10);
    const xmlStr = await zip.files[path].async('string');
    const doc = parser.parseFromString(xmlStr, 'application/xml');
    const paragraphNodes = Array.from(doc.getElementsByTagName('a:p'));
    const paragraphs: string[] = [];

    for (const pNode of paragraphNodes) {
      const textNodes = Array.from(pNode.getElementsByTagName('a:t'));
      const line = textNodes.map((n) => n.textContent || '').join('').trim();
      if (line) paragraphs.push(line);
    }

    slides.push({ number: slideNum, paragraphs });
  }

  return slides;
}

export const FileLibraryView: React.FC = () => {
  const [files, setFiles] = useState<LibraryFileRecord[]>([]);
  const [isLoadingFiles, setIsLoadingFiles] = useState<boolean>(true);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [activeFileId, setActiveFileId] = useState<string | null>(null);
  const [activeObjectUrl, setActiveObjectUrl] = useState<string | null>(null);
  const [parsedContent, setParsedContent] = useState<ParsedContent | null>(null);
  const [activeSheetIdx, setActiveSheetIdx] = useState<number>(0);
  const [isExecuting, setIsExecuting] = useState<boolean>(false);
  const [executionError, setExecutionError] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const [uploadNotice, setUploadNotice] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const mobileStripRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let mounted = true;
    getAllLibraryFiles()
      .then((loaded) => {
        if (!mounted) return;
        setFiles(loaded);
        if (loaded.length > 0) {
          setSelectedId(loaded[0].id);
        }
      })
      .finally(() => {
        if (mounted) setIsLoadingFiles(false);
      });
    return () => {
      mounted = false;
    };
  }, []);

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
    setExecutionError(null);
  }, []);

  // Prepare object URL and parse Office/text documents whenever activeFile changes
  useEffect(() => {
    if (!activeFile) {
      setActiveObjectUrl(null);
      setParsedContent(null);
      setIsExecuting(false);
      setExecutionError(null);
      return;
    }

    let cancelled = false;
    let createdBlobUrl: string | null = null;

    const prepare = async () => {
      setIsExecuting(true);
      setExecutionError(null);
      setParsedContent(null);

      try {
        if (activeFile.builtInUrl) {
          if (!cancelled) setActiveObjectUrl(activeFile.builtInUrl);
        } else if (activeFile.blob) {
          createdBlobUrl = URL.createObjectURL(activeFile.blob);
          if (!cancelled) setActiveObjectUrl(createdBlobUrl);
        }

        const ext = activeFile.extension;
        const cat = activeFile.category;

        // Direct browser media/PDF/image rendering needs no secondary parsing
        if (cat === 'video' || cat === 'audio' || cat === 'image' || ext === 'pdf') {
          if (!cancelled) setIsExecuting(false);
          return;
        }

        const blob = await getBlobForFile(activeFile);

        if (ext === 'docx') {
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
        } else if (ext === 'pptx') {
          const buffer = await blob.arrayBuffer();
          const slides = await parsePptxSlides(buffer);
          if (!cancelled) {
            setParsedContent({ kind: 'pptx', slides });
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
              // Keep raw text if invalid JSON
            }
          }
          if (!cancelled) {
            setParsedContent({ kind: 'text', text });
          }
        } else if (ext === 'doc' || ext === 'ppt') {
          if (!cancelled) {
            setParsedContent({
              kind: 'unsupported',
              reason: `پیش‌نمایش مستقیم فرمت قدیمی .${ext} در مرورگر پشتیبانی نمی‌شود. می‌توانید فایل را با فرمت جدیدتر (.${ext}x یا PDF) بارگذاری کنید یا همین نسخه را دانلود نمایید.`,
            });
          }
        } else {
          if (!cancelled) {
            setParsedContent({
              kind: 'unsupported',
              reason: 'این نوع فایل قابلیت اجرای مستقیم در مرورگر ندارد. از دکمه «دانلود» برای دریافت فایل استفاده کنید.',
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
    };
  }, [activeFile]);

  const handleUploadFiles = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    const incoming = Array.from(fileList);
    const savedRecords: LibraryFileRecord[] = [];

    for (const file of incoming) {
      const rec = await saveLibraryFile(file);
      savedRecords.push(rec);
    }

    setFiles((prev) => [...savedRecords, ...prev]);
    if (savedRecords.length > 0) {
      setSelectedId(savedRecords[0].id);
      setUploadNotice(
        savedRecords.length === 1
          ? `فایل «${savedRecords[0].name}» به کتابخانه اضافه شد. برای اجرا روی نام آن دابل‌کلیک کنید.`
          : `${savedRecords.length} فایل جدید به کتابخانه اضافه شد.`
      );
      setTimeout(() => setUploadNotice(null), 4000);
    }
  };

  const handleDeleteFile = async (file: LibraryFileRecord, e: React.MouseEvent) => {
    e.stopPropagation();
    if (file.isBuiltIn) return;
    await deleteLibraryFile(file.id);
    setFiles((prev) => prev.filter((item) => item.id !== file.id));
    if (activeFileId === file.id) {
      setActiveFileId(null);
    }
    if (selectedId === file.id) {
      setSelectedId(null);
    }
  };

  const handleDownloadFile = async (file: LibraryFileRecord) => {
    const a = document.createElement('a');
    if (file.builtInUrl) {
      a.href = file.builtInUrl;
      a.download = file.name;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      return;
    }
    if (file.blob) {
      const url = URL.createObjectURL(file.blob);
      a.href = url;
      a.download = file.name;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(url), 1000);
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

  return (
    <div
      className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5 items-start"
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
      {/* Hidden Multi-Format File Picker */}
      <input
        ref={fileInputRef}
        type="file"
        multiple
        accept="audio/*,video/*,.pdf,.txt,.md,.csv,.json,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.odt,.ods,.odp,.xml,.log,image/*"
        className="hidden"
        onChange={(e) => {
          void handleUploadFiles(e.target.files);
          e.target.value = '';
        }}
      />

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
              </div>
            );
          })}
        </div>
      </div>

      {/* Desktop Vertical File List Sidebar (lg+) — mirrors Slide Rail in Presenter View */}
      <aside
        className={`hidden lg:flex lg:col-span-3 bg-white border rounded-xl overflow-hidden flex-col max-h-[calc(100vh-175px)] transition-colors ${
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
                      className={`text-[10.5px] mt-0.5 flex items-center gap-1.5 tabular-nums truncate ${
                        isRunning ? 'text-slate-300' : 'text-slate-500'
                      }`}
                    >
                      <span>{getFileTypeLabel(file.category, file.extension)}</span>
                      <span aria-hidden="true">·</span>
                      <span>{formatFileSize(file.size)}</span>
                    </div>
                  </div>

                  {!file.isBuiltIn && (
                    <button
                      type="button"
                      onClick={(e) => void handleDeleteFile(file, e)}
                      onDoubleClick={(e) => e.stopPropagation()}
                      className={`p-1 rounded transition-opacity shrink-0 cursor-pointer ${
                        isRunning
                          ? 'text-slate-300 hover:text-white hover:bg-slate-800'
                          : 'text-slate-400 hover:text-rose-600 hover:bg-rose-50 opacity-0 group-hover:opacity-100'
                      }`}
                      aria-label="حذف فایل"
                      title="حذف فایل"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              );
            })
          )}
        </div>
      </aside>

      {/* Center File Execution Stage — mirrors SlideCanvas stage in Presenter View */}
      <div className="lg:col-span-9 flex flex-col gap-4">
        <div
          className={`w-full min-h-[420px] md:aspect-video rounded-xl border bg-white shadow-sm overflow-hidden flex flex-col transition-colors ${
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
                فایل‌های صوتی، ویدئویی و اسناد متنی یا آفیس را اضافه کنید و برای اجرای هر فایل،
                روی نام آن در فهرست کنار <strong>دابل‌کلیک</strong> کنید.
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
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => void handleDownloadFile(activeFile)}
                    className="min-h-[34px] px-3 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-100 text-xs font-medium flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">دانلود</span>
                  </button>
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
                    در حال آماده‌سازی و اجرای فایل...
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
                ) : activeFile.category === 'video' && activeObjectUrl ? (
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
                ) : activeFile.category === 'audio' && activeObjectUrl ? (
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
                ) : activeFile.extension === 'pdf' && activeObjectUrl ? (
                  <iframe
                    key={activeFile.id}
                    src={activeObjectUrl}
                    title={activeFile.name}
                    className="w-full flex-1 min-h-[460px] border-0 bg-slate-100"
                  />
                ) : activeFile.category === 'image' && activeObjectUrl ? (
                  <div className="flex-1 bg-slate-100 flex items-center justify-center p-4 min-h-[320px]">
                    <img
                      src={activeObjectUrl}
                      alt={activeFile.name}
                      className="max-w-full max-h-full object-contain rounded-lg shadow-sm"
                    />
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
                                  className={rIdx === 0 ? 'bg-slate-100 font-bold' : 'even:bg-slate-50/50'}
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
                  <div className="p-4 sm:p-6 overflow-y-auto flex-1 space-y-4">
                    {parsedContent.slides.length === 0 ? (
                      <div className="p-8 text-center text-xs text-slate-500">
                        اسلایدی در این فایل پاورپوینت یافت نشد.
                      </div>
                    ) : (
                      parsedContent.slides.map((sl) => (
                        <div
                          key={sl.number}
                          className="max-w-3xl mx-auto bg-white border border-slate-200 rounded-xl p-5 shadow-sm"
                        >
                          <div className="text-[11px] font-bold text-teal-700 pb-2 mb-2 border-b border-slate-100 tabular-nums">
                            اسلاید {sl.number}
                          </div>
                          {sl.paragraphs.length === 0 ? (
                            <p className="text-xs text-slate-400">بدون محتوای متنی</p>
                          ) : (
                            <div dir="auto" className="space-y-1.5 text-sm text-slate-800 leading-7">
                              {sl.paragraphs.map((line, i) => (
                                <p key={i} className={i === 0 ? 'font-bold text-slate-900' : ''}>
                                  {line}
                                </p>
                              ))}
                            </div>
                          )}
                        </div>
                      ))
                    )}
                  </div>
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

        {/* Bottom Library Details & Upload Panel — mirrors Speaker Notes card in Presenter View */}
        <section className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100">
            <div className="flex items-center gap-2">
              <FolderOpen className="w-4 h-4 text-teal-700 shrink-0" />
              <h3 className="text-xs sm:text-sm font-bold text-slate-900">
                کتابخانه فایل‌های صوتی، ویدئویی و متنی (آفیس)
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
              فرمت‌های قابل اجرا: صوتی (MP3, WAV, OGG, M4A) · ویدئویی (MP4, WebM, MOV) · آفیس و متنی
              (Word DOCX, Excel XLSX/CSV, PowerPoint PPTX, PDF, TXT, MD, JSON)
            </div>
            <div className="text-[11px] text-slate-500 whitespace-nowrap shrink-0">
              فایل‌های افزوده‌شده در حافظه مرورگر ذخیره می‌شوند
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};
