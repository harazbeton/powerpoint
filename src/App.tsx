import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Copy,
  Check,
  Download,
  FileText,
  FolderOpen,
  Grid,
  Maximize2,
  Minimize2,
  Mic,
  Presentation,
  Volume2,
  Wand2,
} from 'lucide-react';
import { CLASS_SLIDES } from './data/classSlides';
import { FULL_SLIDES } from './data/fullSlides';
import { EditionId, PresentationSlide } from './types/presentation';
import { ScaledSlidePreview, SlideCanvas } from './components/SlideCanvas';
import { AudioVideoStudio } from './components/AudioVideoStudio';
import { FileLibraryView } from './components/FileLibraryView';
import { ContentStudioView } from './components/ContentStudioView';
import { exportPresentationToPptx, exportSpeakerNotesTxt } from './utils/exportPptx';

type ViewMode = 'studio' | 'grid' | 'av' | 'content-studio' | 'library';

export default function App() {
  const [edition, setEdition] = useState<EditionId>('class');
  const [viewMode, setViewMode] = useState<ViewMode>('studio');
  const [currentIndex, setCurrentIndex] = useState<number>(0);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [showFullscreenNotes, setShowFullscreenNotes] = useState<boolean>(false);
  const [isExportingPptx, setIsExportingPptx] = useState<boolean>(false);
  const [exportError, setExportError] = useState<string | null>(null);
  const [copiedNotes, setCopiedNotes] = useState<boolean>(false);
  const [quickAudioLoading, setQuickAudioLoading] = useState<boolean>(false);
  const [quickAudioPlaying, setQuickAudioPlaying] = useState<boolean>(false);
  const quickAudioRef = useRef<HTMLAudioElement | null>(null);
  const quickAudioCacheRef = useRef<Map<string, string>>(new Map());

  // Touch swipe tracking for mobile slide navigation
  const touchStartX = useRef<number | null>(null);
  const touchStartY = useRef<number | null>(null);
  const mobileStripRef = useRef<HTMLDivElement>(null);

  const slides: PresentationSlide[] = useMemo(
    () => (edition === 'class' ? CLASS_SLIDES : FULL_SLIDES),
    [edition]
  );

  const editionLabel =
    edition === 'class' ? 'نسخه ارائه کلاسی (۲۵ اسلاید)' : 'نسخه جامع کل مقاله (۳۴ اسلاید)';

  const currentSlide = slides[currentIndex] || slides[0];

  const totalMinutes = useMemo(() => {
    const secs = slides.reduce((acc, s) => acc + s.durationSec, 0);
    return Math.ceil(secs / 60);
  }, [slides]);

  const handleEditionChange = (nextEdition: EditionId) => {
    setEdition(nextEdition);
    setCurrentIndex(0);
    setExportError(null);
  };

  const goNext = useCallback(() => {
    setCurrentIndex((prev) => Math.min(prev + 1, slides.length - 1));
  }, [slides.length]);

  const goPrev = useCallback(() => {
    setCurrentIndex((prev) => Math.max(prev - 1, 0));
  }, []);

  const jumpToLayout = (targetLayout: string) => {
    const idx = slides.findIndex((s) => s.layout === targetLayout);
    if (idx !== -1) {
      setCurrentIndex(idx);
      setViewMode('studio');
    }
  };

  // Keep active slide chip visible in mobile horizontal scroller
  useEffect(() => {
    const container = mobileStripRef.current;
    if (!container) return;
    const activeEl = container.querySelector<HTMLElement>(`[data-slide-idx="${currentIndex}"]`);
    if (activeEl) {
      activeEl.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
    }
  }, [currentIndex]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) {
        return;
      }
      if (e.key === 'ArrowLeft' || e.key === 'PageDown' || (isFullscreen && e.key === ' ')) {
        e.preventDefault();
        goNext();
      } else if (e.key === 'ArrowRight' || e.key === 'PageUp') {
        e.preventDefault();
        goPrev();
      } else if (e.key === 'Escape' && isFullscreen) {
        setIsFullscreen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [goNext, goPrev, isFullscreen]);

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0].clientX;
    touchStartY.current = e.touches[0].clientY;
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartX.current === null || touchStartY.current === null) return;
    const dx = e.changedTouches[0].clientX - touchStartX.current;
    const dy = e.changedTouches[0].clientY - touchStartY.current;
    touchStartX.current = null;
    touchStartY.current = null;

    // Only trigger swipe if horizontal gesture clearly dominates vertical scroll
    if (Math.abs(dx) > 55 && Math.abs(dx) > Math.abs(dy) * 1.4) {
      // In RTL: swiping left moves back or forward naturally; let's follow visual slide order:
      // swipe left (dx < 0) -> Next, swipe right (dx > 0) -> Prev
      if (dx < 0) {
        goNext();
      } else {
        goPrev();
      }
    }
  };

  const handleDownloadPptx = async () => {
    setIsExportingPptx(true);
    setExportError(null);
    try {
      const fileName =
        edition === 'class'
          ? 'Stem_Cells_Cancer_Class_Presentation_25_Slides.pptx'
          : 'Stem_Cells_Cancer_Full_Article_34_Slides.pptx';
      await exportPresentationToPptx(slides, editionLabel, fileName);
    } catch (err) {
      setExportError(
        err instanceof Error
          ? `خطا در ساخت فایل پاورپوینت: ${err.message}`
          : 'ساخت فایل پاورپوینت با خطا مواجه شد.'
      );
    } finally {
      setIsExportingPptx(false);
    }
  };

  const handleDownloadTxt = () => {
    const fileName =
      edition === 'class'
        ? 'Speaker_Notes_Class_Edition.txt'
        : 'Speaker_Notes_Full_Article.txt';
    exportSpeakerNotesTxt(slides, editionLabel, fileName);
  };

  const handleCopyNotes = async () => {
    try {
      await navigator.clipboard.writeText(currentSlide.speakerNotes);
      setCopiedNotes(true);
      setTimeout(() => setCopiedNotes(false), 1800);
    } catch {
      // Clipboard fallback ignored silently
    }
  };

  const stopQuickAudio = useCallback(() => {
    if (quickAudioRef.current) {
      quickAudioRef.current.pause();
      quickAudioRef.current.currentTime = 0;
      quickAudioRef.current = null;
    }
    setQuickAudioPlaying(false);
    setQuickAudioLoading(false);
  }, []);

  useEffect(() => {
    stopQuickAudio();
  }, [currentIndex, edition, stopQuickAudio]);

  const handleToggleQuickAudio = async () => {
    if (quickAudioPlaying) {
      stopQuickAudio();
      return;
    }
    setExportError(null);
    setQuickAudioLoading(true);
    try {
      const key = `${currentSlide.id}:Kore`;
      let audioUrl = quickAudioCacheRef.current.get(key);
      if (!audioUrl) {
        const res = await fetch('/api/tts', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ text: currentSlide.speakerNotes, voiceName: 'Kore' }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data?.error || 'خطا در تولید صوت اسلاید');
        const byteChars = atob(data.audioBase64);
        const bytes = new Uint8Array(byteChars.length);
        for (let i = 0; i < byteChars.length; i++) bytes[i] = byteChars.charCodeAt(i);
        audioUrl = URL.createObjectURL(new Blob([bytes], { type: data.mimeType || 'audio/wav' }));
        quickAudioCacheRef.current.set(key, audioUrl);
      }
      const audio = new Audio(audioUrl);
      quickAudioRef.current = audio;
      audio.onended = () => setQuickAudioPlaying(false);
      setQuickAudioLoading(false);
      setQuickAudioPlaying(true);
      await audio.play();
    } catch (err) {
      setQuickAudioLoading(false);
      setQuickAudioPlaying(false);
      setExportError(err instanceof Error ? err.message : 'خطا در پخش صوت اسلاید');
    }
  };

  // Fullscreen Classroom Presentation View (Optimized for Mobile Portrait/Landscape, Tablet & Desktop)
  if (isFullscreen) {
    return (
      <div
        className="fixed inset-0 z-50 bg-slate-950 flex flex-col justify-between select-none"
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
      >
        <div className="flex-1 min-h-0 flex items-start md:items-center justify-center p-2.5 sm:p-4 md:p-6 overflow-y-auto">
          <div className="w-full max-w-[1280px] md:aspect-video rounded-xl overflow-hidden shadow-2xl border border-slate-800 bg-white my-auto">
            <SlideCanvas
              slide={currentSlide}
              totalSlides={slides.length}
              editionLabel={editionLabel}
            />
          </div>
        </div>

        {/* Toggleable Presenter Speech Cue Drawer */}
        {showFullscreenNotes && (
          <div className="mx-auto w-full max-w-4xl px-3 sm:px-4 pb-2 shrink-0">
            <div className="bg-slate-900 border border-slate-700 rounded-xl p-3 sm:p-4 text-slate-100 max-h-40 overflow-y-auto">
              <div className="flex items-center justify-between text-xs text-teal-400 mb-1.5">
                <span className="font-bold">متن سخنرانی اسلاید {currentSlide.number}</span>
                <span className="tabular-nums">زمان: {currentSlide.durationSec} ثانیه</span>
              </div>
              <p className="text-xs sm:text-sm leading-relaxed text-slate-200">{currentSlide.speakerNotes}</p>
            </div>
          </div>
        )}

        {/* Responsive Fullscreen Control Bar (<= 56px height, >= 44px touch targets) */}
        <div className="bg-slate-900/95 border-t border-slate-800 px-3 sm:px-6 py-2 flex items-center justify-between gap-2 text-slate-200 shrink-0">
          <div className="flex items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={goPrev}
              disabled={currentIndex === 0}
              className="min-h-[44px] px-3 sm:px-3.5 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-xs font-medium flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0"
            >
              <ChevronRight className="w-4 h-4" />
              <span className="hidden sm:inline">قبلی</span>
            </button>
            <button
              type="button"
              onClick={goNext}
              disabled={currentIndex === slides.length - 1}
              className="min-h-[44px] px-3 sm:px-3.5 rounded-lg bg-teal-700 hover:bg-teal-600 disabled:opacity-40 text-white text-xs font-medium flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0"
            >
              <span className="hidden sm:inline">بعدی</span>
              <ChevronLeft className="w-4 h-4" />
            </button>
          </div>

          <div className="text-xs text-slate-300 tabular-nums truncate text-center px-1">
            <span className="font-bold text-white">{currentSlide.number}</span> / {slides.length}
            <span className="hidden md:inline text-slate-400"> · {currentSlide.title}</span>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={() => void handleToggleQuickAudio()}
              disabled={quickAudioLoading}
              className={`min-h-[44px] px-3 rounded-lg text-xs font-medium flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 ${
                quickAudioPlaying
                  ? 'bg-teal-700 text-white'
                  : 'bg-slate-800 text-slate-200 hover:bg-slate-700'
              }`}
              aria-label="پخش صوتی اسلاید"
            >
              <Volume2 className="w-4 h-4" />
              <span className="hidden sm:inline">
                {quickAudioLoading ? 'صبر کنید...' : quickAudioPlaying ? 'توقف صوت' : 'پخش صوتی'}
              </span>
            </button>
            <button
              type="button"
              onClick={() => setShowFullscreenNotes((v) => !v)}
              className={`min-h-[44px] px-3 rounded-lg text-xs font-medium flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 ${
                showFullscreenNotes
                  ? 'bg-teal-700 text-white'
                  : 'bg-slate-800 text-slate-200 hover:bg-slate-700'
              }`}
              aria-label="نمایش متن سخنرانی"
            >
              <Mic className="w-4 h-4" />
              <span className="hidden sm:inline">متن سخنرانی</span>
            </button>
            <button
              type="button"
              onClick={() => setIsFullscreen(false)}
              className="min-h-[44px] px-3 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-medium flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
              aria-label="خروج از تمام‌صفحه"
            >
              <Minimize2 className="w-4 h-4" />
              <span className="hidden sm:inline">خروج</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={`min-h-screen bg-slate-50 text-slate-900 flex flex-col ${viewMode === 'studio' ? 'pb-20 md:pb-0' : ''}`}>
      {/* Top Bar Contract: Non-sticky on mobile (keeps sticky height <15%), sticky on md+ */}
      <header className="bg-white border-b border-slate-200 relative md:sticky md:top-0 z-30">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-3 flex items-center justify-between gap-3 md:gap-8">
          {/* Zone 1: Single text element wordmark */}
          <button
            type="button"
            onClick={() => {
              setCurrentIndex(0);
              setViewMode('studio');
            }}
            className="text-sm sm:text-base md:text-lg font-extrabold tracking-tight text-slate-900 whitespace-nowrap truncate cursor-pointer min-h-[40px] flex items-center"
          >
            سلول‌های بنیادی در درمان سرطان
          </button>

          {/* Zone 2: 5 concise single-line text nav links (Desktop) */}
          <nav className="hidden lg:flex items-center gap-6 text-sm font-medium text-slate-600">
            <button
              type="button"
              onClick={() => jumpToLayout('cover')}
              className="hover:text-teal-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              صفحه عنوان
            </button>
            <button
              type="button"
              onClick={() => jumpToLayout('diagram-fig1')}
              className="hover:text-teal-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              نمودارهای علمی
            </button>
            <button
              type="button"
              onClick={() => jumpToLayout('table-1')}
              className="hover:text-teal-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              جداول بالینی
            </button>
            <button
              type="button"
              onClick={() => jumpToLayout('references')}
              className="hover:text-teal-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              منابع مقاله
            </button>
            <button
              type="button"
              onClick={() => setViewMode('library')}
              className={`transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                viewMode === 'library'
                  ? 'text-teal-700 font-bold'
                  : 'hover:text-teal-700'
              }`}
            >
              کتابخانه فایل‌ها
            </button>
          </nav>

          {/* Zone 3: 1 primary CTA */}
          <div className="shrink-0">
            <button
              type="button"
              onClick={handleDownloadPptx}
              disabled={isExportingPptx}
              className="px-3 sm:px-4 min-h-[42px] text-xs sm:text-sm font-semibold text-white bg-teal-700 hover:bg-teal-800 disabled:opacity-60 rounded-lg transition-colors flex items-center gap-1.5 sm:gap-2 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="w-4 h-4" />
              <span className="sm:hidden">{isExportingPptx ? 'در حال ساخت...' : 'فایل پاورپوینت'}</span>
              <span className="hidden sm:inline">
                {isExportingPptx ? 'در حال ساخت فایل...' : 'دانلود پاورپوینت (.pptx)'}
              </span>
            </button>
          </div>
        </div>
      </header>

      {/* Workspace Control Toolbar */}
      <section className="bg-white border-b border-slate-200">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-3 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
          {/* Edition Switcher */}
          <div className="flex flex-wrap items-center justify-between sm:justify-start gap-3">
            <div className="grid grid-cols-2 sm:flex items-center gap-1 p-1 bg-slate-100 rounded-lg w-full sm:w-auto">
              <button
                type="button"
                onClick={() => handleEditionChange('class')}
                className={`px-2.5 sm:px-3 min-h-[40px] text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  edition === 'class'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                ارائه کلاسی (۲۵ اسلاید)
              </button>
              <button
                type="button"
                onClick={() => handleEditionChange('full')}
                className={`px-2.5 sm:px-3 min-h-[40px] text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  edition === 'full'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                جامع مقاله (۳۴ اسلاید)
              </button>
            </div>

            <div className="hidden md:flex items-center gap-2 text-xs text-slate-500 tabular-nums">
              <span>{slides.length} اسلاید</span>
              <span aria-hidden="true">·</span>
              <span>زمان ارائه حدود {totalMinutes} دقیقه</span>
            </div>
          </div>

          {/* View Mode & Presentation Tools */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="grid grid-cols-2 sm:flex items-center gap-1 p-1 bg-slate-100 rounded-lg flex-1 sm:flex-initial">
              <button
                type="button"
                onClick={() => setViewMode('studio')}
                className={`px-2.5 sm:px-3 min-h-[40px] text-xs font-medium rounded-md flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  viewMode === 'studio'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Presentation className="w-3.5 h-3.5" />
                <span>نمای ارائه</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode('grid')}
                className={`px-2.5 sm:px-3 min-h-[40px] text-xs font-medium rounded-md flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  viewMode === 'grid'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Grid className="w-3.5 h-3.5" />
                <span>نمای شبکه‌ای</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode('av')}
                className={`px-2.5 sm:px-3 min-h-[40px] text-xs font-medium rounded-md flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  viewMode === 'av'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Volume2 className="w-3.5 h-3.5 text-teal-700" />
                <span>صوتی و ویدئویی</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode('content-studio')}
                className={`px-2.5 sm:px-3 min-h-[40px] text-xs font-medium rounded-md flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  viewMode === 'content-studio'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Wand2 className="w-3.5 h-3.5 text-teal-700" />
                <span>استودیوی محتوا</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode('library')}
                className={`col-span-2 sm:col-span-1 px-2.5 sm:px-3 min-h-[40px] text-xs font-medium rounded-md flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  viewMode === 'library'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <FolderOpen className="w-3.5 h-3.5 text-teal-700" />
                <span>کتابخانه فایل‌ها</span>
              </button>
            </div>

            <button
              type="button"
              onClick={handleDownloadTxt}
              className="px-3.5 min-h-[42px] text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <FileText className="w-3.5 h-3.5" />
              <span>متن سخنرانی (.txt)</span>
            </button>

            <button
              type="button"
              onClick={() => setIsFullscreen(true)}
              className="hidden sm:flex px-3.5 min-h-[42px] text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Maximize2 className="w-3.5 h-3.5" />
              <span>پخش تمام‌صفحه کلاس</span>
            </button>
          </div>
        </div>
      </section>

      {exportError && (
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 pt-3 w-full">
          <div className="bg-rose-50 border border-rose-200 text-rose-800 rounded-lg px-4 py-2.5 text-xs">
            {exportError}
          </div>
        </div>
      )}

      {/* Main Content */}
      <main className="flex-1 max-w-[1440px] w-full mx-auto px-3 sm:px-6 py-4 sm:py-5">
        {viewMode === 'library' ? (
          <FileLibraryView />
        ) : viewMode === 'content-studio' ? (
          <ContentStudioView onOpenLibrary={() => setViewMode('library')} />
        ) : viewMode === 'av' ? (
          <AudioVideoStudio
            slides={slides}
            currentIndex={currentIndex}
            onSelectIndex={setCurrentIndex}
            editionLabel={editionLabel}
            onOpenLibrary={() => setViewMode('library')}
          />
        ) : viewMode === 'grid' ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4 sm:gap-5">
            {slides.map((s, idx) => {
              const isActive = idx === currentIndex;
              return (
                <div
                  key={s.id}
                  role="button"
                  tabIndex={0}
                  onClick={() => {
                    setCurrentIndex(idx);
                    setViewMode('studio');
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setCurrentIndex(idx);
                      setViewMode('studio');
                    }
                  }}
                  className={`text-right rounded-xl border bg-white overflow-hidden transition-all cursor-pointer flex flex-col focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 ${
                    isActive
                      ? 'border-teal-600 ring-2 ring-teal-600/20'
                      : 'border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <div className="w-full border-b border-slate-100 bg-slate-50 pointer-events-none">
                    <ScaledSlidePreview
                      slide={s}
                      totalSlides={slides.length}
                      editionLabel={editionLabel}
                    />
                  </div>
                  <div className="p-3.5 flex items-center justify-between gap-2 min-h-[56px]">
                    <div className="min-w-0">
                      <div className="text-[11px] text-teal-800 font-medium">{s.chapter}</div>
                      <div className="text-xs font-bold text-slate-900 truncate mt-0.5">
                        {s.number}. {s.title}
                      </div>
                    </div>
                    <span className="text-[11px] text-slate-500 tabular-nums shrink-0">
                      {s.durationSec} ثانیه
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5 items-start">
            {/* Mobile & Tablet Horizontal Slide Selector Strip (< lg) */}
            <div className="lg:hidden bg-white border border-slate-200 rounded-xl p-2.5">
              <div className="flex items-center justify-between text-xs text-slate-600 px-1 pb-2">
                <span className="font-bold text-slate-800">انتخاب سریع اسلاید</span>
                <span className="tabular-nums text-[11px] text-slate-500">
                  اسلاید {currentSlide.number} از {slides.length} · برای تغییر صفحه بکشید
                </span>
              </div>
              <div
                ref={mobileStripRef}
                className="flex items-center gap-2 overflow-x-auto pb-1"
              >
                {slides.map((s, idx) => {
                  const active = idx === currentIndex;
                  return (
                    <button
                      key={s.id}
                      data-slide-idx={idx}
                      type="button"
                      onClick={() => setCurrentIndex(idx)}
                      className={`min-h-[44px] px-3 py-2 rounded-lg border text-right shrink-0 transition-colors cursor-pointer flex items-center gap-2 ${
                        active
                          ? 'bg-slate-900 text-white border-slate-900'
                          : 'bg-slate-50 text-slate-800 border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      <span
                        className={`text-xs font-scientific font-bold tabular-nums ${
                          active ? 'text-teal-400' : 'text-teal-700'
                        }`}
                      >
                        {String(s.number).padStart(2, '0')}
                      </span>
                      <span className="text-xs font-medium max-w-[140px] truncate">{s.title}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Desktop Vertical Slide Rail Sidebar (lg+) */}
            <aside className="hidden lg:flex lg:col-span-3 bg-white border border-slate-200 rounded-xl overflow-hidden flex-col max-h-[calc(100vh-175px)]">
              <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between bg-slate-50">
                <h2 className="text-xs font-bold text-slate-800">فهرست اسلایدها</h2>
                <span className="text-[11px] text-slate-500 tabular-nums">
                  {slides.length} صفحه
                </span>
              </div>
              <div className="overflow-y-auto divide-y divide-slate-100">
                {slides.map((s, idx) => {
                  const active = idx === currentIndex;
                  return (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => setCurrentIndex(idx)}
                      className={`w-full text-right px-4 py-2.5 flex items-start gap-2.5 transition-colors cursor-pointer ${
                        active
                          ? 'bg-slate-900 text-white'
                          : 'bg-white text-slate-800 hover:bg-slate-50'
                      }`}
                    >
                      <span
                        className={`text-xs font-scientific font-bold tabular-nums mt-0.5 shrink-0 ${
                          active ? 'text-teal-400' : 'text-slate-400'
                        }`}
                      >
                        {String(s.number).padStart(2, '0')}
                      </span>
                      <div className="min-w-0 flex-1">
                        <div
                          className={`text-[10.5px] ${
                            active ? 'text-teal-300' : 'text-teal-700'
                          }`}
                        >
                          {s.chapter}
                        </div>
                        <div className="text-xs font-semibold truncate mt-0.5">{s.title}</div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </aside>

            {/* Center Stage + Speaker Notes */}
            <div className="lg:col-span-9 flex flex-col gap-4">
              {/* Responsive Slide Viewport: Natural height on mobile, crisp 16:9 on md+ */}
              <div
                onTouchStart={handleTouchStart}
                onTouchEnd={handleTouchEnd}
                className="w-full md:aspect-video rounded-xl border border-slate-200 bg-white shadow-sm overflow-hidden md:overflow-y-auto"
              >
                <SlideCanvas
                  slide={currentSlide}
                  totalSlides={slides.length}
                  editionLabel={editionLabel}
                />
              </div>

              {/* Desktop & Tablet Navigation Bar */}
              <div className="hidden md:flex bg-white border border-slate-200 rounded-xl px-4 py-3 flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={goPrev}
                    disabled={currentIndex === 0}
                    className="px-4 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-40 text-xs font-semibold text-slate-800 flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <ChevronRight className="w-4 h-4" />
                    <span>اسلاید قبلی</span>
                  </button>
                  <button
                    type="button"
                    onClick={goNext}
                    disabled={currentIndex === slides.length - 1}
                    className="px-4 py-2 rounded-lg bg-teal-700 hover:bg-teal-800 disabled:opacity-40 text-xs font-semibold text-white flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <span>اسلاید بعدی</span>
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                </div>

                <div className="text-xs text-slate-600 tabular-nums">
                  اسلاید <strong className="text-slate-900">{currentSlide.number}</strong> از{' '}
                  <strong className="text-slate-900">{slides.length}</strong>
                  <span className="mx-2 text-slate-300" aria-hidden="true">|</span>
                  <span className="text-slate-500">جابه‌جایی با کلیدهای جهت‌نما</span>
                </div>
              </div>

              {/* Dedicated Speaker Notes Panel */}
              <section className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5">
                <div className="flex flex-wrap items-center justify-between gap-2.5 pb-3 border-b border-slate-100">
                  <div className="flex items-center gap-2">
                    <Mic className="w-4 h-4 text-teal-700 shrink-0" />
                    <h3 className="text-xs sm:text-sm font-bold text-slate-900">
                      متن سخنرانی اسلاید {currentSlide.number}: {currentSlide.title}
                    </h3>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 sm:gap-3">
                    <span className="text-xs text-slate-500 tabular-nums">
                      زمان: {currentSlide.durationSec} ثانیه
                    </span>
                    <button
                      type="button"
                      onClick={() => void handleToggleQuickAudio()}
                      disabled={quickAudioLoading}
                      className={`px-3 min-h-[38px] rounded-lg text-xs font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 ${
                        quickAudioPlaying
                          ? 'bg-teal-700 text-white'
                          : 'bg-teal-50 text-teal-900 hover:bg-teal-100 border border-teal-200'
                      }`}
                    >
                      <Volume2 className="w-3.5 h-3.5" />
                      <span>
                        {quickAudioLoading
                          ? 'در حال تولید...'
                          : quickAudioPlaying
                          ? 'توقف صوت'
                          : 'پخش صوتی'}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={handleCopyNotes}
                      className="px-3 min-h-[38px] rounded-lg bg-slate-100 hover:bg-slate-200 text-xs font-medium text-slate-700 flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
                    >
                      {copiedNotes ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-teal-700" />
                          <span className="text-teal-800">کپی شد</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" />
                          <span>کپی متن</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>

                <p className="mt-3 text-sm md:text-[15px] text-slate-800 leading-8">
                  {currentSlide.speakerNotes}
                </p>

                {currentSlide.keyTerms && currentSlide.keyTerms.length > 0 && (
                  <div className="mt-4 pt-3 border-t border-slate-100 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                    <span className="font-semibold text-slate-700">کلیدواژه‌های کلیدی:</span>
                    {currentSlide.keyTerms.map((term, idx) => (
                      <React.Fragment key={term}>
                        <span className="text-teal-800 font-medium">{term}</span>
                        {idx < currentSlide.keyTerms!.length - 1 && (
                          <span aria-hidden="true">·</span>
                        )}
                      </React.Fragment>
                    ))}
                  </div>
                )}
              </section>
            </div>
          </div>
        )}
      </main>

      {/* Mobile Ergonomic Thumb-Zone Bottom Bar (<= 56px tall, single sticky bar on mobile < 9% viewport) */}
      {viewMode === 'studio' && (
        <div className="md:hidden fixed bottom-0 left-0 right-0 z-30 bg-white/95 backdrop-blur-md border-t border-slate-200 px-3 h-14 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={goPrev}
            disabled={currentIndex === 0}
            className="min-h-[44px] min-w-[78px] px-3 rounded-lg border border-slate-200 bg-white text-slate-800 disabled:opacity-40 text-xs font-semibold flex items-center justify-center gap-1 cursor-pointer"
          >
            <ChevronRight className="w-4 h-4" />
            <span>قبلی</span>
          </button>

          <div className="text-xs font-bold text-slate-800 tabular-nums">
            {currentSlide.number} / {slides.length}
          </div>

          <button
            type="button"
            onClick={goNext}
            disabled={currentIndex === slides.length - 1}
            className="min-h-[44px] min-w-[78px] px-3 rounded-lg bg-teal-700 text-white disabled:opacity-40 text-xs font-semibold flex items-center justify-center gap-1 cursor-pointer"
          >
            <span>بعدی</span>
            <ChevronLeft className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() => setIsFullscreen(true)}
            className="min-h-[44px] min-w-[44px] px-2.5 rounded-lg bg-slate-900 text-white flex items-center justify-center cursor-pointer"
            aria-label="پخش تمام‌صفحه"
            title="پخش تمام‌صفحه"
          >
            <Maximize2 className="w-4 h-4" />
          </button>
        </div>
      )}
    </div>
  );
}
