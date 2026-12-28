import { STONES, MULTIVERSE_BUBBLES } from '../data/stones.js';

function escapeHtml(str) {
    return String(str ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

export function initSecretsTab(containerEl, options = {}) {
    if (!containerEl) return;

    const { totalWatchCount } = options;
    let selectedStoneId = STONES[0] ? STONES[0].id : null;

    const countPhrase = typeof totalWatchCount === 'number' && totalWatchCount > 0
        ? `ทั้ง ${totalWatchCount} เรื่อง`
        : 'ทั้งหมด';

    const bubbleCardsHtml = (MULTIVERSE_BUBBLES || []).map((bubble, idx) => {
        const defaultBorders = ['border-sky-500/40', 'border-purple-500/40', 'border-amber-500/40'];
        const defaultTitles = ['text-sky-300', 'text-purple-300', 'text-amber-300'];
        const borderCls = bubble.borderClass || bubble.border || defaultBorders[idx % defaultBorders.length];
        const titleCls = bubble.titleClass || defaultTitles[idx % defaultTitles.length];
        const emoji = bubble.emoji || bubble.icon || '🫧';
        const desc = bubble.desc || bubble.description || bubble.body || '';

        return `
            <article class="bg-slate-900/90 border-2 ${borderCls} rounded-2xl p-3.5 sm:p-5 text-center flex flex-col items-center">
                <div class="text-3xl sm:text-4xl mb-1.5 sm:mb-2">${escapeHtml(emoji)}</div>
                <h3 class="font-comic font-bold text-base sm:text-lg ${titleCls}">${escapeHtml(bubble.title || '')}</h3>
                <p class="text-xs sm:text-sm text-slate-300 mt-1.5 sm:mt-2 leading-relaxed">${escapeHtml(desc)}</p>
            </article>
        `;
    }).join('');

    containerEl.innerHTML = `
        <div class="space-y-5 sm:space-y-8">
            <!-- กล่องที่ 1: อัญมณีอินฟินิตี้ 6 เม็ด -->
            <div class="bg-slate-800 comic-card rounded-2xl sm:rounded-3xl p-3.5 sm:p-7">
                <div class="text-center max-w-2xl mx-auto">
                    <span class="inline-block bg-purple-600 text-white text-xs font-comic font-bold px-3 py-1 rounded-full mb-2">ความลับข้อที่ 1</span>
                    <h2 class="text-xl sm:text-3xl font-bold text-yellow-400 leading-snug">
                        💎 อัญมณีอินฟินิตี้ทั้ง 6 เม็ด คืออะไร?
                    </h2>
                    <p class="text-xs sm:text-base text-slate-200 mt-2 leading-relaxed">
                        ลองนึกภาพ <b>"ลูกแก้ววิเศษ 6 สี"</b> ที่สร้างจักรวาลขึ้นมา! ถ้าวายร้ายอย่าง <b>ธานอส</b> เก็บครบทั้ง 6 เม็ดใส่ถุงมือทองคำ แค่ดีดนิ้วทีเดียวก็เปลี่ยนโลกทั้งใบได้!
                        <span class="text-yellow-300 font-bold">ลองแตะที่ลูกแก้วแต่ละสีดูสิว่ามีพลังอะไรบ้าง!</span>
                    </p>
                </div>

                <!-- ปุ่มลูกแก้ว 6 สี -->
                <div data-role="stones-grid" class="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-2.5 sm:gap-3.5 md:gap-4 mt-4 sm:mt-6" role="tablist" aria-label="อัญมณีอินฟินิตี้ทั้ง 6 เม็ด"></div>

                <!-- กล่องแสดงรายละเอียดอัญมณีที่คลิก -->
                <div data-role="stone-detail-box" class="mt-4 sm:mt-6 bg-slate-900 border-2 border-slate-700 rounded-2xl p-3.5 sm:p-5 flex flex-col sm:flex-row items-center gap-3.5 sm:gap-4"></div>
            </div>

            <!-- กล่องที่ 2: มัลติเวิร์ส (Multiverse) คืออะไร? -->
            <div class="bg-gradient-to-br from-slate-800 to-indigo-950 comic-card rounded-2xl sm:rounded-3xl p-3.5 sm:p-7">
                <div class="text-center max-w-2xl mx-auto">
                    <span class="inline-block bg-sky-500 text-slate-950 text-xs font-comic font-bold px-3 py-1 rounded-full mb-2">ความลับข้อที่ 2</span>
                    <h2 class="text-xl sm:text-3xl font-bold text-sky-300 leading-snug">
                        🌀 มัลติเวิร์ส (Multiverse) คืออะไรนะ?
                    </h2>
                    <p class="text-xs sm:text-base text-slate-200 mt-2">
                        คำว่า <b>มัลติเวิร์ส</b> ฟังดูยาก แต่จริงๆ เข้าใจง่ายมาก! ลองนึกภาพเหมือน <b>"ฟองสบู่หลายๆ ฟองที่ลอยอยู่ข้างๆ กัน"</b>
                    </p>
                </div>

                <div class="grid grid-cols-1 md:grid-cols-3 gap-3 sm:gap-4 mt-4 sm:mt-6">
                    ${bubbleCardsHtml}
                </div>
            </div>

            <!-- กล่องที่ 3: คำแนะนำสำหรับคุณพ่อคุณแม่ -->
            <div class="bg-emerald-950/60 border-2 border-emerald-500/40 rounded-2xl sm:rounded-3xl p-3.5 sm:p-5 flex items-start gap-3 sm:gap-4">
                <div class="text-2xl sm:text-3xl shrink-0">👨‍👩‍👧‍👦</div>
                <div class="min-w-0">
                    <h3 class="font-comic font-bold text-base sm:text-lg text-emerald-300">โน้ตเล็กๆ สำหรับคุณพ่อคุณแม่ (ทั้งหนังโรงและซีรีส์)</h3>
                    <p class="text-xs sm:text-sm text-emerald-100/90 mt-1 leading-relaxed">
                        รายการหนังและซีรีส์${countPhrase}ในแผนผังนี้รวบรวมครบตั้งแต่หนังโรง ซีรีส์ Disney+ ซีรีส์คลาสสิก และซีรีส์แอนิเมชัน พร้อมติดป้ายแนะนำช่วงวัย (Age Guide Badge) ไว้ทุกเรื่อง เพื่อให้คุณพ่อคุณแม่เลือกดูร่วมกับน้องวัย 8 ขวบได้อย่างสนุกและปลอดภัย และทุกคลิปตัวอย่าง/ซีนต่อสู้จะเล่นแบบล็อกอยู่ในแอปเท่านั้นครับ
                    </p>
                </div>
            </div>
        </div>
    `;

    const gridEl = containerEl.querySelector('[data-role="stones-grid"]');
    const detailEl = containerEl.querySelector('[data-role="stone-detail-box"]');

    function renderStones() {
        if (!gridEl || !detailEl || !STONES || STONES.length === 0) return;

        gridEl.innerHTML = STONES.map((s) => {
            const isSelected = s.id === selectedStoneId;
            const bgCls = s.bg || 'from-purple-400 to-indigo-600';
            const colorLabel = s.colorName || s.color || '';

            return `
                <button
                    type="button"
                    role="tab"
                    aria-selected="${isSelected ? 'true' : 'false'}"
                    data-action="select-stone"
                    data-stone-id="${escapeHtml(s.id)}"
                    class="comic-btn min-h-[48px] min-w-[48px] rounded-2xl p-2.5 sm:p-3.5 text-center transition bg-gradient-to-br ${bgCls} ${isSelected ? 'ring-4 ring-yellow-300 scale-105' : 'opacity-85 hover:opacity-100'}"
                >
                    <div class="text-3xl sm:text-4xl gem-float">${escapeHtml(s.emoji || '💎')}</div>
                    <div class="font-comic font-extrabold text-xs sm:text-sm text-slate-950 mt-2 leading-tight">${escapeHtml(s.name || '')}</div>
                    ${colorLabel ? `<div class="text-[11px] font-comic text-slate-900/80">${escapeHtml(colorLabel)}</div>` : ''}
                </button>
            `;
        }).join('');

        const active = STONES.find((s) => s.id === selectedStoneId) || STONES[0];
        const activeBg = active.bg || 'from-purple-400 to-indigo-600';
        const activeBorder = active.border || 'border-yellow-300';
        const activeDesc = active.kidDesc || active.desc || active.description || '';
        const appearances = Array.isArray(active.movies)
            ? active.movies.join(', ')
            : (active.movies || active.appearances || '');

        detailEl.innerHTML = `
            <div class="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl sm:rounded-3xl bg-gradient-to-br ${activeBg} border-4 ${activeBorder} flex items-center justify-center text-4xl sm:text-5xl shrink-0 shadow-lg">
                ${escapeHtml(active.emoji || '💎')}
            </div>
            <div class="text-center sm:text-left flex-1 min-w-0">
                ${active.colorName ? `
                    <div class="inline-block text-xs font-comic font-bold px-2.5 py-0.5 rounded-full bg-slate-800 text-yellow-300 border border-slate-600 mb-1">
                        ${escapeHtml(active.colorName)}
                    </div>
                ` : ''}
                <h3 class="text-lg sm:text-2xl font-extrabold text-white">${escapeHtml(active.name || '')}</h3>
                ${active.power ? `<p class="text-sm sm:text-base font-bold text-yellow-300 mt-1">⚡ ${escapeHtml(active.power)}</p>` : ''}
                ${activeDesc ? `<p class="text-xs sm:text-sm text-slate-300 mt-1.5 leading-relaxed">${escapeHtml(activeDesc)}</p>` : ''}
                ${appearances ? `<p class="text-xs text-sky-300 font-comic mt-2">🎬 ปรากฏตัวเด่นใน: ${escapeHtml(appearances)}</p>` : ''}
            </div>
        `;
    }

    containerEl.addEventListener('click', (event) => {
        const stoneBtn = event.target.closest('[data-action="select-stone"]');
        if (!stoneBtn) return;
        selectedStoneId = stoneBtn.dataset.stoneId;
        renderStones();
    });

    renderStones();
}
