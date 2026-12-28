/**
 * Marvel Universe Explorer (Kids Edition) — Offline PWA Service Worker
 *
 * Uses strictly relative `./` paths so it works both at domain root and on
 * GitHub Pages subpaths (e.g. `https://<user>.github.io/<repo>/`).
 */

const SHELL_CACHE = 'marvel-kids-shell-v4';
const FONTS_CACHE = 'marvel-kids-fonts-v4';
const WIKI_CACHE = 'marvel-kids-wiki-v4';
const VALID_CACHES = new Set([SHELL_CACHE, FONTS_CACHE, WIKI_CACHE]);

const APP_SHELL_URLS = [
    './',
    './index.html',
    './css/tailwind.generated.css',
    './css/styles.css',
    './manifest.json',
    './icons/icon-192.png',
    './icons/icon-512.png',
    './icons/icon.svg',
    './js/main.js',
    './js/data/heroes.js',
    './js/data/movies.js',
    './js/data/stones.js',
    './js/data/encyclopedia.js',
    './js/data/media.js',
    './js/services/portraits.js',
    './js/components/videoPlayer.js',
    './js/components/portraitModal.js',
    './js/components/mapTab.js',
    './js/components/moviesTab.js',
    './js/components/secretsTab.js',
    './js/components/encyclopediaTab.js'
];

self.addEventListener('install', (event) => {
    event.waitUntil(
        caches.open(SHELL_CACHE)
            .then((cache) => Promise.all(
                APP_SHELL_URLS.map(async (url) => {
                    const response = await fetch(new Request(url, { cache: 'reload' }));
                    if (response && response.ok) {
                        await cache.put(url, response);
                    }
                })
            ))
            .then(() => self.skipWaiting())
    );
});

self.addEventListener('activate', (event) => {
    event.waitUntil(
        caches.keys()
            .then((keys) => Promise.all(
                keys
                    .filter((key) => !VALID_CACHES.has(key))
                    .map((key) => caches.delete(key))
            ))
            .then(() => self.clients.claim())
    );
});

function isYouTubeHost(hostname) {
    return (
        hostname === 'youtube.com' ||
        hostname.endsWith('.youtube.com') ||
        hostname === 'youtube-nocookie.com' ||
        hostname.endsWith('.youtube-nocookie.com') ||
        hostname === 'ytimg.com' ||
        hostname.endsWith('.ytimg.com') ||
        hostname === 'googlevideo.com' ||
        hostname.endsWith('.googlevideo.com')
    );
}

function isGoogleFontsHost(hostname) {
    return hostname === 'fonts.googleapis.com' || hostname === 'fonts.gstatic.com';
}

function isWikipediaHost(hostname) {
    return (
        hostname === 'en.wikipedia.org' ||
        hostname.endsWith('.wikipedia.org') ||
        hostname === 'upload.wikimedia.org' ||
        hostname.endsWith('.wikimedia.org')
    );
}

async function networkFirst(request, cacheName, fallbackUrl) {
    const cache = await caches.open(cacheName);
    try {
        const response = await fetch(request.url, {
            cache: 'no-cache',
            credentials: 'same-origin'
        });
        if (response && response.ok) {
            cache.put(request, response.clone()).catch(() => {});
            return response;
        }
    } catch {
        // Offline or network error -> fall back to cache
    }

    const cached = await cache.match(request);
    if (cached) return cached;

    if (fallbackUrl) {
        const fallback = await cache.match(fallbackUrl);
        if (fallback) return fallback;
    }
    return new Response('', { status: 504, statusText: 'Offline' });
}

async function cacheFirst(request, cacheName, fallbackUrl) {
    const cache = await caches.open(cacheName);
    const cached = await cache.match(request);
    if (cached) return cached;

    try {
        const response = await fetch(request);
        if (response && (response.ok || response.type === 'opaque')) {
            cache.put(request, response.clone()).catch(() => {});
        }
        return response;
    } catch (err) {
        if (fallbackUrl) {
            const fallback = await cache.match(fallbackUrl);
            if (fallback) return fallback;
        }
        throw err;
    }
}

async function staleWhileRevalidate(request, cacheName) {
    const cache = await caches.open(cacheName);
    const cached = await cache.match(request);

    const networkPromise = fetch(request)
        .then((response) => {
            if (response && (response.ok || response.type === 'opaque')) {
                cache.put(request, response.clone()).catch(() => {});
            }
            return response;
        })
        .catch(() => null);

    if (cached) {
        return cached;
    }
    const networkResponse = await networkPromise;
    if (networkResponse) return networkResponse;
    return new Response('', { status: 504, statusText: 'Offline' });
}

self.addEventListener('fetch', (event) => {
    const { request } = event;
    if (request.method !== 'GET') return;

    let url;
    try {
        url = new URL(request.url);
    } catch {
        return;
    }

    // NEVER intercept YouTube / video streams / video thumbnails
    if (isYouTubeHost(url.hostname)) {
        return;
    }

    // Cache-first for Google Fonts
    if (isGoogleFontsHost(url.hostname)) {
        event.respondWith(cacheFirst(request, FONTS_CACHE));
        return;
    }

    // Stale-while-revalidate for Wikipedia API & portrait thumbnails
    if (isWikipediaHost(url.hostname)) {
        event.respondWith(staleWhileRevalidate(request, WIKI_CACHE));
        return;
    }

    // Network-first with offline cache fallback for same-origin App Shell & navigations
    if (url.origin === self.location.origin) {
        const fallback = request.mode === 'navigate' ? './index.html' : null;
        event.respondWith(networkFirst(request, SHELL_CACHE, fallback));
    }
});
