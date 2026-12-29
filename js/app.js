/* ==========================================================================
   app.js
   المتحكم الرئيسي: التهيئة، حالة التطبيق المركزية، وربط الأحداث فقط.
   لا يحتوي على بيانات ثابتة (راجع config.js) ولا تعديل مباشر للـ DOM
   خارج ما يخص الحالة (راجع ui.js) ولا منطق ألعاب (راجع js/games/*).
   ========================================================================== */

// حالة التطبيق المركزية
let setupTimers = []; // مصفوفة لتتبع المؤقتات وإلغائها عند الانتقال
let appState = {
    currentLang: 'en',
    currentTheme: 'light',
    currentGame: 'time_guess',
    currentMode: 'single',
    currentDifficulty: 1 // 0: سهل, 1: متوسط, 2: صعب
};

document.addEventListener('DOMContentLoaded', () => {
    cacheDom();
    initTheme();
    initEventListeners();
    initNavUnderline();

    updateUIStrings(appState);
    syncSliderPosition(appState);
    renderThemeIcon(appState.currentTheme);
    renderLangIcon();
    setActiveNavItem(appState.currentGame);
    syncNavOverflow();

    window.addEventListener('resize', syncNavOverflow);
});

function initTheme() {
    document.documentElement.setAttribute('data-theme', appState.currentTheme);
}

function initEventListeners() {
    // التنقل بين الألعاب من الشريط العلوي
    // التنقل بين الألعاب من الشريط العلوي
    document.querySelectorAll('.nav-item').forEach(item => {
        item.addEventListener('click', (e) => {
            e.preventDefault();
            const targetGame = item.getAttribute('data-game');
            if (targetGame) switchGame(targetGame);
        });
    });

    // بقية المستمعين كما هم...
}

// تبديل اللغة والمظهر
document.getElementById('lang-toggle').addEventListener('click', toggleLanguage);
document.getElementById('theme-toggle').addEventListener('click', toggleTheme);

// اختيار وضعية اللعب (فردي/جماعي)
document.getElementById('btn-single').addEventListener('click', () => setMode('single'));
document.getElementById('btn-multi').addEventListener('click', () => setMode('multi'));

// شريط سحب مستوى الصعوبة
const slider = document.getElementById('difficulty-slider');
slider.addEventListener('input', (e) => {
    appState.currentDifficulty = parseInt(e.target.value, 10);
    syncSliderPosition(appState);
});

document.querySelectorAll('.diff-label').forEach(label => {
    label.addEventListener('click', (e) => {
        appState.currentDifficulty = parseInt(e.target.getAttribute('data-val'), 10);
        slider.value = appState.currentDifficulty;
        syncSliderPosition(appState);
    });
});

// زر إطلاق الجلسة
document.getElementById('main-action-btn').addEventListener('click', startSession);

// شاشة النتيجة النهائية: إغلاق ومشاركة
document.getElementById('result-close-btn').addEventListener('click', hideResultScreen);
document.getElementById('result-share-btn').addEventListener('click', shareResult);

// function switchGame(gameId) {
//     appState.currentGame = gameId;
//     setActiveNavItem(gameId);
//     updateUIStrings(appState);
// }

// دالة التنقل وإعادة التنسيق الفوري والسلس


/* ---------------- دالة التنقل والتنظيف الشامل ---------------- */

/* ---------------- دالة التنقل والتنظيف الشامل ---------------- */

function switchGame(gameId) {
    // 1. إيقاف وإلغاء جميع المؤقتات المعلقة فوراً
    setupTimers.forEach(clearTimeout);
    setupTimers = [];

    // 2. إلغاء أي أحداث أو مؤقتات خاصة باللعبة النشطة حالياً
    if (typeof stopTimeGame === 'function') {
        stopTimeGame();
    }
    if (typeof stopColorGame === 'function') {
        stopColorGame();
    }

    // 3. إعادة ضبط محرك اللعبة والجولات
    GameEngine.reset();

    // 4. إخفاء الشاشات والعدادات المؤقتة
    hideResultScreen();
    hideRoundCounter();
    dom.setupOverlay.hidden = true;

    // 5. تفريغ منطقة اللعب بالكامل بدون تغيير الـ display الخاص بها
    dom.gameZone.innerHTML = '';
    dom.gameZone.style.display = ''; // إزالة أي inline style لتعود لقيمتها الطبيعية في CSS

    // 6. إرجاع الهيدر والخيارات للظهور
    dom.cardHeader.style.display = '';
    dom.cardOptions.style.display = '';

    // 7. تحديث اللعبة النشطة والنصوص
    appState.currentGame = gameId;
    setActiveNavItem(gameId);
    updateUIStrings(appState);

    // 8. تحديث حركة مؤشر الـ Nav
    requestAnimationFrame(syncNavUnderline);
}

function toggleLanguage() {
    appState.currentLang = appState.currentLang === 'ar' ? 'en' : 'ar';
    document.documentElement.setAttribute('dir', appState.currentLang === 'ar' ? 'rtl' : 'ltr');
    document.documentElement.setAttribute('lang', appState.currentLang);
    updateUIStrings(appState);
    syncSliderPosition(appState);
}

function toggleTheme() {
    appState.currentTheme = appState.currentTheme === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', appState.currentTheme);
    renderThemeIcon(appState.currentTheme);
}

function setMode(mode) {
    appState.currentMode = mode;
    document.getElementById('btn-single').classList.toggle('active', mode === 'single');
    document.getElementById('btn-multi').classList.toggle('active', mode === 'multi');
    updateActionBtnText(appState);
}

/* ---------------- مشاركة النتيجة (شاشة النتيجة النهائية) ---------------- */

function shareResult() {
    const totalScore = GameEngine.getTotalScoreOutOf50();
    const maxScore = GameEngine.getMaxTotalScore();
    const gameName = gamesConfig[appState.currentGame].title[appState.currentLang];
    const shareText = appState.currentLang === 'ar'
        ? `سجّلت ${totalScore.toFixed(2)}/${maxScore} في لعبة ${gameName} على Hads! جرّب تتفوق عليّ.`
        : `I scored ${totalScore.toFixed(2)}/${maxScore} on the ${gameName} game in Hads! Think you can beat me?`;

    const btn = dom.resultShareBtn;
    const originalLabel = staticStrings.shareCta[appState.currentLang];

    const showCopiedFeedback = () => {
        btn.textContent = staticStrings.shareCopied[appState.currentLang];
        btn.disabled = true;
        setTimeout(() => {
            btn.textContent = originalLabel;
            btn.disabled = false;
        }, 1800);
    };

    if (navigator.share) {
        navigator.share({ text: shareText }).catch(() => { /* ألغى المستخدم المشاركة — لا حاجة لأي إجراء */ });
        return;
    }

    if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(shareText).then(showCopiedFeedback).catch(() => { });
    }
}

/* ---------------- إطلاق الجلسة (5 جولات موحدة) ---------------- */

function startSession() {
    GameEngine.reset();
    playRound();
}

function playRound() {
    showRoundCounter(GameEngine.currentRound, GameEngine.totalRounds);
    runSetupSequence(appState.currentLang, launchActiveGame);
}

function launchActiveGame() {
    dom.gameZone.innerHTML = '';
    dom.gameZone.style.display = 'flex';

    if (appState.currentGame === 'time_guess') {
        startTimeGame(appState.currentDifficulty, appState.currentLang, onRoundComplete);
    } else if (appState.currentGame === 'color_guess') {
        startColorGame(appState.currentDifficulty, appState.currentLang, onRoundComplete);
    } else {
        // الألعاب الأخرى (الأوزان) قيد التطوير
        dom.gameZone.innerHTML = `<p class="coming-soon">${staticStrings.comingSoon[appState.currentLang]}</p>`;
        setTimeout(() => onRoundComplete(0, 0), 1200);
    }
}

// scorePercent: دقة خام 0-100 (غير مقربة)
// diffValue: فارق رقمي اختياري (ثوانٍ في لعبة الوقت)
// diffLabel: نص جاهز بديل يُستخدم في شبكة النتيجة النهائية عندما لا تكون
// وحدة "الثانية" مناسبة لعرض الفارق (كلعبة الألوان)
function onRoundComplete(scorePercent, diffValue = 0, diffLabel = null) {
    GameEngine.recordRoundScore(scorePercent, diffValue, diffLabel);
    GameEngine.advanceRound();

    if (GameEngine.isSessionFinished()) {
        showResultScreen(appState);
    } else {
        // المستخدم ضغط زر "التالي" بنفسه (راجع games/time.js)، لذا ننتقل مباشرة
        // للجولة التالية دون أي تأخير اصطناعي إضافي أو انتقال تلقائي غير مطلوب.
        dom.cardHeader.style.display = 'none';
        dom.cardOptions.style.display = 'none';
        playRound();
    }
}
