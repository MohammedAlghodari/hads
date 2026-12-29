/* ==========================================================================
   engine.js
   محرك الألعاب الموحد: إدارة الجولات (5/5)، العدادات، وحساب النقاط.
   مصمم ليكون عاماً بما يكفي لخدمة أي لعبة (وقت، لون، وزن...) دون تعديل.

   ملاحظة حول الدقة العشرية: كل جولة تُخزَّن كنسبة دقة خام (0-100) دون تقريب
   إلى عدد صحيح، لأن واجهة النتائج الجديدة تعرض التقييم كدرجة من 10 بمنزلة
   عشرية واحدة (مثال: 8.4/10)، ومجموع الجلسة كدرجة من 50 بمنزلتين عشريتين
   (مثال: 31.26/50) — التقريب المبكر كان سيفقد هذه الدقة في العرض النهائي.
   ========================================================================== */

const GameEngine = {
    totalRounds: ROUNDS_PER_SESSION,
    currentRound: 1,

    // كل عنصر: { score: 0-100 (خام غير مقرب), diff: فارق رقمي (اختياري، بالثواني افتراضياً),
    // diffLabel: نص جاهز للعرض بديل عن diff+وحدة عندما لا يكون "الثانية" وحدة مناسبة (كلعبة الألوان) }
    roundScores: [],

    // إعادة ضبط الجلسة بالكامل قبل بدء تحدٍ جديد
    reset() {
        this.currentRound = 1;
        this.roundScores = [];
    },

    isSessionFinished() {
        return this.currentRound > this.totalRounds;
    },

    recordRoundScore(scorePercent, diffValue = 0, diffLabel = null) {
        const clamped = Math.max(0, Math.min(100, scorePercent));
        this.roundScores.push({ score: clamped, diff: diffValue, diffLabel });
    },

    advanceRound() {
        this.currentRound += 1;
    },

    // متوسط الدقة الخام (0-100) — تُستخدم لاختيار عبارة النتيجة النهائية المناسبة
    getAverageScore() {
        if (!this.roundScores.length) return 0;
        const sum = this.roundScores.reduce((a, r) => a + r.score, 0);
        return sum / this.roundScores.length;
    },

    // مجموع درجات الجولات كدرجة من (عدد الجولات × 10) — مثال: 31.26 من 50
    getTotalScoreOutOf50() {
        const sum = this.roundScores.reduce((a, r) => a + r.score, 0);
        return sum / 10;
    },

    getMaxTotalScore() {
        return this.totalRounds * 10;
    },

    // نسبة دقة عامة بمقارنة القيمة المستهدفة بالقيمة الفعلية
    // تصلح لأي وحدة قياس (ثواني في لعبة الوقت، جرامات في لعبة الوزن...)
    // القيمة المعادة كسرية (غير مقربة) للحفاظ على الدقة عند التحويل لدرجة من 10
    calcAccuracy(target, actual) {
        if (target <= 0) return 0;
        const diff = Math.abs(target - actual);
        const accuracy = 100 - (diff / target) * 100;
        return Math.max(0, accuracy);
    },

    // دقة تخمين اللون: مسافة موزونة بين قيم HSB المستهدفة والمختارة.
    // الصبغة (Hue) دائرية (0-360) لذا تُحسب أقصر مسافة زاوية بينها، وتُعطى
    // الوزن الأكبر (الأكثر تأثيراً في الإدراك البصري للون)، بينما التشبّع
    // والسطوع (كل منهما 0-100) يتقاسمان الوزن المتبقي بالتساوي.
    calcColorAccuracy(target, actual) {
        const hueDiff = Math.min(Math.abs(target.h - actual.h), 360 - Math.abs(target.h - actual.h));
        const satDiff = Math.abs(target.s - actual.s);
        const briDiff = Math.abs(target.b - actual.b);
        const hueDistPct = (hueDiff / 180) * 100;
        const weightedDistance = hueDistPct * 0.5 + satDiff * 0.25 + briDiff * 0.25;
        return Math.max(0, 100 - weightedDistance);
    }
};
