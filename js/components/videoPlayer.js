/**
 * Kid-Safe Locked Video Player (ADR 0002)
 *
 * Security & Safety Guarantees:
 * - Uses `https://www.youtube-nocookie.com` exclusively.
 * - Explicitly sets `sandbox="allow-scripts allow-same-origin allow-presentation"`
 *   (popups and top-level navigation are strictly omitted).
 * - Disables native YouTube controls, keyboard shortcuts, annotations, related shelf, and fullscreen
 *   (`controls: 0, rel: 0, modestbranding: 1, disablekb: 1, fs: 0, iv_load_policy: 3, playsinline: 1`).
 * - Permanent transparent click-blocker overlay covers 100% of the iframe during playback.
 * - Opaque comic Poster Shield covers 100% of the iframe on UNSTARTED, PAUSED, ENDED, or ERROR.
 * - Zero external links or YouTube watch URLs anywhere.
 */

const SANDBOX_POLICY = 'allow-scripts allow-same-origin allow-presentation';
const YT_NOCOOKIE_HOST = 'https://www.youtube-nocookie.com';
const YT_IFRAME_API_SRC = 'https://www.youtube.com/iframe_api';
const LANDSCAPE_FULLFRAME_QUERY = '(orientation: landscape) and (max-height: 540px)';
const HUD_AUTO_HIDE_MS = 3000;

let isInitialized = false;
let ytApiPromise = null;
let playerInstance = null;
let progressTimer = null;
let hudHideTimer = null;
let landscapeQuery = null;
let currentClip = null;
let isPlayerReady = false;
let isPlaying = false;
let isMuted = false;
let isSeeking = false;
let iframeSeq = 0;

function getEls() {
    return {
        modal: document.getElementById('locked-video-modal'),
        dialog: document.getElementById('vp-dialog'),
        header: document.querySelector('#vp-dialog .vp-header'),
        controls: document.querySelector('#vp-dialog .vp-controls'),
        badge: document.getElementById('vp-badge'),
        title: document.getElementById('vp-title'),
        subtitle: document.getElementById('vp-subtitle'),
        iframeHost: document.getElementById('vp-iframe-host'),
        clickBlocker: document.getElementById('vp-click-blocker'),
        posterShield: document.getElementById('vp-poster-shield'),
        posterImg: document.getElementById('vp-poster-img'),
        shieldEmoji: document.getElementById('vp-shield-emoji'),
        shieldHeading: document.getElementById('vp-shield-heading'),
        shieldMessage: document.getElementById('vp-shield-message'),
        shieldActions: document.getElementById('vp-shield-actions'),
        progressBar: document.getElementById('vp-progress-bar'),
        timeCurrent: document.getElementById('vp-time-current'),
        timeTotal: document.getElementById('vp-time-total'),
        btnPlayPause: document.getElementById('vp-btn-playpause'),
        btnRewind: document.getElementById('vp-btn-rewind'),
        btnReplay: document.getElementById('vp-btn-replay'),
        btnMute: document.getElementById('vp-btn-mute'),
        btnClose: document.getElementById('vp-btn-close'),
        btnCloseTop: document.getElementById('vp-btn-close-top')
    };
}

function getLandscapeQuery() {
    if (!landscapeQuery && typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
        landscapeQuery = window.matchMedia(LANDSCAPE_FULLFRAME_QUERY);
    }
    return landscapeQuery;
}

function isLandscapeFullFrame() {
    const mq = getLandscapeQuery();
    if (mq) return mq.matches;
    return typeof window !== 'undefined' && window.innerWidth > window.innerHeight && window.innerHeight <= 540;
}

function clearHudTimer() {
    if (hudHideTimer) {
        clearTimeout(hudHideTimer);
        hudHideTimer = null;
    }
}

function showHud({ autoHide = true } = {}) {
    clearHudTimer();
    const { modal } = getEls();
    if (modal) {
        modal.classList.remove('vp-hud-hidden');
    }
    if (autoHide && isPlaying && !isSeeking && isLandscapeFullFrame()) {
        hudHideTimer = setTimeout(() => hideHud(), HUD_AUTO_HIDE_MS);
    }
}

function hideHud() {
    clearHudTimer();
    if (!isPlaying || isSeeking || !isLandscapeFullFrame()) return;
    const { modal } = getEls();
    if (modal) {
        modal.classList.add('vp-hud-hidden');
    }
}

function sanitizeYtId(raw) {
    const id = String(raw || '').trim();
    return /^[A-Za-z0-9_-]{6,20}$/.test(id) ? id : '';
}

function formatTime(seconds) {
    const s = Math.max(0, Math.floor(Number(seconds) || 0));
    const mins = Math.floor(s / 60);
    const secs = s % 60;
    return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
}

function getSafeOrigin() {
    try {
        const protocol = window.location.protocol;
        if (protocol === 'http:' || protocol === 'https:') {
            const origin = window.location.origin;
            if (origin && origin !== 'null') {
                return origin;
            }
        }
    } catch {
        // Ignore
    }
    return '';
}

/**
 * Lazily and safely loads the YouTube IFrame Player API once.
 */
function loadYouTubeIframeApi() {
    if (window.YT && typeof window.YT.Player === 'function') {
        return Promise.resolve(window.YT);
    }
    if (ytApiPromise) return ytApiPromise;

    ytApiPromise = new Promise((resolve, reject) => {
        const timeoutId = setTimeout(() => {
            ytApiPromise = null;
            reject(new Error('YouTube IFrame API load timeout'));
        }, 12000);

        const prevReady = window.onYouTubeIframeAPIReady;
        window.onYouTubeIframeAPIReady = () => {
            clearTimeout(timeoutId);
            if (typeof prevReady === 'function') {
                try { prevReady(); } catch { /* ignore */ }
            }
            resolve(window.YT);
        };

        const existing = document.querySelector(`script[src="${YT_IFRAME_API_SRC}"]`);
        if (!existing) {
            const tag = document.createElement('script');
            tag.src = YT_IFRAME_API_SRC;
            tag.async = true;
            tag.onerror = () => {
                clearTimeout(timeoutId);
                ytApiPromise = null;
                reject(new Error('Failed to load YouTube IFrame API'));
            };
            document.head.appendChild(tag);
        }
    });

    return ytApiPromise;
}

function stopProgressPolling() {
    if (progressTimer) {
        clearInterval(progressTimer);
        progressTimer = null;
    }
}

function updateProgressUI() {
    const els = getEls();
    if (!playerInstance || !isPlayerReady || isSeeking) return;
    try {
        const cur = typeof playerInstance.getCurrentTime === 'function' ? playerInstance.getCurrentTime() : 0;
        const dur = typeof playerInstance.getDuration === 'function' ? playerInstance.getDuration() : 0;
        if (els.timeCurrent) els.timeCurrent.textContent = formatTime(cur);
        if (els.timeTotal) els.timeTotal.textContent = formatTime(dur);
        if (els.progressBar && dur > 0) {
            els.progressBar.max = String(Math.floor(dur));
            els.progressBar.value = String(Math.min(dur, cur));
        }
    } catch {
        // Ignore transient player API errors
    }
}

function startProgressPolling() {
    stopProgressPolling();
    updateProgressUI();
    progressTimer = setInterval(updateProgressUI, 250);
}

function updatePlayPauseButton() {
    const { btnPlayPause } = getEls();
    if (!btnPlayPause) return;
    btnPlayPause.textContent = isPlaying ? '⏸ หยุด' : '▶ เล่น';
}

function updateMuteButton() {
    const { btnMute } = getEls();
    if (!btnMute) return;
    btnMute.textContent = isMuted ? '🔇 เงียบ' : '🔊 เสียง';
}

function hidePosterShield() {
    const { posterShield } = getEls();
    if (posterShield) {
        posterShield.classList.add('vp-shield-hidden');
    }
}

/**
 * Shows the opaque comic Poster Shield covering 100% of the iframe.
 * mode: 'unstarted' | 'paused' | 'ended' | 'error'
 */
function showPosterShield(mode) {
    const els = getEls();
    if (!els.posterShield) return;

    els.posterShield.classList.remove('vp-shield-hidden');

    const emoji = currentClip?.emoji || '🎬';
    const title = currentClip?.title || 'คลิปซูเปอร์ฮีโร่มาเวล';

    if (els.shieldEmoji) {
        els.shieldEmoji.textContent = mode === 'error' ? '🛡️' : emoji;
    }

    if (els.shieldActions) {
        els.shieldActions.innerHTML = '';
    }

    if (mode === 'paused') {
        if (els.shieldHeading) els.shieldHeading.textContent = 'พักคลิปไว้ชั่วคราว';
        if (els.shieldMessage) els.shieldMessage.textContent = title;
        const resumeBtn = document.createElement('button');
        resumeBtn.type = 'button';
        resumeBtn.className = 'comic-btn touch-target min-h-[40px] sm:min-h-[48px] bg-yellow-400 hover:bg-yellow-300 text-slate-950 font-comic font-extrabold px-4 py-2 text-xs sm:px-6 sm:py-3 sm:text-base rounded-xl sm:rounded-2xl whitespace-nowrap';
        resumeBtn.textContent = '▶ เล่นต่อ';
        resumeBtn.addEventListener('click', () => playClip());
        els.shieldActions?.appendChild(resumeBtn);
    } else if (mode === 'ended') {
        if (els.shieldHeading) els.shieldHeading.textContent = 'ดูจบแล้ว! สนุกไหม?';
        if (els.shieldMessage) els.shieldMessage.textContent = title;

        const replayBtn = document.createElement('button');
        replayBtn.type = 'button';
        replayBtn.className = 'comic-btn touch-target min-h-[40px] sm:min-h-[48px] bg-yellow-400 hover:bg-yellow-300 text-slate-950 font-comic font-extrabold px-4 py-2 text-xs sm:px-6 sm:py-3 sm:text-base rounded-xl sm:rounded-2xl whitespace-nowrap';
        replayBtn.textContent = '🔄 ดูซ้ำอีกครั้ง';
        replayBtn.addEventListener('click', () => replayClip());

        const closeBtn = document.createElement('button');
        closeBtn.type = 'button';
        closeBtn.className = 'comic-btn touch-target min-h-[40px] sm:min-h-[48px] bg-slate-800 hover:bg-slate-700 text-white font-comic font-bold px-3.5 py-2 text-xs sm:px-5 sm:py-3 sm:text-base rounded-xl sm:rounded-2xl whitespace-nowrap';
        closeBtn.textContent = '✖ ปิดหน้าต่าง';
        closeBtn.addEventListener('click', () => closeLockedVideo());

        els.shieldActions?.appendChild(replayBtn);
        els.shieldActions?.appendChild(closeBtn);
    } else if (mode === 'error') {
        if (els.shieldHeading) {
            els.shieldHeading.textContent = 'คลิปนี้เปิดดูในบ้านนี้ไม่ได้ ลองเลือกคลิปอื่นดูนะ!';
        }
        if (els.shieldMessage) {
            els.shieldMessage.textContent = 'คลิปนี้ถูกเจ้าของปิดการเล่นในหน้าเว็บ หรืออินเทอร์เน็ตขัดข้อง ลองกดลองใหม่หรือเลือกดูคลิปฮีโร่เรื่องอื่นได้เลย!';
        }

        const retryBtn = document.createElement('button');
        retryBtn.type = 'button';
        retryBtn.className = 'comic-btn touch-target min-h-[40px] sm:min-h-[48px] bg-yellow-400 hover:bg-yellow-300 text-slate-950 font-comic font-extrabold px-3.5 py-2 text-xs sm:px-5 sm:py-3 sm:text-base rounded-xl sm:rounded-2xl whitespace-nowrap';
        retryBtn.textContent = '🔄 ลองใหม่อีกครั้ง';
        retryBtn.addEventListener('click', () => {
            if (currentClip) mountLockedIframe(currentClip);
        });

        const closeBtn = document.createElement('button');
        closeBtn.type = 'button';
        closeBtn.className = 'comic-btn touch-target min-h-[40px] sm:min-h-[48px] bg-rose-600 hover:bg-rose-500 text-white font-comic font-bold px-3.5 py-2 text-xs sm:px-5 sm:py-3 sm:text-base rounded-xl sm:rounded-2xl whitespace-nowrap';
        closeBtn.textContent = '✖ ปิดหน้าต่าง';
        closeBtn.addEventListener('click', () => closeLockedVideo());

        els.shieldActions?.appendChild(retryBtn);
        els.shieldActions?.appendChild(closeBtn);
    } else {
        // 'unstarted' / ready-to-play state
        if (els.shieldHeading) els.shieldHeading.textContent = title;
        if (els.shieldMessage) els.shieldMessage.textContent = 'แตะปุ่มด้านล่างเพื่อเริ่มเล่นในโรงหนังปลอดภัยสำหรับเด็ก';

        const startBtn = document.createElement('button');
        startBtn.type = 'button';
        startBtn.className = 'comic-btn touch-target min-h-[40px] sm:min-h-[48px] bg-yellow-400 hover:bg-yellow-300 text-slate-950 font-comic font-extrabold px-4 py-2 text-xs sm:px-6 sm:py-3 sm:text-base rounded-xl sm:rounded-2xl whitespace-nowrap';
        startBtn.textContent = '▶ เริ่มเล่นคลิป';
        startBtn.addEventListener('click', () => playClip());
        els.shieldActions?.appendChild(startBtn);
    }
}

function destroyPlayer() {
    stopProgressPolling();
    clearHudTimer();
    isPlayerReady = false;
    isPlaying = false;
    isSeeking = false;
    updatePlayPauseButton();

    if (playerInstance) {
        try {
            if (typeof playerInstance.stopVideo === 'function') playerInstance.stopVideo();
            if (typeof playerInstance.destroy === 'function') playerInstance.destroy();
        } catch {
            // Ignore cleanup errors
        }
        playerInstance = null;
    }

    const { modal, iframeHost, progressBar, timeCurrent, timeTotal } = getEls();
    if (modal) modal.classList.remove('vp-hud-hidden');
    if (iframeHost) iframeHost.innerHTML = '';
    if (progressBar) {
        progressBar.value = '0';
        progressBar.max = '100';
    }
    if (timeCurrent) timeCurrent.textContent = '0:00';
    if (timeTotal) timeTotal.textContent = '0:00';
}

function enforceSandboxOnIframe(iframe) {
    if (!iframe) return;
    iframe.setAttribute('sandbox', SANDBOX_POLICY);
    iframe.removeAttribute('allowfullscreen');
}

async function mountLockedIframe(clip) {
    destroyPlayer();

    const els = getEls();
    if (!els.iframeHost) return;

    const cleanId = sanitizeYtId(clip.ytId);
    if (!cleanId) {
        showPosterShield('error');
        showHud({ autoHide: false });
        return;
    }

    // Set Poster Shield thumbnail
    if (els.posterImg) {
        els.posterImg.classList.add('hidden');
        els.posterImg.onload = () => els.posterImg.classList.remove('hidden');
        els.posterImg.onerror = () => els.posterImg.classList.add('hidden');
        els.posterImg.src = `https://i.ytimg.com/vi/${cleanId}/hqdefault.jpg`;
    }

    showPosterShield('unstarted');

    const origin = getSafeOrigin();
    const params = new URLSearchParams({
        enablejsapi: '1',
        controls: '0',
        rel: '0',
        modestbranding: '1',
        disablekb: '1',
        fs: '0',
        iv_load_policy: '3',
        playsinline: '1',
        hl: 'en',
        cc_lang_pref: 'en'
    });
    if (origin) {
        params.set('origin', origin);
    }

    // Create sandboxed iframe BEFORE setting src so sandbox policy is active from initial navigation
    const iframe = document.createElement('iframe');
    iframe.id = `vp-locked-iframe-${++iframeSeq}`;
    iframe.className = 'w-full h-full';
    iframe.setAttribute('title', clip.title || 'Kid-Safe Marvel Video');
    iframe.setAttribute('referrerpolicy', 'strict-origin-when-cross-origin');
    iframe.setAttribute('allow', 'autoplay; encrypted-media; picture-in-picture');
    enforceSandboxOnIframe(iframe);
    iframe.src = `${YT_NOCOOKIE_HOST}/embed/${cleanId}?${params.toString()}`;

    els.iframeHost.appendChild(iframe);

    try {
        const YT = await loadYouTubeIframeApi();
        // Verify clip hasn't been closed or swapped while API loaded
        if (!currentClip || sanitizeYtId(currentClip.ytId) !== cleanId) return;
        if (!document.getElementById(iframe.id)) return;

        const playerVars = {
            controls: 0,
            rel: 0,
            modestbranding: 1,
            disablekb: 1,
            fs: 0,
            iv_load_policy: 3,
            playsinline: 1,
            hl: 'en',
            cc_lang_pref: 'en'
        };
        if (origin) {
            playerVars.origin = origin;
        }

        playerInstance = new YT.Player(iframe, {
            host: YT_NOCOOKIE_HOST,
            playerVars,
            events: {
                onReady: (event) => {
                    isPlayerReady = true;
                    try {
                        const activeIframe = event.target.getIframe?.() || iframe;
                        enforceSandboxOnIframe(activeIframe);
                        isMuted = Boolean(event.target.isMuted?.());
                        updateMuteButton();
                        updateProgressUI();
                    } catch {
                        // Ignore
                    }
                },
                onStateChange: (event) => {
                    const state = event.data;
                    const PS = YT.PlayerState || {
                        UNSTARTED: -1,
                        ENDED: 0,
                        PLAYING: 1,
                        PAUSED: 2,
                        BUFFERING: 3,
                        CUED: 5
                    };

                    if (state === PS.PLAYING) {
                        isPlaying = true;
                        hidePosterShield();
                        updatePlayPauseButton();
                        startProgressPolling();
                        showHud({ autoHide: true });
                    } else if (state === PS.PAUSED) {
                        isPlaying = false;
                        showPosterShield('paused');
                        updatePlayPauseButton();
                        stopProgressPolling();
                        updateProgressUI();
                        showHud({ autoHide: false });
                    } else if (state === PS.ENDED) {
                        isPlaying = false;
                        showPosterShield('ended');
                        updatePlayPauseButton();
                        stopProgressPolling();
                        updateProgressUI();
                        showHud({ autoHide: false });
                    } else if (state === PS.UNSTARTED || state === PS.CUED) {
                        isPlaying = false;
                        showPosterShield('unstarted');
                        updatePlayPauseButton();
                        showHud({ autoHide: false });
                    }
                },
                onError: () => {
                    // Covers Error 101, 150, 153 (embed disabled) and playback failures
                    isPlaying = false;
                    stopProgressPolling();
                    updatePlayPauseButton();
                    showPosterShield('error');
                    showHud({ autoHide: false });
                }
            }
        });
    } catch {
        // Offline or YouTube API blocked
        isPlaying = false;
        showPosterShield('error');
        showHud({ autoHide: false });
    }
}

function playClip() {
    if (!playerInstance || !isPlayerReady) return;
    try {
        playerInstance.playVideo();
    } catch {
        showPosterShield('error');
    }
}

function pauseClip() {
    if (!playerInstance || !isPlayerReady) return;
    try {
        playerInstance.pauseVideo();
    } catch {
        // Ignore
    }
}

function togglePlayPause() {
    if (isPlaying) {
        pauseClip();
    } else {
        playClip();
    }
}

function rewind10Seconds() {
    if (!playerInstance || !isPlayerReady) return;
    try {
        const cur = playerInstance.getCurrentTime?.() || 0;
        const target = Math.max(0, cur - 10);
        playerInstance.seekTo(target, true);
        updateProgressUI();
    } catch {
        // Ignore
    }
}

function replayClip() {
    if (!playerInstance || !isPlayerReady) {
        if (currentClip) mountLockedIframe(currentClip);
        return;
    }
    try {
        playerInstance.seekTo(0, true);
        playerInstance.playVideo();
    } catch {
        showPosterShield('error');
    }
}

function toggleMute() {
    if (!playerInstance || !isPlayerReady) return;
    try {
        if (playerInstance.isMuted?.()) {
            playerInstance.unMute();
            isMuted = false;
        } else {
            playerInstance.mute();
            isMuted = true;
        }
        updateMuteButton();
    } catch {
        // Ignore
    }
}

/**
 * Opens the Kid-Safe Locked Video Player modal for a given clip.
 */
export function openLockedVideo({ title, subtitle, ytId, badge, emoji } = {}) {
    const els = getEls();
    if (!els.modal) return;

    currentClip = {
        title: title || 'คลิปซูเปอร์ฮีโร่มาเวล',
        subtitle: subtitle || '',
        ytId: ytId || '',
        badge: badge || '🛡️ โรงหนังปลอดภัยสำหรับเด็ก (EN)',
        emoji: emoji || '🎬'
    };

    if (els.badge) els.badge.textContent = currentClip.badge;
    if (els.title) els.title.textContent = `${currentClip.emoji} ${currentClip.title}`;
    if (els.subtitle) {
        els.subtitle.textContent = currentClip.subtitle;
        els.subtitle.classList.toggle('hidden', !currentClip.subtitle);
    }

    isMuted = false;
    updateMuteButton();

    els.modal.classList.remove('hidden');
    showHud({ autoHide: false });
    mountLockedIframe(currentClip);
}

/**
 * Closes the Kid-Safe Locked Video Player modal and destroys the sandboxed iframe.
 */
export function closeLockedVideo() {
    const { modal } = getEls();
    clearHudTimer();
    currentClip = null;
    destroyPlayer();
    if (modal) {
        modal.classList.remove('vp-hud-hidden');
        modal.classList.add('hidden');
    }
}

/**
 * Initializes event listeners for the Kid-Safe Locked Video Player modal.
 */
export function initVideoPlayer() {
    if (isInitialized) return;
    isInitialized = true;

    const els = getEls();

    els.btnClose?.addEventListener('click', () => closeLockedVideo());
    els.btnCloseTop?.addEventListener('click', () => closeLockedVideo());
    els.modal?.addEventListener('click', () => closeLockedVideo());
    els.dialog?.addEventListener('click', (e) => e.stopPropagation());

    // Permanent click-blocker: toggles HUD in landscape full-frame while playing,
    // otherwise toggles play/pause safely via JS API
    els.clickBlocker?.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        if (isLandscapeFullFrame() && isPlaying) {
            if (els.modal?.classList.contains('vp-hud-hidden')) {
                showHud({ autoHide: true });
            } else {
                hideHud();
            }
            return;
        }
        togglePlayPause();
    });

    els.btnPlayPause?.addEventListener('click', () => togglePlayPause());
    els.btnRewind?.addEventListener('click', () => rewind10Seconds());
    els.btnReplay?.addEventListener('click', () => replayClip());
    els.btnMute?.addEventListener('click', () => toggleMute());

    // Reset auto-hide timer when interacting with HUD header/controls while playing in landscape
    const resetHudOnControlInteraction = (e) => {
        const target = e.target;
        if (!(target instanceof Element)) return;
        if (target.closest('#vp-progress-bar')) return;
        if (target.closest('#vp-btn-close, #vp-btn-close-top')) return;
        if (target.closest('#vp-btn-playpause') && isPlaying) return;
        if (isPlaying && isLandscapeFullFrame()) {
            showHud({ autoHide: true });
        }
    };
    els.controls?.addEventListener('pointerdown', resetHudOnControlInteraction);
    els.controls?.addEventListener('click', resetHudOnControlInteraction);
    els.header?.addEventListener('pointerdown', resetHudOnControlInteraction);
    els.header?.addEventListener('click', resetHudOnControlInteraction);

    // Scrubbable progress slider
    if (els.progressBar) {
        els.progressBar.addEventListener('pointerdown', () => {
            isSeeking = true;
            showHud({ autoHide: false });
        });
        els.progressBar.addEventListener('input', () => {
            if (els.timeCurrent) {
                els.timeCurrent.textContent = formatTime(els.progressBar.value);
            }
            showHud({ autoHide: false });
        });
        els.progressBar.addEventListener('change', () => {
            isSeeking = false;
            if (playerInstance && isPlayerReady) {
                try {
                    playerInstance.seekTo(Number(els.progressBar.value) || 0, true);
                } catch {
                    // Ignore
                }
            }
            showHud({ autoHide: true });
        });
        els.progressBar.addEventListener('pointerup', () => {
            isSeeking = false;
            showHud({ autoHide: true });
        });
        els.progressBar.addEventListener('pointercancel', () => {
            isSeeking = false;
            showHud({ autoHide: true });
        });
    }

    // Keep HUD state synchronized when rotating between portrait and short landscape
    const handleLandscapeChange = (e) => {
        const matches = typeof e?.matches === 'boolean' ? e.matches : isLandscapeFullFrame();
        if (!els.modal || els.modal.classList.contains('hidden')) {
            clearHudTimer();
            els.modal?.classList.remove('vp-hud-hidden');
            return;
        }
        if (matches) {
            showHud({ autoHide: isPlaying });
        } else {
            clearHudTimer();
            els.modal.classList.remove('vp-hud-hidden');
        }
    };
    const mq = getLandscapeQuery();
    if (mq) {
        if (typeof mq.addEventListener === 'function') {
            mq.addEventListener('change', handleLandscapeChange);
        } else if (typeof mq.addListener === 'function') {
            mq.addListener(handleLandscapeChange);
        }
    }

    // Escape key closes video modal
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && els.modal && !els.modal.classList.contains('hidden')) {
            closeLockedVideo();
        }
    });
}
