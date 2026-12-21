import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { PDFDocument } from 'pdf-lib';
import {
  Check,
  Code2,
  Copy,
  Download,
  Edit3,
  Eye,
  FileText,
  FolderOpen,
  Layers,
  Loader2,
  RefreshCw,
  Save,
  Send,
  Trash2,
  Upload,
  Wand2,
} from 'lucide-react';
import {
  buildSuggestedFileName,
  buildTeacherPrompt,
  EDU_CONTENT_TYPES,
  EDU_DIFFICULTY_OPTIONS,
  EDU_GRADE_OPTIONS,
  EduContentTypeId,
  EduDifficultyId,
  extractHtmlFromResponse,
  getContentTypeMeta,
  getDifficultyMeta,
  getGradeMeta,
  QUICK_TEACHER_SUGGESTIONS,
  toPersianDigits,
} from '../utils/eduStudioPrompts';
import {
  formatFileSize,
  getAllLibraryFiles,
  LibraryFileRecord,
  saveLibraryBlob,
} from '../utils/libraryStorage';
import { fetchBlobLibrary, uploadFileToVercelBlob } from '../utils/vercelBlobLibrary';
import { DRIVE_FOLDER_NAME, getDriveAccessToken, uploadBlobToDriveFolder } from '../utils/googleDrive';

type StudioMode = 'ai-direct' | 'prompt-builder';
type PreviewTab = 'preview' | 'source' | 'edit';

interface ContentStudioViewProps {
  onOpenLibrary?: () => void;
}

interface SourcePdfState {
  name: string;
  size: number;
  bytes: Uint8Array;
  totalPages: number;
  sourceLabel: string;
}

const MAX_SLICED_PDF_BYTES = 3.8 * 1024 * 1024; // Keeps base64 JSON safely under Vercel's 4.5 MB limit

function uint8ArrayToBase64(bytes: Uint8Array): string {
  const chunkSize = 0x8000;
  let binary = '';
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const slice = bytes.subarray(i, i + chunkSize);
    binary += String.fromCharCode(...slice);
  }
  return btoa(binary);
}

export const ContentStudioView: React.FC<ContentStudioViewProps> = ({ onOpenLibrary }) => {
  const [studioMode, setStudioMode] = useState<StudioMode>('ai-direct');

  // Form Configuration
  const [contentType, setContentType] = useState<EduContentTypeId>('interactive-html');
  const [gradeId, setGradeId] = useState<string>('grade-3');
  const [subject, setSubject] = useState<string>('ریاضی');
  const [lessonTitle, setLessonTitle] = useState<string>('');
  const [difficulty, setDifficulty] = useState<EduDifficultyId>('standard');
  const [questionCount, setQuestionCount] = useState<number>(8);
  const [includeAnswerKey, setIncludeAnswerKey] = useState<boolean>(true);
  const [teacherPrompt, setTeacherPrompt] = useState<string>('');

  // PDF Source State
  const [sourcePdf, setSourcePdf] = useState<SourcePdfState | null>(null);
  const [pageStart, setPageStart] = useState<number>(1);
  const [pageEnd, setPageEnd] = useState<number>(1);
  const [isLoadingPdf, setIsLoadingPdf] = useState<boolean>(false);
  const [pdfError, setPdfError] = useState<string | null>(null);
  const [libraryPdfs, setLibraryPdfs] = useState<LibraryFileRecord[]>([]);

  // Generation & Output State
  const [generatedContent, setGeneratedContent] = useState<string>('');
  const [generatedFormat, setGeneratedFormat] = useState<'html' | 'text'>('html');
  const [customFileName, setCustomFileName] = useState<string>('');
  const [isFileNameEdited, setIsFileNameEdited] = useState<boolean>(false);
  const [previewTab, setPreviewTab] = useState<PreviewTab>('preview');
  const [isGenerating, setIsGenerating] = useState<boolean>(false);
  const [generateError, setGenerateError] = useState<string | null>(null);

  // Iterative revision (AI Direct mode)
  const [revisionText, setRevisionText] = useState<string>('');

  // Prompt Builder mode state
  const [copiedPrompt, setCopiedPrompt] = useState<boolean>(false);
  const [pastedReply, setPastedReply] = useState<string>('');

  // Save to Library state
  const [isSaving, setIsSaving] = useState<boolean>(false);
  const [saveNotice, setSaveNotice] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);

  const pdfInputRef = useRef<HTMLInputElement>(null);

  const activeMeta = useMemo(() => getContentTypeMeta(contentType), [contentType]);
  const activeGrade = useMemo(() => getGradeMeta(gradeId), [gradeId]);
  const activeDifficulty = useMemo(() => getDifficultyMeta(difficulty), [difficulty]);

  const effectivePageRange = useMemo(() => {
    if (!sourcePdf) return '';
    const start = Math.max(1, Math.min(pageStart, sourcePdf.totalPages));
    const end = Math.max(start, Math.min(pageEnd, sourcePdf.totalPages));
    return start === end ? `${start}` : `${start} تا ${end}`;
  }, [sourcePdf, pageStart, pageEnd]);

  const promptConfig = useMemo(
    () => ({
      contentType,
      gradeId,
      subject,
      lessonTitle,
      pageRange: effectivePageRange,
      difficulty,
      questionCount,
      includeAnswerKey,
      teacherPrompt,
      sourceFileName: sourcePdf?.name,
    }),
    [
      contentType,
      gradeId,
      subject,
      lessonTitle,
      effectivePageRange,
      difficulty,
      questionCount,
      includeAnswerKey,
      teacherPrompt,
      sourcePdf?.name,
    ]
  );

  const assembledPrompt = useMemo(() => buildTeacherPrompt(promptConfig), [promptConfig]);

  useEffect(() => {
    if (!isFileNameEdited) {
      setCustomFileName(buildSuggestedFileName(promptConfig));
    }
  }, [promptConfig, isFileNameEdited]);

  // Discover existing PDF files in local library & Vercel Blob so teachers can reuse them directly
  useEffect(() => {
    let mounted = true;
    const loadAvailablePdfs = async () => {
      try {
        const [localAll, blobRes] = await Promise.all([
          getAllLibraryFiles(),
          fetchBlobLibrary().catch(() => ({ configured: false, items: [] })),
        ]);
        if (!mounted) return;
        const localPdfs = localAll.filter((f) => f.extension === 'pdf');
        const blobPdfs: LibraryFileRecord[] = blobRes.items
          .filter((item) => item.name.toLowerCase().endsWith('.pdf') || item.contentType === 'application/pdf')
          .map((item) => ({
            id: item.id,
            name: item.name,
            mimeType: item.contentType || 'application/pdf',
            extension: 'pdf',
            size: item.size,
            category: 'document' as const,
            createdAt: Date.parse(item.uploadedAt) || Date.now(),
            source: 'blob' as const,
            blobUrl: item.url,
            blobDownloadUrl: item.downloadUrl,
            blobPathname: item.pathname,
          }));
        setLibraryPdfs([...blobPdfs, ...localPdfs]);
      } catch {
        // Silently ignore optional library discovery failures
      }
    };
    void loadAvailablePdfs();
    return () => {
      mounted = false;
    };
  }, []);

  const loadPdfBytes = useCallback(async (bytes: Uint8Array, name: string, sourceLabel: string) => {
    setIsLoadingPdf(true);
    setPdfError(null);
    try {
      const pdfDoc = await PDFDocument.load(bytes, { ignoreEncryption: true });
      const totalPages = pdfDoc.getPageCount();
      if (totalPages < 1) {
        throw new Error('این فایل PDF صفحه قابل خواندن ندارد.');
      }
      setSourcePdf({
        name,
        size: bytes.byteLength,
        bytes,
        totalPages,
        sourceLabel,
      });
      setPageStart(1);
      setPageEnd(Math.min(3, totalPages));
    } catch (err) {
      setPdfError(
        err instanceof Error
          ? `خطا در خواندن فایل PDF: ${err.message}`
          : 'فایل PDF انتخاب‌شده قابل پردازش نبود.'
      );
    } finally {
      setIsLoadingPdf(false);
    }
  }, []);

  const handlePdfUpload = async (file: File | null | undefined) => {
    if (!file) return;
    if (!file.name.toLowerCase().endsWith('.pdf') && file.type !== 'application/pdf') {
      setPdfError('لطفاً یک فایل با فرمت PDF انتخاب کنید.');
      return;
    }
    const buffer = await file.arrayBuffer();
    await loadPdfBytes(new Uint8Array(buffer), file.name, 'آپلود از دستگاه');
  };

  const handlePickLibraryPdf = async (pdfId: string) => {
    if (!pdfId) return;
    const record = libraryPdfs.find((f) => f.id === pdfId);
    if (!record) return;
    setIsLoadingPdf(true);
    setPdfError(null);
    try {
      let bytes: Uint8Array;
      if (record.blob) {
        bytes = new Uint8Array(await record.blob.arrayBuffer());
      } else if (record.blobUrl || record.builtInUrl) {
        const res = await fetch(record.blobUrl || record.builtInUrl || '');
        if (!res.ok) throw new Error('دریافت فایل PDF از کتابخانه ناموفق بود.');
        bytes = new Uint8Array(await res.arrayBuffer());
      } else {
        throw new Error('محتوای این فایل در دسترس نیست.');
      }
      await loadPdfBytes(
        bytes,
        record.name,
        record.source === 'blob' ? 'کتابخانه (Vercel Blob)' : 'کتابخانه فایل‌ها'
      );
    } catch (err) {
      setPdfError(err instanceof Error ? err.message : 'خواندن PDF از کتابخانه با خطا مواجه شد.');
      setIsLoadingPdf(false);
    }
  };

  const buildSlicedPdfBase64 = useCallback(async (): Promise<string | undefined> => {
    if (!sourcePdf) return undefined;
    const start = Math.max(1, Math.min(pageStart, sourcePdf.totalPages));
    const end = Math.max(start, Math.min(pageEnd, sourcePdf.totalPages));

    // Use original bytes directly when whole PDF is small and all pages are selected
    if (start === 1 && end === sourcePdf.totalPages && sourcePdf.bytes.byteLength <= MAX_SLICED_PDF_BYTES) {
      return uint8ArrayToBase64(sourcePdf.bytes);
    }

    const srcDoc = await PDFDocument.load(sourcePdf.bytes, { ignoreEncryption: true });
    const outDoc = await PDFDocument.create();
    const indices: number[] = [];
    for (let p = start - 1; p < end; p++) {
      indices.push(p);
    }
    const copiedPages = await outDoc.copyPages(srcDoc, indices);
    copiedPages.forEach((page) => outDoc.addPage(page));
    const slicedBytes = await outDoc.save();

    if (slicedBytes.byteLength > MAX_SLICED_PDF_BYTES) {
      throw new Error(
        `حجم صفحات انتخاب‌شده (${formatFileSize(slicedBytes.byteLength)}) زیاد است. لطفاً بازه صفحات کوچک‌تری (مثلاً ۲ تا ۵ صفحه) انتخاب کنید تا بدون خطا پردازش شود.`
      );
    }

    return uint8ArrayToBase64(slicedBytes);
  }, [sourcePdf, pageStart, pageEnd]);

  const handleGenerateDirect = async (withRevision = false) => {
    setGenerateError(null);
    setSaveNotice(null);
    setSaveError(null);
    setIsGenerating(true);

    try {
      const pdfBase64 = await buildSlicedPdfBase64();
      const response = await fetch('/api/studio/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contentType,
          gradeLabel: activeGrade.label,
          ageRange: activeGrade.ageRange,
          subject,
          lessonTitle,
          pageRange: effectivePageRange,
          difficultyLabel: activeDifficulty.label,
          questionCount,
          includeAnswerKey,
          prompt: assembledPrompt,
          pdfBase64,
          previousContent: withRevision ? generatedContent : undefined,
          revisionInstruction: withRevision ? revisionText.trim() : undefined,
        }),
      });

      const data = (await response.json().catch(() => ({}))) as {
        content?: string;
        format?: 'html' | 'text';
        error?: string;
      };

      if (!response.ok || !data.content) {
        throw new Error(data.error || 'تولید محتوای آموزشی با خطا مواجه شد.');
      }

      setGeneratedContent(data.content);
      setGeneratedFormat(data.format === 'html' ? 'html' : 'text');
      setPreviewTab('preview');
      if (withRevision) {
        setRevisionText('');
      }
    } catch (err) {
      setGenerateError(
        err instanceof Error ? err.message : 'خطای غیرمنتظره در تولید محتوای آموزشی.'
      );
    } finally {
      setIsGenerating(false);
    }
  };

  const handleCopyPrompt = async () => {
    try {
      await navigator.clipboard.writeText(assembledPrompt);
      setCopiedPrompt(true);
      setTimeout(() => setCopiedPrompt(false), 2000);
    } catch {
      setGenerateError('کپی خودکار در کلیپ‌بورد مجاز نبود؛ متن را دستی انتخاب و کپی کنید.');
    }
  };

  const handleApplyPastedOutput = () => {
    const raw = pastedReply.trim();
    if (!raw) return;
    setGenerateError(null);
    setSaveNotice(null);
    const isHtmlType = activeMeta.outputFormat === 'html' || /<!doctype\s+html|<html[\s>]/i.test(raw);
    const processed = isHtmlType ? extractHtmlFromResponse(raw) : raw;
    setGeneratedContent(processed);
    setGeneratedFormat(isHtmlType ? 'html' : 'text');
    setPreviewTab('preview');
  };

  const getFinalFileName = () => {
    const fallback = buildSuggestedFileName(promptConfig);
    const raw = customFileName.trim() || fallback;
    const expectedExt = generatedFormat === 'html' ? '.html' : '.txt';
    if (raw.toLowerCase().endsWith('.html') || raw.toLowerCase().endsWith('.htm') || raw.toLowerCase().endsWith('.txt') || raw.toLowerCase().endsWith('.md')) {
      return raw;
    }
    return `${raw}${expectedExt}`;
  };

  const handleDownloadOutput = () => {
    if (!generatedContent.trim()) return;
    const fileName = getFinalFileName();
    const mime =
      generatedFormat === 'html' ? 'text/html;charset=utf-8' : 'text/plain;charset=utf-8';
    const blob = new Blob([generatedContent], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const handleSaveToLibrary = async () => {
    if (!generatedContent.trim() || isSaving) return;
    setIsSaving(true);
    setSaveNotice(null);
    setSaveError(null);

    try {
      const fileName = getFinalFileName();
      const mimeType =
        generatedFormat === 'html' ? 'text/html;charset=utf-8' : 'text/plain;charset=utf-8';
      const blob = new Blob([generatedContent], { type: mimeType });

      await saveLibraryBlob(blob, fileName, generatedFormat === 'html' ? 'text/html' : 'text/plain');

      let savedBlob = false;
      try {
        const blobStatus = await fetchBlobLibrary();
        if (blobStatus.configured) {
          await uploadFileToVercelBlob(
            blob,
            fileName,
            generatedFormat === 'html' ? 'text/html' : 'text/plain'
          );
          savedBlob = true;
        }
      } catch {
        // Keep local IndexedDB copy intact
      }

      let savedDrive = false;
      const driveToken = getDriveAccessToken();
      if (driveToken) {
        try {
          await uploadBlobToDriveFolder(
            driveToken,
            blob,
            fileName,
            generatedFormat === 'html' ? 'text/html' : 'text/plain'
          );
          savedDrive = true;
        } catch {
          // Keep local IndexedDB copy intact
        }
      }

      const destinations = ['کتابخانه فایل‌ها'];
      if (savedBlob) destinations.push('Vercel Blob (library.json)');
      if (savedDrive) destinations.push(`گوگل درایو (${DRIVE_FOLDER_NAME})`);

      setSaveNotice(`فایل «${fileName}» با موفقیت در ${destinations.join('، ')} ذخیره شد.`);
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : 'ذخیره فایل در کتابخانه با خطا مواجه شد.');
    } finally {
      setIsSaving(false);
    }
  };

  const selectedPageCount = sourcePdf
    ? Math.max(1, Math.min(pageEnd, sourcePdf.totalPages) - Math.max(1, Math.min(pageStart, sourcePdf.totalPages)) + 1)
    : 0;

  return (
    <div className="flex flex-col gap-4">
      {/* Studio Mode Switcher Header Strip */}
      <div className="bg-white border border-slate-200 rounded-xl p-3 sm:p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-sm sm:text-base font-extrabold text-slate-900">
            استودیوی ساخت محتوای آموزشی
          </h2>
          <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">
            آپلود کتاب یا جزوه PDF · انتخاب بازه صفحه · ساخت کاربرگ تعاملی HTML، تمرین و طرح درس متناسب با سن دانش‌آموز
          </p>
        </div>

        <div className="grid grid-cols-2 sm:flex items-center gap-1 p-1 bg-slate-100 rounded-lg shrink-0">
          <button
            type="button"
            onClick={() => setStudioMode('ai-direct')}
            className={`px-3 min-h-[40px] text-xs font-semibold rounded-md flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              studioMode === 'ai-direct'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Wand2 className="w-3.5 h-3.5 text-teal-700" />
            <span>تولید مستقیم هوشمند</span>
          </button>
          <button
            type="button"
            onClick={() => setStudioMode('prompt-builder')}
            className={`px-3 min-h-[40px] text-xs font-semibold rounded-md flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              studioMode === 'prompt-builder'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Copy className="w-3.5 h-3.5 text-teal-700" />
            <span>پرامپت‌ساز آماده</span>
          </button>
        </div>
      </div>

      {/* Main Two-Zone Studio Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5 items-start">
        {/* Control & Configuration Deck */}
        <aside className="lg:col-span-5 xl:col-span-4 flex flex-col gap-4">
          {/* 1. Source PDF Picker & Page Range Slicer */}
          <section className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
            <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-100">
              <h3 className="text-xs font-bold text-slate-900">۱. فایل PDF کتاب یا جزوه (اختیاری)</h3>
              {sourcePdf && (
                <button
                  type="button"
                  onClick={() => {
                    setSourcePdf(null);
                    setPdfError(null);
                  }}
                  className="text-xs text-rose-700 hover:text-rose-900 flex items-center gap-1 cursor-pointer whitespace-nowrap"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>حذف PDF</span>
                </button>
              )}
            </div>

            <input
              ref={pdfInputRef}
              type="file"
              accept="application/pdf,.pdf"
              className="hidden"
              onChange={(e) => {
                void handlePdfUpload(e.target.files?.[0]);
                e.target.value = '';
              }}
            />

            {!sourcePdf ? (
              <div className="space-y-2.5">
                <button
                  type="button"
                  disabled={isLoadingPdf}
                  onClick={() => pdfInputRef.current?.click()}
                  className="w-full min-h-[44px] px-4 rounded-lg border border-dashed border-slate-300 bg-slate-50 hover:bg-teal-50/60 hover:border-teal-400 text-xs font-semibold text-slate-800 flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  {isLoadingPdf ? (
                    <Loader2 className="w-4 h-4 animate-spin text-teal-700" />
                  ) : (
                    <Upload className="w-4 h-4 text-teal-700" />
                  )}
                  <span>{isLoadingPdf ? 'در حال خواندن PDF...' : 'بارگذاری فایل PDF درس'}</span>
                </button>

                {libraryPdfs.length > 0 && (
                  <div className="space-y-1">
                    <label htmlFor="studio-library-pdf" className="block text-[11px] font-medium text-slate-600">
                      یا انتخاب از PDFهای موجود در کتابخانه:
                    </label>
                    <select
                      id="studio-library-pdf"
                      defaultValue=""
                      onChange={(e) => {
                        void handlePickLibraryPdf(e.target.value);
                        e.target.value = '';
                      }}
                      className="w-full min-h-[40px] rounded-lg border border-slate-200 bg-white px-3 text-xs text-slate-800"
                    >
                      <option value="">انتخاب فایل PDF از کتابخانه...</option>
                      {libraryPdfs.map((pdf) => (
                        <option key={pdf.id} value={pdf.id}>
                          {pdf.name} ({formatFileSize(pdf.size)})
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>
            ) : (
              <div className="space-y-3">
                <div className="rounded-lg bg-slate-50 border border-slate-200 p-3 flex items-start gap-2.5">
                  <FileText className="w-4 h-4 text-teal-700 mt-0.5 shrink-0" />
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-bold text-slate-900 truncate">{sourcePdf.name}</div>
                    <div className="text-[11px] text-slate-500 mt-0.5 tabular-nums">
                      {toPersianDigits(sourcePdf.totalPages)} صفحه · {formatFileSize(sourcePdf.size)} · {sourcePdf.sourceLabel}
                    </div>
                  </div>
                </div>

                {/* Page Range Slicer */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-[11px] text-slate-600">
                    <span className="font-semibold flex items-center gap-1">
                      <Layers className="w-3.5 h-3.5 text-teal-700" />
                      <span>بازه صفحات مورد استفاده</span>
                    </span>
                    <span className="tabular-nums text-teal-800 font-medium">
                      {toPersianDigits(selectedPageCount)} صفحه انتخاب شده
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-2.5">
                    <label className="space-y-1">
                      <span className="block text-[11px] text-slate-500">از صفحه</span>
                      <input
                        type="number"
                        min={1}
                        max={sourcePdf.totalPages}
                        value={pageStart}
                        onChange={(e) => {
                          const val = Math.max(1, Math.min(sourcePdf.totalPages, Number(e.target.value) || 1));
                          setPageStart(val);
                          if (val > pageEnd) setPageEnd(val);
                        }}
                        className="w-full min-h-[40px] rounded-lg border border-slate-200 px-3 text-xs font-semibold tabular-nums text-slate-900"
                      />
                    </label>
                    <label className="space-y-1">
                      <span className="block text-[11px] text-slate-500">تا صفحه</span>
                      <input
                        type="number"
                        min={pageStart}
                        max={sourcePdf.totalPages}
                        value={pageEnd}
                        onChange={(e) => {
                          const val = Math.max(pageStart, Math.min(sourcePdf.totalPages, Number(e.target.value) || pageStart));
                          setPageEnd(val);
                        }}
                        className="w-full min-h-[40px] rounded-lg border border-slate-200 px-3 text-xs font-semibold tabular-nums text-slate-900"
                      />
                    </label>
                  </div>
                  <p className="text-[11px] text-slate-500 leading-relaxed">
                    فقط صفحات انتخاب‌شده استخراج و تحلیل می‌شوند تا دقت بالاتر و سرعت پاسخ بهتر باشد.
                  </p>
                </div>
              </div>
            )}

            {pdfError && (
              <div className="rounded-lg bg-rose-50 border border-rose-200 px-3 py-2 text-xs text-rose-800 leading-relaxed">
                {pdfError}
              </div>
            )}
          </section>

          {/* 2. Educational Settings */}
          <section className="bg-white border border-slate-200 rounded-xl p-4 space-y-3.5">
            <h3 className="text-xs font-bold text-slate-900 pb-2 border-b border-slate-100">
              ۲. مشخصات درس و نوع محتوای خروجی
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <label className="space-y-1">
                <span className="block text-[11px] font-semibold text-slate-700">پایه تحصیلی / سن</span>
                <select
                  value={gradeId}
                  onChange={(e) => setGradeId(e.target.value)}
                  className="w-full min-h-[40px] rounded-lg border border-slate-200 bg-slate-50 px-2.5 text-xs font-medium text-slate-900"
                >
                  {EDU_GRADE_OPTIONS.map((g) => (
                    <option key={g.id} value={g.id}>
                      {g.label} ({g.ageRange})
                    </option>
                  ))}
                </select>
              </label>

              <label className="space-y-1">
                <span className="block text-[11px] font-semibold text-slate-700">نام درس</span>
                <input
                  type="text"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder="مثلاً: ریاضی، علوم، فارسی"
                  className="w-full min-h-[40px] rounded-lg border border-slate-200 px-3 text-xs text-slate-900"
                />
              </label>
            </div>

            <label className="block space-y-1">
              <span className="block text-[11px] font-semibold text-slate-700">فصل یا عنوان درس</span>
              <input
                type="text"
                value={lessonTitle}
                onChange={(e) => setLessonTitle(e.target.value)}
                placeholder="مثلاً: فصل ۲ · کسرهای مساوی و مقایسه کسرها"
                className="w-full min-h-[40px] rounded-lg border border-slate-200 px-3 text-xs text-slate-900"
              />
            </label>

            <div className="space-y-1.5">
              <span className="block text-[11px] font-semibold text-slate-700">نوع محتوای درخواستی</span>
              <div className="grid grid-cols-1 gap-1.5">
                {EDU_CONTENT_TYPES.map((type) => {
                  const active = contentType === type.id;
                  return (
                    <button
                      key={type.id}
                      type="button"
                      onClick={() => setContentType(type.id)}
                      className={`w-full text-right px-3 py-2.5 rounded-lg border transition-colors cursor-pointer ${
                        active
                          ? 'bg-slate-900 text-white border-slate-900'
                          : 'bg-slate-50 text-slate-800 border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold">{type.label}</span>
                        <span
                          className={`text-[10.5px] whitespace-nowrap ${
                            active ? 'text-teal-300' : 'text-slate-500'
                          }`}
                        >
                          {type.outputFormat === 'html' ? 'تعاملی HTML' : 'متن آموزشی'}
                        </span>
                      </div>
                      <p
                        className={`text-[11px] mt-0.5 leading-relaxed ${
                          active ? 'text-slate-300' : 'text-slate-500'
                        }`}
                      >
                        {type.description}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-1.5">
              <span className="block text-[11px] font-semibold text-slate-700">سطح دشواری</span>
              <div className="grid grid-cols-3 gap-1.5">
                {EDU_DIFFICULTY_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setDifficulty(opt.id)}
                    className={`min-h-[38px] px-2 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                      difficulty === opt.id
                        ? 'bg-teal-700 text-white'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                    }`}
                  >
                    {opt.label.split(' ')[0]}
                  </button>
                ))}
              </div>
            </div>

            {(contentType === 'interactive-html' ||
              contentType === 'quiz-html' ||
              contentType === 'flashcards-html' ||
              contentType === 'worksheet-exercises') && (
              <div className="flex items-center justify-between gap-3 pt-1">
                <label htmlFor="studio-q-count" className="text-xs font-medium text-slate-700">
                  تعداد سوال / کارت: <strong className="tabular-nums">{toPersianDigits(questionCount)}</strong>
                </label>
                <input
                  id="studio-q-count"
                  type="range"
                  min={4}
                  max={20}
                  step={1}
                  value={questionCount}
                  onChange={(e) => setQuestionCount(Number(e.target.value))}
                  className="w-36 accent-teal-700"
                />
              </div>
            )}

            <label className="flex items-center justify-between gap-2 text-xs text-slate-700 cursor-pointer min-h-[36px]">
              <span>همراه با پاسخنامه و توضیح آموزشی</span>
              <input
                type="checkbox"
                checked={includeAnswerKey}
                onChange={(e) => setIncludeAnswerKey(e.target.checked)}
                className="w-4 h-4 accent-teal-700"
              />
            </label>
          </section>

          {/* 3. Custom Prompt & Action */}
          <section className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
            <h3 className="text-xs font-bold text-slate-900 pb-2 border-b border-slate-100">
              ۳. توضیحات و درخواست اختصاصی معلم
            </h3>

            <textarea
              value={teacherPrompt}
              onChange={(e) => setTeacherPrompt(e.target.value)}
              rows={3}
              placeholder="مثلاً: بیشتر روی تمرین‌های ضرب‌های ۲ رقمی با شکل و مسئله داستانی تمرکز کن و در آخر یک چالش امتیازی بگذار..."
              className="w-full rounded-lg border border-slate-200 p-3 text-xs leading-6 text-slate-900 resize-y"
            />

            <div className="flex flex-wrap gap-1.5">
              {QUICK_TEACHER_SUGGESTIONS.map((suggestion) => (
                <button
                  key={suggestion}
                  type="button"
                  onClick={() =>
                    setTeacherPrompt((prev) =>
                      prev.trim() ? `${prev.trim()}\n${suggestion}` : suggestion
                    )
                  }
                  className="px-2.5 py-1.5 rounded-md bg-slate-100 hover:bg-teal-50 hover:text-teal-900 text-[11px] text-slate-700 transition-colors cursor-pointer text-right"
                >
                  + {suggestion}
                </button>
              ))}
            </div>

            {studioMode === 'ai-direct' ? (
              <button
                type="button"
                disabled={isGenerating}
                onClick={() => void handleGenerateDirect(false)}
                className="w-full min-h-[44px] rounded-lg bg-teal-700 hover:bg-teal-800 disabled:opacity-60 text-white text-xs sm:text-sm font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                {isGenerating ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>در حال تحلیل و ساخت محتوای آموزشی...</span>
                  </>
                ) : (
                  <>
                    <Wand2 className="w-4 h-4" />
                    <span>تولید {activeMeta.shortLabel}</span>
                  </>
                )}
              </button>
            ) : (
              <button
                type="button"
                onClick={() => void handleCopyPrompt()}
                className="w-full min-h-[44px] rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs sm:text-sm font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                {copiedPrompt ? (
                  <>
                    <Check className="w-4 h-4 text-teal-400" />
                    <span>پرامپت آماده کپی شد</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-4 h-4" />
                    <span>کپی پرامپت استاندارد</span>
                  </>
                )}
              </button>
            )}

            {generateError && (
              <div className="rounded-lg bg-rose-50 border border-rose-200 p-3 text-xs text-rose-900 leading-relaxed space-y-2">
                <div>{generateError}</div>
                {studioMode === 'ai-direct' && (
                  <button
                    type="button"
                    onClick={() => setStudioMode('prompt-builder')}
                    className="text-xs font-bold text-teal-800 underline hover:text-teal-950 cursor-pointer"
                  >
                    استفاده از حالت پرامپت‌ساز آماده
                  </button>
                )}
              </div>
            )}
          </section>
        </aside>

        {/* Live Stage Preview / Prompt Workspace */}
        <div className="lg:col-span-7 xl:col-span-8 flex flex-col gap-4">
          {studioMode === 'prompt-builder' && (
            <section className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
                <div>
                  <h3 className="text-sm font-bold text-slate-900">پرامپت آماده برای هر هوش مصنوعی</h3>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    بدون مصرف سهمیه سرور · مناسب استفاده در ChatGPT، Gemini، Claude و ابزارهای مشابه
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => void handleCopyPrompt()}
                  className="min-h-[38px] px-3.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
                >
                  {copiedPrompt ? <Check className="w-3.5 h-3.5 text-teal-400" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedPrompt ? 'کپی شد' : 'کپی پرامپت'}</span>
                </button>
              </div>

              <pre
                dir="rtl"
                className="bg-slate-50 border border-slate-200 rounded-lg p-4 text-xs text-slate-800 leading-7 whitespace-pre-wrap break-words font-sans max-h-[280px] overflow-y-auto"
              >
                {assembledPrompt}
              </pre>

              <div className="space-y-2 pt-2 border-t border-slate-100">
                <label htmlFor="studio-paste-reply" className="block text-xs font-bold text-slate-900">
                  ورود خروجی دریافت‌شده برای پیش‌نمایش و افزودن به کتابخانه
                </label>
                <textarea
                  id="studio-paste-reply"
                  value={pastedReply}
                  onChange={(e) => setPastedReply(e.target.value)}
                  rows={5}
                  dir="auto"
                  placeholder="کد HTML یا متن تولیدشده توسط هوش مصنوعی را اینجا بچسبانید تا همین‌جا اجرا، ویرایش و به کتابخانه فایل‌ها اضافه شود..."
                  className="w-full rounded-lg border border-slate-200 bg-white p-3 text-xs leading-6 text-slate-800 font-mono"
                />
                <div className="flex flex-wrap items-center justify-end gap-2">
                  <button
                    type="button"
                    disabled={!pastedReply.trim()}
                    onClick={handleApplyPastedOutput}
                    className="min-h-[40px] px-4 rounded-lg bg-teal-700 hover:bg-teal-800 disabled:opacity-50 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                  >
                    <Eye className="w-4 h-4" />
                    <span>نمایش و آماده‌سازی برای ذخیره</span>
                  </button>
                </div>
              </div>
            </section>
          )}

          {/* Output Stage */}
          <section className="bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col min-h-[520px]">
            <div className="bg-slate-900 text-white px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 shrink-0">
              <div className="flex items-center gap-2 min-w-0">
                <span className="text-xs sm:text-sm font-bold truncate">
                  {generatedContent ? `پیش‌نمایش: ${getFinalFileName()}` : 'صحنه پیش‌نمایش و اجرای محتوا'}
                </span>
                {generatedContent && (
                  <span className="text-[11px] text-teal-300 whitespace-nowrap shrink-0">
                    {generatedFormat === 'html' ? 'اجرای تعاملی HTML' : 'سند متنی آموزشی'}
                  </span>
                )}
              </div>

              {generatedContent && (
                <div className="flex items-center gap-1 bg-slate-800 p-1 rounded-lg">
                  <button
                    type="button"
                    onClick={() => setPreviewTab('preview')}
                    className={`px-2.5 py-1.5 rounded text-xs font-medium flex items-center gap-1 cursor-pointer whitespace-nowrap ${
                      previewTab === 'preview'
                        ? 'bg-teal-700 text-white'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>اجرای زنده</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreviewTab('edit')}
                    className={`px-2.5 py-1.5 rounded text-xs font-medium flex items-center gap-1 cursor-pointer whitespace-nowrap ${
                      previewTab === 'edit'
                        ? 'bg-teal-700 text-white'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    <span>ویرایش</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreviewTab('source')}
                    className={`px-2.5 py-1.5 rounded text-xs font-medium flex items-center gap-1 cursor-pointer whitespace-nowrap ${
                      previewTab === 'source'
                        ? 'bg-teal-700 text-white'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    <Code2 className="w-3.5 h-3.5" />
                    <span>کد / متن</span>
                  </button>
                </div>
              )}
            </div>

            <div className="flex-1 min-h-[460px] flex flex-col bg-slate-50">
              {isGenerating ? (
                <div className="flex-1 flex flex-col items-center justify-center p-8 text-center gap-3">
                  <Loader2 className="w-8 h-8 animate-spin text-teal-700" />
                  <div className="text-sm font-bold text-slate-900">
                    در حال خواندن درس و ساخت {activeMeta.label}...
                  </div>
                  <p className="text-xs text-slate-500 max-w-md leading-relaxed">
                    برای کاربرگ‌های تعاملی HTML با شکل‌های SVG و تصحیح خودکار ممکن است ۱۵ تا ۳۰ ثانیه زمان ببرد.
                  </p>
                </div>
              ) : !generatedContent ? (
                <div className="flex-1 flex flex-col items-center justify-center p-6 sm:p-10 text-center gap-3">
                  <div className="w-14 h-14 rounded-2xl bg-teal-50 border border-teal-200 text-teal-700 flex items-center justify-center">
                    <Wand2 className="w-7 h-7" />
                  </div>
                  <h3 className="text-base font-extrabold text-slate-900">
                    آماده ساخت محتوای کمک‌آموزشی
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-600 max-w-md leading-relaxed">
                    مثلاً فایل PDF کتاب ریاضی پایه سوم را انتخاب کنید، شماره صفحات مورد نظر را بزنید و نوع خروجی مثل{' '}
                    <strong>کاربرگ تعاملی HTML</strong> را بسازید. فایل تولیدشده مستقیم همین‌جا اجرا و به کتابخانه فایل‌ها اضافه می‌شود.
                  </p>
                </div>
              ) : previewTab === 'edit' ? (
                <textarea
                  value={generatedContent}
                  onChange={(e) => setGeneratedContent(e.target.value)}
                  dir={generatedFormat === 'html' ? 'ltr' : 'rtl'}
                  className="flex-1 min-h-[460px] w-full p-4 text-xs leading-6 bg-white text-slate-900 font-mono border-0 focus:outline-none"
                />
              ) : previewTab === 'source' ? (
                <div className="flex-1 overflow-auto p-4">
                  <pre
                    dir={generatedFormat === 'html' ? 'ltr' : 'rtl'}
                    className="bg-white border border-slate-200 rounded-xl p-4 text-xs leading-6 text-slate-800 whitespace-pre-wrap break-words font-mono"
                  >
                    {generatedContent}
                  </pre>
                </div>
              ) : generatedFormat === 'html' ? (
                <iframe
                  title={getFinalFileName()}
                  srcDoc={generatedContent}
                  sandbox="allow-scripts"
                  className="w-full flex-1 min-h-[500px] border-0 bg-white"
                />
              ) : (
                <div className="flex-1 overflow-y-auto p-4 sm:p-6">
                  <article
                    dir="rtl"
                    className="max-w-3xl mx-auto bg-white border border-slate-200 rounded-xl p-5 sm:p-8 shadow-sm text-sm leading-8 text-slate-800 whitespace-pre-wrap break-words"
                  >
                    {generatedContent}
                  </article>
                </div>
              )}
            </div>

            {/* Revision & Save Toolbar (visible once output exists) */}
            {generatedContent && (
              <div className="border-t border-slate-200 bg-white p-4 space-y-3 shrink-0">
                {studioMode === 'ai-direct' && (
                  <div className="flex flex-col sm:flex-row gap-2">
                    <input
                      type="text"
                      value={revisionText}
                      onChange={(e) => setRevisionText(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && revisionText.trim() && !isGenerating) {
                          void handleGenerateDirect(true);
                        }
                      }}
                      placeholder="اصلاح سریع: مثلاً سوال‌ها ساده‌تر شوند، فونت بزرگ‌تر شود یا ۲ مثال تصویری اضافه شود..."
                      className="flex-1 min-h-[40px] rounded-lg border border-slate-200 px-3 text-xs text-slate-900"
                    />
                    <button
                      type="button"
                      disabled={isGenerating || !revisionText.trim()}
                      onClick={() => void handleGenerateDirect(true)}
                      className="min-h-[40px] px-4 rounded-lg bg-slate-900 hover:bg-slate-800 disabled:opacity-50 text-white text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
                    >
                      <Send className="w-3.5 h-3.5" />
                      <span>اعمال اصلاحیه</span>
                    </button>
                  </div>
                )}

                <div className="flex flex-col md:flex-row md:items-center gap-2.5 pt-2 border-t border-slate-100">
                  <div className="flex-1 min-w-0 flex items-center gap-2">
                    <label htmlFor="studio-filename" className="text-xs font-semibold text-slate-600 whitespace-nowrap shrink-0">
                      نام فایل:
                    </label>
                    <input
                      id="studio-filename"
                      type="text"
                      value={customFileName}
                      onChange={(e) => {
                        setIsFileNameEdited(true);
                        setCustomFileName(e.target.value);
                      }}
                      className="flex-1 min-w-0 min-h-[40px] rounded-lg border border-slate-200 px-3 text-xs text-slate-900"
                    />
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={handleDownloadOutput}
                      className="min-h-[40px] px-3.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-semibold text-slate-800 flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>دانلود فایل</span>
                    </button>

                    <button
                      type="button"
                      disabled={isSaving}
                      onClick={() => void handleSaveToLibrary()}
                      className="min-h-[40px] px-4 rounded-lg bg-teal-700 hover:bg-teal-800 disabled:opacity-60 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                    >
                      {isSaving ? (
                        <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Save className="w-3.5 h-3.5" />
                      )}
                      <span>{isSaving ? 'در حال ذخیره...' : 'ذخیره در کتابخانه فایل‌ها'}</span>
                    </button>
                  </div>
                </div>

                {saveNotice && (
                  <div className="rounded-lg border border-teal-200 bg-teal-50 px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-teal-900">
                    <span>{saveNotice}</span>
                    {onOpenLibrary && (
                      <button
                        type="button"
                        onClick={onOpenLibrary}
                        className="px-3 py-1.5 rounded-md bg-white border border-teal-300 hover:bg-teal-100 text-teal-900 font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                      >
                        <FolderOpen className="w-3.5 h-3.5" />
                        <span>مشاهده در کتابخانه</span>
                      </button>
                    )}
                  </div>
                )}

                {saveError && (
                  <div className="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs text-rose-900">
                    {saveError}
                  </div>
                )}
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
};
