export interface PresentationMetadata {
  topic: string;
  articleTitle: string;
  professor: string;
  semester: string;
  members: string[];
  closingVideoUrl: string;
  coverPhotoUrl: string;
}

export const PRESENTATION_META: PresentationMetadata = {
  topic: 'سلول‌های بنیادی در درمان سرطان',
  articleTitle: 'نقش سلول‌های بنیادی در درمان سرطان و سلول‌های بنیادی سرطانی',
  professor: 'دکتر علیرضا قربانی',
  semester: 'پاییز ۱۴۰۵',
  members: [
    'سوسن آخشیج',
    'دنیا شریفیان',
    'محیا حبیبی',
    'مریم اسدی',
    'زینب علیزاده',
  ],
  closingVideoUrl: '/assets/aistudio/5469a581735ab3c515ef0d8e3c1584ea73939165-720p_fca0a84f.mp4',
  coverPhotoUrl: '/assets/aistudio/photo_2026-12-07_20-19-55_ad4a3f1f.jpg',
};

export interface Table1Row {
  authors: string;
  ref: string;
  cancerType: string;
  patients: string;
  studyType: 'RCT' | 'CT';
  conclusion: string;
}

export const TABLE_1_ROWS: Table1Row[] = [
  {
    authors: 'استورک و همکاران',
    ref: '[۴۲]',
    cancerType: 'بدخیمی‌های هماتولوژیک',
    patients: '۴۰',
    studyType: 'RCT',
    conclusion: 'PBSC تعداد زیرمجموعه‌های لنفوسیتی بالاتری را به دست می‌دهد و با عفونت‌های کمتری همراه است.',
  },
  {
    authors: 'هرناندز و همکاران',
    ref: '[۴۳]',
    cancerType: 'بدخیمی‌های هماتولوژیک',
    patients: '۱۲',
    studyType: 'RCT',
    conclusion: 'تفاوت معنی‌داری در بازسازی سلول‌های لنفوئیدی B، T و NK وجود ندارد، اما PBSC بر بازسازی سریع‌تر زیرمجموعه‌های سایتوتوکسیک (CD8+HLA-DR+) و لنفوئیدی NK تأثیر می‌گذارد.',
  },
  {
    authors: 'تالماج و همکاران',
    ref: '[۱۸]',
    cancerType: 'لنفوم غیرهوچکین با درجه متوسط و بالا',
    patients: '۱۱۶',
    studyType: 'RCT',
    conclusion: 'نسبت‌های CD4:CD8 و CD45RA:CD45RO در گروه PBSC بیشتر بود؛ بازسازی تسریع‌شده فعالیت سلول‌های NK پس از PBSC در مقایسه با مغز استخوان.',
  },
  {
    authors: 'اوهلر و همکاران',
    ref: '[۱۱۵]',
    cancerType: 'لوسمی مزمن میلوئیدی',
    patients: '۷۲',
    studyType: 'CT',
    conclusion: 'تفاوت معنی‌داری از نظر آماری در GVHD حاد یا مزمن، بقای کلی (OS) و بقای بدون بیماری وجود ندارد.',
  },
  {
    authors: 'هلدال و همکاران',
    ref: '[۱۱۶]',
    cancerType: 'بدخیمی‌های هماتولوژیک',
    patients: '۶۱',
    studyType: 'CT',
    conclusion: 'افزایش معنی‌دار آماری اثر پیوند علیه لوسمی در گروه آلوژنیک PBSC.',
  },
  {
    authors: 'کوبان و همکاران',
    ref: '[۴۱]',
    cancerType: 'بدخیمی‌های هماتولوژیک',
    patients: '۲۲۸',
    studyType: 'RCT',
    conclusion: 'بهبودی سریع‌تر هماتولوژیک و بهبود بقا در گروه PBSC اما بدون تفاوت در بروز GVHD.',
  },
  {
    authors: 'نوچی و همکاران',
    ref: '[۱۱۷]',
    cancerType: 'بدخیمی‌های هماتولوژیک',
    patients: '۵۶',
    studyType: 'RCT',
    conclusion: 'مدت زمان کوتاه‌تر نوتروپنی در گروه PBSC اما بروز بالاتر GVHD مزمن گسترده.',
  },
  {
    authors: 'پاولز و همکاران',
    ref: '[۱۱۸]',
    cancerType: 'بدخیمی‌های هماتولوژیک',
    patients: '۳۹',
    studyType: 'RCT',
    conclusion: 'بهبودی سریع‌تر خون‌سازی و ایمنی در PBSC و بدون تفاوت در GVHD.',
  },
  {
    authors: 'محمود و همکاران',
    ref: '[۱۱۹]',
    cancerType: 'بدخیمی‌های هماتولوژیک',
    patients: '۳۰',
    studyType: 'RCT',
    conclusion: 'بازسازی سریع‌تر خون‌سازی در گروه PBSC بدون تفاوت در بروز GVHD.',
  },
];

export const TABLE_1_LEGEND =
  'راهنما: RCT = کارآزمایی کنترل‌شده تصادفی | CT = کارآزمایی کنترل‌شده | PBSC = سلول‌های بنیادی خون محیطی | NK = سلول کشنده طبیعی | GVHD = بیماری پیوند علیه میزبان | OS = بقای کلی | HLA = آنتی‌ژن لکوسیتی انسانی';

export interface Table2Row {
  authors: string;
  ref: string;
  mode: string;
  cancerType: string;
  technique: string;
  conclusion: string;
}

export const TABLE_2_ROWS: Table2Row[] = [
  {
    authors: 'Barbui و همکاران',
    ref: '[۱۲۰]',
    mode: 'IV و IT',
    cancerType: 'مولتیپل میلوما',
    technique: 'روش انتخاب منفی دو مرحله‌ای با ترکیبی از آنتی‌بادی‌های مونوکلونال',
    conclusion: 'روش پاکسازی ایمن سلول‌های بنیادی؛ نرخ بقای بدون رویداد بالاتر.',
  },
  {
    authors: 'Stewart و همکاران',
    ref: '[۱۲۱]',
    mode: 'IT',
    cancerType: 'مولتیپل میلوما',
    technique: 'سیستم CEPRATE SC — تکنیک ایمونوآدسورپشن با جریان پیوسته',
    conclusion: 'هیچ مزیتی برای پاکسازی سلول‌های بنیادی مشاهده نشد.',
  },
  {
    authors: 'Vescio و همکاران',
    ref: '[۱۲۲]',
    mode: 'IT',
    cancerType: 'مولتیپل میلوما',
    technique: 'سیستم CEPRATE SC — تکنیک ایمونوآدسورپشن با جریان پیوسته',
    conclusion: 'کاهش قابل توجه آلودگی سلول‌های توموری و فراهم کردن بهبود هماتولوژیک ایمن و سریع.',
  },
  {
    authors: 'Shpall و همکاران',
    ref: '[۱۲۳]',
    mode: 'IV',
    cancerType: 'سرطان پستان',
    technique: 'WR-2721 (آمیفوستین) همراه با ۴-هیدروپروکسی‌سیکلوفسفامید (4-HC)',
    conclusion: 'کاهش زمان پیوند و محافظت از پیش‌سازهای خونساز طبیعی.',
  },
  {
    authors: 'Huang و همکاران',
    ref: '[۱۲۴]',
    mode: 'IT',
    cancerType: 'سرطان پستان',
    technique: 'جداسازی میدان جریان دی‌الکتروفورتیک (DEP-FFF)',
    conclusion: 'جداسازی کارآمد در ۱۲ دقیقه با خلوص بیش از ۹۹.۲٪ مشاهده شد.',
  },
  {
    authors: 'Borbolla-Escobosa و همکاران',
    ref: '[۱۲۵]',
    mode: 'IT',
    cancerType: 'لنفوم سلول B',
    technique: 'ریتوکسیماب (Rituximab)',
    conclusion: 'ریتوکسیماب می‌تواند با موفقیت در پاکسازی سلول‌های بنیادی استفاده شود.',
  },
  {
    authors: 'Craiu و همکاران',
    ref: '[۱۲۶]',
    mode: 'IT',
    cancerType: 'مولتیپل میلوما',
    technique: 'میدان‌های الکتریکی پالسی',
    conclusion: 'تکنولوژی امیدوارکننده برای پاکسازی سریع سلول‌های بنیادی.',
  },
  {
    authors: 'Wierenga و همکاران',
    ref: '[۱۲۷]',
    mode: 'IT',
    cancerType: 'لوسمی میلوئید حاد',
    technique: 'هایپرترمیا (گرمادرمانی)',
    conclusion: 'روش امیدوارکننده برای پاکسازی سلول‌های بنیادی.',
  },
];

export const TABLE_2_LEGEND =
  'کلیدها: IT = برون‌تنی (in vitro) | IV = درون‌تنی (in vivo) | DEP-FFF = Dielectrophoretic Field-Flow Fractionation';

export interface ReferenceItem {
  num: number;
  text: string;
}

export const ALL_REFERENCES: ReferenceItem[] = [
  { num: 1, text: 'Reya T, Morrison SJ, Clarke MF, Weissman IL: Stem cells, cancer, and cancer stem cells. Nature 2001, 414:105–111.' },
  { num: 2, text: 'Soltysova A, Altanerova V, Altaner C: Cancer stem cells. Neoplasma 2005, 52:435–440.' },
  { num: 3, text: 'Jiang Y, Jahagirdar BN, Reinhardt RL, Schwartz RE, Keene CD, Ortiz-Gonzalez XR, et al.: Pluripotency of mesenchymal stem cells derived from adult marrow. Nature 2002, 418:41–49.' },
  { num: 4, text: 'Kim CF, Jackson EL, Woolfenden AE, Lawrence S, Babar I, Vogel S, Crowley D, Bronson RT, Jacks T: Identification of bronchioalveolar stem cells in normal lung and lung cancer. Cell 2005, 121:823–835.' },
  { num: 5, text: 'Hatfield SD, Shcherbata HR, Fischer KA, Nakahara K, Carthew RW, Ruohola-Baker H: Stem cell division is regulated by the micro-RNA pathway. Nature 2005, 435:974–978.' },
  { num: 6, text: 'Thomson JA, Itskovitz-Eldor J, Shapiro SS, Waknitz MA, Swiergiel JJ, Marshall VS, Jones JM: Embryonic stem cell lines derived from human blastocysts. Science 1998, 282:1145–1147.' },
  { num: 7, text: 'Serakinci N, Guldberg P, Burns JS, Abdallah B, Schroder H, Jensen T, Kassem M: Adult human mesenchymal stem cell as a target for neoplastic transformation. Oncogene 2004, 23:5095–5098.' },
  { num: 8, text: 'Sylvester KG, Longaker MT: Stem cells: review and update. Arch Surg 2004, 139:93–99.' },
  { num: 9, text: 'Simonsen JL, Rosada C, Serakinci N, Justesen J, Stenderup K, Rattan SI, Jensen TG, Kassem M: Telomerase expression extends the proliferative life-span and maintains the osteogenic potential of human bone marrow stromal cells. Nat Biotechnol 2002, 20:592–596.' },
  { num: 10, text: 'Awad HA, Wickham MQ, Leddy HA, Gimble JM, Guilak F: Chondrogenic differentiation of adipose-derived adult stem cells in agarose, alginate, and gelatin scaffolds. Biomaterials 2004, 25:3211–3222.' },
  { num: 11, text: 'Lee OK, Kuo TK, Chen WM, Lee KD, Hsieh SL, Chen TH: Isolation of multipotent mesenchymal stem cells from umbilical cord blood. Blood 2004, 103:1669–1675.' },
  { num: 12, text: 'Miura M, Gronthos S, Zhao M, Lu B, Fisher LW, Robey PG, Shi S: SHED: stem cells from human exfoliated deciduous teeth. Proc Natl Acad Sci U S A 2003, 100:5807–5812.' },
  { num: 13, text: 'Sottile V, Halleux C, Bassilana F, Keller H, Seuwen K: Stem cell characteristics of human trabecular bone-derived cells. Bone 2002, 30:699–704.' },
  { num: 14, text: 'Pittenger MF, Mackay AM, Beck SC, Jaiswal RK, Douglas R, Mosca JD, et al.: Multilineage potential of adult human mesenchymal stem cells. Science 1999, 284:143–147.' },
  { num: 15, text: 'Dragoo JL, Samimi B, Zhu M, Hame SL, Thomas BJ, Lieberman JR, Hedrick MH, Benhaim P: Tissue-engineered cartilage and bone using stem cells from human infrapatellar fat pads. J Bone Joint Surg Br 2003, 85:740–747.' },
  { num: 16, text: 'Huang JI, Zuk PA, Jones NF, Zhu M, Lorenz HP, Hedrick MH, Benhaim P: Chondrogenic potential of multipotential cells from human adipose tissue. Plast Reconstr Surg 2004, 113:585–594.' },
  { num: 17, text: 'De Ugarte DA, Morizono K, Elbarbary A, Alfonso Z, Zuk PA, Zhu M, et al.: Cells Tissues Organs 2003, 174:101–109.' },
  { num: 18, text: 'Talmadge JE, Reed E, Ino K, Kessinger A, Kuzenski C, Heimann D, et al.: Bone Marrow Transplant 1997, 19:161–172.' },
  { num: 19, text: 'Fisher DC, Peters WP.' },
  { num: 20, text: 'Allen TD, Dexter TM.' },
  { num: 21, text: 'Mayani H, Guilbert LJ, Janowska-Wieczorek A.' },
  { num: 22, text: 'Yoder MC, Williams DA.' },
  { num: 23, text: 'O’Shaughnessy JA, Tolcher A, Risenberg D, Venzon D, Zujewski J, Noone M, et al.' },
  { num: 24, text: 'Schwartz GN, Warren MK, Rothwell SW, Zujewski J, Halverson DC, Cowan KH, et al.: 1998, 22:457–468.' },
  { num: 25, text: 'Edwards RG.' },
  { num: 26, text: 'Fermann JP, Katsahian S, Divine M, Leblond V, Dreyfus F, Macro M, et al.' },
  { num: 27, text: 'Nitz UA, Mohrmann S, Fischer I, Lindemann W, Berdel WF, Jackisch C, et al.' },
  { num: 28, text: 'Baldazzi V, Valsecchi MG, Uderzo C, De Lorenzo P, Klingebiel T, Peters C, et al.' },
  { num: 29, text: 'Bertheold F, Boos J, Bursch S, Erttmann R, Henze G, Hermann J, et al.' },
  { num: 30, text: 'Dreyling M, Lenz G, Hoster E, Van Hoof A, Gisselbrecht C, Schmits R, et al.' },
  { num: 31, text: 'Valteau-Couanet D, Faucher C, Auperin A, Michon J, Milpied N, Boiron JM, et al.' },
  { num: 32, text: 'Peters WP, Rosner GL, Vredenburgh JJ, Shpall EJ, Crump M, Richardson PG, et al.' },
  { num: 33, text: 'Pico JL, Rosti G, Kramar A, Wand H, Koza V, Savinori R, et al.' },
  { num: 34, text: 'Breems DA, Boogaerts MA, Dekker AW, Van Putten WL, Sonneveld P, Huijgens PC, et al.' },
  { num: 35, text: 'Schmid P, Schippinger W, Nitsch T, Huebner G, Heilmann V, Schultze W, et al.' },
  { num: 36, text: 'Tricot G, Jagannath S, Vesole D, Nelson J, Tindle S, Miller L, Cheson B, Crowley J, Barlogie B.' },
  { num: 37, text: 'Boccadoro M, Palumbo A, Bringhen S, Merletti F, Cicone G, Ricciardi L, et al.' },
  { num: 38, text: 'Blair A, Baker CL, Pamphilon DH, Judson PA.' },
  { num: 39, text: 'McNiece I, Jones R, Bearman SI, Cappell PJ, Nieto Y, Franklin W, et al.' },
  { num: 40, text: 'Weiss L, Orr R, Slavin S, Naparstek E, Reich S, Abdul-Hai A.' },
  { num: 41, text: 'Couban S, Simpson DR, Barnett MJ, Bredeson C, Hubesch L, Howson-Jan K, et al.' },
  { num: 42, text: 'Stoker J, Dawson MA, Storer B, Stevens-Ayers T, Maloney DG, Marr KA, et al.' },
  { num: 43, text: 'Hernandez MD, del Canizo MC, Gonzalez M, Caballero MD, Lopez-Berges MC, et al.' },
  { num: 44, text: 'Attal M, Harousseau JL, Facon T, Guilhot F, Doyen C, Fuzibet JG, et al.' },
  { num: 45, text: 'Szyper-Kravitz M, Uziel O, Shapiro H, Radnay J, Katz T, Rowe JM, Lishner M, Lahav M.' },
  { num: 46, text: 'Danova M, Porta C, Ferrari S, Brugnatelli S, Comolli G, Riccardi A, Ascari E.' },
  { num: 47, text: 'Somlo G, Sniecinski I, ter Veer A, Longmate J, Knutson G, Vuk-Pavlovic S, et al.' },
  { num: 48, text: 'Canales MA, Arrieta R, Hernandez-Garcia C, Bustos JG, Aguado MJ, Hernandez-Navarro F.' },
  { num: 49, text: 'Prosper F, Sola C, Hornedo J, Arbona C, Menendez P, Orfao A, et al.' },
  { num: 50, text: 'Hernandez-Boluda JC, Carreras E, Cervantes F, Marin P, Arellano-Rodrigo E, et al.' },
  { num: 51, text: 'Ross AA, Cooper BW, Lazarus HM, Mackay W, Moss TJ, Ciobanu N, et al.' },
  { num: 52, text: 'Dal CL, Cottu PH, Lotz JP, Robert L, Extra JM, Maret M, Marty M, Marolleau JP.' },
  { num: 53, text: 'Kruger VW, Togel F, Kroger N, Rossing S, Gieseking F, Gutensohn K, et al.' },
  { num: 54, text: 'Passos-Coelho JL, Ross AA, Kahn DJ, Moss TJ, Davis JM, Huelskamp AM, et al.' },
  { num: 55, text: 'Pedrazzoli P, Battaglia A, Da Prada G, Lanza A, Cuomo A, Bertolini F, Pavesi L, Robustelli della CG.' },
  { num: 56, text: 'Cooper BW, Moss TJ, Ross AA, Yabnez J, Lazarus HM.' },
  { num: 57, text: 'Cagnoni PJ, Jones RB, Bearman SI, Ross M, Hami L, Franklin WA, et al.' },
  { num: 58, text: 'Poloni A, Leoni P, Curzi L, Cantori L, Mancini S, Montanari M, Masia MC, Olivieri A.' },
  { num: 59, text: 'Altes A, Sierra J, Esteve J, Martin-Henao G, Marin P, Sureda A, et al.' },
  { num: 60, text: 'Martin-Rendón E, Watt SM.' },
  { num: 61, text: 'Beccherroni A, Lucarelli E, Donati D, Sangiorgi L, Capponcelli S, Gorini M, et al.' },
  { num: 62, text: 'Jäger M, Schultheis A, Westhoff B, Krauspe R.' },
  { num: 63, text: 'Kang HJ, Kim HS, Koo BK, Kim YJ, Lee D, Sohn DW, Oh BH, Park YB.' },
  { num: 64, text: 'Klein HM, Ghosh A, Martkaner R, Poll L, Voelkel T, Mohammad Hasani MR, et al.' },
  { num: 65, text: 'Engelmann MG, Theiss HD, Hennig-Theiss C, Huber A, Winter-Spengler BW, et al.' },
  { num: 66, text: 'Chawla-Sarkar M, Leaman DW, Borden EC.' },
  { num: 67, text: 'Lokshin A, Mayotte JE, Levitt ML.' },
  { num: 68, text: 'Zhang H, Koty PP, Mayotte J, Levitt ML.' },
  { num: 69, text: 'Studeny M, Marini FC, Dembinski JL, Zompetta C, Cabreira-Hansen M, et al.' },
  { num: 70, text: 'Studeny M, Marini FC, Champlin RE, Zompetta C, Fidler IJ, Andreeff M.' },
  { num: 71, text: 'Nakamizo A, Marini F, Amano T, Khan A, Studeny M, Gumin J, et al.' },
  { num: 72, text: 'Muller FJ, Snyder EY, Loring JF.' },
  { num: 73, text: 'Anderson SA, Gload J, Arbab AS, Noel M, Ashari P, Fine HA, Frank JA.' },
  { num: 74, text: 'Hamada H, Kobune M, Nakamura K, Kawano Y, Kato K, Honmou O, et al.' },
  { num: 75, text: 'Bodnar AG, Ouellette M, Frolkis M, Holt SE, Chiu CP, Morin GB, et al.' },
  { num: 76, text: 'عبدالله بی‌ام و همکاران: حفظ پتانسیل تمایز سلول‌های بنیادی مزانشیمی مغز استخوان انسان جاودانه‌شده توسط ژن hTERT. بیوشیم بیوفیز ریس کامون ۳۲۶:۵۲۷–۵۳۸، ۲۰۰۵.' },
  { num: 77, text: 'ناتسان اس: تلومراز دست یاری به سوی سلول‌های پیش‌ساز دراز می‌کند. ترندز بایوتکنول ۲۳:۱–۳، ۲۰۰۵.' },
  { num: 78, text: 'روی ان‌اس و همکاران: جاودانه‌سازی تلومرازی سلول‌های پیش‌ساز محدودشده عصبی مشتق‌شده از طناب نخاعی جنینی انسان. نات بایوتکنول ۲۲:۲۹۷–۳۰۵، ۲۰۰۴.' },
  { num: 79, text: 'هونگ اس‌سی و همکاران: جاودانه‌سازی بدون تحول نئوپلاستیک سلول‌های بنیادی مزانشیمی انسان توسط انتقال ژن‌های HPV16 E6/E7. اینت جی کانسر ۱۱۰:۳۱۳–۳۱۹، ۲۰۰۴.' },
  { num: 80, text: 'فینلان ال‌ای، هوپ تی‌آر: سلول‌های بنیادی اپیدرمی و سلول‌های بنیادی سرطانی: بینش‌هایی نسبت به سرطان و استراتژی‌های درمانی بالقوه. اور جی کانسر ۴۲:۱۲۸۳–۱۲۹۲، ۲۰۰۶.' },
  { num: 81, text: 'بیکسبی اس و همکاران: تفاوت‌های ذاتی سلولی میان سلول‌های بنیادی نواحی مختلف سیستم عصبی محیطی، تولید تنوع عصبی را تنظیم می‌کنند. نورون ۳۵:۶۴۳–۶۵۶، ۲۰۰۲.' },
  { num: 82, text: 'ساوتام سی‌ام: روابط ایمونولوژی با سرطان: یک مرور. کانسر رس ۲۰:۲۷۱–۲۹۱، ۱۹۶۰.' },
  { num: 83, text: 'هوپ کی‌ال، لین ال، دیک جی‌ای: سلول‌های بنیادی لوسمی حاد میلوئیدی انسان. آرش مد رس ۳۴:۵۰۷–۵۱۴، ۲۰۰۳.' },
  { num: 84, text: 'پارک سی‌اچ، برگساگل دی‌ای، مک‌کولوک ای‌ای: سلول‌های بنیادی تومور میلوم موش: یک سنجش کشت سلولی اولیه. جی ناتل کانسر اینست ۴۶:۴۱۱–۴۲۲، ۱۹۷۱.' },
  { num: 85, text: 'بونت دی، دیک جی‌ای: لوسمی حاد میلوئیدی انسان به صورت یک سلسله مراتب سازماندهی شده است. نات مد ۳:۷۳۰–۷۳۷، ۱۹۹۷.' },
  { num: 86, text: 'دیک جی‌ای: سلول‌های بنیادی سرطان پستان آشکار شدند. پروک ناتل آکاد اسای یو اس ای ۱۰۰:۳۵۴۷–۳۵۴۹، ۲۰۰۳.' },
  { num: 87, text: 'گالدریسی یو، چیپولارو ام، جوردانو ای: سلول‌های بنیادی و سرطان مغز. سل دث دیفر ۱۳:۵–۱۱، ۲۰۰۶.' },
  { num: 88, text: 'الهیج ام، ویچا ام‌اس و همکاران: شناسایی آینده‌نگر سلول‌های بنیادی سرطانی تومورزا. پروک ناتل آکاد اسای یو اس ای ۱۰۰:۳۹۸۳–۳۹۸۸، ۲۰۰۳.' },
  { num: 89, text: 'همتی اچ‌دی و همکاران: سلول‌های بنیادی سرطانی می‌توانند از تومورهای مغزی اطفال ناشی شوند. پروک ناتل آکاد اسای یو اس ای ۱۰۰:۱۵۱۷۸–۱۵۱۸۳، ۲۰۰۳.' },
  { num: 90, text: 'نودسن ای‌جی جونیر و همکاران: وراثت و سرطان در انسان. پروگ مد ژنت ۹:۱۱۳–۱۵۸، ۱۹۷۳.' },
  { num: 91, text: 'موریسون اس‌جی و همکاران: یک تعیین‌کننده ژنتیکی که فراوانی سلول‌های بنیادی هماتوپوئیتیک را تنظیم می‌کند. جی ایمونول ۱۶۸:۶۳۵–۶۴۲، ۲۰۰۲.' },
  { num: 92, text: 'الهیج ام، بکر ام‌دبلیو، ویچا ام، وایسمن آی، کلارک ام‌اف: پیامدهای درمانی سلول‌های بنیادی سرطانی. کور اوپین ژنت دیو ۱۴:۴۳–۴۷، ۲۰۰۴.' },
  { num: 93, text: 'سل اس: منشاء سلول بنیادی سرطان و درمان تمایز. کریت ریو انکول هماتول ۵۱:۱–۲۸، ۲۰۰۴.' },
  { num: 94, text: 'یانگ جی، ویک ال‌سی: سلول‌های بنیادی سرطانی: درس‌هایی از لوسمی. ترندز سل بیول ۱۵:۴۹۴–۵۰۱، ۲۰۰۵.' },
  { num: 95, text: 'کوزیو ای و همکاران: لوسمی‌های مشابه مرتبط با MLL ناشی از سلول‌های بنیادی خودنوزایی‌کننده و پیش‌سازهای میلوئیدی عمرکوتاه. جنس دیو ۱۷:۳۰۲۹–۳۰۳۵، ۲۰۰۳.' },
  { num: 96, text: 'جیمیسون سی‌اچ، وایسمن آی ال و همکاران: پیش‌سازهای گرانولوسیت-ماکروفاژ به عنوان سلول‌های بنیادی لوسمیک نامزد در CML بحران بلاستی. ن انجل جی مد ۳۵۱:۶۵۷–۶۶۷، ۲۰۰۴.' },
  { num: 97, text: 'وایسمن آی ال: سلول‌های بنیادی طبیعی و نئوپلاستیک. نووارتیس فاند سیمپ ۲۶۵:۳۵–۵۰، ۲۰۰۵.' },
  { num: 98, text: 'سینگ اس‌کی و همکاران: شناسایی سلول‌های آغازگر تومور مغزی انسان. نیچر ۴۳۲:۳۹۶–۴۰۱، ۲۰۰۴.' },
  { num: 99, text: 'یوآن ایکس و همکاران: جداسازی سلول‌های بنیادی سرطانی از گلیوبلاستوما مولتی‌فرم بالغ. انکوجن ۲۳:۹۳۹۲–۹۴۰۰، ۲۰۰۴.' },
  { num: 100, text: 'گالی آر و همکاران: جداسازی و خصوصیت‌سنجی پیش‌سازهای عصبی تومورزا از گلیوبلاستومای انسان. کانسر رس ۶۴:۷۰۱۱–۷۰۲۱، ۲۰۰۴.' },
  { num: 101, text: 'شین ال، السوس دی‌ای، ویت او‌ان: نشانگر سطح سلولی Sca-1 زیرجمعیت سلولی باززایی‌کننده پروستات را غنی می‌کند. پروک ناتل آکاد اسای یو اس ای ۱۰۲:۶۹۴۲–۶۹۴۷، ۲۰۰۵.' },
  { num: 102, text: 'استاکلر ام و همکاران: بررسی‌های سیستماتیک شیمی‌درمانی و هورمون‌درمانی در سرطان متاستاتیک پستان. کانسر تریت ریو ۲۶:۱۵۱–۱۶۸، ۲۰۰۰.' },
  { num: 103, text: 'جوردان سی‌تی، گوزمن ام ال، نوبل ام: سلول‌های بنیادی سرطانی. ن انجل جی مد ۳۵۵:۱۲۵۳–۱۲۶۱، ۲۰۰۶.' },
  { num: 104, text: 'کاستلو آر‌تی و همکاران: سلول‌های پیش‌ساز CD34+/CD38− لوسمی حاد میلوئیدی دارای حساسیت کاهش‌یافته به شیمی‌درمانی و آپوپتوز Fas هستند. کانسر رس ۶۰:۴۴۰۳–۴۴۱۱، ۲۰۰۰.' },
  { num: 105, text: 'گوزمن ام ال و همکاران: القای ترجیحی آپوپتوز برای سلول‌های بنیادی لوسمیک اولیه انسان. پروک ناتل آکاد اسای یو اس ای ۹۹:۱۶۲۲۰–۱۶۲۲۵، ۲۰۰۲.' },
  { num: 106, text: 'گروسر ام و همکاران: تنظیم منفی تکثیر سلول‌های بنیادی/پیش‌ساز عصبی توسط ژن سرکوبگر تومور Pten در داخل بدن. ساینس ۲۹۴:۲۱۸۶–۲۱۸۹، ۲۰۰۱.' },
  { num: 107, text: 'پارک آی‌کی، وایسمن آی ال، کلارک ام‌اف و همکاران: Bmi-1 برای حفظ سلول‌های بنیادی هماتوپوئیتیک خودنوزایی‌کننده بالغ مورد نیاز است. نیچر ۴۲۳:۳۰۲–۳۰۵، ۲۰۰۳.' },
  { num: 108, text: 'بلیر ای و همکاران: عدم بیان Thy-1 (CD90) روی سلول‌های لوسمی حاد میلوئیدی با توانایی تکثیر بلندمدت. بلاد ۸۹:۳۱۰۴–۳۱۱۸، ۱۹۹۷.' },
  { num: 109, text: 'بلیر ای، ساترلند اچ‌جی: سلول‌های لوسمی حاد میلوئیدی اولیه فاقد بیان سطحی c-kit (CD117) هستند. اکسپ هماتول ۲۸:۶۶۰–۶۷۱، ۲۰۰۰.' },
  { num: 110, text: 'دروکر بی جی و همکاران: اثرهای مهارکننده انتخابی تیروزین کیناز Abl بر رشد سلول‌های مثبت Bcr-Abl. نات مد ۲:۵۶۱–۵۶۶، ۱۹۹۶.' },
  { num: 111, text: 'اوبراین اس‌جی، دروکر بی جی و همکاران: ایماتینیب در مقایسه با اینترفرون و سیتارابین برای لوسمی میلوئیدی مزمن. ن انجل جی مد ۳۴۸:۹۹۴–۱۰۰۴، ۲۰۰۳.' },
  { num: 112, text: 'برانفورد اس، هیوز تی‌پی، رودزکی زد: پایش درمان CML توسط PCR کمی بلادرنگ در خون. بریتیش جی هماتول ۱۰۷:۵۸۷–۵۹۹، ۱۹۹۹.' },
  { num: 113, text: 'برمن دی‌ام، بیچی پی‌ای و همکاران: مهار رشد مدولوبلاستوما توسط مسدودسازی مسیر جوجه تیغی (Hedgehog). ساینس ۲۹۷:۱۵۵۹–۱۵۶۱، ۲۰۰۲.' },
  { num: 114, text: 'بیچی پی‌ای، کارهادکار اس‌اس، برمن دی‌ام: ترمیم بافت و نوزایی سلول‌های بنیادی در کارسینوژنز. نیچر ۴۳۲:۳۲۴–۳۳۱، ۲۰۰۴.' },
  { num: 115, text: 'اوهلر وی‌جی و همکاران: کارآزمایی تصادفی پیوند مغز استخوان آلوژنیک در مقابل PBSC برای CML. بیول بلاد ماررو ترانسپلنت ۱۱:۸۵–۹۲، ۲۰۰۵.' },
  { num: 116, text: 'هلدال دی و همکاران: عود کمتر و افزایش GVHD مزمن در بیماران پیوندشده با سلول‌های بنیادی خون: پیگیری ۵ ساله. بون ماررو ترانسپلنت ۳۲:۲۵۷–۲۶۴، ۲۰۰۳.' },
  { num: 117, text: 'نوچی ام و همکاران: عوارض عفونی در بیماران دریافت‌کننده پیوند مغز استخوان آلوژنیک یا خون محیطی. ترانسپل اینفکت دیز ۵:۱۶۷–۱۷۳، ۲۰۰۳.' },
  { num: 118, text: 'Powles R, Mehta J, Kulkarni S, Treleaven J, Millar B, Marsden J, Shepherd V, Rowland A, Sirohi B, Tait D, Horton C, Long S, Singhal S.' },
  { num: 119, text: 'Mahmoud H, Fahmy O, Kamel A, Kamel M, El Haddad A, El Kadi D.' },
  { num: 120, text: 'Barbui AM, Galli M, Dotti G, Belli N, Borleri G, Gritti G, Bellavita P, Viero P, Comotti B, Barbui T, Rambaldi A.' },
  { num: 121, text: 'Stewart AK, Vescio R, Schiller G, Ballester O, Noga S, Rugo H, Freytes C, Stadtmauer E, et al.' },
  { num: 122, text: 'Vescio R, Schiller G, Stewart AK, Ballester O, Noga S, Rugo H, Freytes C, Stadtmauer E, et al.' },
  { num: 123, text: 'Shpall EJ, Stemmer SM, Bearman SI, Myers S, Purdy M, Jones RB.' },
  { num: 124, text: 'Huang Y, Yang J, Wang XB, Becker FF, Gascoyne PR.' },
  { num: 125, text: 'Borbolla-Escobosa JR, Leon MI, Collados MT, Baez E, Baltasar S, Hernandez R, Rojas IC: 13:193–196.' },
  { num: 126, text: 'Craiu A, Saito Y, Limon A, Epich HM, Olson DP, Rodrigues N, Adams GB, et al.' },
  { num: 127, text: 'Wierenga PK, Setroikomo R, Kamps G, Kampinga HH, Vellenga E.' },
];
