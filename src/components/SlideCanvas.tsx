import React, { useEffect, useRef, useState } from 'react';
import { PresentationSlide } from '../types/presentation';
import {
  ALL_REFERENCES,
  PRESENTATION_META,
  TABLE_1_ROWS,
  TABLE_2_ROWS,
} from '../data/articleData';
import { Figure1Diagram, Figure2Diagram, Figure3Diagram } from './ScientificDiagrams';

interface SlideCanvasProps {
  slide: PresentationSlide;
  totalSlides: number;
  editionLabel: string;
  /** When true, forces fixed 960x540 desktop layout for proportional thumbnail scaling */
  forceVirtualStage?: boolean;
}

const ACCENT_SURFACE: Record<string, string> = {
  teal: 'bg-teal-50/70 border-teal-200 text-slate-800',
  cobalt: 'bg-blue-50/60 border-blue-200 text-slate-800',
  rose: 'bg-rose-50/60 border-rose-200 text-slate-800',
  amber: 'bg-amber-50/60 border-amber-200 text-slate-800',
  slate: 'bg-slate-50 border-slate-200 text-slate-800',
};

const ACCENT_HEADING: Record<string, string> = {
  teal: 'text-teal-900',
  cobalt: 'text-blue-950',
  rose: 'text-rose-900',
  amber: 'text-amber-900',
  slate: 'text-slate-900',
};

export const SlideCanvas: React.FC<SlideCanvasProps> = ({
  slide,
  totalSlides,
  editionLabel,
  forceVirtualStage = false,
}) => {
  // Slide 1: Pure White Blank Slide
  if (slide.layout === 'blank') {
    return (
      <div
        className={`w-full bg-white flex items-center justify-center select-none ${
          forceVirtualStage ? 'h-full' : 'min-h-[210px] md:h-full'
        }`}
        aria-label="اسلاید اول: صفحه سفید ابتدایی"
      />
    );
  }

  // Slide 2: Bismillah / Be Nam-e Khoda
  if (slide.layout === 'bismillah') {
    return (
      <div
        className={`w-full bg-gradient-to-br from-slate-50 via-white to-teal-50/40 flex flex-col items-center justify-center p-5 sm:p-8 relative overflow-hidden ${
          forceVirtualStage ? 'h-full' : 'min-h-[260px] md:h-full'
        }`}
      >
        <div className="w-full max-w-2xl border border-slate-200/90 bg-white/90 rounded-2xl p-6 sm:p-10 md:p-14 text-center shadow-sm relative">
          <div className="mx-auto w-20 sm:w-24 h-px bg-teal-600/40 mb-5 sm:mb-8" />
          <p className="font-calligraphy text-4xl sm:text-5xl md:text-7xl font-bold text-slate-900 tracking-normal leading-tight">
            به نام خدا
          </p>
          <p className="mt-3 sm:mt-5 text-sm sm:text-base md:text-lg text-teal-800 font-medium">
            بسم‌الله الرحمن الرحیم
          </p>
          <div className="mx-auto w-20 sm:w-24 h-px bg-teal-600/40 mt-5 sm:mt-8 mb-4 sm:mb-6" />
          <p className="text-xs sm:text-sm text-slate-500">
            {PRESENTATION_META.topic} · {PRESENTATION_META.semester}
          </p>
        </div>
      </div>
    );
  }

  // Slide 3: Cover Slide with Professor & Group Members
  if (slide.layout === 'cover') {
    return (
      <div
        className={`w-full bg-slate-950 text-white flex flex-col justify-between p-5 sm:p-8 md:p-12 relative overflow-hidden ${
          forceVirtualStage ? 'h-full' : 'min-h-[300px] md:h-full'
        }`}
      >
        <svg
          className="absolute left-0 top-0 h-full w-1/2 opacity-15 pointer-events-none"
          viewBox="0 0 400 400"
          fill="none"
          aria-hidden="true"
        >
          <circle cx="140" cy="200" r="140" stroke="#2DD4BF" strokeWidth="1" />
          <circle cx="140" cy="200" r="95" stroke="#38BDF8" strokeWidth="1" strokeDasharray="4 4" />
          <circle cx="140" cy="200" r="48" stroke="#2DD4BF" strokeWidth="1.5" />
        </svg>

        <div className="relative z-10 flex flex-wrap items-center justify-between gap-2 text-[11px] sm:text-xs text-slate-400 border-b border-slate-800 pb-3 sm:pb-4">
          <span>ارائه کلاسی · {editionLabel}</span>
          <span>{PRESENTATION_META.semester}</span>
        </div>

        <div className="relative z-10 my-auto py-4 max-w-4xl">
          <p className="text-xs sm:text-sm font-medium text-teal-400 mb-2 sm:mb-3">موضوع ارائه</p>
          <h1 className="text-2xl sm:text-3xl md:text-5xl font-extrabold text-white leading-tight text-balance">
            {slide.title}
          </h1>
          {slide.subtitle && (
            <p className="mt-3 sm:mt-4 text-sm sm:text-base md:text-xl text-slate-300 leading-relaxed max-w-3xl">
              {slide.subtitle}
            </p>
          )}
        </div>

        <div className="relative z-10 grid grid-cols-1 md:grid-cols-12 gap-3 sm:gap-4 pt-4 sm:pt-5 border-t border-slate-800 items-end">
          <div className="md:col-span-4">
            <div className="text-[11px] sm:text-xs text-slate-400 mb-0.5 sm:mb-1">استاد مربوطه</div>
            <div className="text-sm sm:text-base md:text-lg font-bold text-teal-300">
              {PRESENTATION_META.professor}
            </div>
          </div>
          <div className="md:col-span-8">
            <div className="text-[11px] sm:text-xs text-slate-400 mb-1">اعضای گروه ارائه</div>
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs sm:text-sm md:text-base font-medium text-slate-100">
              {PRESENTATION_META.members.map((member, idx) => (
                <React.Fragment key={member}>
                  <span>{member}</span>
                  {idx < PRESENTATION_META.members.length - 1 && (
                    <span className="text-teal-500" aria-hidden="true">·</span>
                  )}
                </React.Fragment>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Closing Video Slide
  if (slide.layout === 'video-closing') {
    return (
      <div
        className={`w-full bg-white flex flex-col justify-between p-4 sm:p-6 md:p-9 ${
          forceVirtualStage ? 'h-full' : 'min-h-[300px] md:h-full'
        }`}
      >
        <div className="flex items-start justify-between gap-2 border-b border-slate-200 pb-3">
          <div>
            <h2 className="text-lg sm:text-xl md:text-2xl font-bold text-slate-900">{slide.title}</h2>
            {slide.subtitle && <p className="text-xs sm:text-sm text-slate-500 mt-0.5">{slide.subtitle}</p>}
          </div>
          <span className="text-xs text-slate-400 tabular-nums shrink-0">
            اسلاید {slide.number} از {totalSlides}
          </span>
        </div>

        <div className="flex-1 min-h-0 flex items-center justify-center py-4">
          <div className="w-full max-w-2xl aspect-video rounded-xl overflow-hidden border border-slate-200 bg-black shadow-sm">
            <video
              src={PRESENTATION_META.closingVideoUrl}
              controls
              playsInline
              preload="metadata"
              className="w-full h-full object-contain"
            >
              مرورگر شما از پخش ویدیو پشتیبانی نمی‌کند.
            </video>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] sm:text-xs text-slate-500 border-t border-slate-200 pt-3">
          <span>استاد: {PRESENTATION_META.professor}</span>
          <span>اعضای گروه: {PRESENTATION_META.members.join(' · ')}</span>
        </div>
      </div>
    );
  }

  // Q&A Slide
  if (slide.layout === 'qa') {
    return (
      <div
        className={`w-full bg-gradient-to-br from-slate-900 via-slate-950 to-teal-950 text-white flex flex-col justify-between p-6 sm:p-8 md:p-12 ${
          forceVirtualStage ? 'h-full' : 'min-h-[300px] md:h-full'
        }`}
      >
        <div className="flex items-center justify-between text-xs text-slate-400">
          <span>جمع‌بندی و گفت‌وگوی علمی</span>
          <span className="tabular-nums">اسلاید {slide.number} از {totalSlides}</span>
        </div>

        <div className="my-auto py-6 text-center max-w-2xl mx-auto">
          <h2 className="text-2xl sm:text-3xl md:text-5xl font-extrabold text-white mb-3 sm:mb-4">{slide.title}</h2>
          <p className="text-sm sm:text-base md:text-lg text-teal-200 leading-relaxed mb-6 sm:mb-8">{slide.subtitle}</p>
          <div className="inline-block border border-slate-700 bg-slate-900/70 rounded-xl px-4 sm:px-6 py-3 sm:py-4 text-xs sm:text-sm text-slate-300 leading-relaxed">
            منبع اصلی: مقاله مروری «نقش سلول‌های بنیادی در درمان سرطان و سلول‌های بنیادی سرطانی» (۱۲۷ مرجع علمی)
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] sm:text-xs text-slate-400 border-t border-slate-800 pt-4">
          <span>{PRESENTATION_META.professor} · {PRESENTATION_META.semester}</span>
          <span>{PRESENTATION_META.members.join(' · ')}</span>
        </div>
      </div>
    );
  }

  // Standard Structured Slide Shell
  const renderBody = () => {
    switch (slide.layout) {
      case 'agenda': {
        return (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 sm:gap-4 flex-1 content-center">
            {slide.blocks?.map((block, idx) => (
              <div
                key={idx}
                className={`rounded-xl border p-3.5 sm:p-4 md:p-5 ${ACCENT_SURFACE[block.accent || 'slate']}`}
              >
                <h3 className={`text-sm sm:text-base font-bold mb-2 ${ACCENT_HEADING[block.accent || 'slate']}`}>
                  {block.heading}
                </h3>
                <ul className="space-y-1.5 text-xs sm:text-sm text-slate-700 list-disc pr-4 leading-relaxed">
                  {block.items.map((item, i) => (
                    <li key={i}>{item}</li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        );
      }

      case 'comparison': {
        if (!slide.comparison) return null;
        return (
          <div className="flex flex-col gap-3 flex-1 min-h-0 justify-between">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 sm:gap-4 flex-1">
              <div className={`rounded-xl border p-3.5 sm:p-4 md:p-5 ${ACCENT_SURFACE[slide.comparison.leftAccent]}`}>
                <h3 className={`text-sm sm:text-base md:text-lg font-bold mb-2.5 pb-2 border-b border-black/10 ${ACCENT_HEADING[slide.comparison.leftAccent]}`}>
                  {slide.comparison.leftTitle}
                </h3>
                <ul className="space-y-2 text-xs sm:text-sm text-slate-700 list-disc pr-4 leading-relaxed">
                  {slide.comparison.leftItems.map((item, idx) => (
                    <li key={idx}>{item}</li>
                  ))}
                </ul>
              </div>

              <div className={`rounded-xl border p-3.5 sm:p-4 md:p-5 ${ACCENT_SURFACE[slide.comparison.rightAccent]}`}>
                <h3 className={`text-sm sm:text-base md:text-lg font-bold mb-2.5 pb-2 border-b border-black/10 ${ACCENT_HEADING[slide.comparison.rightAccent]}`}>
                  {slide.comparison.rightTitle}
                </h3>
                <ul className="space-y-2 text-xs sm:text-sm text-slate-700 list-disc pr-4 leading-relaxed">
                  {slide.comparison.rightItems.map((item, idx) => (
                    <li key={idx}>{item}</li>
                  ))}
                </ul>
              </div>
            </div>
            {slide.takeaway && (
              <div className="bg-slate-900 text-slate-100 rounded-lg px-3.5 sm:px-4 py-2.5 text-xs sm:text-sm font-medium leading-relaxed">
                {slide.takeaway}
              </div>
            )}
          </div>
        );
      }

      case 'two-column': {
        return (
          <div className="flex flex-col gap-3 flex-1 min-h-0 justify-between">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 sm:gap-4 flex-1">
              {slide.blocks?.map((block, idx) => (
                <div
                  key={idx}
                  className={`rounded-xl border p-3.5 sm:p-4 md:p-5 flex flex-col ${ACCENT_SURFACE[block.accent || 'slate']}`}
                >
                  <h3 className={`text-sm sm:text-base font-bold mb-2 pb-2 border-b border-black/10 ${ACCENT_HEADING[block.accent || 'slate']}`}>
                    {block.heading}
                  </h3>
                  <ul className="space-y-1.5 sm:space-y-2 text-xs sm:text-sm text-slate-700 list-disc pr-4 leading-relaxed">
                    {block.items.map((item, i) => (
                      <li key={i}>{item}</li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
            {slide.takeaway && (
              <div className="bg-slate-900 text-slate-100 rounded-lg px-3.5 sm:px-4 py-2.5 text-xs sm:text-sm font-medium leading-relaxed">
                {slide.takeaway}
              </div>
            )}
          </div>
        );
      }

      case 'content': {
        return (
          <div className="flex flex-col gap-3 flex-1 min-h-0 justify-between">
            {slide.metrics && slide.metrics.length > 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 sm:gap-3">
                {slide.metrics.map((m, idx) => (
                  <div key={idx} className="bg-slate-50 border border-slate-200 rounded-lg px-3.5 py-2.5">
                    <div className="text-base sm:text-lg md:text-xl font-extrabold text-teal-800 tabular-nums">{m.value}</div>
                    <div className="text-xs font-bold text-slate-900 mt-0.5">{m.label}</div>
                    {m.detail && <div className="text-[11px] text-slate-600 mt-0.5 leading-snug">{m.detail}</div>}
                  </div>
                ))}
              </div>
            )}

            <div className="grid grid-cols-1 gap-3 flex-1">
              {slide.blocks?.map((block, idx) => (
                <div
                  key={idx}
                  className={`rounded-xl border p-3.5 sm:p-4 ${ACCENT_SURFACE[block.accent || 'slate']}`}
                >
                  <h3 className={`text-sm sm:text-base font-bold mb-2 ${ACCENT_HEADING[block.accent || 'slate']}`}>
                    {block.heading}
                  </h3>
                  <ul className="space-y-1.5 text-xs sm:text-sm text-slate-700 list-disc pr-4 leading-relaxed">
                    {block.items.map((item, i) => (
                      <li key={i}>{item}</li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>

            {slide.takeaway && (
              <div className="bg-slate-900 text-slate-100 rounded-lg px-3.5 sm:px-4 py-2.5 text-xs sm:text-sm font-medium leading-relaxed">
                {slide.takeaway}
              </div>
            )}
          </div>
        );
      }

      case 'diagram-fig1':
        return <Figure1Diagram />;

      case 'diagram-fig2':
        return <Figure2Diagram />;

      case 'diagram-fig3':
        return <Figure3Diagram />;

      case 'table-1': {
        const start = slide.dataRange?.start ?? 0;
        const end = slide.dataRange?.end ?? TABLE_1_ROWS.length;
        const rows = TABLE_1_ROWS.slice(start, end);
        return (
          <div className="flex flex-col gap-2.5 flex-1 min-h-0 justify-between">
            {/* Mobile Card View (< sm) unless forced virtual desktop stage */}
            {!forceVirtualStage && (
              <div className="grid grid-cols-1 gap-2.5 sm:hidden">
                {rows.map((r, idx) => (
                  <div key={idx} className="rounded-lg border border-slate-200 bg-slate-50/80 p-3 space-y-1.5">
                    <div className="flex items-center justify-between gap-2 border-b border-slate-200 pb-1.5">
                      <span className="text-xs font-bold text-slate-900">
                        {r.authors} <span className="text-teal-700 font-normal">{r.ref}</span>
                      </span>
                      <span className="text-[11px] font-scientific font-semibold text-blue-800 tabular-nums">
                        {r.studyType} · {r.patients} بیمار
                      </span>
                    </div>
                    <div className="text-[11px] font-medium text-teal-800">{r.cancerType}</div>
                    <p className="text-xs text-slate-700 leading-relaxed">{r.conclusion}</p>
                  </div>
                ))}
              </div>
            )}

            {/* Tablet / Desktop Table View */}
            <div className={`${forceVirtualStage ? 'block' : 'hidden sm:block'} overflow-auto border border-slate-200 rounded-xl bg-white`}>
              <table className="w-full text-right border-collapse text-[11px] md:text-xs">
                <thead>
                  <tr className="bg-slate-900 text-white">
                    <th className="py-2 px-2.5 font-semibold whitespace-nowrap">نویسندگان</th>
                    <th className="py-2 px-2.5 font-semibold whitespace-nowrap">نوع سرطان</th>
                    <th className="py-2 px-2 font-semibold text-center whitespace-nowrap">بیماران</th>
                    <th className="py-2 px-2 font-semibold text-center whitespace-nowrap">مطالعه</th>
                    <th className="py-2 px-2.5 font-semibold">نتیجه‌گیری کلیدی</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {rows.map((r, idx) => (
                    <tr key={idx} className={idx % 2 === 0 ? 'bg-white' : 'bg-slate-50/70'}>
                      <td className="py-1.5 px-2.5 font-semibold text-slate-900 whitespace-nowrap">
                        {r.authors} <span className="text-teal-700 font-normal">{r.ref}</span>
                      </td>
                      <td className="py-1.5 px-2.5 text-slate-700">{r.cancerType}</td>
                      <td className="py-1.5 px-2 text-center font-scientific tabular-nums font-semibold text-slate-900">
                        {r.patients}
                      </td>
                      <td className="py-1.5 px-2 text-center font-scientific font-semibold text-blue-800">
                        {r.studyType}
                      </td>
                      <td className="py-1.5 px-2.5 text-slate-700 leading-snug">{r.conclusion}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {slide.tableLegend && (
              <div className="text-[11px] text-slate-600 bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 leading-relaxed">
                {slide.tableLegend}
              </div>
            )}
          </div>
        );
      }

      case 'table-2': {
        const start = slide.dataRange?.start ?? 0;
        const end = slide.dataRange?.end ?? TABLE_2_ROWS.length;
        const rows = TABLE_2_ROWS.slice(start, end);
        return (
          <div className="flex flex-col gap-2.5 flex-1 min-h-0 justify-between">
            {/* Mobile Card View (< sm) */}
            {!forceVirtualStage && (
              <div className="grid grid-cols-1 gap-2.5 sm:hidden">
                {rows.map((r, idx) => (
                  <div key={idx} className="rounded-lg border border-slate-200 bg-slate-50/80 p-3 space-y-1.5">
                    <div className="flex items-center justify-between gap-2 border-b border-slate-200 pb-1.5">
                      <span className="text-xs font-bold text-slate-900">
                        {r.authors} <span className="text-teal-700 font-normal">{r.ref}</span>
                      </span>
                      <span className="text-[11px] font-scientific font-semibold text-blue-800">
                        {r.mode} · {r.cancerType}
                      </span>
                    </div>
                    <div className="text-xs font-semibold text-slate-800">{r.technique}</div>
                    <p className="text-xs text-slate-700 leading-relaxed">{r.conclusion}</p>
                  </div>
                ))}
              </div>
            )}

            {/* Tablet / Desktop Table View */}
            <div className={`${forceVirtualStage ? 'block' : 'hidden sm:block'} overflow-auto border border-slate-200 rounded-xl bg-white`}>
              <table className="w-full text-right border-collapse text-[11px] md:text-xs">
                <thead>
                  <tr className="bg-slate-900 text-white">
                    <th className="py-2 px-2.5 font-semibold whitespace-nowrap">نویسندگان</th>
                    <th className="py-2 px-2 font-semibold text-center whitespace-nowrap">شرایط</th>
                    <th className="py-2 px-2.5 font-semibold whitespace-nowrap">نوع سرطان</th>
                    <th className="py-2 px-2.5 font-semibold">تکنیک پاکسازی</th>
                    <th className="py-2 px-2.5 font-semibold">نتیجه‌گیری</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {rows.map((r, idx) => (
                    <tr key={idx} className={idx % 2 === 0 ? 'bg-white' : 'bg-slate-50/70'}>
                      <td className="py-1.5 px-2.5 font-semibold text-slate-900 whitespace-nowrap">
                        {r.authors} <span className="text-teal-700 font-normal">{r.ref}</span>
                      </td>
                      <td className="py-1.5 px-2 text-center font-scientific font-semibold text-blue-800 whitespace-nowrap">
                        {r.mode}
                      </td>
                      <td className="py-1.5 px-2.5 text-slate-700 whitespace-nowrap">{r.cancerType}</td>
                      <td className="py-1.5 px-2.5 text-slate-800">{r.technique}</td>
                      <td className="py-1.5 px-2.5 text-slate-700 leading-snug">{r.conclusion}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {slide.tableLegend && (
              <div className="text-[11px] text-slate-600 bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 leading-relaxed">
                {slide.tableLegend}
              </div>
            )}
          </div>
        );
      }

      case 'references': {
        const start = slide.dataRange?.start ?? 0;
        const end = slide.dataRange?.end ?? ALL_REFERENCES.length;
        const refs = ALL_REFERENCES.slice(start, end);
        return (
          <div className="flex-1 min-h-0 overflow-auto border border-slate-200 rounded-xl bg-slate-50/70 p-3 md:p-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-x-5 gap-y-1.5">
              {refs.map((ref) => (
                <div
                  key={ref.num}
                  className="text-[11px] leading-snug text-slate-700 flex items-start gap-1.5 border-b border-slate-200/70 pb-1.5 min-w-0"
                >
                  <span className="font-scientific font-bold text-teal-800 shrink-0 tabular-nums">
                    [{ref.num}]
                  </span>
                  <span dir="auto" className="text-right break-words min-w-0">
                    {ref.text}
                  </span>
                </div>
              ))}
            </div>
          </div>
        );
      }

      default:
        return null;
    }
  };

  return (
    <div
      className={`w-full bg-white flex flex-col justify-between p-4 sm:p-6 md:p-8 ${
        forceVirtualStage ? 'h-full' : 'md:h-full'
      }`}
    >
      {/* Top Slide Header */}
      <div className="flex items-start justify-between gap-3 border-b border-slate-200 pb-2.5 sm:pb-3 mb-3 shrink-0">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 text-[11px] font-medium text-teal-800 mb-1">
            <span>{slide.chapter}</span>
            <span aria-hidden="true">·</span>
            <span className="text-slate-500">{editionLabel}</span>
          </div>
          <h2 className="text-base sm:text-xl md:text-2xl font-extrabold text-slate-900 leading-snug text-balance">
            {slide.title}
          </h2>
          {slide.subtitle && (
            <p className="text-xs sm:text-sm text-slate-600 mt-0.5 leading-snug">
              {slide.subtitle}
            </p>
          )}
        </div>

        <div className="text-left shrink-0 text-xs text-slate-500 tabular-nums pt-0.5">
          {slide.number} / {totalSlides}
        </div>
      </div>

      {/* Main Content Area */}
      <div className="flex-1 min-h-0 flex flex-col">{renderBody()}</div>

      {/* Quiet Slide Footer */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-[10.5px] text-slate-400 border-t border-slate-100 pt-2 mt-3 shrink-0">
        <span>{PRESENTATION_META.topic}</span>
        <span>{PRESENTATION_META.professor} · {PRESENTATION_META.semester}</span>
      </div>
    </div>
  );
};

interface ScaledSlidePreviewProps {
  slide: PresentationSlide;
  totalSlides: number;
  editionLabel: string;
}

/**
 * Renders a true proportional 960x540 16:9 thumbnail preview scaled cleanly to any card container width.
 */
export const ScaledSlidePreview: React.FC<ScaledSlidePreviewProps> = ({
  slide,
  totalSlides,
  editionLabel,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState<number>(0.35);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const updateScale = () => {
      const width = el.clientWidth;
      if (width > 0) {
        setScale(width / 960);
      }
    };

    updateScale();
    const observer = new ResizeObserver(updateScale);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={containerRef}
      className="relative w-full aspect-video overflow-hidden bg-white select-none"
    >
      <div
        className="absolute top-0 right-0 origin-top-right pointer-events-none"
        style={{
          width: '960px',
          height: '540px',
          transform: `scale(${scale})`,
        }}
      >
        <SlideCanvas
          slide={slide}
          totalSlides={totalSlides}
          editionLabel={editionLabel}
          forceVirtualStage
        />
      </div>
    </div>
  );
};
