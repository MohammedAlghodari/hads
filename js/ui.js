/* ==========================================================================
   ui.js
   طبقة الواجهة: كل تحديث لعناصر الـ DOM (نصوص، أزرار، أيقونات، شاشة النتائج)
   يمر من هنا. app.js يستدعي هذه الدوال ولا يلمس الـ DOM مباشرة.
   ========================================================================== */

const dom = {};

function cacheDom() {
    dom.card = document.getElementById('central-card');
    dom.gameTitle = document.getElementById('game-title');
    dom.gameDesc = document.getElementById('game-desc');
    dom.gameZone = document.getElementById('game-zone');
    dom.cardOptions = document.getElementById('card-options');
    dom.cardHeader = document.getElementById('card-header');
    dom.setupOverlay = document.getElementById('setup-overlay');
    dom.countdownText = document.getElementById('countdown-text');
    dom.roundCounter = document.getElementById('round-counter');

    dom.resultScreen = document.getElementById('result-screen');
    dom.resultRank = document.getElementById('result-rank');
    dom.resultCloseBtn = document.getElementById('result-close-btn');
    dom.resultTotal = document.getElementById('result-total');
    dom.resultTotalMax = document.getElementById('result-total-max');
    dom.resultPhrase = document.getElementById('result-phrase');
    dom.resultRounds = document.getElementById('result-rounds');
    dom.resultInitials = document.getElementById('result-initials');
    dom.resultShareBtn = document.getElementById('result-share-btn');

    dom.navLinks = document.getElementById('nav-links');
}

/* ---------------- الثيم واللغة ---------------- */

function renderThemeIcon(theme) {
    document.getElementById('theme-toggle').innerHTML = theme === 'dark' ? icons.sun : icons.moon;
}

function renderLangIcon() {
    document.getElementById('lang-toggle').innerHTML = icons.globe;
}

/* ---------------- شريط التنقل العلوي ---------------- */

const navButtonIds = { time_guess: 'nav-time', color_guess: 'nav-color', weight_guess: 'nav-weight' };

function setActiveNavItem(gameId) {
    document.querySelectorAll('.nav-item').forEach(btn => btn.classList.remove('active'));
    document.getElementById(navButtonIds[gameId])?.classList.add('active');
}

function initNavUnderline() {
    const navLinks = document.querySelector('.nav-links');
    if (!navLinks || navLinks.querySelector('.nav-underline')) return;
    const underline = document.createElement('div');
    underline.className = 'nav-underline';
    navLinks.appendChild(underline);
}

function syncNavUnderline() {
    const activeBtn = document.querySelector('.nav-item.active');
    const navLinks = document.querySelector('.nav-links');
    const underline = document.querySelector('.nav-underline');
    if (!activeBtn || !navLinks || !underline) return;

    const activeRect = activeBtn.getBoundingClientRect();
    const navRect = navLinks.getBoundingClientRect();
    underline.style.width = `${activeRect.width}px`;
    underline.style.transform = `translateX(${activeRect.left - navRect.left}px)`;
}

// تجاوب ديناميكي حقيقي (وليس عبر نقطة كسر ثابتة): إن لم تتسع مساحة الشريط
// لعرض الأيقونة + النص لكل الألعاب، تُطوى التسميات النصية تلقائياً وتبقى
// الأيقونات فقط ظاهرة، بغض النظر عن حجم الشاشة أو عدد الألعاب المضافة مستقبلاً.
function syncNavOverflow() {
    const navLinks = dom.navLinks || document.getElementById('nav-links');
    if (!navLinks) return;

    navLinks.classList.remove('compact');
    const isOverflowing = navLinks.scrollWidth > navLinks.clientWidth + 1;
    navLinks.classList.toggle('compact', isOverflowing);

    requestAnimationFrame(syncNavUnderline);
}

/* ---------------- النصوص المترجمة الثابتة ---------------- */

function updateUIStrings(state) {
    const config = gamesConfig[state.currentGame];
    dom.gameTitle.innerText = config.title[state.currentLang];
    dom.gameDesc.innerText = config.desc[state.currentLang];

    document.getElementById('btn-single').innerText = staticStrings.single[state.currentLang];
    document.getElementById('btn-multi').innerText = staticStrings.multi[state.currentLang];
    document.getElementById('lbl-easy').innerText = staticStrings.easy[state.currentLang];
    document.getElementById('lbl-medium').innerText = staticStrings.medium[state.currentLang];
    document.getElementById('lbl-hard').innerText = staticStrings.hard[state.currentLang];

    document.querySelectorAll('.nav-item').forEach(btn => {
        const gameId = btn.getAttribute('data-game');
        const label = btn.querySelector('.nav-label');
        if (gameId && label) label.innerText = gamesConfig[gameId].title[state.currentLang];
    });

    updateActionBtnText(state);
    requestAnimationFrame(syncNavOverflow);
}

function updateActionBtnText(state) {
    const btn = document.getElementById('main-action-btn');
    btn.innerText = state.currentMode === 'single'
        ? staticStrings.startSingle[state.currentLang]
        : staticStrings.startMulti[state.currentLang];
}

/* ---------------- شريط الصعوبة المغناطيسي ---------------- */

function syncSliderPosition(state) {
    const val = state.currentDifficulty;
    const box = document.getElementById('slider-box');
    const labels = document.querySelectorAll('.diff-label');

    labels.forEach(lbl => lbl.classList.remove('active'));
    labels[val].classList.add('active');

    // الشريط الفعلي يبقى LTR دائماً، لكن ترتيب المسميات المرئي ينعكس مع RTL
    const isRTL = state.currentLang === 'ar';
    if (val === 0) box.style.left = isRTL ? "calc(100% - 31% - 4px)" : "4px";
    else if (val === 1) box.style.left = "calc(50% - 15.5%)";
    else box.style.left = isRTL ? "4px" : "calc(100% - 31% - 4px)";
}

/* ---------------- عداد الجولات ---------------- */

function showRoundCounter(current, total) {
    dom.roundCounter.textContent = `${current}/${total}`;
    dom.roundCounter.hidden = false;
}

function hideRoundCounter() {
    dom.roundCounter.hidden = true;
}

/* ---------------- متتالية التهيؤ (استعد / اضبط / انطلق) ---------------- */

// function runSetupSequence(lang, onComplete) {
//     dom.cardOptions.style.display = 'none';
//     dom.cardHeader.style.display = 'none';
//     dom.setupOverlay.hidden = false;

//     const texts = countdownTexts[lang];
//     dom.countdownText.textContent = '';

//     const t1 = setTimeout(() => { dom.countdownText.textContent = texts[0]; }, 250);
//     const t2 = setTimeout(() => { dom.countdownText.textContent = texts[1]; }, 1400);
//     const t3 = setTimeout(() => {
//         dom.countdownText.textContent = texts[2];
//         setTimeout(() => {
//             dom.setupOverlay.hidden = true;
//             onComplete();
//         }, 900);
//     }, 2550);
// }



/* ---------------- متتالية التهيؤ (استعد / اضبط / انطلق) ---------------- */

function setStepText(text) {
    dom.countdownText.textContent = text;
    // إعادة تفعيل الأنيميشن عند كل كلمة جديدة
    dom.countdownText.classList.remove('animate-fade');
    void dom.countdownText.offsetWidth; // Reflow لفرض إعادة التشغيل
    dom.countdownText.classList.add('animate-fade');
}

/* ---------------- متتالية التهيؤ (إلغاء المؤقتات السابقة) ---------------- */

function runSetupSequence(lang, onComplete) {
    // إلغاء أي مؤقتات معلقة سابقة
    setupTimers.forEach(clearTimeout);
    setupTimers = [];

    dom.cardOptions.style.display = 'none';
    dom.cardHeader.style.display = 'none';
    dom.setupOverlay.hidden = false;

    const texts = countdownTexts[lang]; //
    dom.countdownText.textContent = '';

    const t1 = setTimeout(() => { setStepText(texts[0]); }, 100);
    const t2 = setTimeout(() => { setStepText(texts[1]); }, 1100);
    const t3 = setTimeout(() => {
        setStepText(texts[2]);
        const t4 = setTimeout(() => {
            dom.setupOverlay.hidden = true;
            dom.countdownText.classList.remove('animate-fade');
            onComplete();
        }, 900);
        setupTimers.push(t4);
    }, 2100);

    setupTimers.push(t1, t2, t3);
}





/* ---------------- عدّاد متحرك (Count-up) للنتائج ---------------- */

// يحرك رقماً من from إلى to خلال duration مللي ثانية بمنحنى ease-out
// (سريع في البداية، يهدأ تدريجياً قرب النهاية) — يُستخدم لعرض درجة كل محاولة.
function animateCountUp(el, from, to, duration, formatFn) {
    const start = performance.now();

    function tick(now) {
        const elapsed = now - start;
        const t = Math.min(1, elapsed / duration);
        const eased = 1 - Math.pow(1 - t, 3); // ease-out cubic
        const value = from + (to - from) * eased;
        el.textContent = formatFn(value);
        if (t < 1) requestAnimationFrame(tick);
    }

    requestAnimationFrame(tick);
}

/* ---------------- شاشة النتيجة النهائية ---------------- */

// ملاحظة: لا يوجد خادم/قاعدة بيانات فعلية للترتيب العام بين اللاعبين في هذا
// المشروع، لذا يُحاكى رقم الترتيب هنا بشكل تجميلي فقط (كلما ارتفعت الدرجة
// كان الترتيب أفضل/أصغر رقمياً) بما يطابق تصميم الشاشة المرجعية. عند ربط
// المشروع بخادم حقيقي، يكفي استبدال هذه الدالة بنداء API فعلي.
function simulateRank(totalScore, maxScore) {
    const totalPlayers = 300000 + Math.floor(Math.random() * 50000);
    const percentile = Math.min(0.98, Math.max(0.01, totalScore / maxScore));
    const noise = 0.85 + Math.random() * 0.15;
    const rank = Math.max(1, Math.round(totalPlayers * (1 - percentile) * noise));
    return { rank, totalPlayers };
}

function showResultScreen(state) {
    dom.gameZone.style.display = 'none';
    dom.cardHeader.style.display = 'none';
    dom.cardOptions.style.display = 'none';
    hideRoundCounter();

    const totalScore = GameEngine.getTotalScoreOutOf50();
    const maxScore = GameEngine.getMaxTotalScore();
    const avg = GameEngine.getAverageScore();

    const { rank, totalPlayers } = simulateRank(totalScore, maxScore);
    dom.resultRank.innerHTML = `<span class="rank-value">#${rank.toLocaleString()}</span> / ${totalPlayers.toLocaleString()}`;

    dom.resultTotalMax.textContent = `/${maxScore}`;
    animateCountUp(dom.resultTotal, 0, totalScore, 1600, v => v.toFixed(2));

    dom.resultPhrase.textContent = getResultPhrase(avg, state.currentLang, state.currentGame);

    dom.resultRounds.innerHTML = GameEngine.roundScores.map((r, i) => {
        const sign = r.diff >= 0 ? '+' : '';
        const unit = state.currentLang === 'ar' ? 'ث' : 's';
        const diffText = r.diffLabel != null ? r.diffLabel : `${sign}${r.diff.toFixed(1)}${unit}`;
        return `<div class="result-round-col">
            <span class="result-round-index">${i + 1}</span>
            <span class="result-round-diff">${diffText}</span>
            <span class="result-round-score">${(r.score / 10).toFixed(1)}</span>
        </div>`;
    }).join('');

    dom.resultInitials.value = '';
    dom.resultInitials.placeholder = staticStrings.initialsPlaceholder[state.currentLang];
    dom.resultCloseBtn.innerHTML = icons.close;
    dom.resultShareBtn.textContent = staticStrings.shareCta[state.currentLang];
    dom.resultShareBtn.disabled = false;

    dom.resultScreen.hidden = false;
}

function hideResultScreen() {
    dom.resultScreen.hidden = true;
    dom.gameZone.innerHTML = '';
    dom.gameZone.style.display = '';
    dom.cardHeader.style.display = '';
    dom.cardOptions.style.display = '';
}
