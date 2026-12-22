export type EduContentTypeId =
  | 'video-storyboard'
  | 'interactive-html'
  | 'game-html'
  | 'smart-tutor-html'
  | 'quiz-html'
  | 'flashcards-html'
  | 'worksheet-exercises'
  | 'lesson-plan'
  | 'parent-guide';

export type EduTeachingMethodId =
  | 'real-world'
  | 'visual'
  | 'animation'
  | 'story'
  | 'game'
  | 'smart-board';

export type EduDifficultyId = 'easy' | 'standard' | 'challenge';

export interface EduTeachingMethodMeta {
  id: EduTeachingMethodId;
  label: string;
  description: string;
  instruction: string;
}

export interface EduContentTypeMeta {
  id: EduContentTypeId;
  label: string;
  shortLabel: string;
  description: string;
  outputFormat: 'html' | 'text';
  extension: 'html' | 'txt';
  mimeType: string;
  featured?: boolean;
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

export interface ConceptAnalysisResult {
  coreConcept: string;
  learningObjectives: string[];
  prerequisites: string[];
  difficultyLevel: EduDifficultyId;
  difficultyReason: string;
  commonMisconceptions: string[];
  recommendedMethod: EduTeachingMethodId;
  recommendedMethodLabel: string;
  recommendedMethodReason: string;
  alternativeMethods: {
    id: EduTeachingMethodId;
    label: string;
    reason: string;
  }[];
  recommendedFormat: EduContentTypeId;
  recommendedFormatReason: string;
  conceptualCheckFocus: string;
  remediationStrategies: {
    misconception: string;
    reteachApproach: string;
  }[];
}

export interface EduStudioPromptConfig {
  contentType: EduContentTypeId;
  teachingMethod: EduTeachingMethodId | 'auto';
  gradeId: string;
  subject: string;
  lessonTitle: string;
  pageRange: string;
  difficulty: EduDifficultyId;
  questionCount: number;
  includeAnswerKey: boolean;
  teacherPrompt: string;
  rawText?: string;
  sourceFileName?: string;
}

export const EDU_TEACHING_METHODS: EduTeachingMethodMeta[] = [
  {
    id: 'real-world',
    label: 'تجربه واقعی',
    description: 'اتصال مستقیم مفهوم به مثال‌های زندگی روزمره و اشیاء ملموس',
    instruction:
      'آموزش را با موقعیت‌های ملموس و روزمره (مثل خرید، تقسیم خوراکی، زمان‌بندی یا مشاهده محیط اطراف) شروع کن و سپس به قانون علمی/ریاضی برس.',
  },
  {
    id: 'visual',
    label: 'تصویر و نمودار',
    description: 'نمایش مفهومی با شکل‌های هندسی، محور اعداد، جدول و نمودارهای SVG',
    instruction:
      'مفهوم را در قالب شکل‌های SVG شفاف، رنگ‌بندی هدفمند، نمودارهای مقایسه‌ای، کسرهای مصور یا محور اعداد نمایش بده تا دانش‌آموز ساختار را با چشم ببیند.',
  },
  {
    id: 'animation',
    label: 'انیمیشن مرحله‌به‌مرحله',
    description: 'تغییر حرکتی و گام‌به‌گام اجزا با کنترل «پخش، مکث و گام بعدی»',
    instruction:
      'مفهوم را به کمک انیمیشن‌های نرم CSS/SVG و دکمه‌های کنترل مرحله (مرحله قبل، پخش حرکت، مرحله بعد، شروع دوباره) نشان بده تا دانش‌آموز فرآیند تبدیل را ببیند.',
  },
  {
    id: 'story',
    label: 'داستان و سناریو',
    description: 'روایت داستانی جذاب و شخصیت‌محور برای درگیرکردن ذهن و حافظه مفهومی',
    instruction:
      'مفهوم را در قالب یک داستان کوتاه و متناسب با سن دانش‌آموز با یک مسئله واقعی در دل قصه آموزش بده تا کودک همراه شخصیت‌ها راه‌حل را کشف کند.',
  },
  {
    id: 'game',
    label: 'بازی و چالش',
    description: 'یادگیری فعال با امتیاز، مراحل، پاداش و رقابت سالم',
    instruction:
      'آموزش را در قالب یک چالش مرحله‌ای یا بازی انگیزشی با امتیاز، بازخورد فوری و انگیزش مثبت طراحی کن بدون آنکه عمق مفهومی از بین برود.',
  },
  {
    id: 'smart-board',
    label: 'تخته هوشمند کلاسی',
    description: 'تدریس گام‌به‌گام با نوشتار بزرگ، پاک‌کن/مراحل حل و مشارکت کلاسی',
    instruction:
      'صفحه را مانند تخته هوشمند کلاس با فونت درشت، تفکیک شفاف مراحل حل، دکمه «نمایش گام بعدی» و بخش پرسش کلاسی برای حل گروهی طراحی کن.',
  },
];

export const EDU_CONTENT_TYPES: EduContentTypeMeta[] = [
  {
    id: 'video-storyboard',
    label: 'ویدئوی آموزشی (اسلاید متحرک HTML)',
    shortLabel: 'ویدئوی آموزشی',
    description: 'پخش خودکار صحنه‌های انیمیشنی SVG همراه با زیرنویس و متن گوینده برای تدریس یا ضبط',
    outputFormat: 'html',
    extension: 'html',
    mimeType: 'text/html',
    featured: true,
  },
  {
    id: 'interactive-html',
    label: 'آموزش تعاملی (کاربرگ هوشمند HTML)',
    shortLabel: 'آموزش تعاملی',
    description: 'تدریس تعاملی + ارزیابی درک مفهومی (نه حفظی) + بازخورد و آموزش مجدد در همان صفحه',
    outputFormat: 'html',
    extension: 'html',
    mimeType: 'text/html',
    featured: true,
  },
  {
    id: 'game-html',
    label: 'بازی آموزشی تعاملی HTML',
    shortLabel: 'بازی آموزشی',
    description: 'بازی چندمرحله‌ای با امتیاز، چالش مفهومی، جلوه بصری SVG و آموزش کوتاه هنگام خطا',
    outputFormat: 'html',
    extension: 'html',
    mimeType: 'text/html',
    featured: true,
  },
  {
    id: 'smart-tutor-html',
    label: 'معلم هوشمند (رفع اشکال تطبیقی HTML)',
    shortLabel: 'معلم هوشمند',
    description: 'مربی قدم‌به‌قدم که دلیل اشتباه دانش‌آموز را تشخیص می‌دهد و با روش ساده‌تر دوباره آموزش می‌دهد',
    outputFormat: 'html',
    extension: 'html',
    mimeType: 'text/html',
    featured: true,
  },
  {
    id: 'quiz-html',
    label: 'آزمون مفهومی کلاسی HTML',
    shortLabel: 'آزمون مفهومی',
    description: 'آزمون چهارگزینه‌ای مناسب ویدئوپروژکتور با تشخیص حفظ‌کردن در برابر فهم واقعی',
    outputFormat: 'html',
    extension: 'html',
    mimeType: 'text/html',
  },
  {
    id: 'flashcards-html',
    label: 'فلش‌کارت و مرور مفهومی HTML',
    shortLabel: 'فلش‌کارت',
    description: 'کارت‌های دوطرفه کلیک‌پذیر برای مرور نکات کلیدی، مثال‌ها و علت‌ها',
    outputFormat: 'html',
    extension: 'html',
    mimeType: 'text/html',
  },
  {
    id: 'worksheet-exercises',
    label: 'مجموعه تمرین طبقه‌بندی‌شده',
    shortLabel: 'تمرین طبقه‌بندی‌شده',
    description: 'تمرین‌های آسان، متوسط، چالشی و سوال‌های درک مفهومی همراه با پاسخنامه معلم',
    outputFormat: 'text',
    extension: 'txt',
    mimeType: 'text/plain',
  },
  {
    id: 'lesson-plan',
    label: 'طرح درس ۴۵ دقیقه‌ای',
    shortLabel: 'طرح درس',
    description: 'اهداف، پیش‌نیازها، زمان‌بندی تدریس، ارزیابی مفهومی و برنامه آموزش مجدد کلاسی',
    outputFormat: 'text',
    extension: 'txt',
    mimeType: 'text/plain',
  },
  {
    id: 'parent-guide',
    label: 'راهنمای والدین و تمرین در منزل',
    shortLabel: 'راهنمای والدین',
    description: 'توضیح ساده هدف درس، بازی‌های خانگی و کمک به رفع اشتباهات رایج بدون فشار',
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
  { id: 'easy', label: 'آسان / تقویتی', description: 'مناسب تثبیت مفاهیم پایه و آموزش مجدد برای رفع اشکال' },
  { id: 'standard', label: 'متوسط / مطابق کتاب', description: 'هم‌سطح تمرین‌ها و اهداف اصلی کتاب درسی' },
  { id: 'challenge', label: 'پیشرفته / چالشی', description: 'سوال‌های ترکیبی و مسئله‌محور برای تفکر عمیق‌تر' },
];

export const QUICK_TEACHER_SUGGESTIONS: string[] = [
  'سوال‌ها طوری باشند که تفاوت «فهم واقعی» و «حفظ کردن» مشخص شود',
  'اگر دانش‌آموز اشتباه کرد، دقیقاً دلیل اشتباهش را با مثال ساده‌تر توضیح بده',
  'از شکل‌های SVG (مثل محور اعداد، دایره کسر یا جدول ارزش مکانی) استفاده کن',
  'در پایان یک تمرین کوتاه آموزش مجدد برای دانش‌آموز نیازمند تقویت بگذار',
  'مناسب پخش روی ویدئوپروژکتور و تخته هوشمند کلاس باشد',
];

export function getContentTypeMeta(id: EduContentTypeId): EduContentTypeMeta {
  return EDU_CONTENT_TYPES.find((t) => t.id === id) || EDU_CONTENT_TYPES[1];
}

export function getTeachingMethodMeta(id: EduTeachingMethodId): EduTeachingMethodMeta {
  return EDU_TEACHING_METHODS.find((m) => m.id === id) || EDU_TEACHING_METHODS[1];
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

export function buildSuggestedFileName(
  config: EduStudioPromptConfig,
  remediationLabel?: string
): string {
  const meta = getContentTypeMeta(config.contentType);
  const grade = getGradeMeta(config.gradeId);
  const cleanPart = (val: string) =>
    val
      .trim()
      .replace(/[/\\:*?"<>|]+/g, '')
      .replace(/\s+/g, '-')
      .slice(0, 36);

  const parts = [
    cleanPart(config.subject || 'درس'),
    cleanPart(grade.label),
    config.lessonTitle.trim() ? cleanPart(config.lessonTitle) : '',
    config.pageRange.trim() ? `صفحه-${cleanPart(config.pageRange)}` : '',
    remediationLabel ? 'آموزش-مجدد' : '',
    cleanPart(meta.shortLabel),
  ].filter(Boolean);

  return `${parts.join('-')}.${meta.extension}`;
}

export function buildAnalysisPrompt(config: EduStudioPromptConfig): string {
  const grade = getGradeMeta(config.gradeId);
  return [
    'شما یک متخصص طراحی آموزشی و شناخت‌شناسی یادگیری هستید.',
    'ابتدا محتوای درسی زیر را تحلیل کن و دقیقاً بگو چه مفهومی باید آموزش داده شود و بهترین روش انتقال آن چیست:',
    '',
    `- پایه تحصیلی و سن: ${grade.label} (${grade.ageRange})`,
    `- نام درس: ${config.subject.trim() || 'طبق فایل درسی'}`,
    config.lessonTitle.trim() ? `- فصل / عنوان درس: ${config.lessonTitle.trim()}` : '',
    config.pageRange.trim() ? `- محدوده صفحات: ${config.pageRange.trim()}` : '',
    config.sourceFileName ? `- فایل مرجع: ${config.sourceFileName}` : '',
    config.rawText?.trim() ? `\nمتن درس:\n${config.rawText.trim()}` : '',
    config.teacherPrompt.trim() ? `\nتوضیح معلم:\n${config.teacherPrompt.trim()}` : '',
    '',
    'لطفاً خروجی را در این ۴ بخش شفاف ارائه کن:',
    '۱. تحلیل مفهوم: مفهوم اصلی، اهداف آموزشی، پیش‌نیازها، سطح دشواری و خطاهای رایج دانش‌آموزان.',
    '۲. انتخاب بهترین روش آموزش (از میان: تجربه واقعی، تصویر و نمودار، انیمیشن مرحله‌به‌مرحله، داستان و سناریو، بازی، تخته هوشمند) همراه با دلیل.',
    '۳. انتخاب بهترین قالب ارائه (ویدئوی آموزشی، آموزش تعاملی، بازی آموزشی یا معلم هوشمند).',
    '۴. ارزیابی یادگیری (چطور بفهمیم دانش‌آموز مفهوم را واقعاً فهمیده و فقط حفظ نکرده؟) و راهکار آموزش مجدد برای هر خطای رایج.',
  ]
    .filter(Boolean)
    .join('\n');
}

export function buildTeacherPrompt(
  config: EduStudioPromptConfig,
  analysis?: ConceptAnalysisResult | null,
  targetMisconception?: { misconception: string; reteachApproach: string } | null
): string {
  const meta = getContentTypeMeta(config.contentType);
  const grade = getGradeMeta(config.gradeId);
  const difficulty = getDifficultyMeta(config.difficulty);
  const resolvedMethodId: EduTeachingMethodId =
    config.teachingMethod === 'auto'
      ? analysis?.recommendedMethod || 'visual'
      : config.teachingMethod;
  const methodMeta = getTeachingMethodMeta(resolvedMethodId);

  const lines: string[] = [
    'شما یک طراح ارشد محتوای آموزشی تطبیقی، معلم باتجربه و توسعه‌دهنده محتوای تعاملی فارسی هستید.',
    targetMisconception
      ? 'هدف ویژه این فایل «آموزش مجدد و رفع اشکال هدفمند» برای دانش‌آموزی است که در این مفهوم دچار خطا شده است.'
      : 'بر اساس تحلیل مفهوم درسی، بهترین روش تدریس را اجرا کن تا دانش‌آموز مفهوم را واقعاً درک کند (نه اینکه فقط پاسخ را حفظ کند).',
    '',
    'مشخصات آموزشی:',
    `- نوع قالب خروجی: ${meta.label}`,
    `- روش آموزش انتخاب‌شده: ${methodMeta.label} — ${methodMeta.instruction}`,
    `- پایه تحصیلی و گروه سنی: ${grade.label} (${grade.ageRange})`,
    `- لحن و سطح زبان: ${grade.toneHint}`,
    `- نام درس: ${config.subject.trim() || 'طبق فایل درسی'}`,
    config.lessonTitle.trim() ? `- فصل / عنوان درس: ${config.lessonTitle.trim()}` : '',
    config.pageRange.trim() ? `- محدوده صفحات هدف: ${config.pageRange.trim()}` : '',
    config.sourceFileName ? `- نام فایل مرجع: ${config.sourceFileName}` : '',
    `- سطح دشواری: ${difficulty.label} — ${difficulty.description}`,
    meta.id !== 'lesson-plan' && meta.id !== 'parent-guide'
      ? `- تعداد سوال / صحنه / مرحله: ${toPersianDigits(config.questionCount)} مورد`
      : '',
    `- راهنما و پاسخنامه آموزشی: ${config.includeAnswerKey ? 'بله، با توضیح علت درست/نادرست بودن پاسخ' : 'خیر، فقط فعالیت و راهنمای کشف پاسخ'}`,
  ].filter(Boolean) as string[];

  if (analysis) {
    lines.push(
      '',
      'نتیجه تحلیل هوشمند مفهوم (حتماً در ساختار محتوا رعایت شود):',
      `- مفهوم اصلی: ${analysis.coreConcept}`,
      `- اهداف یادگیری: ${analysis.learningObjectives.join(' | ')}`,
      `- پیش‌نیازها: ${analysis.prerequisites.join(' | ')}`,
      `- خطاهای رایج دانش‌آموزان: ${analysis.commonMisconceptions.join(' | ')}`,
      `- معیار سنجش درک واقعی (نه حفظی): ${analysis.conceptualCheckFocus}`,
      '- برنامه آموزش مجدد برای خطاهای رایج:',
      ...analysis.remediationStrategies.map(
        (r, i) => `  ${toPersianDigits(i + 1)}. خطا: «${r.misconception}» ← روش آموزش مجدد: ${r.reteachApproach}`
      )
    );
  }

  if (targetMisconception) {
    lines.push(
      '',
      'تمرکز اختصاصی آموزش مجدد:',
      `- مشکل یا بدفهمی هدف: «${targetMisconception.misconception}»`,
      `- راهکار آموزش مجدد: ${targetMisconception.reteachApproach}`,
      'این فایل را کاملاً آرام، قدم‌به‌قدم، با مثال‌های خیلی ساده‌تر و یک آزمونک اطمینان از درک در پایان بساز.'
    );
  }

  if (meta.outputFormat === 'html') {
    lines.push(
      '',
      'الزامات فنی و ظاهری خروجی HTML (بسیار مهم):',
      '۱. فقط یک فایل کامل HTML (شامل <!DOCTYPE html>، CSS داخل <style> و JavaScript داخل <script>) بدون هیچ منبع خارجی از اینترنت برگردان.',
      '۲. کل صفحه راست‌به‌چپ (dir="rtl" lang="fa") با رنگ‌بندی آرام آموزشی، کنتراست عالی و چیدمان واکنش‌گرا برای موبایل، تبلت و تخته هوشمند باشد.',
      '۳. از SVG داخلی برای تصویرسازی، نمودار، انیمیشن یا شخصیت/اشیاء آموزشی استفاده کن.',
      '۴. تمام اعداد نمایشی فارسی باشند و در ورودی‌های عددی هم ارقام فارسی و هم انگلیسی پذیرفته شوند.',
      '۵. بدون هیچ توضیح اضافه‌ای قبل یا بعد از کد، فقط کد کامل HTML را برگردان.'
    );

    if (meta.id === 'video-storyboard') {
      lines.push(
        '۶. قالب «ویدئوی آموزشی تعاملی»: صحنه‌ها را مانند یک ویدئوی اسلایدی متحرک بساز؛ دارای دکمه «پخش / توقف»، «صحنه قبلی / بعدی»، نوار پیشرفت زمانی، انیمیشن SVG مرتبط با هر صحنه، زیرنویس فارسی گوینده در پایین صحنه و امکان پرش به صحنه‌ی «ارزیابی درک مفهومی و رفع اشکال» در پایان.'
      );
    } else if (meta.id === 'game-html') {
      lines.push(
        '۶. قالب «بازی آموزشی»: مراحل جذاب و متناسب با سن دانش‌آموز، امتیاز و نشانگر پیشرفت، بازخورد تصویری فوری و اگر دانش‌آموز اشتباه کرد به‌جای فقط کم‌کردن امتیاز، یک نکته آموزش مجدد مرتبط با همان خطای رایج نمایش بده و اجازه تلاش دوباره بده.'
      );
    } else if (meta.id === 'smart-tutor-html') {
      lines.push(
        '۶. قالب «معلم هوشمند تطبیقی»: محیط گفت‌وگوی مرحله‌به‌مرحله آموزشی بساز؛ معلم اول مفهوم را کوتاه با روش انتخاب‌شده توضیح می‌دهد، بعد سوالی می‌پرسد که نشان دهد دانش‌آموز واقعاً فهمیده یا حفظ کرده است. هر گزینه غلط به یک «بدفهمی رایج» مشخص متصل باشد و معلم هوشمند بلافاصله همان بدفهمی را با مثال ساده‌تر و تصویر SVG دوباره آموزش دهد!'
      );
    } else if (meta.id === 'interactive-html') {
      lines.push(
        '۶. قالب «آموزش تعاملی»: دارای ۳ بخش شفاف (الف: آموزش مفهوم با روش انتخاب‌شده، ب: ارزیابی درک مفهومی — نه صرفاً حفظ فرمول، پ: دکمه «تشخیص مشکل و آموزش مجدد» که با توجه به پاسخ‌های غلط دانش‌آموز، درس را با توضیح ساده‌تر بازپخش می‌کند).'
      );
    } else if (meta.id === 'quiz-html') {
      lines.push(
        '۶. قالب «آزمون مفهومی»: سوالات ترکیبی از درک مفهوم، کشف علت و تشخیص خطای رایج (نه فقط سوال تستی حافظه‌ای). در پایان درصد درک مفهومی و فهرست بخش‌هایی که نیاز به آموزش مجدد دارند را نمایش بده.'
      );
    } else if (meta.id === 'flashcards-html') {
      lines.push(
        '۶. قالب «فلش‌کارت مفهومی»: کارت‌های بزرگ دوطرفه با دکمه «بلدم / نیاز به مرور دوباره»، شمارنده پیشرفت و فیلتر فقط کارت‌های نیازمند آموزش مجدد.'
      );
    }
  } else {
    lines.push(
      '',
      'الزامات نگارش:',
      '۱. کاملاً فارسی، منظم، با شماره‌گذاری شفاف و قابل استفاده مستقیم در کلاس یا چاپ.',
      '۲. حتماً شامل بخش «چگونه تشخیص دهیم دانش‌آموز مفهوم را فهمیده و حفظ نکرده؟» و «سناریوی آموزش مجدد برای خطاهای رایج» باشد.'
    );
  }

  if (config.teacherPrompt.trim()) {
    lines.push('', 'دستورالعمل اختصاصی معلم:', config.teacherPrompt.trim());
  }

  return lines.join('\n').trim();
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
