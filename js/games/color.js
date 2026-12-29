/* ==========================================================================
   games/color.js
   منطق لعبة "تخمين اللون" (منطق نقي فقط — الرسم والتحديثات عبر ui.js/CSS)،
   مبني بنفس هيكلية ومسار games/time.js (نفس اتفاقية onComplete، ونفس نمط
   AbortController لتنظيف المستمعين دفعة واحدة عند انتهاء/إلغاء الجولة):

   1) عند انطلاق الجولة يُختار لون عشوائي (H/S/B) حسب مدى الصعوبة، ويُعرض
      كخلفية كاملة للبطاقة لمدة ثابتة 5 ثوانٍ، مع عداد تنازلي من 3 خانات
      بلا فاصلة (مثال: 398 تعني 3.98 ثانية متبقية).
   2) بعد انتهاء العرض تظهر ثلاثة بارات عمودية قابلة للسحب (Hue/Saturation/
      Brightness) تعكس خلفية البطاقة حياً أثناء السحب، وزر تأكيد دائري.
   3) عند الضغط على زر التأكيد تُحسب دقة تطابق اللون المختار مع اللون
      الأصلي، وتُعرض نتيجة الجولة (درجة من 10 بعداد متحرك وعبارة تغذية
      راجعة) مع مقارنة بصرية مباشرة: النصف العلوي بلون اختيار المستخدم
      والنصف السفلي باللون الأصلي، وزر "التالي" الصريح — لا يوجد أي
      انتقال تلقائي بين الجولات.
   ========================================================================== */

/* ---------------- تحويل الألوان وحساب التباين ---------------- */

// تحويل HSB/HSV القياسي إلى RGB (h: 0-360, s/b: 0-100)
function hsbToRgb(h, s, b) {
    s /= 100; b /= 100;
    const k = n => (n + h / 60) % 6;
    const f = n => b - b * s * Math.max(0, Math.min(k(n), 4 - k(n), 1));
    return {
        r: Math.round(255 * f(5)),
        g: Math.round(255 * f(3)),
        b: Math.round(255 * f(1))
    };
}

function hsbToCss(h, s, b) {
    const { r, g, b: bl } = hsbToRgb(h, s, b);
    return `rgb(${r}, ${g}, ${bl})`;
}

// أبيض أو أسود — أيهما أوضح فوق لون خلفية معيّن (صيغة الإضاءة النسبية المبسطة)
function contrastTextColor(h, s, b) {
    const { r, g, b: bl } = hsbToRgb(h, s, b);
    const luminance = (0.299 * r + 0.587 * g + 0.114 * bl) / 255;
    return luminance > 0.58 ? '#000000' : '#ffffff';
}

function formatHsbLabel(color) {
    return `H${Math.round(color.h)} S${Math.round(color.s)} B${Math.round(color.b)}`;
}

function randomColorForDifficulty(difficulty) {
    const range = colorGameDifficulty[difficulty] ?? colorGameDifficulty[1];
    return {
        h: Math.random() * 360,
        s: range.satMin + Math.random() * (range.satMax - range.satMin),
        b: range.briMin + Math.random() * (range.briMax - range.briMin)
    };
}

/* ---------------- تتبّع الجولة النشطة للتنظيف عند الإلغاء ---------------- */

let colorRoundController = null;
let colorRafId = null;

// عداد الجولات (#round-counter) عنصر مشترك بين كل الألعاب ولونه الافتراضي
// رمادي مصمم لخلفية البطاقة السوداء الثابتة؛ بما أن لعبة الألوان تستخدم
// خلفيات عشوائية كاملة قد تكون فاتحة أو داكنة، نُلوّنه ديناميكياً في كل
// مرحلة ليبقى مقروءاً دائماً، ثم نعيده لوضعه الافتراضي عند الخروج من اللعبة.
function tintRoundCounter(color) {
    const el = document.getElementById('round-counter');
    if (el) el.style.color = color;
}

function resetRoundCounterColor() {
    tintRoundCounter('');
}

function stopColorGame() {
    if (colorRoundController) {
        colorRoundController.abort();
        colorRoundController = null;
    }
    if (colorRafId) {
        cancelAnimationFrame(colorRafId);
        colorRafId = null;
    }
    resetRoundCounterColor();
}

/* ---------------- تنسيق سحب عمودي عام (يخدم البارات الثلاثة) ---------------- */

function attachVerticalDrag(barEl, thumbEl, initialValue, max, onChange, signal) {
    let value = initialValue;
    let dragging = false;

    function renderThumb() {
        const ratio = max > 0 ? value / max : 0;
        thumbEl.style.bottom = `${Math.min(1, Math.max(0, ratio)) * 100}%`;
    }

    function setFromClientY(clientY) {
        const rect = barEl.getBoundingClientRect();
        const ratio = Math.min(1, Math.max(0, 1 - (clientY - rect.top) / rect.height));
        value = ratio * max;
        renderThumb();
        onChange(value);
    }

    barEl.addEventListener('pointerdown', (e) => {
        dragging = true;
        barEl.setPointerCapture(e.pointerId);
        setFromClientY(e.clientY);
    }, { signal });

    barEl.addEventListener('pointermove', (e) => {
        if (!dragging) return;
        setFromClientY(e.clientY);
    }, { signal });

    const endDrag = () => { dragging = false; };
    barEl.addEventListener('pointerup', endDrag, { signal });
    barEl.addEventListener('pointercancel', endDrag, { signal });

    renderThumb();
    return { getValue: () => value };
}

/* ---------------- الدالة الرئيسية للعبة ---------------- */

function startColorGame(difficulty, lang, onComplete) {
    stopColorGame(); // احتياط: تنظيف أي جولة سابقة لم تُغلق بشكل طبيعي

    const target = randomColorForDifficulty(difficulty);
    const card = dom.card;

    colorRoundController = new AbortController();
    const { signal } = colorRoundController;

    runColorReveal(card, target, lang, signal, () => {
        runColorPicker(card, target, lang, signal, (selected) => {
            const accuracy = GameEngine.calcColorAccuracy(target, selected);
            const hueDiff = Math.min(Math.abs(target.h - selected.h), 360 - Math.abs(target.h - selected.h));
            const diffLabel = `${Math.round(hueDiff)}°`;

            showColorRoundResult(card, target, selected, accuracy, lang, () => {
                colorRoundController = null;
                onComplete(accuracy, hueDiff, diffLabel);
            });
        });
    });
}

/* ---------------- المرحلة 1: عرض اللون + العداد التنازلي ---------------- */

function runColorReveal(card, target, lang, signal, onDone) {
    const textColor = contrastTextColor(target.h, target.s, target.b);
    tintRoundCounter(textColor);
    const overlay = document.createElement('div');
    overlay.className = 'color-phase color-reveal';
    overlay.style.background = hsbToCss(target.h, target.s, target.b);
    overlay.style.color = textColor;
    overlay.innerHTML = `
        <div class="color-countdown-block">
            <div class="color-countdown">
                <span class="cd-sec"></span><span class="cd-cs"></span>
            </div>
            <p class="color-countdown-label">${staticStrings.secondsToRemember[lang]}</p>
        </div>
    `;
    card.appendChild(overlay);

    const secEl = overlay.querySelector('.cd-sec');
    const csEl = overlay.querySelector('.cd-cs');
    const startTime = performance.now();

    function tick() {
        const elapsed = (performance.now() - startTime) / 1000;
        const remaining = Math.max(0, COLOR_REVEAL_SECONDS - elapsed);
        // تحويل الوقت المتبقي لثلاث خانات بلا فاصلة: 3.98 ثانية => "398"
        const centis = Math.min(999, Math.round(remaining * 100));
        const padded = String(centis).padStart(3, '0');
        secEl.textContent = padded.slice(0, 1);
        csEl.textContent = padded.slice(1);

        if (remaining > 0 && !signal.aborted) {
            colorRafId = requestAnimationFrame(tick);
        } else if (!signal.aborted) {
            colorRafId = null;
            overlay.remove();
            onDone();
        }
    }
    colorRafId = requestAnimationFrame(tick);

    signal.addEventListener('abort', () => overlay.remove(), { once: true });
}

/* ---------------- المرحلة 2: بارات ضبط اللون (Hue/Saturation/Brightness) ---------------- */

function runColorPicker(card, target, lang, signal, onConfirm) {
    // نقطة بداية محايدة موحّدة (لا تعتمد على اللون الهدف) حتى تبقى التجربة عادلة
    const current = { h: 180, s: 50, b: 50 };

    const overlay = document.createElement('div');
    overlay.className = 'color-phase color-picker-phase';
    overlay.innerHTML = `
        <div class="color-bars-row">
            <div class="color-bar color-bar-hue" role="slider" aria-label="Hue">
                <div class="color-bar-thumb"></div>
            </div>
            <div class="color-bar color-bar-sat" role="slider" aria-label="Saturation">
                <div class="color-bar-thumb"></div>
            </div>
            <div class="color-bar color-bar-bri" role="slider" aria-label="Brightness">
                <div class="color-bar-thumb"></div>
            </div>
        </div>
        <button type="button" class="next-arrow-btn color-confirm-btn" aria-label="${staticStrings.confirmColor[lang]}">${icons.confirm}</button>
    `;
    card.appendChild(overlay);

    const hueBar = overlay.querySelector('.color-bar-hue');
    const satBar = overlay.querySelector('.color-bar-sat');
    const briBar = overlay.querySelector('.color-bar-bri');

    // تدرّج الصبغة ثابت دائماً (لا يعتمد على الاختيار الحالي) — طيف كامل من
    // الأسفل (0°) إلى الأعلى (360°) بنفس ترتيب قيمة hue المحسوبة فعلياً من
    // موضع السحب، حتى يطابق التدرّج المرئي القيمة الحقيقية عند كل نقطة
    hueBar.style.background = 'linear-gradient(to top, #ff0000 0%, #ffff00 16.66%, #00ff00 33.33%, #00ffff 50%, #0000ff 66.66%, #ff00ff 83.33%, #ff0000 100%)';

    function refreshLiveColors() {
        overlay.style.background = hsbToCss(current.h, current.s, current.b);
        overlay.style.color = contrastTextColor(current.h, current.s, current.b);
        tintRoundCounter(overlay.style.color);
        // تدرّجا التشبّع والسطوع حيّان: يعكسان القناتين الأخريين المختارتين حالياً
        satBar.style.background = `linear-gradient(to top, ${hsbToCss(current.h, 0, current.b)}, ${hsbToCss(current.h, 100, current.b)})`;
        briBar.style.background = `linear-gradient(to top, ${hsbToCss(current.h, current.s, 0)}, ${hsbToCss(current.h, current.s, 100)})`;
    }

    attachVerticalDrag(hueBar, hueBar.querySelector('.color-bar-thumb'), current.h, 360, v => { current.h = v; refreshLiveColors(); }, signal);
    attachVerticalDrag(satBar, satBar.querySelector('.color-bar-thumb'), current.s, 100, v => { current.s = v; refreshLiveColors(); }, signal);
    attachVerticalDrag(briBar, briBar.querySelector('.color-bar-thumb'), current.b, 100, v => { current.b = v; refreshLiveColors(); }, signal);

    refreshLiveColors();

    overlay.querySelector('.color-confirm-btn').addEventListener('click', () => {
        overlay.remove();
        onConfirm({ h: current.h, s: current.s, b: current.b });
    }, { signal });

    signal.addEventListener('abort', () => overlay.remove(), { once: true });
}

/* ---------------- المرحلة 3: نتيجة الجولة (مقارنة الاختيار بالأصلي) ---------------- */

function showColorRoundResult(card, target, selected, accuracy, lang, onNext) {
    const nextLabel = staticStrings.nextAttempt[lang];
    const phrase = getRoundFeedbackPhrase(accuracy, lang, 'color_guess');
    const scoreOutOf10 = accuracy / 10;

    const selectionCss = hsbToCss(selected.h, selected.s, selected.b);
    const originalCss = hsbToCss(target.h, target.s, target.b);
    const selectionTextColor = contrastTextColor(selected.h, selected.s, selected.b);
    const originalTextColor = contrastTextColor(target.h, target.s, target.b);
    tintRoundCounter(selectionTextColor);

    const panel = document.createElement('div');
    panel.className = 'color-round-result';
    panel.innerHTML = `
        <div class="color-half color-half-selection" style="background:${selectionCss}; color:${selectionTextColor};">
            <span class="color-half-label">${staticStrings.yourSelection[lang]}</span>
            <span class="color-half-value">${formatHsbLabel(selected)}</span>
        </div>
        <div class="color-half color-half-original" style="background:${originalCss}; color:${originalTextColor};">
            <span class="color-half-label">${staticStrings.originalColor[lang]}</span>
            <span class="color-half-value">${formatHsbLabel(target)}</span>
        </div>
        <div class="color-result-top" style="color:${selectionTextColor};">
            <div class="color-score">
                <span class="color-score-value">0.0</span>
            </div>
            <p class="color-feedback-phrase">${phrase}</p>
        </div>
        <button type="button" class="next-arrow-btn" aria-label="${nextLabel}">${icons.arrowRight}</button>
    `;
    card.appendChild(panel);

    const scoreValueEl = panel.querySelector('.color-score-value');
    animateCountUp(scoreValueEl, 0, scoreOutOf10, 1500, v => v.toFixed(2));

    panel.querySelector('.next-arrow-btn').addEventListener('click', () => {
        panel.remove();
        onNext();
    }, { once: true });
}
