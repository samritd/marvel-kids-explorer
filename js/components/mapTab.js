import { HEROES, EDGES, EDGE_TYPES } from '../data/heroes.js';
import { PORTRAIT_DATA, FIGHT_CLIPS } from '../data/media.js';

const DEFAULT_EDGE_TYPES = {
    friend: {
        color: '#38bdf8',
        dash: '',
        label: 'เพื่อนซี้ / ทีมเดียวกัน',
        emoji: '🔵',
        badgeClass: 'bg-sky-950 text-sky-300 border-sky-500/40'
    },
    mentor: {
        color: '#facc15',
        dash: '',
        label: 'อาจารย์ - ลูกศิษย์',
        emoji: '🟡',
        badgeClass: 'bg-amber-950 text-yellow-300 border-yellow-500/40'
    },
    rival: {
        color: '#f43f5e',
        dash: '6 4',
        label: 'คู่ปรับตัวฉกาจ',
        emoji: '🔴',
        badgeClass: 'bg-rose-950 text-rose-300 border-rose-500/40'
    },
    multiverse: {
        color: '#c084fc',
        dash: '4 4',
        label: 'มิติคู่ขนาน',
        emoji: '🟣',
        badgeClass: 'bg-purple-950 text-purple-300 border-purple-500/40'
    }
};

const MAP_FILTERS = [
    { id: 'all', label: '🌟 ดูทุกคน' },
    { id: 'avengers', label: '🛡️ อเวนเจอร์ส' },
    { id: 'space', label: '🌌 อวกาศ' },
    { id: 'multiverse', label: '✨ เวทมนตร์ & มัลติเวิร์ส' }
];

const STAR_COORDS = [
    [45, 40, 1.6], [190, 55, 1.4], [320, 42, 2.0], [490, 45, 1.5], [640, 52, 2.2],
    [790, 48, 1.8], [875, 95, 2.1], [860, 310, 1.7], [610, 185, 1.5], [655, 265, 2.0],
    [775, 345, 1.6], [885, 470, 2.2], [530, 495, 1.5], [355, 505, 1.8], [65, 495, 1.6],
    [55, 200, 1.5], [240, 325, 1.4], [485, 340, 1.7], [845, 175, 1.9], [735, 490, 1.6]
];

const BASE_W = 920;
const BASE_H = 540;
const MIN_SCALE = 1;
const MAX_SCALE = 3;
const THEATER_STORAGE_KEY = 'marvel_kids_map_theater_v1';

function clamp(val, min, max) {
    return Math.min(max, Math.max(min, val));
}

function escapeHtml(str) {
    return String(str ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

function getEdgeMeta(type) {
    const base = DEFAULT_EDGE_TYPES[type] || DEFAULT_EDGE_TYPES.friend;
    const custom = EDGE_TYPES && EDGE_TYPES[type] ? EDGE_TYPES[type] : {};
    return {
        color: custom.color || base.color,
        dash: custom.dash ?? base.dash,
        label: custom.label || custom.thLabel || base.label,
        emoji: custom.emoji || base.emoji,
        badgeClass: custom.badgeClass || base.badgeClass
    };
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

export function initMapTab(containerEl, callbacks = {}) {
    if (!containerEl) return;

    const {
        openLockedVideo,
        openPortraitModal,
        hydrateAllPortraits,
        buildPortraitPairHtml
    } = callbacks;

    let selectedHeroId = HEROES[0] ? HEROES[0].id : null;
    let currentFilter = 'all';

    // Interactive Hero Map Viewport state (SVG viewBox pan & zoom 1x-3x)
    let scale = 1;
    let vx = 0;
    let vy = 0;
    let suppressClickUntil = 0;

    // Desktop Theater Mode state (persisted in localStorage)
    let isTheaterMode = false;
    try {
        isTheaterMode = localStorage.getItem(THEATER_STORAGE_KEY) === '1';
    } catch {
        isTheaterMode = false;
    }

    const heroById = new Map();
    HEROES.forEach((h) => heroById.set(h.id, h));

    const legendItems = ['friend', 'mentor', 'rival', 'multiverse'].map((key) => {
        const meta = getEdgeMeta(key);
        return `<span class="inline-flex items-center gap-1 font-bold whitespace-nowrap" style="color:${meta.color}"><span>${meta.emoji}</span>${escapeHtml(meta.label)}</span>`;
    }).join('');

    containerEl.innerHTML = `
        <div class="space-y-3.5 sm:space-y-5">
            <!-- กล่องคำอธิบายเส้นความสัมพันธ์ + ปุ่มกรองทีม -->
            <div class="map-filter-card bg-slate-800/95 comic-card rounded-2xl sm:rounded-3xl p-3 sm:p-5 space-y-2.5 sm:space-y-3">
                <div>
                    <h2 class="text-base sm:text-xl md:text-2xl font-extrabold text-yellow-400 flex items-center gap-1.5 sm:gap-2 leading-snug">
                        <span>🌟</span> แตะที่ตัวฮีโร่เพื่อดูว่าใครเป็นเพื่อนหรือคู่ปรับกับใคร!
                    </h2>
                    <div class="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[11px] sm:text-xs md:text-sm text-slate-200 mt-1.5 leading-snug">
                        <span class="text-slate-300 font-comic">ความสัมพันธ์:</span>
                        ${legendItems}
                    </div>
                </div>
                <div class="grid grid-cols-2 sm:flex sm:flex-wrap gap-2" role="group" aria-label="กรองทีมฮีโร่บนแผนผัง">
                    ${MAP_FILTERS.map((f) => `
                        <button
                            type="button"
                            data-action="filter-map"
                            data-filter="${f.id}"
                            class="map-filter-btn comic-btn min-h-[48px] min-w-[48px] text-xs sm:text-sm font-comic font-bold px-2.5 sm:px-4 py-2 rounded-xl sm:rounded-2xl text-center leading-tight ${f.id === currentFilter ? 'bg-sky-400 text-slate-950' : 'bg-slate-900 text-white hover:bg-slate-700'}"
                        >${escapeHtml(f.label)}</button>
                    `).join('')}
                </div>
            </div>

            <!-- กริดแสดงแผนผัง SVG คู่กับการ์ดข้อมูลฮีโร่ (iPad Gen 9 แนวนอน 2 คอลัมน์ / แนวตั้งซ้อนบน-ล่าง) -->
            <div id="hero-map-grid" class="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5 items-start">
                <!-- แผนผัง SVG -->
                <div id="hero-map-panel" class="lg:col-span-7 min-w-0 bg-slate-800/95 comic-card rounded-2xl sm:rounded-3xl p-3 sm:p-5">
                    <div class="map-header-bar">
                        <div class="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[11px] sm:text-sm font-comic text-slate-300 px-1">
                            <span>🌍 ฮีโร่บนโลก (${HEROES.length} ตัวหลัก)</span>
                            <span>🌌 อวกาศ &amp; มัลติเวิร์ส</span>
                        </div>
                        <div class="map-toolbar">
                            <div class="map-zoom-controls" role="group" aria-label="ควบคุมการซูมแผนผังฮีโร่">
                                <button type="button" data-action="map-zoom-out" class="map-zoom-btn" aria-label="ซูมออก" disabled>−</button>
                                <button type="button" data-action="map-zoom-reset" class="map-zoom-readout" aria-label="รีเซ็ตการซูมแผนผัง">100%</button>
                                <button type="button" data-action="map-zoom-in" class="map-zoom-btn" aria-label="ซูมเข้า">+</button>
                            </div>
                            <button type="button" data-action="toggle-theater" class="map-theater-toggle" aria-pressed="false" title="สลับโหมดขยายเต็มความกว้าง (กด T)">▭ ขยายเต็มจอ</button>
                        </div>
                    </div>
                    <p class="sm:hidden text-center text-[11px] font-comic font-bold text-yellow-300 bg-slate-900/80 border border-slate-700 rounded-xl py-1 px-2 mb-2">
                        🤏 ถ่าง 2 นิ้วเพื่อซูมแผนผัง หรือแตะปุ่ม + / −
                    </p>
                    <div id="hero-map-viewport" class="map-viewport rounded-2xl border-2 border-slate-700 bg-gradient-to-br from-slate-950 via-indigo-950/80 to-slate-950 shadow-inner">
                        <svg id="hero-map-svg" viewBox="0 0 920 540" preserveAspectRatio="xMidYMid meet" class="w-full h-auto block select-none" role="img" aria-label="แผนผังความสัมพันธ์ฮีโร่มาเวล">
                            <defs>
                                <radialGradient id="earthGlow" cx="30%" cy="55%" r="45%">
                                    <stop offset="0%" stop-color="#0284c7" stop-opacity="0.22" />
                                    <stop offset="100%" stop-color="#0f172a" stop-opacity="0" />
                                </radialGradient>
                                <radialGradient id="spaceGlow" cx="76%" cy="45%" r="42%">
                                    <stop offset="0%" stop-color="#9333ea" stop-opacity="0.24" />
                                    <stop offset="100%" stop-color="#0f172a" stop-opacity="0" />
                                </radialGradient>
                            </defs>
                            <rect width="920" height="540" fill="url(#earthGlow)" />
                            <rect width="920" height="540" fill="url(#spaceGlow)" />
                            <g data-layer="stars">
                                ${STAR_COORDS.map(([cx, cy, r], idx) =>
                                    `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${idx % 3 === 0 ? '#fde047' : '#e2e8f0'}" opacity="0.65" />`
                                ).join('')}
                            </g>
                            <g data-layer="edges"></g>
                            <g data-layer="nodes"></g>
                        </svg>
                        <button type="button" id="map-jump-detail-pill" data-action="jump-hero-detail" class="map-jump-pill hidden"></button>
                    </div>
                    <p class="text-center text-[11px] sm:text-xs text-slate-400 mt-2">
                        💡 เคล็ดลับ: แตะที่วงกลมฮีโร่คนไหนก็ได้ แล้วดูพลังวิเศษ รูปคอมมิคเทียบนักแสดง และซีนต่อสู้ได้เลย!
                    </p>
                </div>

                <!-- การ์ดรายละเอียดของฮีโร่ที่เลือก -->
                <div id="hero-detail-card" class="lg:col-span-5 min-w-0 lg:sticky lg:top-24 bg-slate-800/95 comic-card rounded-2xl sm:rounded-3xl p-3.5 sm:p-5 space-y-3.5 sm:space-y-4">
                </div>
            </div>
        </div>
    `;

    const mapViewport = containerEl.querySelector('#hero-map-viewport');
    const mapSvg = containerEl.querySelector('#hero-map-svg');
    const jumpPill = containerEl.querySelector('#map-jump-detail-pill');
    const zoomOutBtn = containerEl.querySelector('[data-action="map-zoom-out"]');
    const zoomReadoutBtn = containerEl.querySelector('[data-action="map-zoom-reset"]');
    const zoomInBtn = containerEl.querySelector('[data-action="map-zoom-in"]');
    const theaterToggleBtn = containerEl.querySelector('[data-action="toggle-theater"]');
    const edgesLayer = containerEl.querySelector('[data-layer="edges"]');
    const nodesLayer = containerEl.querySelector('[data-layer="nodes"]');
    const detailCard = containerEl.querySelector('#hero-detail-card');

    function getRenderedScale() {
        if (!mapSvg) return 1;
        const vw = BASE_W / scale;
        const vh = BASE_H / scale;
        if (typeof mapSvg.getScreenCTM === 'function') {
            const ctm = mapSvg.getScreenCTM();
            if (ctm && ctm.a > 0 && Number.isFinite(ctm.a)) {
                return ctm.a;
            }
        }
        const rect = mapSvg.getBoundingClientRect();
        if (!rect.width || !rect.height) return 1;
        return Math.min(rect.width / vw, rect.height / vh);
    }

    function clientToSvg(clientX, clientY) {
        const vw = BASE_W / scale;
        const vh = BASE_H / scale;
        if (mapSvg && typeof mapSvg.getScreenCTM === 'function') {
            const ctm = mapSvg.getScreenCTM();
            if (ctm && ctm.a > 0 && ctm.d > 0 && Number.isFinite(ctm.a) && Number.isFinite(ctm.d)) {
                try {
                    const inv = ctm.inverse();
                    if (typeof DOMPoint === 'function') {
                        const pt = new DOMPoint(clientX, clientY).matrixTransform(inv);
                        if (Number.isFinite(pt.x) && Number.isFinite(pt.y)) {
                            return { x: pt.x, y: pt.y };
                        }
                    }
                    if (typeof mapSvg.createSVGPoint === 'function') {
                        const pt = mapSvg.createSVGPoint();
                        pt.x = clientX;
                        pt.y = clientY;
                        const svgPt = pt.matrixTransform(inv);
                        if (Number.isFinite(svgPt.x) && Number.isFinite(svgPt.y)) {
                            return { x: svgPt.x, y: svgPt.y };
                        }
                    }
                } catch {
                    // Fallback to bounding-rect aspect-ratio calculation
                }
            }
        }
        const rect = mapSvg ? mapSvg.getBoundingClientRect() : null;
        if (!rect || !rect.width || !rect.height) {
            return { x: vx + vw / 2, y: vy + vh / 2 };
        }
        const pxPerUnit = Math.min(rect.width / vw, rect.height / vh);
        const drawnW = vw * pxPerUnit;
        const drawnH = vh * pxPerUnit;
        const offsetX = rect.left + (rect.width - drawnW) / 2;
        const offsetY = rect.top + (rect.height - drawnH) / 2;
        return {
            x: vx + (clientX - offsetX) / pxPerUnit,
            y: vy + (clientY - offsetY) / pxPerUnit
        };
    }

    function applyViewBox() {
        if (!mapSvg) return;
        scale = clamp(scale, MIN_SCALE, MAX_SCALE);
        if (scale <= 1.01) {
            scale = 1;
            vx = 0;
            vy = 0;
        } else {
            const vw = BASE_W / scale;
            const vh = BASE_H / scale;
            vx = clamp(vx, 0, Math.max(0, BASE_W - vw));
            vy = clamp(vy, 0, Math.max(0, BASE_H - vh));
        }

        const vw = BASE_W / scale;
        const vh = BASE_H / scale;
        const fmt = (n) => Number(n.toFixed(2));
        mapSvg.setAttribute('viewBox', `${fmt(vx)} ${fmt(vy)} ${fmt(vw)} ${fmt(vh)}`);

        const isZoomed = scale > 1.01;
        if (mapViewport) {
            mapViewport.classList.toggle('is-zoomed', isZoomed);
            if (!isZoomed) {
                mapViewport.classList.remove('is-dragging');
            }
        }
        if (zoomReadoutBtn) {
            zoomReadoutBtn.textContent = isZoomed ? `${Math.round(scale * 100)}% ↺` : '100%';
        }
        if (zoomOutBtn) {
            zoomOutBtn.disabled = !isZoomed;
        }
        if (zoomInBtn) {
            zoomInBtn.disabled = scale >= MAX_SCALE - 0.01;
        }
        if (!isZoomed && jumpPill) {
            jumpPill.classList.add('hidden');
        }
    }

    function resetZoom() {
        scale = 1;
        vx = 0;
        vy = 0;
        applyViewBox();
    }

    function zoomAt(nextScale, anchorClientX, anchorClientY) {
        const clamped = clamp(nextScale, MIN_SCALE, MAX_SCALE);
        if (clamped <= 1.01) {
            resetZoom();
            return;
        }
        const curVw = BASE_W / scale;
        const curVh = BASE_H / scale;
        let anchorX = vx + curVw / 2;
        let anchorY = vy + curVh / 2;
        let u = 0.5;
        let v = 0.5;

        if (Number.isFinite(anchorClientX) && Number.isFinite(anchorClientY)) {
            const svgPt = clientToSvg(anchorClientX, anchorClientY);
            anchorX = svgPt.x;
            anchorY = svgPt.y;
            u = (anchorX - vx) / curVw;
            v = (anchorY - vy) / curVh;
        }

        scale = clamped;
        const nextVw = BASE_W / scale;
        const nextVh = BASE_H / scale;
        vx = anchorX - u * nextVw;
        vy = anchorY - v * nextVh;
        applyViewBox();
    }

    function zoomCentered(nextScale) {
        if (!mapViewport) {
            zoomAt(nextScale);
            return;
        }
        const rect = mapViewport.getBoundingClientRect();
        if (rect.width > 0 && rect.height > 0) {
            zoomAt(nextScale, rect.left + rect.width / 2, rect.top + rect.height / 2);
        } else {
            zoomAt(nextScale);
        }
    }

    function applyTheaterMode() {
        document.body.classList.toggle('map-theater-mode', isTheaterMode);
        if (theaterToggleBtn) {
            theaterToggleBtn.setAttribute('aria-pressed', isTheaterMode ? 'true' : 'false');
            theaterToggleBtn.textContent = isTheaterMode ? '◫ ย่อกลับปกติ' : '▭ ขยายเต็มจอ';
        }
    }

    function toggleTheaterMode() {
        isTheaterMode = !isTheaterMode;
        try {
            localStorage.setItem(THEATER_STORAGE_KEY, isTheaterMode ? '1' : '0');
        } catch {
            // Ignore storage restrictions
        }
        applyTheaterMode();
    }

    function renderMapSvg() {
        if (!edgesLayer || !nodesLayer) return;

        edgesLayer.innerHTML = EDGES.map((e) => {
            const h1 = heroById.get(e.from);
            const h2 = heroById.get(e.to);
            if (!h1 || !h2) return '';
            const meta = getEdgeMeta(e.type);
            const isActive = e.from === selectedHeroId || e.to === selectedHeroId;
            const inFilter = currentFilter === 'all' ||
                ((h1.groups || []).includes(currentFilter) && (h2.groups || []).includes(currentFilter));
            const opacity = isActive ? '0.95' : (inFilter ? '0.32' : '0.08');
            const width = isActive ? '4.5' : '2.2';
            const dashAttr = (!isActive && meta.dash) ? `stroke-dasharray="${meta.dash}"` : '';

            return `<line x1="${h1.x}" y1="${h1.y}" x2="${h2.x}" y2="${h2.y}" stroke="${meta.color}" stroke-width="${width}" stroke-opacity="${opacity}" stroke-linecap="round" ${dashAttr} class="${isActive ? 'edge-active' : ''}" />`;
        }).join('');

        nodesLayer.innerHTML = HEROES.map((h) => {
            const isSelected = h.id === selectedHeroId;
            const matchFilter = currentFilter === 'all' || (h.groups || []).includes(currentFilter);
            const dimClass = matchFilter ? '' : 'dimmed';
            const selClass = isSelected ? 'selected' : '';
            const labelText = h.shortName || h.name;
            const boxWidth = Math.max(108, Math.min(148, labelText.length * 8 + 22));

            return `
                <g data-action="select-hero" data-hero-id="${escapeHtml(h.id)}" role="button" tabindex="0" aria-label="${escapeHtml(h.name)}" class="hero-node ${selClass} ${dimClass}">
                    <circle cx="${h.x}" cy="${h.y}" r="48" fill="transparent" />
                    ${isSelected ? `<circle cx="${h.x}" cy="${h.y}" r="39" fill="none" stroke="#fde047" stroke-width="3.5" stroke-dasharray="6 4" />` : ''}
                    <circle cx="${h.x}" cy="${h.y}" r="30" fill="${h.color || '#1d4ed8'}" stroke="${h.ring || '#facc15'}" stroke-width="${isSelected ? '4.5' : '3'}" />
                    <text x="${h.x}" y="${h.y + 8}" text-anchor="middle" font-size="24">${escapeHtml(h.emoji || '🦸')}</text>
                    <rect x="${h.x - boxWidth / 2}" y="${h.y + 34}" width="${boxWidth}" height="22" rx="9" fill="#020617" fill-opacity="0.9" stroke="${isSelected ? '#fde047' : '#334155'}" stroke-width="1.5" />
                    <text x="${h.x}" y="${h.y + 49}" text-anchor="middle" fill="${isSelected ? '#fde047' : '#f8fafc'}" font-family="Kanit, sans-serif" font-weight="700" font-size="11.5">${escapeHtml(labelText)}</text>
                </g>
            `;
        }).join('');
    }

    function buildFightCardHtml(hero) {
        const clip = FIGHT_CLIPS && FIGHT_CLIPS[hero.id];
        if (!clip || !clip.ytId) return '';

        const clipTitle = clip.title || `ซีนต่อสู้สุดมันส์ของ ${hero.name}`;
        const clipDesc = clip.description || clip.channel || 'คลิปซีนต่อสู้ปลอดภัยในแอป';

        return `
            <div class="bg-gradient-to-r from-rose-950/85 via-slate-900 to-slate-900 rounded-2xl p-3 border-2 border-rose-500/40 space-y-2.5">
                <div class="flex items-center gap-3">
                    <button
                        type="button"
                        data-action="play-fight"
                        data-hero-id="${escapeHtml(hero.id)}"
                        aria-label="ดูซีนต่อสู้ ${escapeHtml(hero.name)}"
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
                    data-hero-id="${escapeHtml(hero.id)}"
                    class="comic-btn min-h-[48px] min-w-[48px] w-full text-xs sm:text-sm font-comic font-bold px-4 py-2.5 rounded-xl bg-red-600 hover:bg-red-500 text-white flex items-center justify-center gap-2"
                >
                    <span>▶</span> ดูซีนต่อสู้
                </button>
            </div>
        `;
    }

    function renderDetailCard() {
        if (!detailCard) return;
        const hero = heroById.get(selectedHeroId) || HEROES[0];
        if (!hero) return;

        const relatedEdges = EDGES.filter((e) => e.from === hero.id || e.to === hero.id);
        const relationsHtml = relatedEdges.map((e) => {
            const otherId = e.from === hero.id ? e.to : e.from;
            const other = heroById.get(otherId);
            if (!other) return '';
            const meta = getEdgeMeta(e.type);

            return `
                <button
                    type="button"
                    data-action="select-hero"
                    data-hero-id="${escapeHtml(other.id)}"
                    data-from-list="1"
                    class="w-full min-h-[48px] text-left bg-slate-900 hover:bg-slate-950 rounded-2xl p-2.5 border border-slate-700 hover:border-yellow-400 transition flex items-center gap-2.5"
                >
                    <span class="w-10 h-10 rounded-xl flex items-center justify-center text-lg shrink-0 border-2" style="background:${other.color || '#1d4ed8'}; border-color:${other.ring || '#facc15'}">${escapeHtml(other.emoji || '🦸')}</span>
                    <div class="min-w-0 flex-1">
                        <div class="flex flex-wrap items-center gap-1.5">
                            <span class="font-comic font-bold text-xs sm:text-sm text-white">${escapeHtml(other.name)}</span>
                            <span class="text-[10px] font-comic font-bold px-2 py-0.5 rounded-full border ${meta.badgeClass}">${meta.emoji} ${escapeHtml(meta.label)}</span>
                        </div>
                        <p class="text-xs text-slate-300 truncate">${escapeHtml(e.label || '')}</p>
                    </div>
                </button>
            `;
        }).join('');

        const portraitHtml = typeof buildPortraitPairHtml === 'function'
            ? buildPortraitPairHtml(hero.id, hero.fullName || hero.name, hero.emoji, hero.color)
            : `<div data-action="open-portrait" data-char-id="${escapeHtml(hero.id)}" data-char-name="${escapeHtml(hero.fullName || hero.name)}" data-char-emoji="${escapeHtml(hero.emoji || '🦸')}" role="button" tabindex="0" class="cursor-pointer focus:outline-none focus:ring-2 focus:ring-yellow-400 rounded-2xl">${fallbackPortraitHtml(hero.id, hero.fullName || hero.name, hero.emoji, hero.color)}</div>`;

        const powerText = hero.power || hero.powers || '';
        const funFactText = hero.funFact || hero.fact || '';

        detailCard.innerHTML = `
            <div class="flex items-center gap-3 sm:gap-3.5 border-b border-slate-700 pb-3 sm:pb-3.5">
                <div class="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl flex items-center justify-center text-3xl sm:text-4xl shrink-0 border-4 shadow-lg" style="background:${hero.color || '#1d4ed8'}; border-color:${hero.ring || '#facc15'}">
                    ${escapeHtml(hero.emoji || '🦸')}
                </div>
                <div class="min-w-0">
                    ${hero.teamBadge ? `
                        <span class="inline-block text-[11px] sm:text-xs font-comic font-bold px-2.5 py-0.5 rounded-full bg-slate-900 text-yellow-300 border border-slate-600 mb-1">
                            ${escapeHtml(hero.teamBadge)}
                        </span>
                    ` : ''}
                    <h3 class="text-xl sm:text-2xl font-extrabold text-white leading-tight break-words">${escapeHtml(hero.fullName || hero.name)}</h3>
                    ${hero.realName ? `<p class="text-xs text-slate-300 font-comic break-words">ชื่อจริง: ${escapeHtml(hero.realName)}</p>` : ''}
                </div>
            </div>

            <div class="hero-detail-body space-y-3.5 sm:space-y-4">
                <div class="hero-detail-primary space-y-3.5 sm:space-y-4">
                    ${portraitHtml}
                    ${buildFightCardHtml(hero)}
                </div>
                <div class="hero-detail-secondary space-y-3.5 sm:space-y-4">
                    <div class="space-y-2.5 text-xs sm:text-sm leading-relaxed">
                        ${powerText ? `
                            <div class="bg-slate-900/90 rounded-2xl p-3 border border-slate-700">
                                <div class="font-comic font-bold text-yellow-400 text-xs mb-0.5">⚡ พลังวิเศษสุดเจ๋ง</div>
                                <p class="text-slate-100">${escapeHtml(powerText)}</p>
                            </div>
                        ` : ''}
                        ${funFactText ? `
                            <div class="bg-amber-950/40 rounded-2xl p-3 border border-amber-500/30">
                                <div class="font-comic font-bold text-amber-300 text-xs mb-0.5">💡 เกร็ดน่ารู้สำหรับน้องๆ</div>
                                <p class="text-amber-100">${escapeHtml(funFactText)}</p>
                            </div>
                        ` : ''}
                    </div>

                    <div class="space-y-2">
                        <div class="font-comic font-bold text-xs sm:text-sm text-sky-300">🔗 เชื่อมโยงกับใครบ้าง? (แตะเพื่อสลับไปดูคนนั้น!)</div>
                        <div class="hero-detail-relations-list space-y-2 max-h-64 overflow-y-auto pr-1">
                            ${relationsHtml || '<p class="text-xs text-slate-400">ยังไม่มีข้อมูลการเชื่อมโยง</p>'}
                        </div>
                    </div>
                </div>
            </div>
        `;

        if (typeof hydrateAllPortraits === 'function') {
            hydrateAllPortraits(detailCard);
        }
    }

    function selectHero(heroId, { shouldScrollPortrait = false } = {}) {
        const hero = heroById.get(heroId);
        if (!hero) return;
        selectedHeroId = heroId;
        renderMapSvg();
        renderDetailCard();

        if (shouldScrollPortrait && window.innerWidth < 1024 && detailCard) {
            if (scale > 1.01) {
                if (jumpPill) {
                    jumpPill.textContent = `${hero.emoji || '🦸'} ${hero.shortName || hero.name} — อ่านข้อมูล ↓`;
                    jumpPill.classList.remove('hidden');
                }
            } else {
                if (jumpPill) {
                    jumpPill.classList.add('hidden');
                }
                detailCard.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }
        }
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

    // Touch pan & 2-finger pinch-zoom on #hero-map-viewport
    if (mapViewport) {
        let touchMode = 'none'; // 'none' | 'pan' | 'pinch'
        let touchStartX = 0;
        let touchStartY = 0;
        let touchStartVx = 0;
        let touchStartVy = 0;
        let touchDidDrag = false;
        let pinchStartDist = 1;
        let pinchStartScale = 1;
        let pinchAnchorSvgX = BASE_W / 2;
        let pinchAnchorSvgY = BASE_H / 2;

        function startPinch(t0, t1) {
            const dist = Math.hypot(t1.clientX - t0.clientX, t1.clientY - t0.clientY);
            const midX = (t0.clientX + t1.clientX) / 2;
            const midY = (t0.clientY + t1.clientY) / 2;
            const anchor = clientToSvg(midX, midY);
            touchMode = 'pinch';
            pinchStartDist = Math.max(dist, 1);
            pinchStartScale = scale;
            pinchAnchorSvgX = anchor.x;
            pinchAnchorSvgY = anchor.y;
            touchDidDrag = true;
            mapViewport.classList.add('is-dragging');
        }

        // Prevent iOS Safari / WKWebView proprietary pinch gestures from hijacking whole-page zoom
        function blockSafariGesture(event) {
            if (event.target && event.target.closest && event.target.closest('#map-jump-detail-pill')) return;
            event.preventDefault();
        }
        mapViewport.addEventListener('gesturestart', blockSafariGesture, { passive: false });
        mapViewport.addEventListener('gesturechange', blockSafariGesture, { passive: false });
        mapViewport.addEventListener('gestureend', blockSafariGesture, { passive: false });

        mapViewport.addEventListener('touchstart', (event) => {
            if (event.target && event.target.closest('#map-jump-detail-pill')) return;
            if (event.touches.length >= 2) {
                event.preventDefault();
                startPinch(event.touches[0], event.touches[1]);
                return;
            }
            if (event.touches.length === 1) {
                if (scale > 1.01) {
                    touchMode = 'pan';
                    touchStartX = event.touches[0].clientX;
                    touchStartY = event.touches[0].clientY;
                    touchStartVx = vx;
                    touchStartVy = vy;
                    touchDidDrag = false;
                } else {
                    touchMode = 'none';
                    touchDidDrag = false;
                }
            }
        }, { passive: false });

        mapViewport.addEventListener('touchmove', (event) => {
            if (event.touches.length >= 2) {
                event.preventDefault();
                const t0 = event.touches[0];
                const t1 = event.touches[1];
                if (touchMode !== 'pinch') {
                    startPinch(t0, t1);
                    return;
                }
                const dist = Math.hypot(t1.clientX - t0.clientX, t1.clientY - t0.clientY);
                const midX = (t0.clientX + t1.clientX) / 2;
                const midY = (t0.clientY + t1.clientY) / 2;
                const targetScale = clamp(pinchStartScale * (dist / pinchStartDist), MIN_SCALE, MAX_SCALE);

                if (targetScale <= 1.01) {
                    resetZoom();
                } else {
                    const curMidSvg = clientToSvg(midX, midY);
                    const curVw = BASE_W / scale;
                    const curVh = BASE_H / scale;
                    const u = (curMidSvg.x - vx) / curVw;
                    const v = (curMidSvg.y - vy) / curVh;

                    scale = targetScale;
                    const nextVw = BASE_W / scale;
                    const nextVh = BASE_H / scale;
                    vx = pinchAnchorSvgX - u * nextVw;
                    vy = pinchAnchorSvgY - v * nextVh;
                    applyViewBox();
                }
                touchDidDrag = true;
                return;
            }

            if (event.touches.length === 1 && touchMode === 'pan' && scale > 1.01) {
                event.preventDefault();
                const dx = event.touches[0].clientX - touchStartX;
                const dy = event.touches[0].clientY - touchStartY;
                if (!touchDidDrag && Math.hypot(dx, dy) > 8) {
                    touchDidDrag = true;
                    mapViewport.classList.add('is-dragging');
                }
                const pxPerSvg = getRenderedScale();
                vx = touchStartVx - dx / pxPerSvg;
                vy = touchStartVy - dy / pxPerSvg;
                applyViewBox();
            }
        }, { passive: false });

        function handleTouchEnd(event) {
            if (touchMode === 'pinch' && event.touches.length === 1) {
                suppressClickUntil = Date.now() + 350;
                if (scale > 1.01) {
                    touchMode = 'pan';
                    touchStartX = event.touches[0].clientX;
                    touchStartY = event.touches[0].clientY;
                    touchStartVx = vx;
                    touchStartVy = vy;
                    touchDidDrag = true;
                } else {
                    touchMode = 'none';
                    touchDidDrag = false;
                    mapViewport.classList.remove('is-dragging');
                }
                return;
            }

            if (event.touches.length === 0) {
                if (touchDidDrag) {
                    suppressClickUntil = Date.now() + 350;
                }
                touchMode = 'none';
                touchDidDrag = false;
                mapViewport.classList.remove('is-dragging');
            }
        }

        mapViewport.addEventListener('touchend', handleTouchEnd);
        mapViewport.addEventListener('touchcancel', handleTouchEnd);

        // Desktop mouse drag panning when zoomed > 1x
        let isMousePanning = false;
        let mouseStartX = 0;
        let mouseStartY = 0;
        let mouseStartVx = 0;
        let mouseStartVy = 0;
        let mouseDidDrag = false;

        mapViewport.addEventListener('pointerdown', (event) => {
            if (event.pointerType !== 'mouse' || event.button !== 0) return;
            if (scale <= 1.01) return;
            if (event.target && event.target.closest('#map-jump-detail-pill')) return;
            isMousePanning = true;
            mouseStartX = event.clientX;
            mouseStartY = event.clientY;
            mouseStartVx = vx;
            mouseStartVy = vy;
            mouseDidDrag = false;
        });

        window.addEventListener('pointermove', (event) => {
            if (!isMousePanning) return;
            const dx = event.clientX - mouseStartX;
            const dy = event.clientY - mouseStartY;
            if (!mouseDidDrag && Math.hypot(dx, dy) > 6) {
                mouseDidDrag = true;
                mapViewport.classList.add('is-dragging');
            }
            if (mouseDidDrag) {
                const pxPerSvg = getRenderedScale();
                vx = mouseStartVx - dx / pxPerSvg;
                vy = mouseStartVy - dy / pxPerSvg;
                applyViewBox();
            }
        });

        function endMousePan() {
            if (!isMousePanning) return;
            isMousePanning = false;
            mapViewport.classList.remove('is-dragging');
            if (mouseDidDrag) {
                suppressClickUntil = Date.now() + 350;
            }
            mouseDidDrag = false;
        }

        window.addEventListener('pointerup', endMousePan);
        window.addEventListener('pointercancel', endMousePan);

        // Desktop Ctrl+Wheel / Meta+Wheel zoom (never intercepts regular page scroll)
        mapViewport.addEventListener('wheel', (event) => {
            if (!event.ctrlKey && !event.metaKey) return;
            event.preventDefault();
            const factor = clamp(Math.exp(-event.deltaY * 0.004), 0.7, 1.45);
            const nextScale = scale * factor;
            zoomAt(nextScale <= 1.03 && factor < 1 ? 1 : nextScale, event.clientX, event.clientY);
        }, { passive: false });
    }

    containerEl.addEventListener('click', (event) => {
        const zoomInTarget = event.target.closest('[data-action="map-zoom-in"]');
        if (zoomInTarget) {
            zoomCentered(scale + 0.5);
            return;
        }

        const zoomOutTarget = event.target.closest('[data-action="map-zoom-out"]');
        if (zoomOutTarget) {
            const next = scale - 0.5;
            zoomCentered(next <= 1.08 ? 1 : next);
            return;
        }

        const zoomResetTarget = event.target.closest('[data-action="map-zoom-reset"]');
        if (zoomResetTarget) {
            resetZoom();
            return;
        }

        const theaterBtn = event.target.closest('[data-action="toggle-theater"]');
        if (theaterBtn) {
            toggleTheaterMode();
            return;
        }

        const jumpBtn = event.target.closest('[data-action="jump-hero-detail"]');
        if (jumpBtn) {
            if (detailCard) {
                detailCard.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }
            if (jumpPill) {
                jumpPill.classList.add('hidden');
            }
            return;
        }

        const filterBtn = event.target.closest('[data-action="filter-map"]');
        if (filterBtn) {
            const nextFilter = filterBtn.dataset.filter || 'all';
            currentFilter = nextFilter;
            containerEl.querySelectorAll('.map-filter-btn').forEach((btn) => {
                const active = btn.dataset.filter === currentFilter;
                btn.classList.toggle('bg-sky-400', active);
                btn.classList.toggle('text-slate-950', active);
                btn.classList.toggle('bg-slate-900', !active);
                btn.classList.toggle('text-white', !active);
                btn.classList.toggle('hover:bg-slate-700', !active);
            });
            if (currentFilter !== 'all') {
                const cur = heroById.get(selectedHeroId);
                if (!cur || !(cur.groups || []).includes(currentFilter)) {
                    const first = HEROES.find((h) => (h.groups || []).includes(currentFilter));
                    if (first) selectedHeroId = first.id;
                }
            }
            resetZoom();
            renderMapSvg();
            renderDetailCard();
            return;
        }

        const fightBtn = event.target.closest('[data-action="play-fight"]');
        if (fightBtn) {
            const heroId = fightBtn.dataset.heroId;
            const hero = heroById.get(heroId);
            const clip = FIGHT_CLIPS && FIGHT_CLIPS[heroId];
            if (clip && clip.ytId && typeof openLockedVideo === 'function') {
                openLockedVideo({
                    title: clip.title || `ซีนต่อสู้ของ ${hero ? hero.name : ''}`,
                    subtitle: clip.description || clip.channel || 'ซีนต่อสู้สุดมันส์',
                    ytId: clip.ytId,
                    badge: '⚔️ ซีนต่อสู้สุดมันส์',
                    emoji: hero ? hero.emoji : '⚔️'
                });
            }
            return;
        }

        const portraitTrigger = event.target.closest('[data-action="open-portrait"]');
        if (portraitTrigger) {
            triggerPortraitModal(portraitTrigger);
            return;
        }

        const heroTarget = event.target.closest('[data-action="select-hero"]');
        if (heroTarget) {
            if (Date.now() < suppressClickUntil) return;
            const heroId = heroTarget.dataset.heroId;
            const fromList = heroTarget.dataset.fromList === '1';
            selectHero(heroId, { shouldScrollPortrait: !fromList });
        }
    });

    containerEl.addEventListener('keydown', (event) => {
        if (event.key !== 'Enter' && event.key !== ' ') return;
        const heroTarget = event.target.closest('[data-action="select-hero"]');
        if (heroTarget) {
            event.preventDefault();
            selectHero(heroTarget.dataset.heroId, { shouldScrollPortrait: heroTarget.dataset.fromList !== '1' });
            return;
        }
        const portraitTrigger = event.target.closest('[data-action="open-portrait"]');
        if (portraitTrigger) {
            event.preventDefault();
            triggerPortraitModal(portraitTrigger);
        }
    });

    // Global desktop keyboard shortcut: press T to toggle Theater Mode
    function isModalOpen(modalId) {
        const el = document.getElementById(modalId);
        return Boolean(el && !el.classList.contains('hidden'));
    }

    document.addEventListener('keydown', (event) => {
        if (event.key !== 't' && event.key !== 'T') return;
        if (event.ctrlKey || event.metaKey || event.altKey) return;
        if (window.innerWidth < 1024) return;
        if (!document.body.classList.contains('tab-map-active')) return;
        if (
            isModalOpen('locked-video-modal') ||
            isModalOpen('portrait-modal') ||
            isModalOpen('confirm-reset-modal')
        ) {
            return;
        }
        const target = event.target;
        if (
            target &&
            (target.tagName === 'INPUT' ||
                target.tagName === 'TEXTAREA' ||
                target.tagName === 'SELECT' ||
                target.isContentEditable)
        ) {
            return;
        }
        event.preventDefault();
        toggleTheaterMode();
    });

    applyTheaterMode();
    applyViewBox();
    renderMapSvg();
    renderDetailCard();
}
