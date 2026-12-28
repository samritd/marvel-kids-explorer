import { MOVIE_CHAPTERS } from '../data/movies.js';

const STORAGE_KEY = 'marvel_kids_watched_v2';

function escapeHtml(str) {
    return String(str ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

function getChapterItems(chapter) {
    return chapter.movies || chapter.entries || chapter.items || [];
}

function loadWatchedSet() {
    try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (raw) {
            const arr = JSON.parse(raw);
            if (Array.isArray(arr)) return new Set(arr);
        }
    } catch (_) {
        // Ignore storage errors in private browsing mode
    }
    return new Set();
}

function saveWatchedSet(watchedSet) {
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(Array.from(watchedSet)));
    } catch (_) {
        // Ignore storage quota/private mode errors
    }
}

export function initMoviesTab(containerEl, callbacks = {}) {
    if (!containerEl) return;

    const { openLockedVideo, onProgressChange } = callbacks;

    const watchedSet = loadWatchedSet();
    const expandedSet = new Set();
    let currentFilter = 'all';
    let resetStep = 0;

    // Flatten all watch entries & compute exact dynamic counts (no hardcoded numbers)
    const entryById = new Map();
    const allEntries = [];
    MOVIE_CHAPTERS.forEach((chap) => {
        getChapterItems(chap).forEach((item) => {
            allEntries.push(item);
            entryById.set(item.id, item);
        });
    });

    const stats = {
        totalAll: allEntries.length,
        totalSeries: allEntries.filter((m) => m.type === 'series').length,
        totalAnim: allEntries.filter((m) => m.type === 'series' && m.seriesCat === 'anim').length,
        totalMovies: allEntries.filter((m) => (m.type || 'movie') === 'movie').length,
        totalMust: allEntries.filter((m) => Boolean(m.must)).length
    };

    const filterButtons = [
        { id: 'all', label: `🌟 ดูทั้งหมด (${stats.totalAll})` },
        { id: 'series', label: `📺 เฉพาะซีรีส์ทั้งหมด (${stats.totalSeries})` },
        { id: 'anim', label: `🎨 เฉพาะแอนิเมชัน (${stats.totalAnim})` },
        { id: 'movie', label: `🎬 เฉพาะหนังโรง (${stats.totalMovies})` },
        { id: 'must', label: `⚡ ฉบับย่อเรื่องสำคัญ (${stats.totalMust})` }
    ];

    containerEl.innerHTML = `
        <div class="space-y-4 sm:space-y-6">
            <!-- แถบความคืบหน้าการดูหนังและซีรีส์ -->
            <div class="bg-gradient-to-r from-indigo-900 to-purple-900 comic-card rounded-2xl sm:rounded-3xl p-3.5 sm:p-6">
                <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4">
                    <div class="min-w-0">
                        <h2 class="text-lg sm:text-2xl md:text-3xl font-bold text-yellow-300 flex items-center gap-2 leading-snug">
                            <span>🍿</span> แผนที่การดูหนัง & ซีรีส์มาเวลครบทุกภาค!
                        </h2>
                        <p class="text-xs sm:text-sm text-indigo-100 mt-1 leading-relaxed">
                            รวมครบทั้งหมด <b>${stats.totalAll} เรื่อง</b> (หนังโรง ${stats.totalMovies} เรื่อง + ซีรีส์ทั้งหมด ${stats.totalSeries} เรื่อง รวมถึงแอนิเมชัน ${stats.totalAnim} เรื่อง) พร้อมเรื่องย่อและคลิปตัวอย่างปลอดภัยในแอป!
                        </p>
                    </div>
                    <div class="bg-slate-950/70 rounded-2xl px-4 py-2.5 sm:py-3 border-2 border-yellow-400/50 text-center shrink-0">
                        <div class="text-xs text-slate-300">ดูไปแล้วในหมวดนี้</div>
                        <div class="font-comic text-xl sm:text-2xl font-extrabold text-yellow-400">
                            <span data-role="watched-count">0</span> / <span data-role="total-count">${stats.totalAll}</span> เรื่อง
                        </div>
                    </div>
                </div>

                <!-- Progress Bar -->
                <div class="mt-3.5 sm:mt-4 w-full bg-slate-950 rounded-full h-3.5 sm:h-4 border border-slate-700 overflow-hidden" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0" data-role="progress-track">
                    <div data-role="progress-bar" class="bg-gradient-to-r from-emerald-400 to-yellow-400 h-full transition-all duration-500" style="width: 0%;"></div>
                </div>

                <!-- ปุ่มกรอง 5 หมวด + กางทั้งหมด + ล้างติ๊กถูก -->
                <div class="mt-3.5 sm:mt-4 flex flex-wrap items-center justify-between gap-2">
                    <div class="flex flex-wrap gap-1.5 sm:gap-2" role="group" aria-label="กรองรายการหนังและซีรีส์">
                        ${filterButtons.map((btn) => `
                            <button
                                type="button"
                                data-action="filter-movies"
                                data-filter="${btn.id}"
                                class="mfilter-btn comic-btn min-h-[48px] min-w-[48px] text-xs sm:text-sm font-comic font-bold px-3 sm:px-3.5 py-2 rounded-xl sm:rounded-2xl ${btn.id === currentFilter ? 'bg-yellow-400 text-slate-950' : 'bg-slate-800 text-white hover:bg-slate-700'}"
                            >${escapeHtml(btn.label)}</button>
                        `).join('')}
                        <button
                            type="button"
                            data-action="toggle-all-details"
                            class="comic-btn min-h-[48px] min-w-[48px] text-xs sm:text-sm font-comic font-bold px-3 sm:px-3.5 py-2 rounded-xl sm:rounded-2xl bg-sky-500 hover:bg-sky-400 text-slate-950"
                        >📖 กางเรื่องย่อทุกเรื่อง</button>
                    </div>
                    <button
                        type="button"
                        data-action="open-reset-modal"
                        class="comic-btn min-h-[48px] min-w-[48px] text-xs sm:text-sm font-comic font-bold px-3.5 sm:px-4 py-2 rounded-xl sm:rounded-2xl bg-rose-950/90 hover:bg-rose-800 text-rose-200 border-rose-500/60"
                    >🗑️ ล้างติ๊กถูกทั้งหมด</button>
                </div>
            </div>

            <!-- รายการบทและเช็กลิสต์ -->
            <div data-role="chapters-container" class="space-y-5 sm:space-y-8"></div>

            <!-- หน้าต่างยืนยัน 2 ขั้นตอนสำหรับล้างความคืบหน้า (ป้องกันเด็กแตะโดนโดยไม่ตั้งใจ) -->
            <div
                data-role="inline-reset-modal"
                class="fixed inset-0 z-50 hidden bg-slate-950/90 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4"
                role="dialog"
                aria-modal="true"
                aria-labelledby="inline-reset-title"
            >
                <div class="bg-slate-900 comic-card rounded-3xl max-w-md w-full p-4 sm:p-6 border-4 border-rose-500 space-y-4 text-center">
                    <div class="text-5xl" data-role="reset-emoji">⚠️</div>
                    <h3 id="inline-reset-title" data-role="reset-title" class="text-xl sm:text-2xl font-extrabold text-yellow-300"></h3>
                    <p data-role="reset-desc" class="text-sm text-slate-200 leading-relaxed"></p>
                    <div class="flex flex-col sm:flex-row gap-3 pt-2">
                        <button
                            type="button"
                            data-action="cancel-reset"
                            class="comic-btn min-h-[48px] min-w-[48px] flex-1 bg-slate-700 hover:bg-slate-600 text-white font-comic font-bold px-4 py-3 rounded-2xl text-sm"
                        >ยกเลิก</button>
                        <button
                            type="button"
                            data-action="confirm-reset-next"
                            class="comic-btn min-h-[48px] min-w-[48px] flex-1 bg-rose-600 hover:bg-rose-500 text-white font-comic font-bold px-4 py-3 rounded-2xl text-sm"
                        >ดำเนินการต่อ</button>
                    </div>
                </div>
            </div>
        </div>
    `;

    const chaptersContainer = containerEl.querySelector('[data-role="chapters-container"]');
    const watchedCountEl = containerEl.querySelector('[data-role="watched-count"]');
    const totalCountEl = containerEl.querySelector('[data-role="total-count"]');
    const progressBarEl = containerEl.querySelector('[data-role="progress-bar"]');
    const progressTrackEl = containerEl.querySelector('[data-role="progress-track"]');
    const toggleAllBtn = containerEl.querySelector('[data-action="toggle-all-details"]');
    const resetModalEl = containerEl.querySelector('[data-role="inline-reset-modal"]');
    const resetEmojiEl = containerEl.querySelector('[data-role="reset-emoji"]');
    const resetTitleEl = containerEl.querySelector('[data-role="reset-title"]');
    const resetDescEl = containerEl.querySelector('[data-role="reset-desc"]');
    const resetNextBtn = containerEl.querySelector('[data-action="confirm-reset-next"]');

    function matchesFilter(item) {
        const itemType = item.type || 'movie';
        if (currentFilter === 'must') return Boolean(item.must);
        if (currentFilter === 'series') return itemType === 'series';
        if (currentFilter === 'anim') return itemType === 'series' && item.seriesCat === 'anim';
        if (currentFilter === 'movie') return itemType === 'movie';
        return true;
    }

    function formatDisplayTitle(m) {
        if (m.thTitle && m.title && !m.title.includes(m.thTitle)) {
            return `${m.title} (${m.thTitle})`;
        }
        return m.title || m.thTitle || '';
    }

    function renderChapters(toastMessage) {
        if (!chaptersContainer) return;

        let visibleTotal = 0;
        let visibleWatched = 0;

        const html = MOVIE_CHAPTERS.map((chap) => {
            const items = getChapterItems(chap).filter(matchesFilter);
            if (items.length === 0) return '';

            const cardsHtml = items.map((m) => {
                visibleTotal++;
                const isWatched = watchedSet.has(m.id);
                const isExpanded = expandedSet.has(m.id);
                const isSeries = m.type === 'series';
                if (isWatched) visibleWatched++;

                const summaryText = m.story || m.summary || '';
                const epGuideRaw = m.episodeGuide || (typeof m.episodes === 'string' && m.episodes.includes('\n') ? m.episodes : '');
                const epBadgeText = typeof m.episodes === 'string' && !m.episodes.includes('\n') ? m.episodes : '';
                const hasDetails = Boolean(summaryText || epGuideRaw || m.villain || m.highlight || m.connection);
                const hasTrailer = Boolean(m.ytId);
                const displayTitle = formatDisplayTitle(m);

                let seriesPlatformLabel = '📺 ซีรีส์ Disney+';
                if (m.seriesCat === 'anim') seriesPlatformLabel = '🎨 ซีรีส์แอนิเมชัน';
                else if (m.seriesCat === 'classic') seriesPlatformLabel = '📡 ซีรีส์ Marvel TV';

                const typeBadge = isSeries
                    ? `<span class="text-[11px] font-comic font-extrabold px-2.5 py-0.5 rounded-full ${m.seriesCat === 'anim' ? 'bg-amber-400 text-slate-950' : 'bg-cyan-400 text-slate-950'} border border-slate-950 shadow">${seriesPlatformLabel}${epBadgeText ? ' • ' + escapeHtml(epBadgeText) : ''}</span>`
                    : `<span class="text-[11px] font-comic font-bold px-2 py-0.5 rounded-full bg-indigo-950 text-indigo-200 border border-indigo-500/40">🎬 หนังโรง</span>`;

                const formattedEpisodes = epGuideRaw
                    ? epGuideRaw.split('\n').filter(Boolean).map((line) => `<div class="py-0.5">${escapeHtml(line)}</div>`).join('')
                    : '';

                const shortNote = m.note || (summaryText ? summaryText.slice(0, 120) + (summaryText.length > 120 ? '...' : '') : '');

                return `
                    <article class="min-w-0 rounded-2xl p-3 sm:p-4 border-2 transition flex flex-col gap-3 ${isWatched ? 'bg-emerald-950/70 border-emerald-400' : (isSeries ? 'bg-slate-900/95 border-cyan-500/50 hover:border-cyan-400' : 'bg-slate-900/90 border-slate-700 hover:border-slate-500')}">
                        <div class="flex items-start gap-2.5 sm:gap-3.5">
                            <!-- ปุ่มติ๊กถูกขนาด 48x48px สำหรับ iPad Gen 9 -->
                            <button
                                type="button"
                                role="checkbox"
                                aria-checked="${isWatched ? 'true' : 'false'}"
                                aria-label="ติ๊กถูกว่าดู ${escapeHtml(displayTitle)} แล้ว"
                                data-action="toggle-watched"
                                data-movie-id="${escapeHtml(m.id)}"
                                class="w-12 h-12 min-w-[48px] min-h-[48px] rounded-2xl border-2 flex items-center justify-center shrink-0 text-xl font-extrabold transition ${isWatched ? 'bg-emerald-400 text-slate-950 border-slate-950 shadow' : 'bg-slate-800 text-slate-500 border-slate-600 hover:border-yellow-400'}"
                            >${isWatched ? '✓' : ''}</button>

                            <div class="min-w-0 flex-1">
                                <div class="flex flex-wrap items-center gap-1.5 mb-1">
                                    ${typeBadge}
                                    ${m.year ? `<span class="text-xs font-comic px-2 py-0.5 rounded-full bg-slate-800 text-slate-300 border border-slate-700">${escapeHtml(m.year)}</span>` : ''}
                                    ${m.must ? '<span class="text-[11px] font-comic font-bold px-2 py-0.5 rounded-full bg-yellow-400 text-slate-950">⭐ สำคัญมาก!</span>' : ''}
                                </div>
                                <div class="flex items-start gap-1.5 sm:gap-2">
                                    <span class="text-lg sm:text-xl shrink-0">${escapeHtml(m.emoji || (isSeries ? '📺' : '🎬'))}</span>
                                    <h4 class="font-comic font-bold text-sm sm:text-lg leading-snug break-words ${isWatched ? 'text-emerald-300 line-through' : 'text-white'}">${escapeHtml(displayTitle)}</h4>
                                </div>
                                ${shortNote ? `<p class="text-xs sm:text-sm text-slate-300 mt-1.5 leading-relaxed">${escapeHtml(shortNote)}</p>` : ''}
                                ${m.ageGuide ? `
                                    <div class="mt-2 text-[11px] sm:text-xs font-comic px-2.5 py-1.5 rounded-xl border ${m.ageGuide.includes('⚠️') ? 'bg-amber-950/70 border-amber-500/50 text-amber-200' : 'bg-emerald-950/60 border-emerald-500/40 text-emerald-200'}">
                                        ${escapeHtml(m.ageGuide)}
                                    </div>
                                ` : ''}

                                ${hasTrailer ? `
                                    <button
                                        type="button"
                                        data-action="play-trailer"
                                        data-movie-id="${escapeHtml(m.id)}"
                                        aria-label="ดูตัวอย่าง ${escapeHtml(displayTitle)}"
                                        class="mt-3 block w-full text-left group relative aspect-video rounded-2xl overflow-hidden bg-slate-950 border-2 border-slate-700 hover:border-red-500 transition shadow-lg focus:outline-none focus:ring-2 focus:ring-yellow-400"
                                    >
                                        <img src="https://i.ytimg.com/vi/${encodeURIComponent(m.ytId)}/hqdefault.jpg" referrerpolicy="no-referrer" alt="ตัวอย่าง ${escapeHtml(displayTitle)}" loading="lazy" class="w-full h-full object-cover opacity-85 group-hover:opacity-100 group-hover:scale-105 transition duration-300">
                                        <span class="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/25 to-transparent"></span>
                                        <span class="absolute top-2.5 left-2.5 ${isSeries ? 'bg-cyan-500 text-slate-950' : 'bg-red-600/95 text-white'} text-[10px] sm:text-xs font-comic font-bold px-2.5 py-0.5 rounded-full border border-white/20 shadow">
                                            ${isSeries ? '📺 ตัวอย่างซีรีส์ (Kid-Safe)' : '🎬 ตัวอย่างหนัง (Kid-Safe)'}
                                        </span>
                                        <span class="absolute inset-0 flex items-center justify-center">
                                            <span class="w-14 h-14 rounded-full bg-red-600/95 group-hover:bg-yellow-400 text-white group-hover:text-slate-950 border-2 border-white flex items-center justify-center text-2xl shadow-xl transition transform group-hover:scale-110">▶</span>
                                        </span>
                                        <span class="absolute bottom-2 left-3 right-3 flex items-center justify-between text-[11px] font-comic text-slate-200">
                                            <span class="truncate">🔒 เล่นปลอดภัยในแอป</span>
                                            <span class="text-yellow-300 font-bold shrink-0">แตะเพื่อเล่น ▶</span>
                                        </span>
                                    </button>
                                ` : ''}

                                <!-- แถวปุ่มกด >= 48px -->
                                <div class="mt-3 flex flex-wrap items-center gap-2">
                                    ${hasTrailer ? `
                                        <button
                                            type="button"
                                            data-action="play-trailer"
                                            data-movie-id="${escapeHtml(m.id)}"
                                            class="comic-btn min-h-[48px] min-w-[48px] inline-flex items-center justify-center gap-1.5 text-xs sm:text-sm font-comic font-bold px-4 py-2 rounded-2xl bg-red-600 hover:bg-red-500 text-white"
                                        >▶ ดูตัวอย่างหนัง</button>
                                    ` : ''}
                                    ${hasDetails ? `
                                        <button
                                            type="button"
                                            data-action="toggle-detail"
                                            data-movie-id="${escapeHtml(m.id)}"
                                            aria-expanded="${isExpanded ? 'true' : 'false'}"
                                            class="comic-btn min-h-[48px] min-w-[48px] inline-flex items-center justify-center gap-1.5 text-xs sm:text-sm font-comic font-bold px-4 py-2 rounded-2xl transition ${isExpanded ? 'bg-yellow-400 text-slate-950' : 'bg-slate-800 text-sky-300 hover:bg-slate-700'}"
                                        >${isExpanded ? '🔽 ซ่อนรายละเอียด' : (formattedEpisodes ? '📖 เรื่องย่อ + รายตอน' : '📖 เรื่องย่อ + วายร้าย')}</button>
                                    ` : ''}
                                </div>
                            </div>
                        </div>

                        ${hasDetails && isExpanded ? `
                            <div class="bg-slate-950/90 rounded-2xl p-3.5 border border-slate-700/80 space-y-2.5 text-xs sm:text-sm leading-relaxed">
                                ${summaryText ? `
                                    <div>
                                        <div class="font-comic font-bold text-yellow-300 text-xs mb-0.5">📖 เรื่องย่อแบบละเอียด</div>
                                        <p class="text-slate-200">${escapeHtml(summaryText)}</p>
                                    </div>
                                ` : ''}
                                ${formattedEpisodes ? `
                                    <div class="bg-cyan-950/50 rounded-xl p-2.5 border border-cyan-500/35">
                                        <div class="font-comic font-bold text-cyan-300 text-xs mb-1">📋 เจาะลึกไฮไลต์รายตอน / รายซีซัน</div>
                                        <div class="text-cyan-50 space-y-1 text-xs sm:text-[13px]">${formattedEpisodes}</div>
                                    </div>
                                ` : ''}
                                ${m.villain ? `
                                    <div class="bg-rose-950/50 rounded-xl p-2.5 border border-rose-500/30">
                                        <div class="font-comic font-bold text-rose-300 text-xs mb-0.5">😈 วายร้าย / อุปสรรคประจำภาค</div>
                                        <p class="text-rose-100">${escapeHtml(m.villain)}</p>
                                    </div>
                                ` : ''}
                                ${m.highlight ? `
                                    <div class="bg-amber-950/40 rounded-xl p-2.5 border border-amber-500/30">
                                        <div class="font-comic font-bold text-amber-300 text-xs mb-0.5">🌟 ฉากเด็ดห้ามพลาด!</div>
                                        <p class="text-amber-100">${escapeHtml(m.highlight)}</p>
                                    </div>
                                ` : ''}
                                ${m.connection ? `
                                    <div class="bg-indigo-950/60 rounded-xl p-2.5 border border-indigo-400/30">
                                        <div class="font-comic font-bold text-sky-300 text-xs mb-0.5">🔗 เชื่อมโยงกับจักรวาลยังไง?</div>
                                        <p class="text-indigo-100">${escapeHtml(m.connection)}</p>
                                    </div>
                                ` : ''}
                            </div>
                        ` : ''}
                    </article>
                `;
            }).join('');

            const chapColor = chap.color || 'from-indigo-600 to-purple-700';
            const chapTitle = chap.chapter || chap.title || '';
            const chapDesc = chap.desc || chap.description || '';

            return `
                <section class="bg-slate-800/90 comic-card rounded-2xl sm:rounded-3xl overflow-hidden">
                    <div class="bg-gradient-to-r ${chapColor} p-3.5 sm:p-5 border-b-2 border-slate-950">
                        ${chap.badge ? `
                            <div class="flex flex-wrap items-center gap-2 mb-1">
                                <span class="bg-slate-950/70 text-yellow-300 text-xs font-comic font-bold px-3 py-0.5 rounded-full">${escapeHtml(chap.badge)}</span>
                            </div>
                        ` : ''}
                        <h3 class="text-lg sm:text-2xl font-extrabold text-white leading-snug">${escapeHtml(chapTitle)}</h3>
                        ${chapDesc ? `<p class="text-xs sm:text-sm text-white/90 mt-1">${escapeHtml(chapDesc)}</p>` : ''}
                    </div>
                    <div class="p-3 sm:p-5 grid grid-cols-1 md:grid-cols-2 gap-3 sm:gap-4 items-start">
                        ${cardsHtml}
                    </div>
                </section>
            `;
        }).join('');

        chaptersContainer.innerHTML = html || `
            <div class="bg-slate-800 comic-card rounded-3xl p-8 text-center">
                <div class="text-4xl mb-2">🎬</div>
                <p class="font-comic font-bold text-yellow-300">ไม่มีรายการในหมวดนี้</p>
            </div>
        `;

        if (watchedCountEl) watchedCountEl.textContent = String(visibleWatched);
        if (totalCountEl) totalCountEl.textContent = String(visibleTotal);

        const pct = visibleTotal > 0 ? Math.round((visibleWatched / visibleTotal) * 100) : 0;
        if (progressBarEl) progressBarEl.style.width = `${pct}%`;
        if (progressTrackEl) progressTrackEl.setAttribute('aria-valuenow', String(pct));

        if (toggleAllBtn) {
            const allOpen = allEntries.length > 0 && allEntries.every((m) => expandedSet.has(m.id));
            toggleAllBtn.textContent = allOpen ? '🔼 ย่อรายละเอียดทุกเรื่อง' : '📖 กางเรื่องย่อทุกเรื่อง';
        }

        if (typeof onProgressChange === 'function') {
            const watchedAll = allEntries.filter((m) => watchedSet.has(m.id)).length;
            const payload = {
                watched: visibleWatched,
                total: visibleTotal,
                watchedAll,
                totalAll: stats.totalAll
            };
            if (toastMessage) payload.message = toastMessage;
            onProgressChange(payload);
        }
    }

    function openResetModalStep(step) {
        resetStep = step;
        if (!resetModalEl) return;
        if (step === 1) {
            resetEmojiEl.textContent = '🤔';
            resetTitleEl.textContent = 'ขั้นที่ 1/2: จะล้างติ๊กถูกทั้งหมดจริงเหรอ?';
            resetDescEl.textContent = `ตอนนี้บันทึกไว้แล้ว ${watchedSet.size} เรื่อง หากล้างข้อมูลจะเริ่มนับใหม่จาก 0 นะ!`;
            resetNextBtn.textContent = 'ใช่, ไปขั้นยืนยัน →';
            resetModalEl.classList.remove('hidden');
        } else if (step === 2) {
            resetEmojiEl.textContent = '🚨';
            resetTitleEl.textContent = 'ขั้นที่ 2/2: ยืนยันอีกครั้ง!';
            resetDescEl.textContent = 'กดปุ่มสีแดงด้านล่างเพื่อล้างติ๊กถูกทั้งหมดออกทันที (ไม่สามารถกู้คืนได้นะ)';
            resetNextBtn.textContent = '🗑️ ยืนยันล้างทั้งหมด';
            resetModalEl.classList.remove('hidden');
        } else {
            resetStep = 0;
            resetModalEl.classList.add('hidden');
        }
    }

    containerEl.addEventListener('click', (event) => {
        const filterBtn = event.target.closest('[data-action="filter-movies"]');
        if (filterBtn) {
            currentFilter = filterBtn.dataset.filter || 'all';
            containerEl.querySelectorAll('.mfilter-btn').forEach((btn) => {
                const active = btn.dataset.filter === currentFilter;
                btn.classList.toggle('bg-yellow-400', active);
                btn.classList.toggle('text-slate-950', active);
                btn.classList.toggle('bg-slate-800', !active);
                btn.classList.toggle('text-white', !active);
                btn.classList.toggle('hover:bg-slate-700', !active);
            });
            renderChapters();
            return;
        }

        const toggleAll = event.target.closest('[data-action="toggle-all-details"]');
        if (toggleAll) {
            const allOpen = allEntries.length > 0 && allEntries.every((m) => expandedSet.has(m.id));
            if (allOpen) {
                expandedSet.clear();
            } else {
                allEntries.forEach((m) => expandedSet.add(m.id));
            }
            renderChapters();
            return;
        }

        const watchBtn = event.target.closest('[data-action="toggle-watched"]');
        if (watchBtn) {
            const id = watchBtn.dataset.movieId;
            if (!id) return;
            let toastMessage = '';
            if (watchedSet.has(id)) {
                watchedSet.delete(id);
                toastMessage = 'เอาติ๊กถูกออกแล้ว';
            } else {
                watchedSet.add(id);
                toastMessage = 'เย้! บันทึกว่าดูจบแล้ว 1 เรื่อง! 🎉';
            }
            saveWatchedSet(watchedSet);
            renderChapters(toastMessage);
            return;
        }

        const detailBtn = event.target.closest('[data-action="toggle-detail"]');
        if (detailBtn) {
            const id = detailBtn.dataset.movieId;
            if (!id) return;
            if (expandedSet.has(id)) {
                expandedSet.delete(id);
            } else {
                expandedSet.add(id);
            }
            renderChapters();
            return;
        }

        const trailerBtn = event.target.closest('[data-action="play-trailer"]');
        if (trailerBtn) {
            const id = trailerBtn.dataset.movieId;
            const entry = entryById.get(id);
            if (entry && entry.ytId && typeof openLockedVideo === 'function') {
                const isSeries = entry.type === 'series';
                openLockedVideo({
                    title: `${formatDisplayTitle(entry)}${entry.year ? ` (${entry.year})` : ''}`,
                    subtitle: entry.ytChannel || (isSeries ? 'ตัวอย่างซีรีส์มาเวล' : 'ตัวอย่างหนังมาเวล'),
                    ytId: entry.ytId,
                    badge: isSeries ? '📺 ตัวอย่างซีรีส์' : '🎬 ตัวอย่างหนัง',
                    emoji: entry.emoji || (isSeries ? '📺' : '🎬')
                });
            }
            return;
        }

        const openReset = event.target.closest('[data-action="open-reset-modal"]');
        if (openReset) {
            openResetModalStep(1);
            return;
        }

        const cancelReset = event.target.closest('[data-action="cancel-reset"]');
        if (cancelReset || event.target === resetModalEl) {
            openResetModalStep(0);
            return;
        }

        const confirmNext = event.target.closest('[data-action="confirm-reset-next"]');
        if (confirmNext) {
            if (resetStep === 1) {
                openResetModalStep(2);
            } else if (resetStep === 2) {
                watchedSet.clear();
                saveWatchedSet(watchedSet);
                openResetModalStep(0);
                renderChapters('ล้างติ๊กถูกทั้งหมดเรียบร้อยแล้ว');
            }
        }
    });

    renderChapters();
}
