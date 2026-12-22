import { GoogleGenAI } from '@google/genai';
import {
  type ApiRequest,
  type ApiResponse,
  isValidVercelBlobUrl,
  readJsonBody,
  sendJson,
} from '../_lib/blobLibrary.js';

const ALLOWED_CONTENT_TYPES = new Set([
  'video-storyboard',
  'interactive-html',
  'game-html',
  'smart-tutor-html',
  'quiz-html',
  'flashcards-html',
  'worksheet-exercises',
  'lesson-plan',
  'parent-guide',
]);

const HTML_CONTENT_TYPES = new Set([
  'video-storyboard',
  'interactive-html',
  'game-html',
  'smart-tutor-html',
  'quiz-html',
  'flashcards-html',
]);

const MAX_PDF_BASE64_LENGTH = 5_600_000; // ~4.1 MB raw PDF
const MAX_PDF_FETCH_BYTES = 8 * 1024 * 1024; // 8 MB max when fetching from Vercel Blob

interface StudioGenerateBody {
  contentType?: string;
  teachingMethod?: string;
  gradeLabel?: string;
  ageRange?: string;
  subject?: string;
  lessonTitle?: string;
  pageRange?: string;
  difficultyLabel?: string;
  questionCount?: number;
  includeAnswerKey?: boolean;
  prompt?: string;
  rawText?: string;
  pdfBase64?: string;
  pdfUrl?: string;
  previousContent?: string;
  revisionInstruction?: string;
}

function createStudioGeminiClient(apiKey: string) {
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function stripHtmlMarkdownFence(raw: string): string {
  const trimmed = raw.trim();
  const fenced = trimmed.match(/```(?:html|htm)?\s*\n([\s\S]*?)```/i);
  if (fenced && fenced[1]) {
    return fenced[1].trim();
  }
  const doctypeIdx = trimmed.search(/<!doctype\s+html/i);
  if (doctypeIdx !== -1) {
    const endIdx = trimmed.toLowerCase().lastIndexOf('</html>');
    return endIdx !== -1
      ? trimmed.slice(doctypeIdx, endIdx + 7).trim()
      : trimmed.slice(doctypeIdx).trim();
  }
  const htmlIdx = trimmed.search(/<html[\s>]/i);
  if (htmlIdx !== -1) {
    const endIdx = trimmed.toLowerCase().lastIndexOf('</html>');
    return endIdx !== -1
      ? trimmed.slice(htmlIdx, endIdx + 7).trim()
      : trimmed.slice(htmlIdx).trim();
  }
  return trimmed;
}

async function fetchPdfBase64FromBlob(url: string): Promise<string> {
  if (!isValidVercelBlobUrl(url)) {
    throw new Error('نشانی فایل PDF معتبر نیست.');
  }

  const response = await fetch(url, { method: 'GET' });
  if (!response.ok) {
    throw new Error('خواندن فایل PDF از فضای ابری Vercel Blob ناموفق بود.');
  }

  const contentLengthHeader = response.headers.get('content-length');
  if (contentLengthHeader) {
    const len = Number(contentLengthHeader);
    if (Number.isFinite(len) && len > MAX_PDF_FETCH_BYTES) {
      throw new Error(
        'حجم فایل PDF انتخاب‌شده بیشتر از ۸ مگابایت است. لطفاً فقط بازه صفحات مورد نظر را انتخاب کنید.'
      );
    }
  }

  const arrayBuffer = await response.arrayBuffer();
  if (arrayBuffer.byteLength > MAX_PDF_FETCH_BYTES) {
    throw new Error(
      'حجم فایل PDF انتخاب‌شده بیشتر از ۸ مگابایت است. لطفاً فقط بازه صفحات مورد نظر را انتخاب کنید.'
    );
  }

  return Buffer.from(arrayBuffer).toString('base64');
}

export default async function handler(req: ApiRequest, res: ApiResponse): Promise<void> {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    sendJson(res, 405, { error: 'روش ارسال مجاز نیست.' });
    return;
  }

  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    sendJson(res, 503, {
      error:
        'کلید Gemini API در تنظیمات سرور (Settings > Secrets) پیکربندی نشده است. می‌توانید از حالت «پرامپت‌ساز آماده» استفاده کنید.',
    });
    return;
  }

  try {
    const body = await readJsonBody<StudioGenerateBody>(req);
    const contentType =
      typeof body.contentType === 'string' && ALLOWED_CONTENT_TYPES.has(body.contentType)
        ? body.contentType
        : '';

    if (!contentType) {
      sendJson(res, 400, { error: 'نوع محتوای درخواستی معتبر نیست.' });
      return;
    }

    const promptText = typeof body.prompt === 'string' ? body.prompt.trim().slice(0, 12000) : '';
    if (!promptText) {
      sendJson(res, 400, { error: 'متن دستورالعمل یا پرامپت برای تولید محتوا الزامی است.' });
      return;
    }

    const rawText = typeof body.rawText === 'string' ? body.rawText.trim().slice(0, 12000) : '';
    const isHtmlOutput = HTML_CONTENT_TYPES.has(contentType);
    let pdfBase64: string | null = null;

    if (typeof body.pdfBase64 === 'string' && body.pdfBase64.trim()) {
      const cleaned = body.pdfBase64.replace(/^data:application\/pdf;base64,/i, '').trim();
      if (cleaned.length > MAX_PDF_BASE64_LENGTH) {
        sendJson(res, 413, {
          error:
            'حجم فایل PDF ارسالی بیش از حد مجاز است. لطفاً بازه صفحات کمتری (مثلاً ۲ تا ۵ صفحه) انتخاب کنید.',
        });
        return;
      }
      pdfBase64 = cleaned;
    } else if (typeof body.pdfUrl === 'string' && body.pdfUrl.trim()) {
      pdfBase64 = await fetchPdfBase64FromBlob(body.pdfUrl.trim());
    }

    const revisionInstruction =
      typeof body.revisionInstruction === 'string'
        ? body.revisionInstruction.trim().slice(0, 1500)
        : '';
    const previousContent =
      typeof body.previousContent === 'string'
        ? body.previousContent.trim().slice(0, 60000)
        : '';

    const systemInstruction = isHtmlOutput
      ? [
          'You are an expert Persian adaptive educator, instructional designer, and frontend developer.',
          'Generate ONLY a complete, self-contained, single-file HTML5 document (<!DOCTYPE html> ... </html>) with embedded CSS and JavaScript.',
          'Mandatory technical requirements:',
          '- Use dir="rtl" and lang="fa" on <html>.',
          '- Do NOT load any external CDNs, fonts, scripts, or images. Everything must work offline inside a sandboxed iframe.',
          '- Use crisp inline SVG illustrations/animations (number lines, shapes, fractions, story scenes, diagrams) tied directly to the lesson.',
          '- Use Persian numerals and age-appropriate, encouraging Persian language.',
          '- Normalize Persian/Arabic digits (۰-۹ / ٠-٩) to English digits before grading numeric inputs.',
          '- Ensure WCAG AA contrast, touch-friendly controls (>= 42px height), and responsive layout for phone, tablet, and classroom smartboard/projector.',
          '- Every interactive HTML lesson MUST integrate: (1) Teaching stage using the selected pedagogy method, (2) A conceptual understanding check distinguishing true comprehension from rote memorization, and (3) Targeted adaptive reteaching when the student picks a wrong/misconception answer.',
          '- If a PDF document is attached, carefully read BOTH text and visual figures/tables/diagrams (it may be scanned Persian textbook pages).',
          '- Return ONLY raw HTML with no markdown fences and no prose before or after.',
        ].join('\n')
      : [
          'You are an expert Persian adaptive educator and curriculum designer.',
          'Respond strictly in clear, natural, well-structured Persian suitable for classroom teaching or printing.',
          'Integrate the analyzed concept, chosen teaching method, conceptual understanding checks (not just rote recall), and targeted reteaching for common misconceptions.',
          'If a PDF document is attached, carefully inspect BOTH text and visual figures/exercises (it may be scanned Persian textbook pages).',
        ].join('\n');

    const inputBlocks: Array<
      | { type: 'document'; mime_type: string; data: string }
      | { type: 'text'; text: string }
    > = [];

    if (pdfBase64) {
      inputBlocks.push({
        type: 'document',
        mime_type: 'application/pdf',
        data: pdfBase64,
      });
    }

    if (previousContent && revisionInstruction) {
      inputBlocks.push({
        type: 'text',
        text: [
          'درخواست اصلاح و بهبود خروجی قبلی:',
          `دستور اصلاح معلم: ${revisionInstruction}`,
          '',
          'مشخصات و نقشه آموزشی:',
          promptText,
          '',
          'محتوای قبلی برای ویرایش:',
          previousContent,
          '',
          isHtmlOutput
            ? 'لطفاً نسخه کامل و اصلاح‌شده HTML تک‌فایلی را بدون هیچ توضیح اضافه برگردان.'
            : 'لطفاً نسخه کامل و اصلاح‌شده محتوای آموزشی را برگردان.',
        ].join('\n'),
      });
    } else {
      const combinedText = [
        promptText,
        rawText ? `\nمتن مرجع کتاب / جزوه:\n${rawText}` : '',
      ]
        .filter(Boolean)
        .join('\n');
      inputBlocks.push({
        type: 'text',
        text: combinedText,
      });
    }

    const ai = createStudioGeminiClient(apiKey);
    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      system_instruction: systemInstruction,
      input: inputBlocks,
      store: false,
    });

    const rawOutput = interaction.output_text?.trim() || '';
    if (!rawOutput) {
      sendJson(res, 502, {
        error: 'پاسخی از سرویس هوش مصنوعی دریافت نشد. لطفاً دوباره تلاش کنید.',
      });
      return;
    }

    const finalContent = isHtmlOutput ? stripHtmlMarkdownFence(rawOutput) : rawOutput;

    sendJson(res, 200, {
      content: finalContent,
      format: isHtmlOutput ? 'html' : 'text',
      contentType,
    });
  } catch (err) {
    const rawMessage =
      err instanceof Error ? err.message : 'خطای غیرمنتظره در تولید محتوای آموزشی.';
    const lower = rawMessage.toLowerCase();

    let statusCode = 500;
    let message = rawMessage;
    if (lower.includes('api_key') || lower.includes('permission_denied') || lower.includes('403')) {
      statusCode = 403;
      message =
        'کلید Gemini API معتبر نیست یا دسترسی ندارد. لطفاً تنظیمات کلید را در بخش Settings > Secrets بررسی کنید.';
    } else if (lower.includes('resource_exhausted') || lower.includes('429') || lower.includes('quota')) {
      statusCode = 429;
      message =
        'سهمیه سرویس هوش مصنوعی موقتاً تکمیل شده است. چند لحظه دیگر تلاش کنید یا از حالت «پرامپت‌ساز آماده» استفاده کنید.';
    }

    sendJson(res, statusCode, { error: message });
  }
}
