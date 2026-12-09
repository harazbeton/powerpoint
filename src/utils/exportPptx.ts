import PptxGenJS from 'pptxgenjs';
import { PresentationSlide } from '../types/presentation';
import {
  ALL_REFERENCES,
  PRESENTATION_META,
  TABLE_1_ROWS,
  TABLE_2_ROWS,
} from '../data/articleData';

const FONT_MAIN = 'Tahoma';

const ACCENT_HEX: Record<string, { bg: string; border: string; title: string }> = {
  teal: { bg: 'F0FDFA', border: '99F6E4', title: '134E4A' },
  cobalt: { bg: 'EFF6FF', border: 'BFDBFE', title: '1E3A8A' },
  rose: { bg: 'FFF1F2', border: 'FECDD3', title: '881337' },
  amber: { bg: 'FFFBEB', border: 'FDE68A', title: '78350F' },
  slate: { bg: 'F8FAFC', border: 'E2E8F0', title: '0F172A' },
};

function buildPptxInstance(
  slides: PresentationSlide[],
  editionTitle: string
): PptxGenJS {
  const pptx = new PptxGenJS();
  pptx.layout = 'LAYOUT_16x9';
  pptx.rtlMode = true;
  pptx.title = PRESENTATION_META.topic;
  pptx.subject = editionTitle;
  pptx.author = PRESENTATION_META.members.join('، ');

  const total = slides.length;

  for (const slide of slides) {
    const s = pptx.addSlide();
    s.addNotes(slide.speakerNotes);

    // 1. Blank White Opening Slide
    if (slide.layout === 'blank') {
      s.background = { color: 'FFFFFF' };
      continue;
    }

    // 2. Bismillah / Be Nam-e Khoda
    if (slide.layout === 'bismillah') {
      s.background = { color: 'F8FAFC' };
      s.addShape(pptx.ShapeType.roundRect, {
        x: 2.0,
        y: 1.15,
        w: 6.0,
        h: 3.3,
        fill: { color: 'FFFFFF' },
        line: { color: 'CBD5E1', width: 1 },
        rectRadius: 0.12,
      });
      s.addShape(pptx.ShapeType.line, {
        x: 3.8,
        y: 1.65,
        w: 2.4,
        h: 0,
        line: { color: '0D9488', width: 1.5 },
      });
      s.addText('به نام خدا', {
        x: 2.2,
        y: 1.9,
        w: 5.6,
        h: 1.0,
        align: 'center',
        fontFace: FONT_MAIN,
        fontSize: 40,
        bold: true,
        color: '0F172A',
        rtlMode: true,
      });
      s.addText('بسم‌الله الرحمن الرحیم', {
        x: 2.2,
        y: 2.9,
        w: 5.6,
        h: 0.5,
        align: 'center',
        fontFace: FONT_MAIN,
        fontSize: 16,
        color: '0F766E',
        rtlMode: true,
      });
      s.addShape(pptx.ShapeType.line, {
        x: 3.8,
        y: 3.55,
        w: 2.4,
        h: 0,
        line: { color: '0D9488', width: 1.5 },
      });
      s.addText(`${PRESENTATION_META.topic} · ${PRESENTATION_META.semester}`, {
        x: 2.2,
        y: 3.75,
        w: 5.6,
        h: 0.4,
        align: 'center',
        fontFace: FONT_MAIN,
        fontSize: 11,
        color: '64748B',
        rtlMode: true,
      });
      continue;
    }

    // 3. Cover Slide
    if (slide.layout === 'cover') {
      s.background = { color: '090E1A' };
      s.addText(`${editionTitle}  |  ${PRESENTATION_META.semester}`, {
        x: 0.6,
        y: 0.35,
        w: 8.8,
        h: 0.35,
        align: 'right',
        fontFace: FONT_MAIN,
        fontSize: 11,
        color: '94A3B8',
        rtlMode: true,
      });
      s.addShape(pptx.ShapeType.line, {
        x: 0.6,
        y: 0.78,
        w: 8.8,
        h: 0,
        line: { color: '1E293B', width: 1 },
      });
      s.addText('موضوع ارائه', {
        x: 0.6,
        y: 1.25,
        w: 8.8,
        h: 0.35,
        align: 'right',
        fontFace: FONT_MAIN,
        fontSize: 12,
        bold: true,
        color: '2DD4BF',
        rtlMode: true,
      });
      s.addText(slide.title, {
        x: 0.6,
        y: 1.65,
        w: 8.8,
        h: 1.1,
        align: 'right',
        fontFace: FONT_MAIN,
        fontSize: 28,
        bold: true,
        color: 'FFFFFF',
        rtlMode: true,
      });
      if (slide.subtitle) {
        s.addText(slide.subtitle, {
          x: 0.6,
          y: 2.8,
          w: 8.8,
          h: 0.6,
          align: 'right',
          fontFace: FONT_MAIN,
          fontSize: 14,
          color: 'CBD5E1',
          rtlMode: true,
        });
      }
      s.addShape(pptx.ShapeType.line, {
        x: 0.6,
        y: 3.85,
        w: 8.8,
        h: 0,
        line: { color: '1E293B', width: 1 },
      });
      s.addText(`استاد مربوطه: ${PRESENTATION_META.professor}`, {
        x: 0.6,
        y: 4.05,
        w: 8.8,
        h: 0.4,
        align: 'right',
        fontFace: FONT_MAIN,
        fontSize: 14,
        bold: true,
        color: '5EEAD4',
        rtlMode: true,
      });
      s.addText(`اعضای گروه: ${PRESENTATION_META.members.join(' · ')}`, {
        x: 0.6,
        y: 4.5,
        w: 8.8,
        h: 0.5,
        align: 'right',
        fontFace: FONT_MAIN,
        fontSize: 12,
        color: 'E2E8F0',
        rtlMode: true,
      });
      continue;
    }

    // 4. Q&A or Closing Video Slide
    if (slide.layout === 'qa' || slide.layout === 'video-closing') {
      s.background = { color: slide.layout === 'qa' ? '0F172A' : 'FFFFFF' };
      const isDark = slide.layout === 'qa';
      s.addText(slide.title, {
        x: 0.8,
        y: 1.7,
        w: 8.4,
        h: 0.9,
        align: 'center',
        fontFace: FONT_MAIN,
        fontSize: 28,
        bold: true,
        color: isDark ? 'FFFFFF' : '0F172A',
        rtlMode: true,
      });
      if (slide.subtitle) {
        s.addText(slide.subtitle, {
          x: 0.8,
          y: 2.65,
          w: 8.4,
          h: 0.6,
          align: 'center',
          fontFace: FONT_MAIN,
          fontSize: 15,
          color: isDark ? '5EEAD4' : '0F766E',
          rtlMode: true,
        });
      }
      if (slide.layout === 'video-closing') {
        s.addText(
          'نکته: ویدیوی پایانی در نسخه تحت وب اپلیکیشن قابل پخش مستقیم است.',
          {
            x: 1.2,
            y: 3.45,
            w: 7.6,
            h: 0.5,
            align: 'center',
            fontFace: FONT_MAIN,
            fontSize: 11,
            color: '64748B',
            rtlMode: true,
          }
        );
      }
      s.addText(
        `${PRESENTATION_META.professor} · ${PRESENTATION_META.members.join(' · ')}`,
        {
          x: 0.6,
          y: 4.9,
          w: 8.8,
          h: 0.35,
          align: 'center',
          fontFace: FONT_MAIN,
          fontSize: 10,
          color: isDark ? '94A3B8' : '64748B',
          rtlMode: true,
        }
      );
      continue;
    }

    // Standard Slide Shell
    s.background = { color: 'FFFFFF' };
    s.addText(`${slide.chapter} · ${editionTitle}`, {
      x: 1.6,
      y: 0.25,
      w: 7.8,
      h: 0.28,
      align: 'right',
      fontFace: FONT_MAIN,
      fontSize: 10,
      bold: true,
      color: '0F766E',
      rtlMode: true,
    });
    s.addText(`${slide.number} / ${total}`, {
      x: 0.55,
      y: 0.25,
      w: 1.0,
      h: 0.28,
      align: 'left',
      fontFace: FONT_MAIN,
      fontSize: 10,
      color: '64748B',
    });
    s.addText(slide.title, {
      x: 0.55,
      y: 0.52,
      w: 8.85,
      h: 0.45,
      align: 'right',
      fontFace: FONT_MAIN,
      fontSize: 18,
      bold: true,
      color: '0F172A',
      rtlMode: true,
    });
    if (slide.subtitle) {
      s.addText(slide.subtitle, {
        x: 0.55,
        y: 0.96,
        w: 8.85,
        h: 0.3,
        align: 'right',
        fontFace: FONT_MAIN,
        fontSize: 11,
        color: '475569',
        rtlMode: true,
      });
    }
    s.addShape(pptx.ShapeType.line, {
      x: 0.55,
      y: 1.3,
      w: 8.85,
      h: 0,
      line: { color: 'E2E8F0', width: 1 },
    });

    // Footer
    s.addText(
      `${PRESENTATION_META.topic}  |  ${PRESENTATION_META.professor} · ${PRESENTATION_META.semester}`,
      {
        x: 0.55,
        y: 5.22,
        w: 8.85,
        h: 0.25,
        align: 'right',
        fontFace: FONT_MAIN,
        fontSize: 9,
        color: '94A3B8',
        rtlMode: true,
      }
    );

    // Body by Layout
    if (slide.layout === 'agenda' && slide.blocks) {
      slide.blocks.slice(0, 4).forEach((b, idx) => {
        const col = idx % 2;
        const row = Math.floor(idx / 2);
        const x = col === 0 ? 5.1 : 0.55;
        const y = 1.48 + row * 1.8;
        const theme = ACCENT_HEX[b.accent || 'slate'];
        s.addShape(pptx.ShapeType.roundRect, {
          x,
          y,
          w: 4.3,
          h: 1.62,
          fill: { color: theme.bg },
          line: { color: theme.border, width: 1 },
          rectRadius: 0.08,
        });
        s.addText(b.heading, {
          x: x + 0.15,
          y: y + 0.12,
          w: 4.0,
          h: 0.35,
          align: 'right',
          fontFace: FONT_MAIN,
          fontSize: 12,
          bold: true,
          color: theme.title,
          rtlMode: true,
        });
        s.addText(b.items.map((item) => `• ${item}`).join('\n'), {
          x: x + 0.15,
          y: y + 0.5,
          w: 4.0,
          h: 1.0,
          align: 'right',
          valign: 'top',
          fontFace: FONT_MAIN,
          fontSize: 10.5,
          color: '334155',
          rtlMode: true,
        });
      });
    } else if (slide.layout === 'comparison' && slide.comparison) {
      const c = slide.comparison;
      const rightTheme = ACCENT_HEX[c.rightAccent];
      const leftTheme = ACCENT_HEX[c.leftAccent];

      // Right card (RTL first)
      s.addShape(pptx.ShapeType.roundRect, {
        x: 5.1,
        y: 1.48,
        w: 4.3,
        h: 3.1,
        fill: { color: rightTheme.bg },
        line: { color: rightTheme.border, width: 1 },
        rectRadius: 0.08,
      });
      s.addText(c.rightTitle, {
        x: 5.25,
        y: 1.6,
        w: 4.0,
        h: 0.38,
        align: 'right',
        fontFace: FONT_MAIN,
        fontSize: 13,
        bold: true,
        color: rightTheme.title,
        rtlMode: true,
      });
      s.addText(c.rightItems.map((i) => `• ${i}`).join('\n\n'), {
        x: 5.25,
        y: 2.05,
        w: 4.0,
        h: 2.4,
        align: 'right',
        valign: 'top',
        fontFace: FONT_MAIN,
        fontSize: 10.5,
        color: '334155',
        rtlMode: true,
      });

      // Left card
      s.addShape(pptx.ShapeType.roundRect, {
        x: 0.55,
        y: 1.48,
        w: 4.3,
        h: 3.1,
        fill: { color: leftTheme.bg },
        line: { color: leftTheme.border, width: 1 },
        rectRadius: 0.08,
      });
      s.addText(c.leftTitle, {
        x: 0.7,
        y: 1.6,
        w: 4.0,
        h: 0.38,
        align: 'right',
        fontFace: FONT_MAIN,
        fontSize: 13,
        bold: true,
        color: leftTheme.title,
        rtlMode: true,
      });
      s.addText(c.leftItems.map((i) => `• ${i}`).join('\n\n'), {
        x: 0.7,
        y: 2.05,
        w: 4.0,
        h: 2.4,
        align: 'right',
        valign: 'top',
        fontFace: FONT_MAIN,
        fontSize: 10.5,
        color: '334155',
        rtlMode: true,
      });

      if (slide.takeaway) {
        s.addShape(pptx.ShapeType.roundRect, {
          x: 0.55,
          y: 4.7,
          w: 8.85,
          h: 0.42,
          fill: { color: '0F172A' },
          rectRadius: 0.06,
        });
        s.addText(slide.takeaway, {
          x: 0.7,
          y: 4.74,
          w: 8.55,
          h: 0.34,
          align: 'right',
          fontFace: FONT_MAIN,
          fontSize: 10,
          color: 'F8FAFC',
          rtlMode: true,
        });
      }
    } else if (slide.layout === 'two-column' && slide.blocks) {
      slide.blocks.slice(0, 2).forEach((b, idx) => {
        const x = idx === 0 ? 5.1 : 0.55;
        const theme = ACCENT_HEX[b.accent || 'slate'];
        s.addShape(pptx.ShapeType.roundRect, {
          x,
          y: 1.48,
          w: 4.3,
          h: slide.takeaway ? 3.1 : 3.55,
          fill: { color: theme.bg },
          line: { color: theme.border, width: 1 },
          rectRadius: 0.08,
        });
        s.addText(b.heading, {
          x: x + 0.15,
          y: 1.6,
          w: 4.0,
          h: 0.38,
          align: 'right',
          fontFace: FONT_MAIN,
          fontSize: 12.5,
          bold: true,
          color: theme.title,
          rtlMode: true,
        });
        s.addText(b.items.map((i) => `• ${i}`).join('\n\n'), {
          x: x + 0.15,
          y: 2.02,
          w: 4.0,
          h: slide.takeaway ? 2.45 : 2.9,
          align: 'right',
          valign: 'top',
          fontFace: FONT_MAIN,
          fontSize: 10,
          color: '334155',
          rtlMode: true,
        });
      });
    } else if (slide.layout === 'content') {
      let yCursor = 1.45;
      if (slide.metrics && slide.metrics.length > 0) {
        const wBox = 2.82;
        slide.metrics.slice(0, 3).forEach((m, idx) => {
          const x = 6.58 - idx * 3.01;
          s.addShape(pptx.ShapeType.roundRect, {
            x,
            y: yCursor,
            w: wBox,
            h: 0.85,
            fill: { color: 'F8FAFC' },
            line: { color: 'CBD5E1', width: 1 },
            rectRadius: 0.06,
          });
          s.addText(m.value, {
            x: x + 0.1,
            y: yCursor + 0.06,
            w: wBox - 0.2,
            h: 0.3,
            align: 'right',
            fontFace: FONT_MAIN,
            fontSize: 13,
            bold: true,
            color: '0F766E',
            rtlMode: true,
          });
          s.addText(`${m.label}: ${m.detail || ''}`, {
            x: x + 0.1,
            y: yCursor + 0.38,
            w: wBox - 0.2,
            h: 0.4,
            align: 'right',
            fontFace: FONT_MAIN,
            fontSize: 9,
            color: '334155',
            rtlMode: true,
          });
        });
        yCursor += 0.98;
      }

      const blocks = slide.blocks || [];
      const availH = (slide.takeaway ? 4.65 : 5.05) - yCursor;
      const boxH = blocks.length > 0 ? (availH - (blocks.length - 1) * 0.14) / blocks.length : availH;

      blocks.forEach((b, idx) => {
        const y = yCursor + idx * (boxH + 0.14);
        const theme = ACCENT_HEX[b.accent || 'slate'];
        s.addShape(pptx.ShapeType.roundRect, {
          x: 0.55,
          y,
          w: 8.85,
          h: boxH,
          fill: { color: theme.bg },
          line: { color: theme.border, width: 1 },
          rectRadius: 0.08,
        });
        s.addText(b.heading, {
          x: 0.7,
          y: y + 0.08,
          w: 8.55,
          h: 0.32,
          align: 'right',
          fontFace: FONT_MAIN,
          fontSize: 12,
          bold: true,
          color: theme.title,
          rtlMode: true,
        });
        s.addText(b.items.map((i) => `• ${i}`).join('\n'), {
          x: 0.7,
          y: y + 0.42,
          w: 8.55,
          h: boxH - 0.48,
          align: 'right',
          valign: 'top',
          fontFace: FONT_MAIN,
          fontSize: 10,
          color: '334155',
          rtlMode: true,
        });
      });

      if (slide.takeaway) {
        s.addShape(pptx.ShapeType.roundRect, {
          x: 0.55,
          y: 4.72,
          w: 8.85,
          h: 0.42,
          fill: { color: '0F172A' },
          rectRadius: 0.06,
        });
        s.addText(slide.takeaway, {
          x: 0.7,
          y: 4.76,
          w: 8.55,
          h: 0.34,
          align: 'right',
          fontFace: FONT_MAIN,
          fontSize: 10,
          color: 'F8FAFC',
          rtlMode: true,
        });
      }
    } else if (slide.layout === 'table-1') {
      const start = slide.dataRange?.start ?? 0;
      const end = slide.dataRange?.end ?? TABLE_1_ROWS.length;
      const rows = TABLE_1_ROWS.slice(start, end);
      const tableRows: PptxGenJS.TableRow[] = [
        [
          { text: 'نتیجه‌گیری', options: { bold: true, fill: { color: '0F172A' }, color: 'FFFFFF', align: 'right' } },
          { text: 'نوع', options: { bold: true, fill: { color: '0F172A' }, color: 'FFFFFF', align: 'center' } },
          { text: 'بیماران', options: { bold: true, fill: { color: '0F172A' }, color: 'FFFFFF', align: 'center' } },
          { text: 'نوع سرطان', options: { bold: true, fill: { color: '0F172A' }, color: 'FFFFFF', align: 'right' } },
          { text: 'نویسندگان', options: { bold: true, fill: { color: '0F172A' }, color: 'FFFFFF', align: 'right' } },
        ],
        ...rows.map((r, i) => {
          const fill = i % 2 === 0 ? 'FFFFFF' : 'F8FAFC';
          return [
            { text: r.conclusion, options: { fill: { color: fill }, color: '334155', align: 'right' as const } },
            { text: r.studyType, options: { fill: { color: fill }, color: '1D4ED8', bold: true, align: 'center' as const } },
            { text: r.patients, options: { fill: { color: fill }, color: '0F172A', bold: true, align: 'center' as const } },
            { text: r.cancerType, options: { fill: { color: fill }, color: '334155', align: 'right' as const } },
            { text: `${r.authors} ${r.ref}`, options: { fill: { color: fill }, color: '0F172A', bold: true, align: 'right' as const } },
          ];
        }),
      ];

      s.addTable(tableRows, {
        x: 0.55,
        y: 1.42,
        w: 8.85,
        colW: [3.95, 0.7, 0.75, 1.75, 1.7],
        fontFace: FONT_MAIN,
        fontSize: 8.5,
        border: { pt: 0.5, color: 'CBD5E1' },
      });
      if (slide.tableLegend) {
        s.addText(slide.tableLegend, {
          x: 0.55,
          y: 4.78,
          w: 8.85,
          h: 0.36,
          align: 'right',
          fontFace: FONT_MAIN,
          fontSize: 8.5,
          color: '475569',
          rtlMode: true,
        });
      }
    } else if (slide.layout === 'table-2') {
      const start = slide.dataRange?.start ?? 0;
      const end = slide.dataRange?.end ?? TABLE_2_ROWS.length;
      const rows = TABLE_2_ROWS.slice(start, end);
      const tableRows: PptxGenJS.TableRow[] = [
        [
          { text: 'نتیجه‌گیری', options: { bold: true, fill: { color: '0F172A' }, color: 'FFFFFF', align: 'right' } },
          { text: 'تکنیک پاکسازی', options: { bold: true, fill: { color: '0F172A' }, color: 'FFFFFF', align: 'right' } },
          { text: 'نوع سرطان', options: { bold: true, fill: { color: '0F172A' }, color: 'FFFFFF', align: 'right' } },
          { text: 'شرایط', options: { bold: true, fill: { color: '0F172A' }, color: 'FFFFFF', align: 'center' } },
          { text: 'نویسندگان', options: { bold: true, fill: { color: '0F172A' }, color: 'FFFFFF', align: 'right' } },
        ],
        ...rows.map((r, i) => {
          const fill = i % 2 === 0 ? 'FFFFFF' : 'F8FAFC';
          return [
            { text: r.conclusion, options: { fill: { color: fill }, color: '334155', align: 'right' as const } },
            { text: r.technique, options: { fill: { color: fill }, color: '0F172A', align: 'right' as const } },
            { text: r.cancerType, options: { fill: { color: fill }, color: '334155', align: 'right' as const } },
            { text: r.mode, options: { fill: { color: fill }, color: '1D4ED8', bold: true, align: 'center' as const } },
            { text: `${r.authors} ${r.ref}`, options: { fill: { color: fill }, color: '0F172A', bold: true, align: 'right' as const } },
          ];
        }),
      ];

      s.addTable(tableRows, {
        x: 0.55,
        y: 1.42,
        w: 8.85,
        colW: [2.65, 2.75, 1.25, 0.7, 1.5],
        fontFace: FONT_MAIN,
        fontSize: 8.5,
        border: { pt: 0.5, color: 'CBD5E1' },
      });
      if (slide.tableLegend) {
        s.addText(slide.tableLegend, {
          x: 0.55,
          y: 4.78,
          w: 8.85,
          h: 0.36,
          align: 'right',
          fontFace: FONT_MAIN,
          fontSize: 8.5,
          color: '475569',
          rtlMode: true,
        });
      }
    } else if (slide.layout === 'diagram-fig1') {
      const cols = [
        { title: 'مسیرهای تمایز اصلی (شکل ۱)', items: ['اپیتلیوم هپاتوپانکراس ← غضروف‌زایی ← کندروسیت ← غضروف', 'اپیتلیوم ← استرومای مغز استخوان ← سلول استرومایی ← مغز استخوان', 'اپیتلیوم روده · شبکیه · سلول‌های عصبی · اندوتلیوم · خون‌سازی', 'ماهیچه ← ماهیچه‌زایی ← میوبلاست‌ها ← ماهیچه', 'MSC ← استخوان‌زایی ← استئوسیت ← استخوان | تاندون‌زایی ← تنوسیت ← تاندون'] },
        { title: 'نواحی انعطاف‌پذیری سلولی (A تا D)', items: ['A. انعطاف‌پذیری بین‌زایایی (Trans-germ-plasticity): تمایز از یک نوع سلول بنیادی به نوع دیگری از سلول بنیادی', 'B. زدایش تمایز (De-differentiation): بازگشت سلول با دودمان ثابت به سلول اولیه‌تر', 'C. تعیین مجدد (Trans-determination): تمایز از یک پیش‌ساز به پیش‌ساز دیگر', 'D. تمایز متقاطع (Trans-differentiation): تمایز فرضی به نوع دیگر بدون زدایش تمایز'] },
      ];
      cols.forEach((c, idx) => {
        const x = idx === 0 ? 5.05 : 0.55;
        s.addShape(pptx.ShapeType.roundRect, {
          x,
          y: 1.48,
          w: 4.35,
          h: 3.55,
          fill: { color: idx === 0 ? 'F0FDFA' : 'EFF6FF' },
          line: { color: idx === 0 ? '99F6E4' : 'BFDBFE', width: 1 },
          rectRadius: 0.08,
        });
        s.addText(c.title, {
          x: x + 0.15,
          y: 1.6,
          w: 4.05,
          h: 0.35,
          align: 'right',
          fontFace: FONT_MAIN,
          fontSize: 12,
          bold: true,
          color: idx === 0 ? '134E4A' : '1E3A8A',
          rtlMode: true,
        });
        s.addText(c.items.map((i) => `• ${i}`).join('\n\n'), {
          x: x + 0.15,
          y: 2.02,
          w: 4.05,
          h: 2.9,
          align: 'right',
          valign: 'top',
          fontFace: FONT_MAIN,
          fontSize: 9.5,
          color: '334155',
          rtlMode: true,
        });
      });
    } else if (slide.layout === 'diagram-fig2') {
      // Visual flowchart boxes for Figure 2
      const boxData = [
        { x: 6.4, y: 1.55, text: 'سلول‌های بنیادی طبیعی\n(خودنوزا)', fill: 'CCFBF1', line: '0D9488', color: '0F766E' },
        { x: 6.4, y: 2.75, text: 'پیش‌سازهای طبیعی', fill: 'CCFBF1', line: '0D9488', color: '0F766E' },
        { x: 6.4, y: 3.95, text: 'سلول‌های بالغ طبیعی', fill: 'E2E8F0', line: '64748B', color: '0F172A' },
        { x: 3.5, y: 1.55, text: 'سلول‌های بنیادی سرطانی\n(CSCs)', fill: 'FFE4E6', line: 'BE123C', color: '881337' },
        { x: 3.5, y: 2.75, text: 'پیش‌سازهای جهش‌یافته', fill: 'FFE4E6', line: 'BE123C', color: '881337' },
        { x: 3.5, y: 3.95, text: 'سلول‌های سرطانی نامنظم', fill: 'FECDD3', line: '9F1239', color: '881337' },
      ];
      boxData.forEach((b) => {
        s.addShape(pptx.ShapeType.roundRect, {
          x: b.x,
          y: b.y,
          w: 2.3,
          h: 0.85,
          fill: { color: b.fill },
          line: { color: b.line, width: 1.5 },
          rectRadius: 0.08,
        });
        s.addText(b.text, {
          x: b.x + 0.08,
          y: b.y + 0.1,
          w: 2.14,
          h: 0.65,
          align: 'center',
          valign: 'middle',
          fontFace: FONT_MAIN,
          fontSize: 10,
          bold: true,
          color: b.color,
          rtlMode: true,
        });
      });
      s.addShape(pptx.ShapeType.roundRect, {
        x: 0.55,
        y: 1.55,
        w: 2.7,
        h: 3.25,
        fill: { color: 'F8FAFC' },
        line: { color: 'CBD5E1', width: 1 },
        rectRadius: 0.08,
      });
      s.addText(
        'شرح شکل ۲ (دو مسیر منشأ CSC):\n\n• مسیر اول: سلول‌های بنیادی طبیعی خودنوزا دچار جهش شده و به CSC تبدیل می‌شوند.\n\n• مسیر دوم: پیش‌سازهای محدودشده با جهش‌های انکوژنیک متعدد، خودنوزایی را به دست می‌آورند.',
        {
          x: 0.68,
          y: 1.7,
          w: 2.44,
          h: 2.95,
          align: 'right',
          valign: 'top',
          fontFace: FONT_MAIN,
          fontSize: 9.5,
          color: '334155',
          rtlMode: true,
        }
      );
    } else if (slide.layout === 'diagram-fig3') {
      s.addShape(pptx.ShapeType.roundRect, {
        x: 5.1,
        y: 1.5,
        w: 4.3,
        h: 3.5,
        fill: { color: 'FFF1F2' },
        line: { color: 'FECDD3', width: 1 },
        rectRadius: 0.08,
      });
      s.addText('درمان‌های متعارف (شکل ۳)', {
        x: 5.25,
        y: 1.62,
        w: 4.0,
        h: 0.35,
        align: 'right',
        fontFace: FONT_MAIN,
        fontSize: 12,
        bold: true,
        color: '881337',
        rtlMode: true,
      });
      s.addText(
        '• سلول‌های سرطانی غیرتومورزا و در حال تقسیم سریع را هدف قرار می‌دهند.\n• اندازه تومور موقتاً کوچک می‌شود، اما CSCهای خاموش باقی می‌مانند.\n• نتیجه: عود مجدد تومور یا مهاجرت و متاستاز (بدخیمی انتشاری).\n• اختلال تنظیم در PTEN، Bmi1، Shh، Notch و Wnt.',
        {
          x: 5.25,
          y: 2.05,
          w: 4.0,
          h: 2.8,
          align: 'right',
          valign: 'top',
          fontFace: FONT_MAIN,
          fontSize: 10,
          color: '334155',
          rtlMode: true,
        }
      );

      s.addShape(pptx.ShapeType.roundRect, {
        x: 0.55,
        y: 1.5,
        w: 4.3,
        h: 3.5,
        fill: { color: 'F0FDFA' },
        line: { color: '99F6E4', width: 1 },
        rectRadius: 0.08,
      });
      s.addText('درمان‌های هدفمند علیه CSCs', {
        x: 0.7,
        y: 1.62,
        w: 4.0,
        h: 0.35,
        align: 'right',
        fontFace: FONT_MAIN,
        fontSize: 12,
        bold: true,
        color: '134E4A',
        rtlMode: true,
      });
      s.addText(
        '• سلول‌های بنیادی سرطانی (TICs) را مستقیماً هدف قرار می‌دهند.\n• سلول‌های باقی‌مانده در تومور ظرفیت تکثیر محدودی دارند.\n• نتیجه: ریشه‌کن کردن مؤثرتر تومور و جلوگیری از عود.\n• حساسیت پایین‌تر TIC به دانوروبیسین و سیتارابین نیازمند داروهای اختصاصی است.',
        {
          x: 0.7,
          y: 2.05,
          w: 4.0,
          h: 2.8,
          align: 'right',
          valign: 'top',
          fontFace: FONT_MAIN,
          fontSize: 10,
          color: '334155',
          rtlMode: true,
        }
      );
    } else if (slide.layout === 'references') {
      const start = slide.dataRange?.start ?? 0;
      const end = slide.dataRange?.end ?? ALL_REFERENCES.length;
      const refs = ALL_REFERENCES.slice(start, end);
      const mid = Math.ceil(refs.length / 2);
      const col1 = refs.slice(0, mid);
      const col2 = refs.slice(mid);

      s.addText(col1.map((r) => `[${r.num}] ${r.text}`).join('\n'), {
        x: 5.05,
        y: 1.42,
        w: 4.35,
        h: 3.7,
        align: 'left',
        valign: 'top',
        fontFace: FONT_MAIN,
        fontSize: refs.length > 30 ? 6.8 : 7.8,
        color: '334155',
      });
      s.addText(col2.map((r) => `[${r.num}] ${r.text}`).join('\n'), {
        x: 0.55,
        y: 1.42,
        w: 4.35,
        h: 3.7,
        align: 'left',
        valign: 'top',
        fontFace: FONT_MAIN,
        fontSize: refs.length > 30 ? 6.8 : 7.8,
        color: '334155',
      });
    }
  }
  return pptx;
}

export async function exportPresentationToPptx(
  slides: PresentationSlide[],
  editionTitle: string,
  fileName: string
): Promise<void> {
  const pptx = buildPptxInstance(slides, editionTitle);
  await pptx.writeFile({ fileName });
}

export async function exportPresentationToPptxBlob(
  slides: PresentationSlide[],
  editionTitle: string
): Promise<Blob> {
  const pptx = buildPptxInstance(slides, editionTitle);
  const output = await pptx.write({ outputType: 'blob' });
  if (output instanceof Blob) return output;
  return new Blob([output as ArrayBuffer], {
    type: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  });
}

export function exportSpeakerNotesTxt(
  slides: PresentationSlide[],
  editionTitle: string,
  fileName: string
): void {
  const lines: string[] = [
    `متن کامل سخنرانی — ${PRESENTATION_META.topic}`,
    `نسخه: ${editionTitle}`,
    `استاد مربوطه: ${PRESENTATION_META.professor} | ${PRESENTATION_META.semester}`,
    `اعضای گروه: ${PRESENTATION_META.members.join('، ')}`,
    '============================================================',
    '',
  ];

  for (const slide of slides) {
    lines.push(`اسلاید ${slide.number}: ${slide.title} (${slide.chapter})`);
    lines.push(`زمان پیشنهادی: ${slide.durationSec} ثانیه`);
    if (slide.keyTerms && slide.keyTerms.length > 0) {
      lines.push(`کلیدواژه‌ها: ${slide.keyTerms.join(' | ')}`);
    }
    lines.push('متن سخنرانی:');
    lines.push(slide.speakerNotes);
    lines.push('------------------------------------------------------------');
    lines.push('');
  }

  const blob = new Blob(['\uFEFF' + lines.join('\n')], {
    type: 'text/plain;charset=utf-8',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
