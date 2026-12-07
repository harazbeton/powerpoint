import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Copy,
  Check,
  Download,
  FileText,
  Grid,
  Maximize2,
  Minimize2,
  Mic,
  Presentation,
} from 'lucide-react';
import { CLASS_SLIDES } from './data/classSlides';
import { FULL_SLIDES } from './data/fullSlides';
import { EditionId, PresentationSlide } from './types/presentation';
import { SlideCanvas } from './components/SlideCanvas';
import { exportPresentationToPptx, exportSpeakerNotesTxt } from './utils/exportPptx';

type ViewMode = 'studio' | 'grid';

export default function App() {
  const [edition, setEdition] = useState<EditionId>('class');
  const [viewMode, setViewMode] = useState<ViewMode>('studio');
  const [currentIndex, setCurrentIndex] = useState<number>(0);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [showFullscreenNotes, setShowFullscreenNotes] = useState<boolean>(false);
  const [isExportingPptx, setIsExportingPptx] = useState<boolean>(false);
  const [exportError, setExportError] = useState<string | null>(null);
  const [copiedNotes, setCopiedNotes] = useState<boolean>(false);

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

  // Fullscreen Classroom Presentation View
  if (isFullscreen) {
    return (
      <div className="fixed inset-0 z-50 bg-slate-950 flex flex-col justify-between select-none">
        <div className="flex-1 min-h-0 flex items-center justify-center p-3 md:p-6">
          <div className="w-full max-w-[1280px] aspect-video rounded-xl overflow-hidden shadow-2xl border border-slate-800 bg-white">
            <SlideCanvas
              slide={currentSlide}
              totalSlides={slides.length}
              editionLabel={editionLabel}
            />
          </div>
        </div>

        {/* Toggleable Presenter Speech Cue Drawer */}
        {showFullscreenNotes && (
          <div className="mx-auto w-full max-w-4xl px-4 pb-2">
            <div className="bg-slate-900 border border-slate-700 rounded-xl p-4 text-slate-100">
              <div className="flex items-center justify-between text-xs text-teal-400 mb-1.5">
                <span className="font-bold">متن سخنرانی اسلاید {currentSlide.number}</span>
                <span className="tabular-nums">زمان پیشنهادی: {currentSlide.durationSec} ثانیه</span>
              </div>
              <p className="text-sm leading-relaxed text-slate-200">{currentSlide.speakerNotes}</p>
            </div>
          </div>
        )}

        {/* Minimal Fullscreen Control Bar */}
        <div className="bg-slate-900/95 border-t border-slate-800 px-6 py-3 flex items-center justify-between gap-4 text-slate-200">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={goPrev}
              disabled={currentIndex === 0}
              className="px-3.5 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-xs font-medium flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
            >
              <ChevronRight className="w-4 h-4" />
              <span>اسلاید قبلی</span>
            </button>
            <button
              type="button"
              onClick={goNext}
              disabled={currentIndex === slides.length - 1}
              className="px-3.5 py-2 rounded-lg bg-teal-700 hover:bg-teal-600 disabled:opacity-40 text-white text-xs font-medium flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
            >
              <span>اسلاید بعدی</span>
              <ChevronLeft className="w-4 h-4" />
            </button>
          </div>

          <div className="text-xs text-slate-400 tabular-nums hidden sm:block">
            اسلاید {currentSlide.number} از {slides.length} · {currentSlide.title}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowFullscreenNotes((v) => !v)}
              className={`px-3.5 py-2 rounded-lg text-xs font-medium flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 ${
                showFullscreenNotes
                  ? 'bg-teal-700 text-white'
                  : 'bg-slate-800 text-slate-200 hover:bg-slate-700'
              }`}
            >
              <Mic className="w-3.5 h-3.5" />
              <span>متن سخنرانی</span>
            </button>
            <button
              type="button"
              onClick={() => setIsFullscreen(false)}
              className="px-3.5 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-medium flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
            >
              <Minimize2 className="w-3.5 h-3.5" />
              <span>خروج</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      {/* Top Bar Contract: Exactly 3 zones separated by gap-8 */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-30">
        <div className="max-w-[1440px] mx-auto px-6 py-3.5 flex items-center justify-between gap-8">
          {/* Zone 1: Single text element wordmark */}
          <button
            type="button"
            onClick={() => {
              setCurrentIndex(0);
              setViewMode('studio');
            }}
            className="text-base md:text-lg font-extrabold tracking-tight text-slate-900 whitespace-nowrap shrink-0 cursor-pointer"
          >
            سلول‌های بنیادی در درمان سرطان
          </button>

          {/* Zone 2: 4 concise single-line text nav links */}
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
          </nav>

          {/* Zone 3: 1 primary CTA */}
          <div className="shrink-0">
            <button
              type="button"
              onClick={handleDownloadPptx}
              disabled={isExportingPptx}
              className="px-4 py-2 text-xs md:text-sm font-semibold text-white bg-teal-700 hover:bg-teal-800 disabled:opacity-60 rounded-lg transition-colors flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="w-4 h-4" />
              <span>{isExportingPptx ? 'در حال ساخت فایل...' : 'دانلود پاورپوینت (.pptx)'}</span>
            </button>
          </div>
        </div>
      </header>

      {/* Workspace Control Toolbar (below header) */}
      <section className="bg-white border-b border-slate-200">
        <div className="max-w-[1440px] mx-auto px-6 py-3 flex flex-wrap items-center justify-between gap-4">
          {/* Edition Switcher */}
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
              <button
                type="button"
                onClick={() => handleEditionChange('class')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  edition === 'class'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                نسخه ارائه کلاسی (۲۵ اسلاید)
              </button>
              <button
                type="button"
                onClick={() => handleEditionChange('full')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  edition === 'full'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                نسخه جامع کل مقاله (۳۴ اسلاید)
              </button>
            </div>

            <div className="hidden sm:flex items-center gap-2 text-xs text-slate-500 tabular-nums">
              <span>{slides.length} اسلاید</span>
              <span aria-hidden="true">·</span>
              <span>زمان ارائه حدود {totalMinutes} دقیقه</span>
            </div>
          </div>

          {/* View Mode & Presentation Tools */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
              <button
                type="button"
                onClick={() => setViewMode('studio')}
                className={`px-3 py-1.5 text-xs font-medium rounded-md flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  viewMode === 'studio'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Presentation className="w-3.5 h-3.5" />
                <span>نمای ارائه و سخنرانی</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode('grid')}
                className={`px-3 py-1.5 text-xs font-medium rounded-md flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  viewMode === 'grid'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Grid className="w-3.5 h-3.5" />
                <span>نمای شبکه‌ای</span>
              </button>
            </div>

            <button
              type="button"
              onClick={handleDownloadTxt}
              className="px-3.5 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <FileText className="w-3.5 h-3.5" />
              <span>متن سخنرانی (.txt)</span>
            </button>

            <button
              type="button"
              onClick={() => setIsFullscreen(true)}
              className="px-3.5 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Maximize2 className="w-3.5 h-3.5" />
              <span>پخش تمام‌صفحه کلاس</span>
            </button>
          </div>
        </div>
      </section>

      {exportError && (
        <div className="max-w-[1440px] mx-auto px-6 pt-3 w-full">
          <div className="bg-rose-50 border border-rose-200 text-rose-800 rounded-lg px-4 py-2.5 text-xs">
            {exportError}
          </div>
        </div>
      )}

      {/* Main Content */}
      <main className="flex-1 max-w-[1440px] w-full mx-auto px-4 md:px-6 py-5">
        {viewMode === 'grid' ? (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
            {slides.map((s, idx) => {
              const isActive = idx === currentIndex;
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => {
                    setCurrentIndex(idx);
                    setViewMode('studio');
                  }}
                  className={`text-right rounded-xl border bg-white overflow-hidden transition-all cursor-pointer flex flex-col ${
                    isActive
                      ? 'border-teal-600 ring-2 ring-teal-600/20'
                      : 'border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <div className="aspect-video w-full border-b border-slate-100 overflow-hidden bg-slate-50 pointer-events-none">
                    <div className="w-full h-full">
                      <SlideCanvas
                        slide={s}
                        totalSlides={slides.length}
                        editionLabel={editionLabel}
                        compact
                      />
                    </div>
                  </div>
                  <div className="p-3.5 flex items-center justify-between gap-2">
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
                </button>
              );
            })}
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            {/* Slide Rail Sidebar (Right side in RTL) */}
            <aside className="lg:col-span-3 bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col lg:max-h-[calc(100vh-175px)]">
              <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between bg-slate-50">
                <h2 className="text-xs font-bold text-slate-800">فهرست اسلایدها</h2>
                <span className="text-[11px] text-slate-500 tabular-nums">
                  {slides.length} صفحه
                </span>
              </div>
              <div className="overflow-y-auto divide-y divide-slate-100 max-h-64 lg:max-h-none">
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
              {/* 16:9 Slide Viewport */}
              <div className="w-full aspect-video rounded-xl border border-slate-200 bg-white shadow-sm overflow-hidden">
                <SlideCanvas
                  slide={currentSlide}
                  totalSlides={slides.length}
                  editionLabel={editionLabel}
                />
              </div>

              {/* Slide Navigation Bar */}
              <div className="bg-white border border-slate-200 rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-3">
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
              <section className="bg-white border border-slate-200 rounded-xl p-5">
                <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100">
                  <div className="flex items-center gap-2">
                    <Mic className="w-4 h-4 text-teal-700" />
                    <h3 className="text-sm font-bold text-slate-900">
                      متن سخنرانی اسلاید {currentSlide.number}: {currentSlide.title}
                    </h3>
                  </div>

                  <div className="flex items-center gap-4">
                    <span className="text-xs text-slate-500 tabular-nums">
                      زمان پیشنهادی: {currentSlide.durationSec} ثانیه
                    </span>
                    <button
                      type="button"
                      onClick={handleCopyNotes}
                      className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-xs font-medium text-slate-700 flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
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

                <p className="mt-3.5 text-sm md:text-[15px] text-slate-800 leading-8">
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
    </div>
  );
}
