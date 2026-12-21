export type EduContentTypeId =
  | 'interactive-html'
  | 'quiz-html'
  | 'flashcards-html'
  | 'worksheet-exercises'
  | 'lesson-plan'
  | 'parent-guide';

export type EduDifficultyId = 'easy' | 'standard' | 'challenge';

export interface EduContentTypeMeta {
  id: EduContentTypeId;
  label: string;
  shortLabel: string;
  description: string;
  outputFormat: 'html' | 'text';
  extension: 'html' | 'txt';
  mimeType: string;
}

export interface EduGradeOption {
  id: string;
  label: string;
  ageRange: string;
  toneHint: string;
}

export interface EduDifficultyOption {
  id: EduDifficultyId;
  label: string;
  description: string;
}

export interface EduStudioPromptConfig {
  contentType: EduContentTypeId;
  gradeId: string;
  subject: string;
  lessonTitle: string;
  pageRange: string;
  difficulty: EduDifficultyId;
  questionCount: number;
  includeAnswerKey: boolean;
  teacherPrompt: string;
  sourceFileName?: string;
}

export const EDU_CONTENT_TYPES: EduContentTypeMeta[] = [
  {
    id: 'interactive-html',
    label: 'کاربرگ تعاملی HTML',
    shortLabel: 'کاربرگ تعاملی',
    description: 'صفحه تعاملی تک‌فایلی با تصحیح خودکار، امتیاز، راهنمای قدم‌به‌قدم و دکمه شروع مجدد',
    outputFormat: 'html',
    extension: 'html',
    mimeType: 'text/html',
  },
  {
    id: 'quiz-html',
    label: 'آزمون سریع کلاسی HTML',
    shortLabel: 'آزمون کلاسی',
    description: 'آزمون چهارگزینه‌ای مناسب ویدئوپروژکتور و تخته هوشمند با بازخورد فوری و کارنامه پایان آزمون',
    outputFormat: 'html',
    extension: 'html',
    mimeType: 'text/html',
  },
  {
    id: 'flashcards-html',
    label: 'فلش‌کارت و مرور مفهومی HTML',
    shortLabel: 'فلش‌کارت',
    description: 'کارت‌های دوطرفه کلیک‌پذیر برای مرور نکات کلیدی، فرمول‌ها، تعریف‌ها و پرسش‌های سریع',
    outputFormat: 'html',
    extension: 'html',
    mimeType: 'text/html',
  },
  {
    id: 'worksheet-exercises',
    label: 'مجموعه تمرین طبقه‌بندی‌شده',
    shortLabel: 'تمرین طبقه‌بندی‌شده',
    description: 'تمرین‌های مرحله‌به‌مرحله در سه سطح آسان، متوسط و چالشی همراه با پاسخنامه معلم',
    outputFormat: 'text',
    extension: 'txt',
    mimeType: 'text/plain',
  },
  {
    id: 'lesson-plan',
    label: 'طرح درس ۴۵ دقیقه‌ای',
    shortLabel: 'طرح درس',
    description: 'اهداف آموزشی، پیش‌نیازها، زمان‌بندی تدریس، فعالیت گروهی کلاسی و ارزشیابی پایانی',
    outputFormat: 'text',
    extension: 'txt',
    mimeType: 'text/plain',
  },
  {
    id: 'parent-guide',
    label: 'راهنمای والدین و تمرین در منزل',
    shortLabel: 'راهنمای والدین',
    description: 'توضیح ساده هدف درس برای خانواده، بازی‌های کوتاه خانگی و چک‌لیست همراهی بدون فشار',
    outputFormat: 'text',
    extension: 'txt',
    mimeType: 'text/plain',
  },
];

export const EDU_GRADE_OPTIONS: EduGradeOption[] = [
  { id: 'preschool', label: 'پیش‌دبستانی', ageRange: '۵ تا ۶ سال', toneHint: 'بسیار ساده، تصویری، جملات کوتاه و تشویقی' },
  { id: 'grade-1', label: 'پایه اول دبستان', ageRange: '۷ سال', toneHint: 'جملات کوتاه و بسیار روان، مثال‌های عینی و ملموس' },
  { id: 'grade-2', label: 'پایه دوم دبستان', ageRange: '۸ سال', toneHint: 'ساده، صمیمی، با مثال‌های روزمره کودکانه' },
  { id: 'grade-3', label: 'پایه سوم دبستان', ageRange: '۹ سال', toneHint: 'روشن، مرحله‌به‌مرحله، تشویقی و متناسب با تفکر عینی' },
  { id: 'grade-4', label: 'پایه چهارم دبستان', ageRange: '۱۰ سال', toneHint: 'شفاف و کاربردی، با تمرکز بر درک مفهوم و حل مسئله' },
  { id: 'grade-5', label: 'پایه پنجم دبستان', ageRange: '۱۱ سال', toneHint: 'منطقی و قابل فهم، با ارتباط‌دهی به موقعیت‌های واقعی' },
  { id: 'grade-6', label: 'پایه ششم دبستان', ageRange: '۱۲ سال', toneHint: 'تحلیلیِ ساده، تقویت مهارت استدلال و جمع‌بندی' },
  { id: 'grade-7-9', label: 'متوسطه اول (هفتم تا نهم)', ageRange: '۱۳ تا ۱۵ سال', toneHint: 'دقیق، منظم، آموزشی و برانگیزاننده تفکر تحلیلی' },
  { id: 'grade-10-12', label: 'متوسطه دوم (دهم تا دوازدهم)', ageRange: '۱۶ تا ۱۸ سال', toneHint: 'علمی، منسجم، مناسب آمادگی امتحانات و تسلط مفهومی' },
  { id: 'university', label: 'دانشگاهی / تخصصی', ageRange: '۱۸ سال به بالا', toneHint: 'آکادمیک، دقیق و مبتنی بر منابع علمی' },
];

export const EDU_DIFFICULTY_OPTIONS: EduDifficultyOption[] = [
  { id: 'easy', label: 'آسان / تقویتی', description: 'مناسب تثبیت مفاهیم پایه و دانش‌آموزانی که به تمرین اضافه نیاز دارند' },
  { id: 'standard', label: 'متوسط / مطابق کتاب', description: 'هم‌سطح تمرین‌ها و اهداف اصلی کتاب درسی' },
  { id: 'challenge', label: 'پیشرفته / چالشی', description: 'سوال‌های ترکیبی و مسئله‌محور برای تفکر عمیق‌تر' },
];

export const QUICK_TEACHER_SUGGESTIONS: string[] = [
  'با مثال‌های روزمره مانند خرید، میوه و زندگی واقعی توضیح بده',
  'مناسب دانش‌آموزانی باشد که به تمرین بیشتر و راهنمایی قدم‌به‌قدم نیاز دارند',
  'از شکل‌های ساده SVG (مثل محور اعداد، جدول یا نمودار) برای درک بهتر استفاده کن',
  'یک بخش چالش امتیازآور برای دانش‌آموزان سریع‌تر اضافه کن',
  'لحن کاملاً مثبت و بدون استرس باشد و در پایان پیام تشویقی نشان دهد',
];

export function getContentTypeMeta(id: EduContentTypeId): EduContentTypeMeta {
  return EDU_CONTENT_TYPES.find((t) => t.id === id) || EDU_CONTENT_TYPES[0];
}

export function getGradeMeta(id: string): EduGradeOption {
  return EDU_GRADE_OPTIONS.find((g) => g.id === id) || EDU_GRADE_OPTIONS[3];
}

export function getDifficultyMeta(id: EduDifficultyId): EduDifficultyOption {
  return EDU_DIFFICULTY_OPTIONS.find((d) => d.id === id) || EDU_DIFFICULTY_OPTIONS[1];
}

export function toPersianDigits(input: string | number): string {
  const digits = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹'];
  return String(input).replace(/\d/g, (d) => digits[Number(d)]);
}

export function buildSuggestedFileName(config: EduStudioPromptConfig): string {
  const meta = getContentTypeMeta(config.contentType);
  const grade = getGradeMeta(config.gradeId);
  const cleanPart = (val: string) =>
    val
      .trim()
      .replace(/[/\\:*?"<>|]+/g, '')
      .replace(/\s+/g, '-')
      .slice(0, 40);

  const parts = [
    cleanPart(config.subject || 'درس'),
    cleanPart(grade.label),
    config.lessonTitle.trim() ? cleanPart(config.lessonTitle) : '',
    config.pageRange.trim() ? `صفحه-${cleanPart(config.pageRange)}` : '',
    cleanPart(meta.shortLabel),
  ].filter(Boolean);

  return `${parts.join('-')}.${meta.extension}`;
}

export function buildTeacherPrompt(config: EduStudioPromptConfig): string {
  const meta = getContentTypeMeta(config.contentType);
  const grade = getGradeMeta(config.gradeId);
  const difficulty = getDifficultyMeta(config.difficulty);

  const lines: string[] = [
    'شما یک طراح متخصص محتوای آموزشی، معلم باتجربه و توسعه‌دهنده محتوای تعاملی فارسی هستید.',
    'بر اساس فایل PDF یا موضوع درسی مشخص‌شده، یک محتوای آموزشی دقیق، جذاب، کاملاً فارسی و متناسب با سن دانش‌آموز تولید کنید.',
    '',
    'مشخصات آموزشی:',
    `- نوع خروجی درخواستی: ${meta.label} (${meta.description})`,
    `- پایه تحصیلی و گروه سنی: ${grade.label} (${grade.ageRange})`,
    `- لحن و سطح زبان: ${grade.toneHint}`,
    `- نام درس: ${config.subject.trim() || 'طبق فایل درسی'}`,
    config.lessonTitle.trim() ? `- فصل / عنوان درس: ${config.lessonTitle.trim()}` : '',
    config.pageRange.trim() ? `- محدوده صفحات هدف: ${config.pageRange.trim()}` : '',
    config.sourceFileName ? `- نام فایل مرجع: ${config.sourceFileName}` : '',
    `- سطح دشواری: ${difficulty.label} — ${difficulty.description}`,
    meta.id === 'interactive-html' || meta.id === 'quiz-html' || meta.id === 'flashcards-html' || meta.id === 'worksheet-exercises'
      ? `- تعداد سوال / فعالیت پیشنهادی: ${toPersianDigits(config.questionCount)} مورد`
      : '',
    `- پاسخنامه یا راهنمای تصحیح: ${config.includeAnswerKey ? 'بله، حتماً شامل پاسخ و توضیح کوتاه باشد' : 'خیر، فقط فعالیت و تمرین بدون لو دادن پاسخ اولیه'}`,
    '',
  ].filter((line) => line !== undefined) as string[];

  if (meta.outputFormat === 'html') {
    lines.push(
      'الزامات فنی و ظاهری خروجی HTML (بسیار مهم):',
      '۱. خروجی باید فقط یک فایل کامل HTML (شامل <!DOCTYPE html>، CSS داخل <style> و JavaScript داخل <script>) باشد تا بدون نیاز به فایل دیگر یا اینترنت اجرا شود.',
      '۲. کل صفحه باید راست‌به‌چپ (dir="rtl" lang="fa") با فونت خوانا (system-ui, Tahoma, Vazirmatn fallback)، رنگ‌بندی آرام آموزشی و کنتراست عالی باشد.',
      '۳. هیچ کتابخانه، فونت یا تصویر خارجی از اینترنت بارگذاری نکنید؛ برای نمودار، محور اعداد، شکل هندسی یا آیکون فقط از SVG داخلی تمیز استفاده کنید.',
      '۴. تمام اعداد و متن‌ها در رابط کاربری فارسی و خوانا باشند؛ در ورودی‌های عددی هم اعداد فارسی و هم انگلیسی پذیرفته شوند تا دانش‌آموز دچار خطا نشود.',
      '۵. طراحی واکنش‌گرا باشد تا روی موبایل، تبلت، لپ‌تاپ و ویدئوپروژکتور کلاس به‌خوبی نمایش داده شود و دکمه‌ها اندازه مناسب لمس داشته باشند.',
      '۶. بدون هیچ توضیح اضافه‌ای قبل یا بعد از کد، فقط کد کامل HTML را برگردانید.'
    );

    if (meta.id === 'interactive-html') {
      lines.push(
        '۷. شامل بخش خلاصه خیلی کوتاه درس در بالا، تمرین‌های متنوع تعاملی (ورودی پاسخ، چندگزینه‌ای، جورکردنی یا انتخاب صحیح/غلط)، دکمه «بررسی پاسخ‌ها»، نمایش نمره و بازخورد تشویقی، نمایش راهنمای قدم‌به‌قدم در صورت نیاز و دکمه «شروع دوباره» باشد.'
      );
    } else if (meta.id === 'quiz-html') {
      lines.push(
        '۷. سوالات به‌صورت مرحله‌به‌مرحله (یکی‌یکی با نوار پیشرفت) نمایش داده شوند؛ بعد از انتخاب هر گزینه توضیح آموزشی کوتاه نمایش داده شود و در پایان کارنامه و دکمه تکرار آزمون باشد.'
      );
    } else if (meta.id === 'flashcards-html') {
      lines.push(
        '۷. کارت‌های بزرگ دوطرفه با انیمیشن نرم برگشتن روی کلیک داشته باشد (روی کارت: پرسش یا مفهوم / پشت کارت: توضیح ساده و مثال)، همراه با دکمه‌های «قبلی»، «بعدی»، «بر زدن کارت‌ها» و نشانگر پیشرفت.'
      );
    }
  } else {
    lines.push(
      'الزامات نگارش محتوا:',
      '۱. متن کاملاً فارسی، راست‌به‌چپ، منظم با تیترها و شماره‌گذاری شفاف باشد تا مستقیم برای تدریس یا چاپ قابل استفاده باشد.',
      '۲. تمام محتوا مستقیماً منطبق بر مفاهیم همین فصل/صفحات کتاب باشد و از مطالب خارج از سطح دانش‌آموز پرهیز شود.',
      '۳. اگر مثال ریاضی یا علمی وجود دارد، راه‌حل را گام‌به‌گام و قابل درک برای گروه سنی هدف بنویسید.'
    );
  }

  if (config.teacherPrompt.trim()) {
    lines.push('', 'دستورالعمل اختصاصی معلم:', config.teacherPrompt.trim());
  }

  return lines.filter((line, idx, arr) => !(line === '' && arr[idx - 1] === '')).join('\n').trim();
}

export function extractHtmlFromResponse(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';

  const fencedMatch = trimmed.match(/```(?:html|htm)?\s*\n([\s\S]*?)```/i);
  if (fencedMatch && fencedMatch[1]) {
    return fencedMatch[1].trim();
  }

  const doctypeIdx = trimmed.search(/<!doctype\s+html/i);
  if (doctypeIdx !== -1) {
    const htmlEndIdx = trimmed.toLowerCase().lastIndexOf('</html>');
    if (htmlEndIdx !== -1) {
      return trimmed.slice(doctypeIdx, htmlEndIdx + 7).trim();
    }
    return trimmed.slice(doctypeIdx).trim();
  }

  const htmlStartIdx = trimmed.search(/<html[\s>]/i);
  if (htmlStartIdx !== -1) {
    const htmlEndIdx = trimmed.toLowerCase().lastIndexOf('</html>');
    if (htmlEndIdx !== -1) {
      return trimmed.slice(htmlStartIdx, htmlEndIdx + 7).trim();
    }
    return trimmed.slice(htmlStartIdx).trim();
  }

  return trimmed;
}
