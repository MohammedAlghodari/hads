/* ==========================================================================
   config.js
   بيانات الألعاب الثابتة: العناوين، الأوصاف، الأيقونات، النصوص المترجمة،
   ومستويات الصعوبة. لا يوجد هنا أي منطق تفاعلي أو DOM — بيانات خام فقط.
   ========================================================================== */

// أيقونات SVG رفيعة (outline) موحدة — تُستخدم بدل خطوط الأيقونات الخارجية
// كي تبقى الواجهة خفيفة الوزن، ولإتاحة التحكم الكامل بسماكة الخط واللون
// عبر currentColor (يتبع لون النص المحيط تلقائياً في الوضعين الفاتح/الداكن).
const icons = {
    sun: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4.2"/><path d="M12 2.5v2.4M12 19.1v2.4M4.2 4.2l1.7 1.7M18.1 18.1l1.7 1.7M2.5 12h2.4M19.1 12h2.4M4.2 19.8l1.7-1.7M18.1 5.9l1.7-1.7"/></svg>`,
    moon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M20 14.5A8.5 8.5 0 1 1 9.5 4a6.7 6.7 0 0 0 10.5 10.5Z"/></svg>`,
    globe: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 2.6 3.8 5.7 3.8 9s-1.3 6.4-3.8 9c-2.5-2.6-3.8-5.7-3.8-9S9.5 5.6 12 3Z"/></svg>`,
    arrowRight: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg>`,
    close: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 6l12 12M18 6L6 18"/></svg>`,
    confirm: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"/><circle cx="11" cy="11" r="3.4"/><path d="M20 20l-3.2-3.2"/></svg>`
};

// بيانات كل لعبة (تُستخدم في شريط التنقل وبطاقة اللعب)
const gamesConfig = {
    time_guess: {
        title: { ar: "الوقت", en: "Time" },
        desc: {
            ar: "اختبر ساعتك البيولوجية وقدرتك على تقدير الثواني بدقة.",
            en: "Test your inner clock and your ability to sense time passing."
        },
        icon: "stopwatch"
    },
    color_guess: {
        title: { ar: "الألوان", en: "Color" },
        desc: {
            ar: "شاهد اللون، تذكره جيداً، ثم قم بتركيبه بدقة متناهية.",
            en: "Watch the color flash, memorize it, then rebuild it precisely."
        },
        icon: "palette"
    },
    weight_guess: {
        title: { ar: "الأوزان", en: "Weight" },
        desc: {
            ar: "طور حاستك السادسة في تقدير الكتل والأوزان الافتراضية.",
            en: "Develop your sixth sense for virtual mass and weight."
        },
        icon: "scale"
    }
};

// عدد الجولات الموحد لكل جلسة لعب (يخدم جميع الألعاب عبر engine.js)
const ROUNDS_PER_SESSION = 5;

// نصوص متتالية التهيؤ قبل انطلاق كل جولة
const countdownTexts = {
    ar: ["استعد", "اضبط", "انطلق!"],
    en: ["Ready", "Set", "GO!"]
};

// نطاقات الوقت العشوائي (بالثواني) الخاصة بلعبة تخمين الوقت حسب مستوى الصعوبة
const timeGameDifficulty = {
    0: { min: 1, max: 5 },   // سهل
    1: { min: 0.5, max: 8 },     // متوسط
    2: { min: 0.3, max: 10 }     // صعب
};

// نطاقات التشبّع (Saturation) والسطوع (Brightness) العشوائية للون المستهدف
// في لعبة الألوان حسب مستوى الصعوبة — كلما ضاق النطاق كان اللون أقرب للرمادي
// (باهت) وأصعب على العين تمييزه وإعادة إنتاجه بدقة عبر البارات الثلاثة.
const colorGameDifficulty = {
    0: { satMin: 55, satMax: 100, briMin: 55, briMax: 100 }, // سهل: ألوان زاهية واضحة
    1: { satMin: 30, satMax: 100, briMin: 30, briMax: 100 }, // متوسط
    2: { satMin: 10, satMax: 90, briMin: 10, briMax: 90 }    // صعب: ألوان باهتة يصعب تمييزها
};

// مدة عرض اللون قبل إخفائه (ثابتة دائماً — لا تتغير حسب الصعوبة)
const COLOR_REVEAL_SECONDS = 5;

// نصوص لعبة الوقت (دعوة الضغط المستمر وحالة الضغط)
const holdPromptText = {
    ar: "اضغط مطولاً في أي مكان على البطاقة (أو استخدم مفتاح المسافة) وأفلت عندما تشعر أن نفس الوقت قد مضى",
    en: "your turn - hold to match"
};

const pressingText = {
    ar: "تذكر الوقت",
    en: "Remember timing"
};

// النصوص الثابتة المتكررة في الواجهة (أزرار، تسميات، عناوين)
const staticStrings = {
    single: { ar: "لعب فردي", en: "Single Player" },
    multi: { ar: "لعب جماعي", en: "Multiplayer" },
    easy: { ar: "سهل", en: "EASY" },
    medium: { ar: "متوسط", en: "MEDIUM" },
    hard: { ar: "صعب", en: "HARD" },
    startSingle: { ar: "ابدأ التحدي الفردي", en: "Start Single Challenge" },
    startMulti: { ar: "ابدأ التحدي الجماعي", en: "Start Multiplayer Challenge" },
    playAgain: { ar: "العب مرة أخرى", en: "Play Again" },
    resultTitle: { ar: "نتيجتك", en: "Your Result" },
    comingSoon: { ar: "قريباً...", en: "Coming soon..." },
    target: { ar: "الهدف", en: "target" },
    nextAttempt: { ar: "التالي", en: "Next" },
    closeResult: { ar: "إغلاق", en: "Close" },
    initialsPlaceholder: { ar: "الأحرف الأولى", en: "Initials" },
    shareCta: { ar: "شارك نتيجتك وتحدَّ صديقاً", en: "Post score & challenge a friend" },
    shareCopied: { ar: "تم النسخ!", en: "Copied!" },
    secondsToRemember: { ar: "ثانية للتذكّر", en: "Seconds to remember" },
    yourSelection: { ar: "اختيارك", en: "Your selection" },
    originalColor: { ar: "اللون الأصلي", en: "Original" },
    confirmColor: { ar: "تأكيد", en: "Confirm" }
};

// عبارات تغذية راجعة سريعة بعد كل محاولة فردية (حسب دقة المحاولة 0-100)
// مبوّبة حسب اللعبة حتى تناسب لهجة/سياق كل لعبة (زمن، لون، وزن...)؛
// getRoundFeedbackPhrase تقبل معرّف اللعبة اختيارياً وتتراجع افتراضياً
// إلى لعبة الوقت حفاظاً على التوافق مع أي استدعاء قديم.
const roundFeedbackPhrasesByGame = {
    time_guess: {
        ar: [
            { min: 95, text: "أنت الزمن نفسه. لسنا معجبين، نحن قلقون." },
            { min: 80, text: "جيد بشكل مثير للريبة. نحن نراقبك." },
            { min: 60, text: "مقبول. بالكاد." },
            { min: 35, text: "تخمين جريء. خاطئ، لكن جريء." },
            { min: 0, text: "هذا لم يكن تخميناً، كان رمي عملة." }
        ],
        en: [
            { min: 95, text: "You ARE time. We're not impressed. We're concerned." },
            { min: 80, text: "Suspiciously good. We're watching you." },
            { min: 60, text: "Acceptable. Barely." },
            { min: 35, text: "Bold guess. Wrong, but bold." },
            { min: 0, text: "That wasn't a guess, that was a coin flip." }
        ]
    },
    color_guess: {
        ar: [
            { min: 95, text: "عيناك عبارة عن جهاز قياس ألوان بشري." },
            { min: 80, text: "قريب بشكل مثير للريبة. هل تغش؟" },
            { min: 60, text: "قريب بما يكفي... تقريباً." },
            { min: 35, text: "لم تُصب، لكننا نُقدّر ثقتك بنفسك." },
            { min: 0, text: "كلب أعمى الألوان كان سيقترب أكثر منك." }
        ],
        en: [
            { min: 95, text: "Your eyes are basically a colorimeter." },
            { min: 80, text: "Suspiciously close. Do you cheat?" },
            { min: 60, text: "Close enough for government work." },
            { min: 35, text: "Not quite, but we admire the confidence." },
            { min: 0, text: "A colorblind dog would have gotten closer." }
        ]
    }
};

function getRoundFeedbackPhrase(accuracy, lang, gameId = 'time_guess') {
    const pool = roundFeedbackPhrasesByGame[gameId] || roundFeedbackPhrasesByGame.time_guess;
    const list = pool[lang] || pool.en;
    const match = list.find(item => accuracy >= item.min);
    return match ? match.text : "";
}

// عبارات النتيجة الساخرة الخفيفة حسب متوسط الدقة في نهاية الجلسة (5 جولات)
// مبوّبة أيضاً حسب اللعبة لنفس السبب أعلاه.
const resultPhrasesByGame = {
    time_guess: {
        ar: [
            { min: 90, text: "هل أنت ساعة ذرية متخفية بشكل بشري؟" },
            { min: 70, text: "دقة مثيرة للإعجاب. ومثيرة للريبة أيضاً." },
            { min: 50, text: "حاولت. لاحظنا ذلك. هذا كل ما في الأمر." },
            { min: 30, text: "الوقت مجرد فكرة نسبية... وكذلك دقتك." },
            { min: 0, text: "من الواضح أنك تعيش في منطقة زمنية خاصة بك تماماً." }
        ],
        en: [
            { min: 90, text: "Are you secretly an atomic clock?" },
            { min: 70, text: "Impressively precise. Suspiciously precise." },
            { min: 50, text: "You tried. We noticed. That's it." },
            { min: 30, text: "Time is a construct, and so is your accuracy." },
            { min: 0, text: "You're clearly living in your own personal time zone." }
        ]
    },
    color_guess: {
        ar: [
            { min: 90, text: "هل لديك شريحة بانتون مزروعة في شبكية عينك؟" },
            { min: 70, text: "دقة مثيرة للإعجاب. ومقلقة قليلاً." },
            { min: 50, text: "رأيت لوناً وبذلت جهداً. نحترم ذلك." },
            { min: 30, text: "حسّك اللوني موثوق بقدر خاتم المزاج المتغيّر." },
            { min: 0, text: "نحن شبه متأكدين أنك كنت تخمّن وعيناك مغمضتان." }
        ],
        en: [
            { min: 90, text: "Do you have a Pantone chip implanted in your retina?" },
            { min: 70, text: "Impressively accurate. Slightly unsettling." },
            { min: 50, text: "You saw a color and made an effort. Respect." },
            { min: 30, text: "Your color sense is as reliable as a mood ring." },
            { min: 0, text: "We're fairly sure you were guessing with your eyes closed." }
        ]
    }
};

function getResultPhrase(avgScore, lang, gameId = 'time_guess') {
    const pool = resultPhrasesByGame[gameId] || resultPhrasesByGame.time_guess;
    const list = pool[lang] || pool.en;
    const match = list.find(item => avgScore >= item.min);
    return match ? match.text : "";
}
