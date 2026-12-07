import { PresentationSlide } from '../types/presentation';
import {
  ALL_REFERENCES,
  PRESENTATION_META,
  TABLE_1_ROWS,
  TABLE_2_ROWS,
} from '../data/articleData';

function wrapRtlLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  return lines;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

export interface CanvasRenderOptions {
  editionLabel: string;
  totalSlides: number;
  subtitleText?: string;
  webcamVideo?: HTMLVideoElement | null;
}

/**
 * Renders any PresentationSlide cleanly onto a 1280x720 HD canvas for WebM video export and recording.
 */
export function renderSlideToCanvas(
  ctx: CanvasRenderingContext2D,
  slide: PresentationSlide,
  options: CanvasRenderOptions
): void {
  const W = 1280;
  const H = 720;
  ctx.save();
  ctx.direction = 'rtl';
  ctx.textBaseline = 'top';

  // 1. Blank white opening slide
  if (slide.layout === 'blank') {
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, W, H);
    drawOverlayExtras(ctx, options, W, H);
    ctx.restore();
    return;
  }

  // 2. Bismillah slide
  if (slide.layout === 'bismillah') {
    ctx.fillStyle = '#F8FAFC';
    ctx.fillRect(0, 0, W, H);

    drawRoundedRect(ctx, 260, 140, 760, 440, 22);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
    ctx.strokeStyle = '#CBD5E1';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.strokeStyle = '#0D9488';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(520, 210);
    ctx.lineTo(760, 210);
    ctx.stroke();

    ctx.fillStyle = '#0F172A';
    ctx.font = 'bold 74px Amiri, Vazirmatn, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('به نام خدا', W / 2, 245);

    ctx.fillStyle = '#0F766E';
    ctx.font = '600 26px Vazirmatn, sans-serif';
    ctx.fillText('بسم‌الله الرحمن الرحیم', W / 2, 360);

    ctx.beginPath();
    ctx.moveTo(520, 435);
    ctx.lineTo(760, 435);
    ctx.stroke();

    ctx.fillStyle = '#64748B';
    ctx.font = '500 18px Vazirmatn, sans-serif';
    ctx.fillText(`${PRESENTATION_META.topic} · ${PRESENTATION_META.semester}`, W / 2, 470);

    drawOverlayExtras(ctx, options, W, H);
    ctx.restore();
    return;
  }

  // 3. Cover slide
  if (slide.layout === 'cover') {
    ctx.fillStyle = '#090E1A';
    ctx.fillRect(0, 0, W, H);

    ctx.strokeStyle = 'rgba(45, 212, 191, 0.16)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(210, 360, 180, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(210, 360, 110, 0, Math.PI * 2);
    ctx.stroke();

    ctx.textAlign = 'right';
    ctx.fillStyle = '#94A3B8';
    ctx.font = '500 18px Vazirmatn, sans-serif';
    ctx.fillText(`ارائه کلاسی · ${options.editionLabel}`, W - 70, 48);

    ctx.textAlign = 'left';
    ctx.fillText(PRESENTATION_META.semester, 70, 48);

    ctx.strokeStyle = '#1E293B';
    ctx.beginPath();
    ctx.moveTo(70, 92);
    ctx.lineTo(W - 70, 92);
    ctx.stroke();

    ctx.textAlign = 'right';
    ctx.fillStyle = '#2DD4BF';
    ctx.font = '600 20px Vazirmatn, sans-serif';
    ctx.fillText('موضوع ارائه', W - 70, 175);

    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 50px Vazirmatn, sans-serif';
    const titleLines = wrapRtlLines(ctx, slide.title, 1080);
    titleLines.forEach((line, idx) => {
      ctx.fillText(line, W - 70, 220 + idx * 66);
    });

    if (slide.subtitle) {
      ctx.fillStyle = '#CBD5E1';
      ctx.font = '400 24px Vazirmatn, sans-serif';
      const subLines = wrapRtlLines(ctx, slide.subtitle, 1020);
      subLines.slice(0, 2).forEach((line, idx) => {
        ctx.fillText(line, W - 70, 365 + idx * 36);
      });
    }

    ctx.strokeStyle = '#1E293B';
    ctx.beginPath();
    ctx.moveTo(70, 520);
    ctx.lineTo(W - 70, 520);
    ctx.stroke();

    ctx.fillStyle = '#5EEAD4';
    ctx.font = 'bold 24px Vazirmatn, sans-serif';
    ctx.fillText(`استاد مربوطه: ${PRESENTATION_META.professor}`, W - 70, 550);

    ctx.fillStyle = '#E2E8F0';
    ctx.font = '500 20px Vazirmatn, sans-serif';
    ctx.fillText(`اعضای گروه: ${PRESENTATION_META.members.join(' · ')}`, W - 70, 600);

    drawOverlayExtras(ctx, options, W, H);
    ctx.restore();
    return;
  }

  // 4. Q&A and Video Closing slides
  if (slide.layout === 'qa' || slide.layout === 'video-closing') {
    const isDark = slide.layout === 'qa';
    ctx.fillStyle = isDark ? '#0F172A' : '#FFFFFF';
    ctx.fillRect(0, 0, W, H);

    ctx.textAlign = 'center';
    ctx.fillStyle = isDark ? '#FFFFFF' : '#0F172A';
    ctx.font = 'bold 46px Vazirmatn, sans-serif';
    ctx.fillText(slide.title, W / 2, 230);

    if (slide.subtitle) {
      ctx.fillStyle = isDark ? '#5EEAD4' : '#0F766E';
      ctx.font = '500 24px Vazirmatn, sans-serif';
      ctx.fillText(slide.subtitle, W / 2, 310);
    }

    ctx.fillStyle = isDark ? '#94A3B8' : '#64748B';
    ctx.font = '500 18px Vazirmatn, sans-serif';
    ctx.fillText(
      `${PRESENTATION_META.professor} · ${PRESENTATION_META.members.join(' · ')}`,
      W / 2,
      620
    );

    drawOverlayExtras(ctx, options, W, H);
    ctx.restore();
    return;
  }

  // Standard Slide Shell
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, W, H);

  ctx.textAlign = 'right';
  ctx.fillStyle = '#0F766E';
  ctx.font = '600 16px Vazirmatn, sans-serif';
  ctx.fillText(`${slide.chapter} · ${options.editionLabel}`, W - 64, 34);

  ctx.textAlign = 'left';
  ctx.fillStyle = '#64748B';
  ctx.font = '600 16px Vazirmatn, sans-serif';
  ctx.fillText(`${slide.number} / ${options.totalSlides}`, 64, 34);

  ctx.textAlign = 'right';
  ctx.fillStyle = '#0F172A';
  ctx.font = 'bold 28px Vazirmatn, sans-serif';
  const hLines = wrapRtlLines(ctx, slide.title, 1120);
  ctx.fillText(hLines[0] || slide.title, W - 64, 66);

  if (slide.subtitle) {
    ctx.fillStyle = '#475569';
    ctx.font = '400 17px Vazirmatn, sans-serif';
    ctx.fillText(slide.subtitle, W - 64, 108);
  }

  ctx.strokeStyle = '#E2E8F0';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(64, 144);
  ctx.lineTo(W - 64, 144);
  ctx.stroke();

  // Footer
  ctx.strokeStyle = '#F1F5F9';
  ctx.beginPath();
  ctx.moveTo(64, 668);
  ctx.lineTo(W - 64, 668);
  ctx.stroke();
  ctx.fillStyle = '#94A3B8';
  ctx.font = '400 14px Vazirmatn, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(PRESENTATION_META.topic, W - 64, 680);
  ctx.textAlign = 'left';
  ctx.fillText(`${PRESENTATION_META.professor} · ${PRESENTATION_META.semester}`, 64, 680);

  // Content Body
  ctx.textAlign = 'right';
  if (slide.layout === 'agenda' && slide.blocks) {
    slide.blocks.slice(0, 4).forEach((b, idx) => {
      const col = idx % 2;
      const row = Math.floor(idx / 2);
      const x = col === 0 ? 660 : 64;
      const y = 166 + row * 240;
      drawCardBlock(ctx, x, y, 556, 220, b.heading, b.items, b.accent || 'slate');
    });
  } else if (slide.layout === 'comparison' && slide.comparison) {
    const c = slide.comparison;
    drawCardBlock(ctx, 660, 166, 556, 420, c.rightTitle, c.rightItems, c.rightAccent);
    drawCardBlock(ctx, 64, 166, 556, 420, c.leftTitle, c.leftItems, c.leftAccent);
    if (slide.takeaway) {
      drawTakeawayBar(ctx, slide.takeaway, 604);
    }
  } else if (slide.layout === 'two-column' && slide.blocks) {
    slide.blocks.slice(0, 2).forEach((b, idx) => {
      const x = idx === 0 ? 660 : 64;
      const h = slide.takeaway ? 420 : 475;
      drawCardBlock(ctx, x, 166, 556, h, b.heading, b.items, b.accent || 'slate');
    });
    if (slide.takeaway) {
      drawTakeawayBar(ctx, slide.takeaway, 604);
    }
  } else if (slide.layout === 'content') {
    let yCur = 164;
    if (slide.metrics && slide.metrics.length > 0) {
      slide.metrics.slice(0, 3).forEach((m, idx) => {
        const x = 848 - idx * 392;
        drawRoundedRect(ctx, x, yCur, 368, 96, 10);
        ctx.fillStyle = '#F8FAFC';
        ctx.fill();
        ctx.strokeStyle = '#CBD5E1';
        ctx.stroke();
        ctx.fillStyle = '#0F766E';
        ctx.font = 'bold 22px Vazirmatn, sans-serif';
        ctx.fillText(m.value, x + 348, yCur + 14);
        ctx.fillStyle = '#0F172A';
        ctx.font = 'bold 15px Vazirmatn, sans-serif';
        ctx.fillText(m.label, x + 348, yCur + 46);
        if (m.detail) {
          ctx.fillStyle = '#475569';
          ctx.font = '400 13px Vazirmatn, sans-serif';
          ctx.fillText(m.detail.slice(0, 48), x + 348, yCur + 70);
        }
      });
      yCur += 114;
    }

    const blocks = slide.blocks || [];
    const maxBottom = slide.takeaway ? 596 : 646;
    const blockH =
      blocks.length > 0 ? (maxBottom - yCur - (blocks.length - 1) * 16) / blocks.length : 200;

    blocks.forEach((b, idx) => {
      const y = yCur + idx * (blockH + 16);
      drawCardBlock(ctx, 64, y, 1152, blockH, b.heading, b.items, b.accent || 'slate');
    });

    if (slide.takeaway) {
      drawTakeawayBar(ctx, slide.takeaway, 608);
    }
  } else if (slide.layout === 'table-1') {
    const rows = TABLE_1_ROWS.slice(slide.dataRange?.start ?? 0, slide.dataRange?.end ?? TABLE_1_ROWS.length);
    let y = 164;
    drawRoundedRect(ctx, 64, y, 1152, 40, 8);
    ctx.fillStyle = '#0F172A';
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 15px Vazirmatn, sans-serif';
    ctx.fillText('نویسندگان', 1196, y + 10);
    ctx.fillText('نوع سرطان', 960, y + 10);
    ctx.fillText('بیمار / نوع', 740, y + 10);
    ctx.fillText('نتیجه‌گیری', 590, y + 10);
    y += 46;

    rows.slice(0, 9).forEach((r, idx) => {
      const rowH = Math.min(48, Math.floor(420 / Math.max(rows.length, 1)));
      ctx.fillStyle = idx % 2 === 0 ? '#FFFFFF' : '#F8FAFC';
      ctx.fillRect(64, y, 1152, rowH);
      ctx.strokeStyle = '#E2E8F0';
      ctx.strokeRect(64, y, 1152, rowH);

      ctx.fillStyle = '#0F172A';
      ctx.font = 'bold 13.5px Vazirmatn, sans-serif';
      ctx.fillText(`${r.authors} ${r.ref}`, 1196, y + 12);
      ctx.fillStyle = '#334155';
      ctx.font = '400 13px Vazirmatn, sans-serif';
      ctx.fillText(r.cancerType.slice(0, 26), 960, y + 12);
      ctx.fillStyle = '#1D4ED8';
      ctx.fillText(`${r.studyType} · ${r.patients}`, 740, y + 12);
      ctx.fillStyle = '#334155';
      ctx.fillText(r.conclusion.slice(0, 62), 590, y + 12);
      y += rowH;
    });
  } else if (slide.layout === 'table-2') {
    const rows = TABLE_2_ROWS.slice(slide.dataRange?.start ?? 0, slide.dataRange?.end ?? TABLE_2_ROWS.length);
    let y = 164;
    drawRoundedRect(ctx, 64, y, 1152, 40, 8);
    ctx.fillStyle = '#0F172A';
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 15px Vazirmatn, sans-serif';
    ctx.fillText('نویسندگان', 1196, y + 10);
    ctx.fillText('شرایط / سرطان', 950, y + 10);
    ctx.fillText('تکنیک پاکسازی', 740, y + 10);
    ctx.fillText('نتیجه‌گیری', 410, y + 10);
    y += 46;

    rows.slice(0, 8).forEach((r, idx) => {
      const rowH = Math.min(52, Math.floor(420 / Math.max(rows.length, 1)));
      ctx.fillStyle = idx % 2 === 0 ? '#FFFFFF' : '#F8FAFC';
      ctx.fillRect(64, y, 1152, rowH);
      ctx.strokeStyle = '#E2E8F0';
      ctx.strokeRect(64, y, 1152, rowH);

      ctx.fillStyle = '#0F172A';
      ctx.font = 'bold 13.5px Vazirmatn, sans-serif';
      ctx.fillText(`${r.authors} ${r.ref}`, 1196, y + 14);
      ctx.fillStyle = '#1D4ED8';
      ctx.font = '400 13px Vazirmatn, sans-serif';
      ctx.fillText(`${r.mode} · ${r.cancerType}`, 950, y + 14);
      ctx.fillStyle = '#0F172A';
      ctx.fillText(r.technique.slice(0, 38), 740, y + 14);
      ctx.fillStyle = '#334155';
      ctx.fillText(r.conclusion.slice(0, 42), 410, y + 14);
      y += rowH;
    });
  } else if (slide.layout === 'diagram-fig1') {
    drawCardBlock(
      ctx,
      660,
      166,
      556,
      465,
      'مسیرهای تمایز اصلی (شکل ۱)',
      [
        'اندودرم: اپیتلیوم هپاتوپانکراس ← کندروسیت ← غضروف',
        'اندودرم: اپیتلیوم ← سلول استرومایی ← مغز استخوان',
        'اکتودرم: اپیتلیوم عصبی ← میوبلاست ← ماهیچه',
        'مزودرم: MSC ← استئوسیت ← استخوان',
        'مزودرم: خونساز / اندوتلیوم ← تنوسیت ← تاندون',
      ],
      'teal'
    );
    drawCardBlock(
      ctx,
      64,
      166,
      556,
      465,
      'چهار ناحیه انعطاف‌پذیری سلولی (A تا D)',
      [
        'A. انعطاف‌پذیری بین‌زایایی (Trans-germ-plasticity)',
        'B. زدایش تمایز (De-differentiation)',
        'C. تعیین مجدد پیش‌ساز (Trans-determination)',
        'D. تمایز متقاطع مستقیم (Trans-differentiation)',
      ],
      'cobalt'
    );
  } else if (slide.layout === 'diagram-fig2') {
    drawCardBlock(
      ctx,
      660,
      166,
      556,
      465,
      'مسیر ۱: جهش در سلول‌های بنیادی طبیعی',
      [
        'سلول‌های بنیادی طبیعی (خودنوزا) ← جهش ← سلول‌های بنیادی سرطانی (CSCs)',
        'تغییر در مسیرهای تکثیری با حفظ ظرفیت خودنوزایی',
        'شواهد AML: شباهت نشانگرهای LIC با HSC طبیعی',
      ],
      'teal'
    );
    drawCardBlock(
      ctx,
      64,
      166,
      556,
      465,
      'مسیر ۲: جهش در پیش‌سازهای محدودشده',
      [
        'پیش‌سازهای طبیعی ← جهش‌های متعدد انکوژنیک ← پیش‌سازهای جهش‌یافته',
        'کسب مجدد ویژگی خودنوزایی و تولید سلول‌های سرطانی نامنظم',
        'پیش‌نیاز: تجمع جهش کافی [۹۰] + غلبه بر محدودیت خودنوزایی [۹۱]',
      ],
      'rose'
    );
  } else if (slide.layout === 'diagram-fig3') {
    drawCardBlock(
      ctx,
      660,
      166,
      556,
      465,
      'درمان‌های متعارف (کاهش گذرا)',
      [
        'هدف قرار دادن سلول‌های غیرتومورزا و پرتکثیر تومور',
        'بقای CSCهای خاموش ← عود مجدد تومور و متاستاز',
        'مقاومت به دانوروبیسین و سیتارابین؛ اختلال PTEN، Bmi1، Shh، Notch، Wnt',
      ],
      'rose'
    );
    drawCardBlock(
      ctx,
      64,
      166,
      556,
      465,
      'درمان‌های هدفمند علیه CSCs',
      [
        'حذف مستقیم سلول‌های بنیادی سرطانی (TICs)',
        'سلول‌های باقی‌مانده ظرفیت تکثیر محدودی دارند',
        'نتیجه: ریشه‌کن کردن مؤثر تومور و کاهش احتمال عود',
      ],
      'teal'
    );
  } else if (slide.layout === 'references') {
    const refs = ALL_REFERENCES.slice(
      slide.dataRange?.start ?? 0,
      slide.dataRange?.end ?? ALL_REFERENCES.length
    );
    const mid = Math.ceil(refs.length / 2);
    const col1 = refs.slice(0, mid);
    const col2 = refs.slice(mid);
    ctx.textAlign = 'left';
    ctx.direction = 'ltr';
    ctx.font = '400 11.5px Vazirmatn, sans-serif';
    ctx.fillStyle = '#334155';

    col1.slice(0, 22).forEach((r, idx) => {
      ctx.fillText(`[${r.num}] ${r.text.slice(0, 72)}`, 64, 162 + idx * 22);
    });
    col2.slice(0, 22).forEach((r, idx) => {
      ctx.fillText(`[${r.num}] ${r.text.slice(0, 72)}`, 660, 162 + idx * 22);
    });
    ctx.direction = 'rtl';
  }

  drawOverlayExtras(ctx, options, W, H);
  ctx.restore();
}

function drawCardBlock(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  heading: string,
  items: string[],
  accent: string
) {
  const palette: Record<string, { bg: string; border: string; title: string }> = {
    teal: { bg: '#F0FDFA', border: '#99F6E4', title: '#134E4A' },
    cobalt: { bg: '#EFF6FF', border: '#BFDBFE', title: '#1E3A8A' },
    rose: { bg: '#FFF1F2', border: '#FECDD3', title: '#881337' },
    amber: { bg: '#FFFBEB', border: '#FDE68A', title: '#78350F' },
    slate: { bg: '#F8FAFC', border: '#E2E8F0', title: '#0F172A' },
  };
  const p = palette[accent] || palette.slate;

  drawRoundedRect(ctx, x, y, w, h, 14);
  ctx.fillStyle = p.bg;
  ctx.fill();
  ctx.strokeStyle = p.border;
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.textAlign = 'right';
  ctx.fillStyle = p.title;
  ctx.font = 'bold 19px Vazirmatn, sans-serif';
  ctx.fillText(heading, x + w - 20, y + 18);

  let yLine = y + 54;
  ctx.fillStyle = '#334155';
  ctx.font = '400 15.5px Vazirmatn, sans-serif';

  for (const item of items) {
    if (yLine > y + h - 26) break;
    const lines = wrapRtlLines(ctx, `• ${item}`, w - 44);
    for (const line of lines) {
      if (yLine > y + h - 22) break;
      ctx.fillText(line, x + w - 20, yLine);
      yLine += 25;
    }
    yLine += 6;
  }
}

function drawTakeawayBar(ctx: CanvasRenderingContext2D, text: string, y: number) {
  drawRoundedRect(ctx, 64, y, 1152, 46, 10);
  ctx.fillStyle = '#0F172A';
  ctx.fill();
  ctx.textAlign = 'right';
  ctx.fillStyle = '#F8FAFC';
  ctx.font = '500 15px Vazirmatn, sans-serif';
  ctx.fillText(text.slice(0, 125), 1196, y + 13);
}

function drawOverlayExtras(
  ctx: CanvasRenderingContext2D,
  options: CanvasRenderOptions,
  W: number,
  H: number
) {
  // Optional presenter webcam circle PiP (bottom-left)
  if (
    options.webcamVideo &&
    options.webcamVideo.readyState >= 2 &&
    options.webcamVideo.videoWidth > 0
  ) {
    const r = 74;
    const cx = 96;
    const cy = H - 102;
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.closePath();
    ctx.clip();
    const vw = options.webcamVideo.videoWidth;
    const vh = options.webcamVideo.videoHeight;
    const size = Math.min(vw, vh);
    const sx = (vw - size) / 2;
    const sy = (vh - size) / 2;
    ctx.drawImage(options.webcamVideo, sx, sy, size, size, cx - r, cy - r, r * 2, r * 2);
    ctx.restore();

    ctx.strokeStyle = '#0D9488';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Optional live subtitle overlay for video presentation
  if (options.subtitleText) {
    ctx.save();
    ctx.fillStyle = 'rgba(15, 23, 42, 0.84)';
    drawRoundedRect(ctx, 180, H - 78, W - 360, 56, 10);
    ctx.fill();
    ctx.textAlign = 'center';
    ctx.fillStyle = '#F8FAFC';
    ctx.font = '500 16px Vazirmatn, sans-serif';
    const lines = wrapRtlLines(ctx, options.subtitleText, W - 400);
    ctx.fillText(lines[0] || '', W / 2, H - 68);
    if (lines[1]) {
      ctx.fillText(lines[1], W / 2, H - 45);
    }
    ctx.restore();
  }
}
