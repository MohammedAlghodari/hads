/* ==========================================================================
   games/time.js
   منطق لعبة "تخمين الوقت" (منطق نقي فقط — الرسم والتحديثات عبر ui.js/CSS):

   1) عند انطلاق الجولة تُحسب مدة عشوائية (0.5 - 15 ثانية حسب الصعوبة).
   2) خلال هذه المدة تظهر أنيميشن دوائر/أشكال متداخلة ومتنافرة بسلاسة تملأ
      البطاقة (كثافة وأشكال عشوائية في كل جولة).
   3) عند انتهاء المدة تتجمد الأنيميشن في مكانها وتظهر عبارة خفيفة تدعو
      المستخدم للضغط المستمر في أي مكان على البطاقة، أو الاستمرار بالضغط
      على مفتاح المسافة (Space) من لوحة المفاتيح.
   4) يبدأ العد الفعلي لحظة الضغط (فأرة/لمس/مسافة) وينتهي عند الإفلات، مع
      عرض عداد حي (X.XX) أسفل البطاقة طوال مدة الضغط.
   5) بعد الإفلات تُقارن المدة التي ضغط بها المستخدم بالمدة الأصلية لحساب
      دقة إدراكه للوقت، وتُعرض النتيجة (درجة من 10 بعداد متحرك، الهدف مقابل
      الفعلي، وعبارة تغذية راجعة) مع زر "التالي" الصريح — لا يوجد أي انتقال
      تلقائي، الانتقال يتم فقط عند ضغط المستخدم لهذا الزر.
   ========================================================================== */

const mainCard = document.getElementById('central-card');
function startTimeGame(difficulty, lang, onComplete) {
    const range = timeGameDifficulty[difficulty] ?? timeGameDifficulty[1];
    const targetSeconds = +(Math.random() * (range.max - range.min) + range.min).toFixed(2);

    const zone = document.getElementById('game-zone');
    zone.innerHTML = buildBlobStage();

    const stage = zone.querySelector('.blob-stage');
    const prompt = zone.querySelector('.hold-prompt');
    const holdTimerEl = zone.querySelector('.hold-timer');
    prompt.textContent = holdPromptText[lang];

    // نتيح منطقة الضغط الفعّالة على كامل سطح البطاقة (وليس فقط منطقة
    // الأنيميشن الدائرية)، حتى تكون تجربة اللمس/الضغط مريحة على كل الأحجام.
    const pressSurface = dom.card;

    // AbortController يتيح إزالة كل مستمعي الضغط ولوحة المفاتيح دفعة واحدة
    // عند انتهاء الجولة، بدل تتبع كل مستمع يدوياً وتفادي أي تسريب/تكرار
    // للمستمعين بين الجولات المتتالية.
    const controller = new AbortController();
    const { signal } = controller;

    let armed = false;      // تصبح true بعد انتهاء مرحلة الأنيميشن الحرة
    let pressStart = null;
    let completed = false;
    let spaceDown = false;  // لتفادي تكرار حدث keydown أثناء استمرار الضغط

    const freezeTimer = setTimeout(() => {
        if (completed) return;
        armed = true;
        stage.classList.add('frozen');
        prompt.classList.add('visible');
    }, targetSeconds * 1000);

    pressSurface.addEventListener('pointerdown', onPressStart, { signal });
    window.addEventListener('keydown', onKeyDown, { signal });
    window.addEventListener('keyup', onKeyUp, { signal });

    function onPressStart() {
        if (!armed || completed || pressStart !== null) return;
        beginHold();
        window.addEventListener('pointerup', onPressEnd, { once: true, signal });
    }

    function onKeyDown(e) {
        if (e.code !== 'Space') return;
        e.preventDefault(); // تفادي تمرير الصفحة للأسفل بمفتاح المسافة
        if (spaceDown) return;
        spaceDown = true;
        if (!armed || completed || pressStart !== null) return;
        beginHold();
    }

    function onKeyUp(e) {
        if (e.code !== 'Space') return;
        spaceDown = false;
        if (pressStart !== null && !completed) onPressEnd();
    }

    function beginHold() {
        pressStart = performance.now();
        stage.classList.add('pressing');
        stage.classList.remove('frozen');
        prompt.classList.remove('visible');
        holdTimerEl.classList.add('visible');
        startHoldTimerLoop(holdTimerEl, pressStart);
    }

    function onPressEnd() {
        if (completed || pressStart === null) return;
        completed = true;
        clearTimeout(freezeTimer);
        stopHoldTimerLoop();
        controller.abort(); // يزيل pointerdown/pointerup/keydown/keyup دفعة واحدة

        const heldSeconds = (performance.now() - pressStart) / 1000;
        const accuracy = GameEngine.calcAccuracy(targetSeconds, heldSeconds);

        stage.classList.add('frozen');
        holdTimerEl.classList.remove('visible');

        showRoundResult(zone, targetSeconds, heldSeconds, accuracy, lang, () => onComplete(accuracy, heldSeconds - targetSeconds));
    }
}

/* ---------------- حلقة العداد الحي أثناء الضغط المستمر ---------------- */

let holdRafId = null;

function startHoldTimerLoop(displayEl, startTime) {
    function tick() {
        const elapsed = (performance.now() - startTime) / 1000;
        displayEl.textContent = elapsed.toFixed(2);
        holdRafId = requestAnimationFrame(tick);
    }
    holdRafId = requestAnimationFrame(tick);
}

function stopHoldTimerLoop() {
    if (holdRafId) cancelAnimationFrame(holdRafId);
    holdRafId = null;
}

/* ---------------- بناء مسرح الأنيميشن (فقاعات + أشكال هندسية عشوائية) ---------------- */

// مجموعة أسماء الحركات المتاحة (معرّفة في animations.css) — يُختار منها
// عشوائياً لكل عنصر في كل جولة، فتبدو الحركة مختلفة وغير مكررة في كل مرة.
const FLOAT_ANIMS = ['float-a', 'float-b', 'float-c'];
const SHAPE_ANIMS = ['float-d', 'float-e'];

function rand(min, max) {
    return Math.random() * (max - min) + min;
}
//make the blob stage in the middle of the card, not in the game zone, make game zone hidden when stage animayion starts only and the animation start in the middle of the card and not in the game zone, and make the game zone visible when the animation ends and the user can press anywhere on the card to start the timer

function buildBlobStage() {
    // فقاعات ملساء (Goo) — كثافة أعلى وعدد عشوائي في كل جولة (7-11)
    const bubbleCount = Math.round(rand(11, 20));
    let bubbles = '';
    for (let i = 0; i < bubbleCount; i++) {
        const cx = rand(140, 140);
        const cy = rand(140, 140);
        const r = rand(9, 50);
        const anim = FLOAT_ANIMS[Math.floor(Math.random() * FLOAT_ANIMS.length)];
        const duration = rand(2.2, 4.4).toFixed(2);
        const delay = rand(0, 1.2).toFixed(2);
        bubbles += `<circle class="blob" cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${r.toFixed(1)}" style="animation-name:${anim};animation-duration:${duration}s;animation-delay:${delay}s;" />`;
    }

    // أشكال حادة (مربعات/مثلثات) بلا مرشح Goo لتباين ملموس مع الفقاعات الملساء
    const shapeCount = Math.round(rand(5, 9));
    let shapes = '';
    for (let i = 0; i < shapeCount; i++) {
        const cx = rand(20, 280);
        const cy = rand(20, 280);
        const size = rand(12, 26);
        const anim = SHAPE_ANIMS[Math.floor(Math.random() * SHAPE_ANIMS.length)];
        const duration = rand(2.6, 4.8).toFixed(2);
        const delay = rand(0, 1.4).toFixed(2);
        const style = `style="animation-name:${anim};animation-duration:${duration}s;animation-delay:${delay}s;transform-origin:${cx.toFixed(1)}px ${cy.toFixed(1)}px;"`;
    }

    return `
    <div class="blob-stage">
        <svg class="blob-svg" viewBox="0 0 300 300" preserveAspectRatio="xMidYMid slice">
            <defs>
                <filter id="goo-filter">
                    <feGaussianBlur in="SourceGraphic" stdDeviation="9" result="blur" />
                    <feColorMatrix in="blur" mode="matrix"
                        values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 22 -11" result="goo" />
                    <feBlend in="SourceGraphic" in2="goo" />
                </filter>
            </defs>
            <g filter="url(#goo-filter)">${bubbles}</g>
            <g>${shapes}</g>
        </svg>
        <span class="hold-timer2"></span>
        <p class="hold-prompt2"></p>
        </div>
        <span class="hold-timer">0.00</span>
        <p class="hold-prompt"></p>`;
}

/* ---------------- نتيجة المحاولة الفردية (تظهر بعد الإفلات) ---------------- */

function showRoundResult(zone, target, actual, accuracy, lang, onNext) {
    const unit = lang === 'ar' ? 'ث' : 'sec';
    const targetLabel = staticStrings.target[lang];
    const nextLabel = staticStrings.nextAttempt[lang];
    const phrase = getRoundFeedbackPhrase(accuracy, lang);
    const scoreOutOf10 = accuracy / 10;

    const panel = document.createElement('div');
    panel.className = 'round-result';
    panel.innerHTML = `
        <div class="round-result-top">
            <div class="round-score">
                <span class="round-score-value">0.0</span><span class="round-score-max"></span>
            </div>
            <p class="round-feedback-phrase">${phrase}</p>
        </div>
        <div class="round-compare">
            <div class="compare-row">
                <span class="compare-label">${targetLabel}</span>
                <span class="compare-value">${target.toFixed(2)}<small>${unit}</small></span>
            </div>
            <div class="compare-row">
                <span class="compare-value big">${actual.toFixed(2)}<small>${unit}</small></span>
            </div>
        </div>
        <button type="button" class="next-arrow-btn" aria-label="${nextLabel}">${icons.arrowRight}</button>
    `;
    zone.appendChild(panel);

    // mainCard.appendChild(panel);

    const scoreValueEl = panel.querySelector('.round-score-value');
    animateCountUp(scoreValueEl, 0, scoreOutOf10, 1500, v => v.toFixed(2));

    panel.querySelector('.next-arrow-btn').addEventListener('click', () => {
        panel.remove(); // مسح لوحة النتيجة فوراً عند الضغط
        onNext();
    }, { once: true });
}
