import { GoogleGenAI } from '@google/genai';
import {
  type ApiRequest,
  type ApiResponse,
  isValidVercelBlobUrl,
  readJsonBody,
  sendJson,
} from '../_lib/blobLibrary.js';

const MAX_PDF_BASE64_LENGTH = 5_600_000;
const MAX_PDF_FETCH_BYTES = 8 * 1024 * 1024;

interface AnalyzeRequestBody {
  gradeLabel?: string;
  ageRange?: string;
  subject?: string;
  lessonTitle?: string;
  pageRange?: string;
  rawText?: string;
  teacherPrompt?: string;
  pdfBase64?: string;
  pdfUrl?: string;
}

const ANALYSIS_SCHEMA = {
  type: 'object',
  properties: {
    coreConcept: {
      type: 'string',
      description: 'The single core concept being taught, written clearly in Persian.',
    },
    learningObjectives: {
      type: 'array',
      items: { type: 'string' },
      description: '3 to 4 measurable learning objectives in Persian.',
    },
    prerequisites: {
      type: 'array',
      items: { type: 'string' },
      description: '2 to 4 prerequisite concepts the student needs beforehand, in Persian.',
    },
    difficultyLevel: {
      type: 'string',
      enum: ['easy', 'standard', 'challenge'],
      description: 'Estimated cognitive difficulty for this grade level.',
    },
    difficultyReason: {
      type: 'string',
      description: 'Short explanation in Persian for why this concept has that difficulty level.',
    },
    commonMisconceptions: {
      type: 'array',
      items: { type: 'string' },
      description: '3 to 4 realistic common student mistakes or misconceptions in Persian.',
    },
    recommendedMethod: {
      type: 'string',
      enum: ['real-world', 'visual', 'animation', 'story', 'game', 'smart-board'],
      description: 'Best single teaching method to transfer this specific concept.',
    },
    recommendedMethodLabel: {
      type: 'string',
      description: 'Persian label of the recommended teaching method.',
    },
    recommendedMethodReason: {
      type: 'string',
      description: 'Clear pedagogical reason in Persian why this teaching method fits best.',
    },
    alternativeMethods: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          id: {
            type: 'string',
            enum: ['real-world', 'visual', 'animation', 'story', 'game', 'smart-board'],
          },
          label: { type: 'string' },
          reason: { type: 'string' },
        },
        required: ['id', 'label', 'reason'],
      },
      description: '2 good alternative teaching methods in Persian.',
    },
    recommendedFormat: {
      type: 'string',
      enum: [
        'video-storyboard',
        'interactive-html',
        'game-html',
        'smart-tutor-html',
        'quiz-html',
        'flashcards-html',
        'worksheet-exercises',
        'lesson-plan',
        'parent-guide',
      ],
      description: 'Best delivery format matching the concept and student age.',
    },
    recommendedFormatReason: {
      type: 'string',
      description: 'Why this delivery format best helps students understand rather than memorize.',
    },
    conceptualCheckFocus: {
      type: 'string',
      description:
        'A concise guide in Persian explaining how to test true conceptual understanding instead of rote memorization.',
    },
    remediationStrategies: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          misconception: { type: 'string' },
          reteachApproach: { type: 'string' },
        },
        required: ['misconception', 'reteachApproach'],
      },
      description:
        'Targeted reteaching strategy in Persian for each common misconception listed above.',
    },
  },
  required: [
    'coreConcept',
    'learningObjectives',
    'prerequisites',
    'difficultyLevel',
    'difficultyReason',
    'commonMisconceptions',
    'recommendedMethod',
    'recommendedMethodLabel',
    'recommendedMethodReason',
    'alternativeMethods',
    'recommendedFormat',
    'recommendedFormatReason',
    'conceptualCheckFocus',
    'remediationStrategies',
  ],
};

function createAnalyzeClient(apiKey: string) {
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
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
      throw new Error('حجم فایل PDF بیشتر از ۸ مگابایت است. لطفاً فقط صفحات مورد نظر را انتخاب کنید.');
    }
  }

  const arrayBuffer = await response.arrayBuffer();
  if (arrayBuffer.byteLength > MAX_PDF_FETCH_BYTES) {
    throw new Error('حجم فایل PDF بیشتر از ۸ مگابایت است. لطفاً فقط صفحات مورد نظر را انتخاب کنید.');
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
    const body = await readJsonBody<AnalyzeRequestBody>(req);
    const subject = typeof body.subject === 'string' ? body.subject.trim().slice(0, 120) : '';
    const lessonTitle =
      typeof body.lessonTitle === 'string' ? body.lessonTitle.trim().slice(0, 200) : '';
    const gradeLabel =
      typeof body.gradeLabel === 'string' ? body.gradeLabel.trim().slice(0, 100) : '';
    const ageRange = typeof body.ageRange === 'string' ? body.ageRange.trim().slice(0, 60) : '';
    const pageRange =
      typeof body.pageRange === 'string' ? body.pageRange.trim().slice(0, 60) : '';
    const rawText = typeof body.rawText === 'string' ? body.rawText.trim().slice(0, 12000) : '';
    const teacherPrompt =
      typeof body.teacherPrompt === 'string' ? body.teacherPrompt.trim().slice(0, 2000) : '';

    let pdfBase64: string | null = null;
    if (typeof body.pdfBase64 === 'string' && body.pdfBase64.trim()) {
      const cleaned = body.pdfBase64.replace(/^data:application\/pdf;base64,/i, '').trim();
      if (cleaned.length > MAX_PDF_BASE64_LENGTH) {
        sendJson(res, 413, {
          error:
            'حجم فایل PDF ارسالی بیش از حد مجاز است. لطفاً بازه صفحات کوچک‌تری (مثلاً ۲ تا ۵ صفحه) انتخاب کنید.',
        });
        return;
      }
      pdfBase64 = cleaned;
    } else if (typeof body.pdfUrl === 'string' && body.pdfUrl.trim()) {
      pdfBase64 = await fetchPdfBase64FromBlob(body.pdfUrl.trim());
    }

    if (!pdfBase64 && !rawText && !lessonTitle && !teacherPrompt) {
      sendJson(res, 400, {
        error: 'لطفاً حداقل یکی از ورودی‌ها (فایل PDF، متن درس یا عنوان/موضوع درس) را وارد کنید.',
      });
      return;
    }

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

    const textPrompt = [
      'محتوای درسی زیر را از نظر شناختی و آموزشی تحلیل کن تا قبل از تولید محتوا، مفهوم اصلی، اهداف یادگیری، پیش‌نیازها، سطح دشواری، خطاهای رایج دانش‌آموزان، بهترین روش انتقال مفهوم و شیوه ارزیابی درک واقعی (نه حفظ کردن) مشخص شود.',
      '',
      `پایه تحصیلی و سن: ${gradeLabel || 'نامشخص'} (${ageRange || 'نامشخص'})`,
      `نام درس: ${subject || 'نامشخص'}`,
      lessonTitle ? `عنوان درس / فصل: ${lessonTitle}` : '',
      pageRange ? `محدوده صفحات: ${pageRange}` : '',
      rawText ? `\nمتن کتاب / جزوه واردشده توسط معلم:\n${rawText}` : '',
      teacherPrompt ? `\nتوضیح اضافه معلم:\n${teacherPrompt}` : '',
    ]
      .filter(Boolean)
      .join('\n');

    inputBlocks.push({ type: 'text', text: textPrompt });

    const ai = createAnalyzeClient(apiKey);
    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      system_instruction: [
        'You are a master Persian pedagogy specialist, instructional designer, and curriculum diagnostician.',
        'Analyze the provided lesson PDF (reading both text and visual figures/diagrams, including scanned Persian textbook pages), excerpt text, or topic.',
        'Choose the single BEST teaching method among: real-world (تجربه واقعی), visual (تصویر و نمودار), animation (انیمیشن و حرکت مرحله‌به‌مرحله), story (داستان‌سرایی), game (بازی آموزشی), smart-board (تخته هوشمند).',
        'Choose the single BEST delivery format among: video-storyboard (ویدئوی آموزشی), interactive-html (آموزش تعاملی), game-html (بازی آموزشی), smart-tutor-html (معلم هوشمند), quiz-html, flashcards-html, worksheet-exercises, lesson-plan, parent-guide.',
        'Focus conceptualCheckFocus on distinguishing TRUE understanding from rote memorization.',
        'Map every misconception to a concrete, age-appropriate reteaching approach in remediationStrategies.',
        'All human-readable text MUST be clear, natural Persian.',
      ].join('\n'),
      input: inputBlocks,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: ANALYSIS_SCHEMA,
      },
      store: false,
    });

    const jsonStr = interaction.output_text?.trim() || '';
    if (!jsonStr) {
      sendJson(res, 502, { error: 'پاسخی از سرویس تحلیل مفهوم دریافت نشد.' });
      return;
    }

    const analysis = JSON.parse(jsonStr);
    sendJson(res, 200, { analysis });
  } catch (err) {
    const rawMessage =
      err instanceof Error ? err.message : 'خطای غیرمنتظره در تحلیل هوشمند مفهوم.';
    const lower = rawMessage.toLowerCase();

    let statusCode = 500;
    let message = rawMessage;
    if (lower.includes('api_key') || lower.includes('permission_denied') || lower.includes('403')) {
      statusCode = 403;
      message =
        'کلید Gemini API معتبر نیست یا دسترسی ندارد. لطفاً تنظیمات کلید را در Settings > Secrets بررسی کنید.';
    } else if (lower.includes('resource_exhausted') || lower.includes('429') || lower.includes('quota')) {
      statusCode = 429;
      message =
        'سهمیه سرویس هوش مصنوعی موقتاً تکمیل شده است. چند لحظه دیگر تلاش کنید یا از حالت «پرامپت‌ساز آماده» استفاده کنید.';
    }

    sendJson(res, statusCode, { error: message });
  }
}
