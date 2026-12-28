import { ENCYCLOPEDIA, ENCY_TEAMS, DOOM_IRONMAN_FAQ } from '../data/encyclopedia.js';
import { PORTRAIT_DATA, FIGHT_CLIPS } from '../data/media.js';

const SERIES_STAR_IDS = new Set([
    'e-loki', 'e-msmarvel', 'e-monica', 'e-samwilson',
    'e-bucky', 'e-falcon', 'e-yelena', 'e-usagent', 'e-guardians',
    'e-wanda', 'e-vision', 'e-hawkeye', 'e-moonknight', 'e-shehulk',
    'e-agatha', 'e-ironheart', 'e-captaincarter', 'e-nickfury',
    'e-wonderman', 'e-daredevil', 'e-coulson', 'e-manthing', 'e-lockjaw'
]);

function escapeHtml(str) {
    return String(str ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

function fallbackPortraitHtml(id, name, emoji, color) {
    const p = PORTRAIT_DATA && PORTRAIT_DATA[id];
    const actor = p ? p.actor : '';
    return `
        <div class="portrait-box cursor-pointer bg-slate-900/90 rounded-2xl p-2.5 border border-slate-700 hover:border-yellow-400/70">
            <div class="grid grid-cols-2 gap-2.5">
                <div class="bg-slate-950 rounded-xl p-2 border border-amber-400/40 text-center">
                    <div class="text-[11px] font-comic font-bold text-amber-300 mb-1">🎨 ฉบับคอมมิค</div>
                    <div class="aspect-square w-full rounded-lg flex flex-col items-center justify-center" style="background: radial-gradient(circle, ${color || '#334155'}88 0%, #0f172a 90%)">
                        <span class="text-4xl">${escapeHtml(emoji || '🦸')}</span>
                        <span class="mt-1 text-[9px] font-comic font-bold px-1.5 py-0.5 rounded bg-amber-400 text-slate-950">COMIC</span>
                    </div>
                </div>
                <div class="bg-slate-950 rounded-xl p-2 border border-sky-400/40 text-center">
                    <div class="text-[11px] font-comic font-bold text-sky-300 mb-1">🎬 นักแสดงปัจจุบัน</div>
                    <div class="aspect-square w-full rounded-lg flex flex-col items-center justify-center" style="background: radial-gradient(circle, ${color || '#334155'}66 0%, #0f172a 90%)">
                        <span class="text-4xl">🎬</span>
                        <span class="mt-1 text-[9px] font-comic font-bold px-1.5 py-0.5 rounded bg-sky-400 text-slate-950">ACTOR</span>
                    </div>
                </div>
            </div>
            ${actor ? `<div class="mt-2 flex items-center justify-between text-[11px] text-slate-300 px-1"><span class="font-comic truncate">🌟 รับบทโดย: <b class="text-sky-300">${escapeHtml(actor)}</b></span><span class="shrink-0 text-yellow-300 font-comic font-bold">🔍 แตะขยาย</span></div>` : ''}
        </div>
    `;
}

export function initEncyclopediaTab(containerEl, callbacks = {}) {
    if (!containerEl) return;

    const {
        openLockedVideo,
        openPortraitModal,
        hydrateAllPortraits,
        buildPortraitPairHtml
    } = callbacks;

    let currentTeam = 'all';
    let currentSearch = '';
    let cardObserver = null;

    const charById = new Map();
    ENCYCLOPEDIA.forEach((c) => charById.set(c.id, c));

    const faqEmoji = (DOOM_IRONMAN_FAQ && (DOOM_IRONMAN_FAQ.emoji || DOOM_IRONMAN_FAQ.icon)) || '🎭';
    const faqTitle = (DOOM_IRONMAN_FAQ && (DOOM_IRONMAN_FAQ.title || DOOM_IRONMAN_FAQ.question)) || 'คำถามยอดฮิต: ทำไมด็อกเตอร์ดูมหน้าเหมือนไอรอนแมนเลย?';
    const faqAnswer = typeof DOOM_IRONMAN_FAQ === 'string'
        ? DOOM_IRONMAN_FAQ
        : ((DOOM_IRONMAN_FAQ && (DOOM_IRONMAN_FAQ.answer || DOOM_IRONMAN_FAQ.body || DOOM_IRONMAN_FAQ.text)) || '');

    const teamsList = Array.isArray(ENCY_TEAMS) && ENCY_TEAMS.length > 0
        ? ENCY_TEAMS
        : [{ id: 'all', label: '🌟 ดูทุกคน' }];

    containerEl.innerHTML = `
        <div class="space-y-4 sm:space-y-6">
            <!-- แบนเนอร์หัวข้อ + ช่องค้นหา + ปุ่มกรองตามทีม -->
            <div class="bg-gradient-to-r from-emerald-900 via-slate-800 to-indigo-900 comic-card rounded-2xl sm:rounded-3xl p-3.5 sm:p-6 space-y-3 sm:space-y-4">
                <div class="flex flex-col md:flex-row md:items-center justify-between gap-3 sm:gap-4">
                    <div class="min-w-0">
                        <span class="inline-block bg-yellow-400 text-slate-950 text-[11px] sm:text-xs font-comic font-bold px-3 py-1 rounded-full mb-1.5 sm:mb-2">
                            ✨ อัปเดตครบ ${ENCYCLOPEDIA.length} ตัวละคร! ทีม Doomsday + X-Men + ซีรีส์ทั้งหมด
                        </span>
                        <h2 class="text-xl sm:text-2xl md:text-3xl font-bold text-white flex items-center gap-2 leading-snug">
                            <span>📖</span> สารานุกรมซูเปอร์ฮีโร่และวายร้าย
                        </h2>
                        <p class="text-xs sm:text-sm text-slate-200 mt-1">
                            เจาะลึกพลังวิเศษ ประวัติ ความสัมพันธ์ และหนัง/ซีรีส์ที่ควรย้อนดู เล่าแบบเข้าใจง่ายสำหรับน้องๆ วัย 8 ขวบ
                        </p>
                    </div>
                    <!-- ช่องค้นหาตัวละคร -->
                    <div class="w-full md:w-80 shrink-0 flex items-center gap-2">
                        <input
                            type="search"
                            data-role="ency-search"
                            placeholder="🔍 พิมพ์ชื่อฮีโร่ เช่น แวนด้า, โลกิ, สตีฟ..."
                            aria-label="ค้นหาตัวละครในสารานุกรม"
                            class="w-full min-w-0 min-h-[48px] px-3.5 sm:px-4 py-2.5 rounded-2xl bg-slate-950/90 border-2 border-slate-600 focus:border-yellow-400 focus:outline-none text-sm text-white placeholder-slate-400"
                        >
                        <button
                            type="button"
                            data-action="clear-search"
                            aria-label="ล้างคำค้นหา"
                            class="hidden comic-btn min-h-[48px] min-w-[48px] px-3 rounded-2xl bg-slate-700 hover:bg-slate-600 text-white font-comic font-bold text-sm shrink-0"
                        >✕</button>
                    </div>
                </div>

                <!-- ปุ่มกรองตามกลุ่มทีม -->
                <div class="flex flex-wrap gap-1.5 sm:gap-2 pt-1" role="group" aria-label="กรองตัวละครตามทีม">
                    ${teamsList.map((team) => {
                        const isAll = team.id === 'all';
                        const labelText = isAll && !String(team.label || '').includes(String(ENCYCLOPEDIA.length))
                            ? `${team.emoji ? team.emoji + ' ' : ''}${team.label} (${ENCYCLOPEDIA.length})`
                            : `${team.emoji && !String(team.label || '').includes(team.emoji) ? team.emoji + ' ' : ''}${team.label}`;

                        return `
                            <button
                                type="button"
                                data-action="filter-team"
                                data-team="${escapeHtml(team.id)}"
                                class="ency-filter-btn comic-btn min-h-[48px] min-w-[48px] text-xs sm:text-sm font-comic font-bold px-3 sm:px-3.5 py-2 rounded-xl sm:rounded-2xl ${team.id === currentTeam ? 'bg-yellow-400 text-slate-950' : 'bg-slate-800 text-white hover:bg-slate-700'}"
                            >${escapeHtml(labelText)}</button>
                        `;
                    }).join('')}
                </div>
            </div>

            <!-- กล่องไขข้อสงสัยพิเศษ Doctor Doom vs Iron Man -->
            ${faqAnswer ? `
                <div class="bg-emerald-950/80 border-2 border-emerald-400/60 rounded-2xl sm:rounded-3xl p-3.5 sm:p-5 flex items-start gap-3 sm:gap-4">
                    <div class="text-2xl sm:text-4xl shrink-0">${escapeHtml(faqEmoji)}</div>
                    <div class="min-w-0">
                        <h3 class="font-comic font-bold text-sm sm:text-lg text-emerald-300 leading-snug">${escapeHtml(faqTitle)}</h3>
                        <p class="text-xs sm:text-sm text-emerald-100 mt-1 leading-relaxed">${escapeHtml(faqAnswer)}</p>
                    </div>
                </div>
            ` : ''}

            <!-- กริดการ์ดรายละเอียดตัวละคร (2 คอลัมน์บน iPad Gen 9) -->
            <div data-role="ency-grid" class="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5"></div>
        </div>
    `;

    const searchInput = containerEl.querySelector('[data-role="ency-search"]');
    const clearSearchBtn = containerEl.querySelector('[data-action="clear-search"]');
    const gridEl = containerEl.querySelector('[data-role="ency-grid"]');

    function buildFightCardHtml(char) {
        const clip = FIGHT_CLIPS && FIGHT_CLIPS[char.id];
        if (!clip || !clip.ytId) return '';

        const clipTitle = clip.title || `ซีนต่อสู้ของ ${char.name}`;
        const clipDesc = clip.description || clip.channel || 'คลิปซีนต่อสู้ปลอดภัยในแอป';

        return `
            <div class="bg-gradient-to-r from-rose-950/85 via-slate-900 to-slate-900 rounded-2xl p-3 border-2 border-rose-500/40 space-y-2.5">
                <div class="flex items-center gap-3">
                    <button
                        type="button"
                        data-action="play-fight"
                        data-char-id="${escapeHtml(char.id)}"
                        aria-label="ดูซีนต่อสู้ ${escapeHtml(char.name)}"
                        class="group relative w-24 sm:w-32 min-h-[56px] sm:min-h-[64px] aspect-video rounded-xl overflow-hidden bg-slate-950 border border-rose-400/50 shrink-0 shadow focus:outline-none focus:ring-2 focus:ring-yellow-400"
                    >
                        <img src="https://i.ytimg.com/vi/${encodeURIComponent(clip.ytId)}/mqdefault.jpg" referrerpolicy="no-referrer" loading="lazy" alt="${escapeHtml(clipTitle)}" class="w-full h-full object-cover opacity-90 group-hover:scale-105 transition">
                        <span class="absolute inset-0 bg-black/25 flex items-center justify-center">
                            <span class="w-10 h-10 rounded-full bg-red-600 group-hover:bg-yellow-400 text-white group-hover:text-slate-950 border border-white flex items-center justify-center text-sm font-bold shadow">▶</span>
                        </span>
                    </button>
                    <div class="min-w-0 flex-1">
                        <span class="inline-block bg-red-600 text-white text-[10px] font-comic font-bold px-2 py-0.5 rounded-full mb-1">
                            ⚔️ ซีนต่อสู้ปลอดภัย (Kid-Safe)
                        </span>
                        <div class="font-comic font-bold text-xs sm:text-sm text-white leading-snug line-clamp-2">${escapeHtml(clipTitle)}</div>
                        <div class="text-[11px] text-rose-200/80 font-comic truncate mt-0.5">${escapeHtml(clipDesc)}</div>
                    </div>
                </div>
                <button
                    type="button"
                    data-action="play-fight"
                    data-char-id="${escapeHtml(char.id)}"
                    class="comic-btn min-h-[48px] min-w-[48px] w-full text-xs sm:text-sm font-comic font-bold px-4 py-2.5 rounded-xl bg-red-600 hover:bg-red-500 text-white flex items-center justify-center gap-2"
                >
                    <span>▶</span> ดูซีนต่อสู้
                </button>
            </div>
        `;
    }

    function renderGrid() {
        if (!gridEl) return;

        const q = currentSearch.trim().toLowerCase();
        const filtered = ENCYCLOPEDIA.filter((item) => {
            const matchTeam =
                currentTeam === 'all' ||
                item.team === currentTeam ||
                (Array.isArray(item.teams) && item.teams.includes(currentTeam)) ||
                (currentTeam === 'series' && SERIES_STAR_IDS.has(item.id));
            if (!matchTeam) return false;
            if (!q) return true;

            const portrait = PORTRAIT_DATA && PORTRAIT_DATA[item.id];
            const actorText = portrait && portrait.actor ? portrait.actor.toLowerCase() : '';
            const haystack = [
                item.name,
                item.enName,
                item.realName,
                item.teamLabel,
                item.powers || item.power,
                actorText
            ].filter(Boolean).join(' ').toLowerCase();

            return haystack.includes(q);
        });

        if (filtered.length === 0) {
            gridEl.innerHTML = `
                <div class="col-span-full bg-slate-800 comic-card rounded-3xl p-8 text-center space-y-3">
                    <div class="text-4xl">🔎</div>
                    <h3 class="font-comic font-bold text-lg text-yellow-300">ไม่พบตัวละครที่ค้นหา</h3>
                    <p class="text-sm text-slate-300">ลองพิมพ์คำค้นหาอื่น หรือกดปุ่มด้านล่างเพื่อดูตัวละครทั้งหมดนะ!</p>
                    <button
                        type="button"
                        data-action="reset-filters"
                        class="comic-btn min-h-[48px] min-w-[48px] px-5 py-2.5 rounded-2xl bg-yellow-400 text-slate-950 font-comic font-bold text-sm"
                    >🌟 ดูตัวละครทั้งหมด</button>
                </div>
            `;
            return;
        }

        gridEl.innerHTML = filtered.map((c) => {
            const portraitHtml = typeof buildPortraitPairHtml === 'function'
                ? buildPortraitPairHtml(c.id, c.name, c.emoji, c.color)
                : `<div data-action="open-portrait" data-char-id="${escapeHtml(c.id)}" data-char-name="${escapeHtml(c.name)}" data-char-emoji="${escapeHtml(c.emoji || '🦸')}" role="button" tabindex="0" class="cursor-pointer focus:outline-none focus:ring-2 focus:ring-yellow-400 rounded-2xl">${fallbackPortraitHtml(c.id, c.name, c.emoji, c.color)}</div>`;

            const powers = c.powers || c.power || '';
            const story = c.story || c.bio || '';
            const relations = c.relations || c.relationships || '';
            const watchNext = c.watchNext || c.watchRec || '';

            return `
                <article class="ency-card min-w-0 bg-slate-800/95 comic-card rounded-2xl sm:rounded-3xl p-3.5 sm:p-5 flex flex-col gap-3 sm:gap-3.5">
                    <!-- ส่วนหัวการ์ดตัวละคร -->
                    <div class="flex items-start justify-between gap-2.5 sm:gap-3 border-b border-slate-700 pb-3">
                        <div class="flex items-center gap-2.5 sm:gap-3 min-w-0">
                            <div class="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl flex items-center justify-center text-2xl sm:text-3xl shrink-0 border-4 shadow" style="background:${c.color || '#1d4ed8'}; border-color:${c.ring || '#facc15'}">
                                ${escapeHtml(c.emoji || '🦸')}
                            </div>
                            <div class="min-w-0">
                                ${c.teamLabel ? `
                                    <span class="inline-block text-[10px] sm:text-[11px] font-comic font-bold px-2 sm:px-2.5 py-0.5 rounded-full bg-slate-900 text-yellow-300 border border-slate-600 mb-1">
                                        ${escapeHtml(c.teamLabel)}
                                    </span>
                                ` : ''}
                                <h3 class="text-lg sm:text-xl font-extrabold text-white leading-tight break-words">${escapeHtml(c.name)}</h3>
                                <p class="text-[11px] sm:text-xs text-slate-400 font-comic truncate">
                                    ${escapeHtml(c.enName || '')}${c.realName ? ` • ชื่อจริง: ${escapeHtml(c.realName)}` : ''}
                                </p>
                            </div>
                        </div>
                        ${c.inDoomsday ? '<span class="shrink-0 bg-emerald-400 text-slate-950 font-comic font-extrabold text-[10px] sm:text-[11px] px-2 sm:px-2.5 py-1 rounded-xl border border-slate-950 shadow">🎬 Doomsday!</span>' : ''}
                    </div>

                    <!-- ภาพใบหน้าฉบับคอมมิค + นักแสดงปัจจุบัน -->
                    ${portraitHtml}

                    <!-- ซีนต่อสู้ปลอดภัยในแอป -->
                    ${buildFightCardHtml(c)}

                    <!-- รายละเอียด 4 ด้าน -->
                    <div class="space-y-2.5 text-xs sm:text-sm leading-relaxed">
                        ${powers ? `
                            <div class="bg-slate-900/80 rounded-2xl p-3 border border-slate-700">
                                <div class="font-comic font-bold text-yellow-400 text-xs mb-0.5">⚡ พลังวิเศษและอาวุธ</div>
                                <p class="text-slate-100">${escapeHtml(powers)}</p>
                            </div>
                        ` : ''}
                        ${story ? `
                            <div class="bg-slate-900/80 rounded-2xl p-3 border border-slate-700">
                                <div class="font-comic font-bold text-sky-300 text-xs mb-0.5">📖 เรื่องราวของเขา</div>
                                <p class="text-slate-200">${escapeHtml(story)}</p>
                            </div>
                        ` : ''}
                        ${relations ? `
                            <div class="bg-slate-900/80 rounded-2xl p-3 border border-slate-700">
                                <div class="font-comic font-bold text-pink-300 text-xs mb-0.5">🤝 ความสัมพันธ์กับคนอื่น</div>
                                <p class="text-slate-200">${escapeHtml(relations)}</p>
                            </div>
                        ` : ''}
                        ${watchNext ? `
                            <div class="bg-indigo-950/70 rounded-2xl p-3 border border-indigo-500/40">
                                <div class="font-comic font-bold text-emerald-300 text-xs mb-0.5">🍿 หนัง/ซีรีส์แนะนำให้ย้อนดูต่อ</div>
                                <p class="text-indigo-100 font-semibold">${escapeHtml(watchNext)}</p>
                            </div>
                        ` : ''}
                    </div>
                </article>
            `;
        }).join('');

        // Lazy-load portrait images with IntersectionObserver for smooth iPad performance
        if (cardObserver) cardObserver.disconnect();
        if (typeof hydrateAllPortraits === 'function') {
            if ('IntersectionObserver' in window) {
                cardObserver = new IntersectionObserver((entries) => {
                    entries.forEach((entry) => {
                        if (entry.isIntersecting) {
                            hydrateAllPortraits(entry.target);
                            cardObserver.unobserve(entry.target);
                        }
                    });
                }, { rootMargin: '250px 0px' });

                gridEl.querySelectorAll('.ency-card').forEach((card) => cardObserver.observe(card));
            } else {
                hydrateAllPortraits(gridEl);
            }
        }
    }

    function updateFilterButtons() {
        containerEl.querySelectorAll('.ency-filter-btn').forEach((btn) => {
            const active = btn.dataset.team === currentTeam;
            btn.classList.toggle('bg-yellow-400', active);
            btn.classList.toggle('text-slate-950', active);
            btn.classList.toggle('bg-slate-800', !active);
            btn.classList.toggle('text-white', !active);
            btn.classList.toggle('hover:bg-slate-700', !active);
        });
    }

    function triggerPortraitModal(triggerEl) {
        if (typeof openPortraitModal !== 'function') return;
        const id = triggerEl.dataset.charId;
        const name = triggerEl.dataset.charName || '';
        const emoji = triggerEl.dataset.charEmoji || '🦸';
        const portraitMeta = PORTRAIT_DATA && PORTRAIT_DATA[id];
        const comicImg = triggerEl.querySelector('img[data-kind="comic"], img[data-portrait-kind="comic"]');
        const actorImg = triggerEl.querySelector('img[data-kind="actor"], img[data-portrait-kind="actor"]');

        openPortraitModal({
            id,
            name,
            role: portraitMeta ? portraitMeta.actor : '',
            comicUrl: comicImg && !comicImg.classList.contains('hidden') ? comicImg.src : '',
            actorUrl: actorImg && !actorImg.classList.contains('hidden') ? actorImg.src : '',
            emoji
        });
    }

    if (searchInput) {
        searchInput.addEventListener('input', () => {
            currentSearch = searchInput.value;
            if (clearSearchBtn) {
                clearSearchBtn.classList.toggle('hidden', currentSearch.length === 0);
            }
            renderGrid();
        });
    }

    containerEl.addEventListener('click', (event) => {
        const teamBtn = event.target.closest('[data-action="filter-team"]');
        if (teamBtn) {
            currentTeam = teamBtn.dataset.team || 'all';
            updateFilterButtons();
            renderGrid();
            return;
        }

        const clearBtn = event.target.closest('[data-action="clear-search"]');
        if (clearBtn) {
            currentSearch = '';
            if (searchInput) searchInput.value = '';
            clearBtn.classList.add('hidden');
            renderGrid();
            return;
        }

        const resetBtn = event.target.closest('[data-action="reset-filters"]');
        if (resetBtn) {
            currentTeam = 'all';
            currentSearch = '';
            if (searchInput) searchInput.value = '';
            if (clearSearchBtn) clearSearchBtn.classList.add('hidden');
            updateFilterButtons();
            renderGrid();
            return;
        }

        const fightBtn = event.target.closest('[data-action="play-fight"]');
        if (fightBtn) {
            const charId = fightBtn.dataset.charId;
            const char = charById.get(charId);
            const clip = FIGHT_CLIPS && FIGHT_CLIPS[charId];
            if (clip && clip.ytId && typeof openLockedVideo === 'function') {
                openLockedVideo({
                    title: clip.title || `ซีนต่อสู้ของ ${char ? char.name : ''}`,
                    subtitle: clip.description || clip.channel || 'ซีนต่อสู้สุดมันส์',
                    ytId: clip.ytId,
                    badge: '⚔️ ซีนต่อสู้สุดมันส์',
                    emoji: char ? char.emoji : '⚔️'
                });
            }
            return;
        }

        const portraitTrigger = event.target.closest('[data-action="open-portrait"]');
        if (portraitTrigger) {
            triggerPortraitModal(portraitTrigger);
        }
    });

    containerEl.addEventListener('keydown', (event) => {
        if (event.key !== 'Enter' && event.key !== ' ') return;
        const portraitTrigger = event.target.closest('[data-action="open-portrait"]');
        if (portraitTrigger) {
            event.preventDefault();
            triggerPortraitModal(portraitTrigger);
        }
    });

    renderGrid();
}
