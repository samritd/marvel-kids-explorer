import { MOVIE_CHAPTERS } from './data/movies.js';
import { buildPortraitPairHtml, hydrateAllPortraits } from './services/portraits.js';
import { initVideoPlayer, openLockedVideo, closeLockedVideo } from './components/videoPlayer.js';
import { initPortraitModal, openPortraitModal } from './components/portraitModal.js';
import { initMapTab } from './components/mapTab.js';
import { initMoviesTab } from './components/moviesTab.js';
import { initSecretsTab } from './components/secretsTab.js';
import { initEncyclopediaTab } from './components/encyclopediaTab.js';

const TAB_KEYS = ['map', 'movies', 'secrets', 'encyclopedia'];
let toastTimer = null;

function showToast(msg) {
    const box = document.getElementById('toast-box');
    const text = document.getElementById('toast-msg');
    if (!box || !text || !msg) return;
    text.textContent = msg;
    box.classList.remove('hidden');
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
        box.classList.add('hidden');
    }, 2400);
}

function switchTab(tabName) {
    if (!TAB_KEYS.includes(tabName)) return;

    TAB_KEYS.forEach((key) => {
        const sec = document.getElementById(`section-${key}`);
        const btn = document.getElementById(`tab-${key}`);
        const isActive = key === tabName;

        if (sec) {
            sec.classList.toggle('hidden', !isActive);
        }
        if (btn) {
            btn.setAttribute('aria-selected', isActive ? 'true' : 'false');
            if (isActive) {
                btn.classList.add('bg-yellow-400', 'text-slate-950');
                btn.classList.remove('bg-slate-800', 'text-slate-200', 'hover:bg-slate-700');
            } else {
                btn.classList.remove('bg-yellow-400', 'text-slate-950');
                btn.classList.add('bg-slate-800', 'text-slate-200', 'hover:bg-slate-700');
            }
        }
    });

    document.body.classList.toggle('tab-map-active', tabName === 'map');

    window.scrollTo({ top: 0, behavior: 'smooth' });
}

function getTotalWatchCount() {
    if (!Array.isArray(MOVIE_CHAPTERS)) return 0;
    return MOVIE_CHAPTERS.reduce((sum, chapter) => {
        const items = chapter?.movies || chapter?.entries || [];
        return sum + (Array.isArray(items) ? items.length : 0);
    }, 0);
}

function initApp() {
    // 0. Detect embedded iframe mode (e.g. Time-to-Play on iPhone 15)
    try {
        if (window.self !== window.top) {
            document.body.classList.add('is-embedded');
        }
    } catch {
        document.body.classList.add('is-embedded');
    }

    // 0b. Mark Map tab active by default for desktop Theater Mode scoping
    document.body.classList.add('tab-map-active');

    // 1. Initialize shared modals
    initVideoPlayer();
    initPortraitModal();

    // 2. Wire navigation tabs
    TAB_KEYS.forEach((key) => {
        const btn = document.getElementById(`tab-${key}`);
        if (btn) {
            btn.addEventListener('click', () => switchTab(key));
        }
    });

    // 3. Compute dynamic total count of Watch Entries
    const totalWatchCount = getTotalWatchCount();

    // 4. Initialize all 4 tab modules with clean dependency injection
    const mapEl = document.getElementById('section-map');
    const moviesEl = document.getElementById('section-movies');
    const secretsEl = document.getElementById('section-secrets');
    const encyEl = document.getElementById('section-encyclopedia');

    const portraitCallbacks = {
        openLockedVideo,
        openPortraitModal,
        hydrateAllPortraits,
        buildPortraitPairHtml
    };

    if (mapEl) {
        try {
            initMapTab(mapEl, portraitCallbacks);
        } catch (err) {
            console.error('Failed to initialize mapTab:', err);
        }
    }

    if (moviesEl) {
        try {
            initMoviesTab(moviesEl, {
                openLockedVideo,
                onProgressChange: (info) => {
                    if (typeof info === 'string') {
                        showToast(info);
                    } else if (info && typeof info.message === 'string') {
                        showToast(info.message);
                    }
                }
            });
        } catch (err) {
            console.error('Failed to initialize moviesTab:', err);
        }
    }

    if (secretsEl) {
        try {
            initSecretsTab(secretsEl, { totalWatchCount });
        } catch (err) {
            console.error('Failed to initialize secretsTab:', err);
        }
    }

    if (encyEl) {
        try {
            initEncyclopediaTab(encyEl, portraitCallbacks);
        } catch (err) {
            console.error('Failed to initialize encyclopediaTab:', err);
        }
    }

    // Ensure clean state on page hide (stops video if user backgrounds Safari on iPad)
    window.addEventListener('pagehide', () => {
        closeLockedVideo();
    });

    // Register Offline PWA Service Worker on http(s) origins (GitHub Pages / local server)
    if (
        'serviceWorker' in navigator &&
        (window.location.protocol === 'https:' || window.location.protocol === 'http:')
    ) {
        const hadController = Boolean(navigator.serviceWorker.controller);
        let reloading = false;
        navigator.serviceWorker.addEventListener('controllerchange', () => {
            if (!hadController || reloading) return;
            reloading = true;
            window.location.reload();
        });

        window.addEventListener('load', () => {
            navigator.serviceWorker
                .register('./sw.js', { scope: './' })
                .then((reg) => reg.update().catch(() => {}))
                .catch(() => {
                    // Ignore SW registration failure in restricted/private contexts
                });
        });
    }
}

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initApp);
} else {
    initApp();
}
