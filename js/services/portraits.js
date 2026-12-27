import { PORTRAIT_DATA } from '../data/media.js';

const WIKI_CACHE_KEY = 'marvel_wiki_thumbs_v3';

let wikiThumbCache = {};
const pendingFetches = new Map();

function loadWikiCache() {
    try {
        const raw = localStorage.getItem(WIKI_CACHE_KEY);
        if (raw) {
            const parsed = JSON.parse(raw);
            if (parsed && typeof parsed === 'object') {
                wikiThumbCache = parsed;
            }
        }
    } catch {
        wikiThumbCache = {};
    }
}

function saveWikiCache() {
    try {
        localStorage.setItem(WIKI_CACHE_KEY, JSON.stringify(wikiThumbCache));
    } catch {
        // Ignore quota / private browsing errors on iPadOS Safari
    }
}

loadWikiCache();

function escapeHtml(str) {
    return String(str ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

function getInitials(name) {
    const cleaned = String(name || 'M').trim();
    if (!cleaned) return 'M';
    const parts = cleaned.split(/\s+/).filter(Boolean);
    if (parts.length >= 2) {
        return (parts[0][0] + parts[1][0]).toUpperCase();
    }
    return cleaned.slice(0, 2).toUpperCase();
}

/**
 * Crisp comic-styled SVG/initials avatar badge for offline or missing portrait images.
 */
export function buildComicFallbackHtml(emoji = '🦸', label = 'MARVEL', color = '#1d4ed8', name = '') {
    const safeEmoji = escapeHtml(emoji || '🦸');
    const safeLabel = escapeHtml(label || 'MARVEL');
    const safeColor = escapeHtml(color || '#1d4ed8');
    const initials = escapeHtml(getInitials(name || label));

    return `
        <div class="portrait-fallback w-full h-full flex flex-col items-center justify-center p-2 select-none relative overflow-hidden">
            <svg viewBox="0 0 120 120" class="w-16 h-16 sm:w-20 sm:h-20 drop-shadow-md" aria-hidden="true">
                <defs>
                    <pattern id="dots-${initials.replace(/[^a-zA-Z0-9]/g, 'x')}" width="8" height="8" patternUnits="userSpaceOnUse">
                        <circle cx="2" cy="2" r="1.2" fill="rgba(255,255,255,0.22)" />
                    </pattern>
                </defs>
                <circle cx="60" cy="60" r="54" fill="${safeColor}" stroke="#020617" stroke-width="6" />
                <circle cx="60" cy="60" r="46" fill="url(#dots-${initials.replace(/[^a-zA-Z0-9]/g, 'x')})" stroke="#facc15" stroke-width="3" />
                <text x="60" y="72" text-anchor="middle" font-size="40">${safeEmoji}</text>
            </svg>
            <span class="mt-1.5 text-[10px] font-comic font-extrabold px-2 py-0.5 rounded-full bg-yellow-400 text-slate-950 border border-slate-950 tracking-wide shadow">
                ${safeLabel}
            </span>
        </div>
    `;
}

/**
 * Fetches a single Wikipedia thumbnail URL using MediaWiki pageimages API (with pilicense=any),
 * falling back to REST v1 page/summary and imageinfo. Cached in localStorage under marvel_wiki_thumbs_v3.
 */
async function fetchSingleWikiImage(wikiTitle) {
    if (!wikiTitle) return null;
    if (wikiThumbCache[wikiTitle]) return wikiThumbCache[wikiTitle];
    if (pendingFetches.has(wikiTitle)) return pendingFetches.get(wikiTitle);

    const fetchPromise = (async () => {
        // 1. MediaWiki Action API (supports fair-use comic covers via pilicense=any)
        try {
            const apiUrl = `https://en.wikipedia.org/w/api.php?action=query&format=json&origin=*&redirects=1&prop=pageimages&piprop=thumbnail&pithumbsize=400&pilicense=any&titles=${encodeURIComponent(wikiTitle)}`;
            const res = await fetch(apiUrl);
            if (res.ok) {
                const data = await res.json();
                const pages = data?.query?.pages ? Object.values(data.query.pages) : [];
                const src = pages[0]?.thumbnail?.source;
                if (src) {
                    wikiThumbCache[wikiTitle] = src;
                    saveWikiCache();
                    return src;
                }
            }
        } catch {
            // Network/offline error -> try fallback or return null
        }

        // 2. Wikipedia REST v1 Summary API fallback
        try {
            const sumUrl = `https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(wikiTitle)}`;
            const res2 = await fetch(sumUrl);
            if (res2.ok) {
                const data2 = await res2.json();
                const src2 = data2?.thumbnail?.source;
                if (src2) {
                    wikiThumbCache[wikiTitle] = src2;
                    saveWikiCache();
                    return src2;
                }
            }
        } catch {
            // Network/offline error
        }

        // 3. Direct imageinfo lookup for pages with multi-image infoboxes
        try {
            const listUrl = `https://en.wikipedia.org/w/api.php?action=query&format=json&origin=*&redirects=1&prop=images&imlimit=25&titles=${encodeURIComponent(wikiTitle)}`;
            const res3 = await fetch(listUrl);
            if (res3.ok) {
                const data3 = await res3.json();
                const pages3 = data3?.query?.pages ? Object.values(data3.query.pages) : [];
                const imgs = Array.isArray(pages3[0]?.images) ? pages3[0].images : [];
                const skipWords = [
                    'commons-logo', 'wiki', 'ambox', 'question_book', 'edit-clear',
                    'padlock', 'lock-', 'symbol', 'icon', 'folder', 'portal',
                    'flag_of', 'speaker', 'oojs', 'nuvola', 'crystal_clear',
                    'disambig', 'red_pencil'
                ];
                const candidate = imgs.find((im) => {
                    const t = (im.title || '').toLowerCase();
                    if (!/\.(jpg|jpeg|png|webp)$/.test(t)) return false;
                    return !skipWords.some((sw) => t.includes(sw));
                });
                if (candidate?.title) {
                    const infoUrl = `https://en.wikipedia.org/w/api.php?action=query&format=json&origin=*&prop=imageinfo&iiprop=url&iiurlwidth=400&titles=${encodeURIComponent(candidate.title)}`;
                    const res4 = await fetch(infoUrl);
                    if (res4.ok) {
                        const data4 = await res4.json();
                        const pages4 = data4?.query?.pages ? Object.values(data4.query.pages) : [];
                        const ii = pages4[0]?.imageinfo?.[0];
                        const src4 = ii?.thumburl || ii?.url;
                        if (src4) {
                            wikiThumbCache[wikiTitle] = src4;
                            saveWikiCache();
                            return src4;
                        }
                    }
                }
            }
        } catch {
            // Offline or blocked
        }

        return null;
    })();

    pendingFetches.set(wikiTitle, fetchPromise);
    try {
        return await fetchPromise;
    } finally {
        pendingFetches.delete(wikiTitle);
    }
}

async function resolvePortraitUrl(candidates) {
    if (!candidates) return null;
    const list = Array.isArray(candidates) ? candidates : [candidates];
    for (const title of list) {
        const url = await fetchSingleWikiImage(title);
        if (url) return url;
    }
    return null;
}

/**
 * Resolves both comic and actor portrait URLs for a character ID.
 */
export async function resolvePortraitPair(id) {
    const entry = PORTRAIT_DATA[id];
    if (!entry) {
        return { comicUrl: null, actorUrl: null, actor: '' };
    }
    const [comicUrl, actorUrl] = await Promise.all([
        resolvePortraitUrl(entry.comicWiki),
        resolvePortraitUrl(entry.actorWiki)
    ]);
    return {
        comicUrl,
        actorUrl,
        actor: entry.actor || ''
    };
}

/**
 * Builds the Comic vs Actor Portrait Pair HTML card.
 * Clicking the card opens the Portrait Lightbox modal.
 */
export function buildPortraitPairHtml(id, name, emoji = '🦸', color = '#1d4ed8') {
    const p = PORTRAIT_DATA[id];
    if (!p) return '';

    const safeId = escapeHtml(id);
    const safeName = escapeHtml(name);
    const safeEmoji = escapeHtml(emoji || '🦸');
    const safeActor = escapeHtml(p.actor || '');
    const safeColor = escapeHtml(color || '#1d4ed8');

    return `
        <div
            role="button"
            tabindex="0"
            data-portrait-trigger="1"
            data-portrait-id="${safeId}"
            data-portrait-name="${safeName}"
            data-portrait-emoji="${safeEmoji}"
            data-portrait-role="${safeActor}"
            aria-label="แตะเพื่อขยายภาพคอมมิคและนักแสดงของ ${safeName}"
            class="portrait-box touch-target cursor-pointer bg-slate-900/90 rounded-2xl p-2.5 border-2 border-slate-700 hover:border-yellow-400/80 transition">
            <div class="grid grid-cols-2 gap-2.5">
                <div class="bg-slate-950 rounded-xl p-1.5 border border-amber-400/40 text-center">
                    <div class="text-[11px] font-comic font-bold text-amber-300 mb-1">🎨 ฉบับคอมมิค</div>
                    <div class="aspect-square w-full rounded-lg overflow-hidden img-skeleton flex items-center justify-center relative" style="background: radial-gradient(circle, ${safeColor}66 0%, #0f172a 90%)">
                        ${buildComicFallbackHtml(emoji, 'COMICS', color, name)}
                        <img
                            data-char-id="${safeId}"
                            data-kind="comic"
                            referrerpolicy="no-referrer"
                            alt="${safeName} ฉบับคอมมิค"
                            class="absolute inset-0 w-full h-full object-cover object-top opacity-0 transition-opacity duration-300">
                    </div>
                </div>
                <div class="bg-slate-950 rounded-xl p-1.5 border border-sky-400/40 text-center">
                    <div class="text-[11px] font-comic font-bold text-sky-300 mb-1">🎬 นักแสดงปัจจุบัน</div>
                    <div class="aspect-square w-full rounded-lg overflow-hidden img-skeleton flex items-center justify-center relative" style="background: radial-gradient(circle, ${safeColor}44 0%, #0f172a 90%)">
                        ${buildComicFallbackHtml('🎬', 'ACTOR', '#0369a1', p.actor || name)}
                        <img
                            data-char-id="${safeId}"
                            data-kind="actor"
                            referrerpolicy="no-referrer"
                            alt="${safeActor || safeName}"
                            class="absolute inset-0 w-full h-full object-cover object-top opacity-0 transition-opacity duration-300">
                    </div>
                </div>
            </div>
            <div class="mt-2 flex items-center justify-between gap-2 text-xs text-slate-300 px-1 min-h-[28px]">
                <span class="font-comic truncate">🌟 รับบทโดย: <b class="text-sky-300">${safeActor}</b></span>
                <span class="shrink-0 text-yellow-300 font-comic font-bold">🔍 แตะขยาย</span>
            </div>
        </div>
    `;
}

/**
 * Hydrates all un-hydrated Portrait Pair <img> elements inside containerEl.
 */
export function hydrateAllPortraits(containerEl) {
    if (!containerEl) return;
    const imgs = containerEl.querySelectorAll('img[data-char-id]');

    imgs.forEach(async (img) => {
        if (img.dataset.loaded === '1') return;
        img.dataset.loaded = '1';

        const charId = img.getAttribute('data-char-id');
        const kind = img.getAttribute('data-kind');
        const entry = PORTRAIT_DATA[charId];
        const parent = img.parentElement;

        if (!entry) {
            if (parent) parent.classList.remove('img-skeleton');
            return;
        }

        const candidates = kind === 'comic' ? entry.comicWiki : entry.actorWiki;
        const src = await resolvePortraitUrl(candidates);

        if (parent) parent.classList.remove('img-skeleton');

        if (src) {
            const reveal = () => {
                img.classList.remove('opacity-0');
                img.classList.add('opacity-100');
                const fb = parent?.querySelector('.portrait-fallback');
                if (fb) fb.classList.add('hidden');
            };
            const hideOnError = () => {
                img.classList.remove('opacity-100');
                img.classList.add('opacity-0');
                const fb = parent?.querySelector('.portrait-fallback');
                if (fb) fb.classList.remove('hidden');
            };
            img.onload = reveal;
            img.onerror = hideOnError;
            img.src = src;
            if (img.complete && img.naturalWidth > 0) {
                reveal();
            }
        }
    });
}
