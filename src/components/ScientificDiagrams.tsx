import React, { useState } from 'react';

/**
 * Interactive SVG Recreation of Figure 1:
 * Stem cell hierarchy, differentiation pathways, and 4 plasticity zones (A, B, C, D)
 */
export const Figure1Diagram: React.FC = () => {
  const [activeZone, setActiveZone] = useState<'A' | 'B' | 'C' | 'D' | null>(null);

  const zones: Record<'A' | 'B' | 'C' | 'D', { label: string; en: string; desc: string; color: string }> = {
    A: {
      label: 'الف. انعطاف‌پذیری بین‌زایایی',
      en: 'Trans-germ-plasticity',
      desc: 'تمایز از یک نوع سلول بنیادی به نوع دیگری از سلول بنیادی بین لایه‌های زایایی.',
      color: '#0D9488',
    },
    B: {
      label: 'ب. زدایش تمایز',
      en: 'De-differentiation',
      desc: 'بازگشت یک نوع سلول با دودمان ثابت (مانند پیش‌ساز مزانشیمی) به یک سلول اولیه‌تر.',
      color: '#1D4ED8',
    },
    C: {
      label: 'ج. تعیین مجدد',
      en: 'Trans-determination',
      desc: 'تمایز و تغییر مسیر یک سلول پیش‌ساز متعهد به سلول پیش‌ساز دودمان دیگر.',
      color: '#D97706',
    },
    D: {
      label: 'د. تمایز متقاطع',
      en: 'Trans-differentiation',
      desc: 'تمایز فرضی یک نوع سلول تخصصی به نوعی دیگر بدون گذر از مرحله زدایش تمایز.',
      color: '#BE123C',
    },
  };

  const lineages = [
    { layer: 'اندودرم', stem: 'اپیتلیوم هپاتوپانکراس / روده', prog: 'غضروف‌زایی (Chondrogenesis)', progeny: 'کندروسیت', tissue: 'غضروف' },
    { layer: 'اندودرم', stem: 'اپیتلیوم / شبکیه', prog: 'استرومای مغز استخوان', progeny: 'سلول استرومایی', tissue: 'مغز استخوان' },
    { layer: 'اکتودرم', stem: 'اپیتلیوم عصبی (Neuronal)', prog: 'ماهیچه‌زایی (Myogenesis)', progeny: 'میوبلاست / میوتوب', tissue: 'ماهیچه' },
    { layer: 'مزودرم', stem: 'سلول بنیادی مزانشیمی (MSC)', prog: 'استخوان‌زایی (Osteogenesis)', progeny: 'استئوسیت', tissue: 'استخوان' },
    { layer: 'مزودرم', stem: 'خونساز / اندوتلیوم', prog: 'تاندون‌زایی (Tendogenesis)', progeny: 'تنوسیت', tissue: 'تاندون' },
  ];

  return (
    <div className="flex flex-col gap-3 h-full">
      <div className="grid grid-cols-12 gap-3 flex-1 min-h-0">
        {/* Main Hierarchy Flowchart */}
        <div className="col-span-12 lg:col-span-8 bg-slate-50 border border-slate-200 rounded-xl p-3 flex flex-col justify-between">
          <div className="grid grid-cols-5 gap-2 text-center text-[11px] font-semibold text-slate-600 pb-2 border-b border-slate-200">
            <span>لایه‌های جنینی (ESCs)</span>
            <span>سلول بنیادی (Stem)</span>
            <span>پیش‌ساز (Progenitors)</span>
            <span>نتاج (Progeny)</span>
            <span>بافت نهایی (Tissue)</span>
          </div>

          <div className="flex flex-col justify-around flex-1 py-1 gap-1.5">
            {lineages.map((row, idx) => (
              <div key={idx} className="grid grid-cols-5 gap-2 items-center text-[11px]">
                <div className="bg-teal-50 border border-teal-200 text-teal-900 rounded-md px-1.5 py-1.5 text-center font-medium">
                  {row.layer}
                </div>
                <div className="bg-white border border-slate-200 text-slate-800 rounded-md px-1.5 py-1.5 text-center">
                  {row.stem}
                </div>
                <div className="bg-blue-50 border border-blue-200 text-blue-900 rounded-md px-1.5 py-1.5 text-center">
                  {row.prog}
                </div>
                <div className="bg-white border border-slate-200 text-slate-800 rounded-md px-1.5 py-1.5 text-center">
                  {row.progeny}
                </div>
                <div className="bg-slate-800 text-white rounded-md px-1.5 py-1.5 text-center font-semibold">
                  {row.tissue}
                </div>
              </div>
            ))}
          </div>

          <div className="flex items-center justify-between pt-2 border-t border-slate-200 text-[11px] text-slate-500">
            <span>تمایز (Differentiation) ← بلوغ سلولی (Maturation)</span>
            <span className="font-scientific">A · B · C · D Plasticity Zones</span>
          </div>
        </div>

        {/* 4 Interactive Plasticity Zones */}
        <div className="col-span-12 lg:col-span-4 flex flex-col gap-2">
          <div className="text-xs font-semibold text-slate-700 mb-0.5">
            نواحی انعطاف‌پذیری سلولی (روی هر مورد کلیک کنید):
          </div>
          {(['A', 'B', 'C', 'D'] as const).map((key) => {
            const z = zones[key];
            const isSelected = activeZone === key;
            return (
              <button
                key={key}
                type="button"
                onClick={() => setActiveZone(isSelected ? null : key)}
                className={`text-right rounded-lg p-2.5 border transition-colors cursor-pointer ${
                  isSelected
                    ? 'bg-slate-900 text-white border-slate-900'
                    : 'bg-white text-slate-800 border-slate-200 hover:border-teal-400'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold">{z.label}</span>
                  <span
                    className={`text-[10px] font-scientific ${
                      isSelected ? 'text-teal-300' : 'text-slate-500'
                    }`}
                  >
                    {z.en}
                  </span>
                </div>
                <p className={`text-[11px] mt-1 leading-relaxed ${isSelected ? 'text-slate-200' : 'text-slate-600'}`}>
                  {z.desc}
                </p>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};

/**
 * Interactive SVG Recreation of Figure 2:
 * Two proposed origins of Cancer Stem Cells (CSCs)
 */
export const Figure2Diagram: React.FC = () => {
  const [selectedPath, setSelectedPath] = useState<'upper' | 'lower'>('upper');

  return (
    <div className="flex flex-col gap-3 h-full">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 flex-1 min-h-0">
        {/* SVG Diagram */}
        <div className="lg:col-span-7 bg-slate-50 border border-slate-200 rounded-xl p-3 flex flex-col justify-center">
          <svg viewBox="0 0 640 310" className="w-full h-auto max-h-[270px]" role="img" aria-label="شکل ۲ منشأ سلول‌های بنیادی سرطانی">
            <defs>
              <marker id="arrow-teal" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                <path d="M 0 1 L 10 5 L 0 9 z" fill="#0D9488" />
              </marker>
              <marker id="arrow-rose" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                <path d="M 0 1 L 10 5 L 0 9 z" fill="#BE123C" />
              </marker>
            </defs>

            {/* Left Column: Normal Lineage */}
            <g>
              <rect x="40" y="18" width="190" height="62" rx="10" fill="#CCFBF1" stroke="#0D9488" strokeWidth="2" />
              <text x="135" y="42" textAnchor="middle" fill="#0F766E" fontSize="13" fontWeight="700">سلول‌های بنیادی طبیعی</text>
              <text x="135" y="62" textAnchor="middle" fill="#115E59" fontSize="10">Normal Stem Cells (خودنوزا)</text>

              <line x1="135" y1="84" x2="135" y2="122" stroke="#0D9488" strokeWidth="2.5" markerEnd="url(#arrow-teal)" />

              <rect x="40" y="128" width="190" height="62" rx="10" fill="#CCFBF1" stroke="#0D9488" strokeWidth="2" />
              <text x="135" y="152" textAnchor="middle" fill="#0F766E" fontSize="13" fontWeight="700">پیش‌سازهای طبیعی</text>
              <text x="135" y="172" textAnchor="middle" fill="#115E59" fontSize="10">Normal Progenitors</text>

              <line x1="135" y1="194" x2="135" y2="232" stroke="#0D9488" strokeWidth="2.5" markerEnd="url(#arrow-teal)" />

              <rect x="40" y="238" width="190" height="54" rx="10" fill="#E2E8F0" stroke="#475569" strokeWidth="1.5" />
              <text x="135" y="261" textAnchor="middle" fill="#0F172A" fontSize="13" fontWeight="700">سلول‌های بالغ طبیعی</text>
              <text x="135" y="279" textAnchor="middle" fill="#334155" fontSize="10">Mature Cells (لایه منظم)</text>
            </g>

            {/* Horizontal MUTATIONS Arrows */}
            <g
              onClick={() => setSelectedPath('upper')}
              className="cursor-pointer"
            >
              <line
                x1="236"
                y1="49"
                x2="402"
                y2="49"
                stroke="#BE123C"
                strokeWidth={selectedPath === 'upper' ? '3.5' : '2'}
                strokeDasharray={selectedPath === 'upper' ? undefined : '5,4'}
                markerEnd="url(#arrow-rose)"
              />
              <rect x="276" y="33" width="88" height="22" rx="4" fill="#FFF1F2" stroke="#FDA4AF" />
              <text x="320" y="48" textAnchor="middle" fill="#9F1239" fontSize="11" fontWeight="700">جهش‌ها (مسیر ۱)</text>
            </g>

            <g
              onClick={() => setSelectedPath('lower')}
              className="cursor-pointer"
            >
              <line
                x1="236"
                y1="159"
                x2="402"
                y2="159"
                stroke="#BE123C"
                strokeWidth={selectedPath === 'lower' ? '3.5' : '2'}
                strokeDasharray={selectedPath === 'lower' ? undefined : '5,4'}
                markerEnd="url(#arrow-rose)"
              />
              <rect x="276" y="143" width="88" height="22" rx="4" fill="#FFF1F2" stroke="#FDA4AF" />
              <text x="320" y="158" textAnchor="middle" fill="#9F1239" fontSize="11" fontWeight="700">جهش‌ها (مسیر ۲)</text>
            </g>

            {/* Right Column: Cancer Lineage */}
            <g>
              <rect x="410" y="18" width="190" height="62" rx="10" fill="#FFE4E6" stroke="#BE123C" strokeWidth="2.5" />
              <text x="505" y="42" textAnchor="middle" fill="#881337" fontSize="13" fontWeight="700">سلول‌های بنیادی سرطانی</text>
              <text x="505" y="62" textAnchor="middle" fill="#9F1239" fontSize="10">Cancer Stem Cells (CSCs)</text>

              {/* Bidirectional arrow showing progenitor acquiring self-renewal */}
              <line x1="490" y1="84" x2="490" y2="122" stroke="#BE123C" strokeWidth="2" markerEnd="url(#arrow-rose)" />
              <line x1="520" y1="122" x2="520" y2="86" stroke="#D97706" strokeWidth="2" markerEnd="url(#arrow-rose)" />

              <rect x="410" y="128" width="190" height="62" rx="10" fill="#FFE4E6" stroke="#BE123C" strokeWidth="2" />
              <text x="505" y="152" textAnchor="middle" fill="#881337" fontSize="13" fontWeight="700">پیش‌سازهای جهش‌یافته</text>
              <text x="505" y="172" textAnchor="middle" fill="#9F1239" fontSize="10">Mutated Progenitors</text>

              <line x1="505" y1="194" x2="505" y2="232" stroke="#BE123C" strokeWidth="2.5" markerEnd="url(#arrow-rose)" />

              <rect x="410" y="238" width="190" height="54" rx="10" fill="#FECDD3" stroke="#9F1239" strokeWidth="2" />
              <text x="505" y="261" textAnchor="middle" fill="#881337" fontSize="13" fontWeight="700">سلول‌های سرطانی نامنظم</text>
              <text x="505" y="279" textAnchor="middle" fill="#9F1239" fontSize="10">Cancer Cells (اشکال خاردار)</text>
            </g>
          </svg>
        </div>

        {/* Interactive Explanation */}
        <div className="lg:col-span-5 flex flex-col gap-2.5 justify-center">
          <button
            type="button"
            onClick={() => setSelectedPath('upper')}
            className={`text-right rounded-xl p-3.5 border transition-colors cursor-pointer ${
              selectedPath === 'upper'
                ? 'bg-slate-900 text-white border-slate-900'
                : 'bg-white text-slate-800 border-slate-200 hover:border-rose-300'
            }`}
          >
            <div className="text-sm font-bold mb-1">مسیر اول: جهش در سلول‌های بنیادی طبیعی</div>
            <p className={`text-xs leading-relaxed ${selectedPath === 'upper' ? 'text-slate-200' : 'text-slate-600'}`}>
              سلول‌های بنیادی طبیعی که ذاتاً ویژگی خودنوزایی و طول عمر بالا دارند، دچار جهش شده و با تغییر مسیرهای تکثیری، مستقیماً به سلول‌های بنیادی سرطانی تبدیل می‌شوند.
            </p>
          </button>

          <button
            type="button"
            onClick={() => setSelectedPath('lower')}
            className={`text-right rounded-xl p-3.5 border transition-colors cursor-pointer ${
              selectedPath === 'lower'
                ? 'bg-slate-900 text-white border-slate-900'
                : 'bg-white text-slate-800 border-slate-200 hover:border-rose-300'
            }`}
          >
            <div className="text-sm font-bold mb-1">مسیر دوم: جهش در سلول‌های پیش‌ساز متعهد</div>
            <p className={`text-xs leading-relaxed ${selectedPath === 'lower' ? 'text-slate-200' : 'text-slate-600'}`}>
              سلول‌های پیش‌ساز محدودشده متحمل جهش‌های متعدد انکوژنیک می‌شوند و توانایی خودنوزایی را مجدداً به دست آورده و سلول‌های سرطانی نامنظم تولید می‌کنند [۹۲، ۹۳].
            </p>
          </button>

          <div className="bg-slate-100 border border-slate-200 rounded-lg p-3 text-xs text-slate-700 leading-relaxed">
            <strong>دو پیش‌نیاز کلیدی سرطانی شدن:</strong> ۱) تعداد کافی جهش [۹۰]؛ ۲) غلبه بر محدودیت‌های ژنتیکی خودنوزایی و تکثیر [۹۱].
          </div>
        </div>
      </div>
    </div>
  );
};

/**
 * Interactive SVG Recreation of Figure 3:
 * Conventional Therapies vs CSC-Targeted Therapies
 */
export const Figure3Diagram: React.FC = () => {
  const [strategy, setStrategy] = useState<'conventional' | 'targeted'>('conventional');

  return (
    <div className="flex flex-col gap-3 h-full">
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => setStrategy('conventional')}
          className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
            strategy === 'conventional'
              ? 'bg-rose-700 text-white'
              : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
          }`}
        >
          ۱. درمان‌های متعارف (هدف‌گیری توده سلولی)
        </button>
        <button
          type="button"
          onClick={() => setStrategy('targeted')}
          className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
            strategy === 'targeted'
              ? 'bg-teal-700 text-white'
              : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
          }`}
        >
          ۲. درمان‌های هدفمند علیه سلول‌های بنیادی سرطانی
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 flex-1 min-h-0">
        <div className="lg:col-span-7 bg-slate-50 border border-slate-200 rounded-xl p-3 flex items-center justify-center">
          <svg viewBox="0 0 640 270" className="w-full h-auto max-h-[245px]" role="img" aria-label="شکل ۳ مقایسه درمان متعارف و درمان هدفمند CSC">
            <defs>
              <marker id="arr-dark" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
                <path d="M 0 1 L 10 5 L 0 9 z" fill="#334155" />
              </marker>
            </defs>

            {/* Left: CSC Cluster */}
            <circle cx="80" cy="115" r="36" fill="#D1FAE5" stroke="#059669" strokeWidth="2.5" />
            <circle cx="70" cy="105" r="7" fill="#059669" />
            <circle cx="92" cy="112" r="7" fill="#059669" />
            <circle cx="78" cy="128" r="7" fill="#059669" />
            <text x="80" y="168" textAnchor="middle" fill="#065F46" fontSize="11" fontWeight="700">سلول‌های بنیادی سرطانی</text>

            <line x1="122" y1="115" x2="182" y2="115" stroke="#334155" strokeWidth="2" markerEnd="url(#arr-dark)" />
            <text x="152" y="105" textAnchor="middle" fill="#475569" fontSize="10">تومورزایی</text>

            {/* Middle: Malignant Tumor */}
            <circle cx="255" cy="115" r="58" fill="#E0F2FE" stroke="#0284C7" strokeWidth="2" />
            {/* Blue bulk cells */}
            <circle cx="240" cy="90" r="8" fill="#38BDF8" />
            <circle cx="270" cy="95" r="8" fill="#38BDF8" />
            <circle cx="235" cy="120" r="8" fill="#38BDF8" />
            <circle cx="275" cy="125" r="8" fill="#38BDF8" />
            <circle cx="255" cy="145" r="8" fill="#38BDF8" />
            {/* Green CSCs inside tumor */}
            <circle cx="255" cy="112" r="8" fill="#059669" />
            <circle cx="238" cy="140" r="7" fill="#059669" />
            <text x="255" y="190" textAnchor="middle" fill="#0C4A6E" fontSize="12" fontWeight="700">تومور بدخیم</text>

            {/* Top-Right Branch: Conventional Therapy */}
            <line
              x1="316"
              y1="95"
              x2="430"
              y2="58"
              stroke={strategy === 'conventional' ? '#BE123C' : '#94A3B8'}
              strokeWidth={strategy === 'conventional' ? '3' : '1.5'}
              markerEnd="url(#arr-dark)"
            />
            <rect
              x="438"
              y="20"
              width="180"
              height="68"
              rx="10"
              fill={strategy === 'conventional' ? '#FFF1F2' : '#F1F5F9'}
              stroke={strategy === 'conventional' ? '#BE123C' : '#CBD5E1'}
              strokeWidth="2"
            />
            <text x="528" y="46" textAnchor="middle" fill="#9F1239" fontSize="12" fontWeight="700">کاهش گذرای اندازه تومور</text>
            <text x="528" y="64" textAnchor="middle" fill="#475569" fontSize="10">درمان سلول‌های غیرتومورزا ← خطر عود</text>

            {/* Bottom-Right Branch: Metastasis & Disseminated Malignancy */}
            <line
              x1="316"
              y1="145"
              x2="430"
              y2="195"
              stroke={strategy === 'conventional' ? '#D97706' : '#94A3B8'}
              strokeWidth={strategy === 'conventional' ? '2.5' : '1.5'}
              markerEnd="url(#arr-dark)"
            />
            <text x="380" y="185" textAnchor="middle" fill="#B45309" fontSize="10" fontWeight="700">متاستاز</text>

            <rect
              x="438"
              y="168"
              width="180"
              height="68"
              rx="10"
              fill={strategy === 'conventional' ? '#FEF3C7' : '#F1F5F9'}
              stroke={strategy === 'conventional' ? '#D97706' : '#CBD5E1'}
              strokeWidth="2"
            />
            <text x="528" y="195" textAnchor="middle" fill="#92400E" fontSize="12" fontWeight="700">بدخیمی انتشاری</text>
            <text x="528" y="214" textAnchor="middle" fill="#475569" fontSize="10">بقای CSCها و انتشار دوردست</text>

            {/* Targeted Therapy Box */}
            <rect
              x="25"
              y="205"
              width="250"
              height="48"
              rx="8"
              fill={strategy === 'targeted' ? '#CCFBF1' : '#F3E8FF'}
              stroke={strategy === 'targeted' ? '#0D9488' : '#7E22CE'}
              strokeWidth={strategy === 'targeted' ? '2.5' : '1.5'}
            />
            <text
              x="150"
              y="233"
              textAnchor="middle"
              fill={strategy === 'targeted' ? '#0F766E' : '#581C87'}
              fontSize="11.5"
              fontWeight="700"
            >
              درمان‌های هدفمند علیه CSCs ← ریشه‌کنی تومور
            </text>
          </svg>
        </div>

        <div className="lg:col-span-5 flex flex-col gap-2.5 justify-center">
          <div className="bg-white border border-slate-200 rounded-xl p-3.5">
            <h4 className="text-xs font-bold text-rose-800 mb-1.5">چرا درمان‌های متعارف شکست می‌خورند؟</h4>
            <ul className="space-y-1.5 text-xs text-slate-700 leading-relaxed list-disc pr-4">
              <li>CSCs نسبتاً خاموش‌اند و سیگنال‌های پرتکثیر تیروزین کیناز در آن‌ها فعال نیست.</li>
              <li>حساسیت کمتر TICs در لوکمی به دانوروبیسین [۱۰۴] و سیتارابین [۱۰۵].</li>
              <li>اختلال تنظیم در PTEN [۱۰۶]، Bmi1 [۱۰۷] و مسیرهای Shh، Notch و Wnt [۸۷].</li>
            </ul>
          </div>

          <div className="bg-teal-50 border border-teal-200 rounded-xl p-3.5">
            <h4 className="text-xs font-bold text-teal-900 mb-1.5">مزیت هدف‌گیری مستقیم CSCs</h4>
            <p className="text-xs text-teal-800 leading-relaxed">
              با حذف سلول‌های بنیادی سرطانی، سلول‌های باقی‌مانده در تومور ظرفیت تکثیر محدودی دارند و تومور به جای کوچک‌شدن موقت، به طور مؤثرتری ریشه‌کن می‌شود.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
