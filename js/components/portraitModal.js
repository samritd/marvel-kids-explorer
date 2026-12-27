import { PORTRAIT_DATA } from '../data/media.js';
import { resolvePortraitPair, buildComicFallbackHtml } from '../services/portraits.js';

let isInitialized = false;
let activeRequestToken = 0;

function getModalEls() {
    return {
        modal: document.getElementById('portrait-modal'),
        card: document.getElementById('portrait-modal-card'),
        closeBtn: document.getElementById('portrait-modal-close'),
        charName: document.getElementById('modal-char-name'),
        actorName: document.getElementById('modal-actor-name'),
        comicImg: document.getElementById('modal-comic-img'),
        actorImg: document.getElementById('modal-actor-img'),
        comicFb: document.getElementById('modal-comic-fallback'),
        actorFb: document.getElementById('modal-actor-fallback')
    };
}

export function closePortraitModal() {
    const { modal } = getModalEls();
    if (!modal) return;
    modal.classList.add('hidden');
    activeRequestToken++;
}

/**
 * Opens the Portrait Lightbox modal showing Comic vs Actor side-by-side.
 * Accepts `{ id, name, role, comicUrl, actorUrl, emoji }`.
 * If `comicUrl` or `actorUrl` are omitted, resolves them via Wikipedia service.
 */
export async function openPortraitModal({ id, name, role, comicUrl, actorUrl, emoji } = {}) {
    const els = getModalEls();
    if (!els.modal) return;

    const token = ++activeRequestToken;
    const entry = id ? PORTRAIT_DATA[id] : null;
    const displayEmoji = emoji || '🦸';
    const displayName = name || id || 'ซูเปอร์ฮีโร่';
    const displayRole = role || entry?.actor || '';

    if (els.charName) {
        els.charName.textContent = `${displayEmoji} ${displayName}`;
    }
    if (els.actorName) {
        els.actorName.textContent = displayRole ? `รับบทโดย: ${displayRole}` : '';
    }

    // Reset images and show comic-styled fallbacks immediately
    if (els.comicImg) {
        els.comicImg.classList.add('hidden');
        els.comicImg.removeAttribute('src');
    }
    if (els.actorImg) {
        els.actorImg.classList.add('hidden');
        els.actorImg.removeAttribute('src');
    }
    if (els.comicFb) {
        els.comicFb.classList.remove('hidden');
        els.comicFb.innerHTML = buildComicFallbackHtml(displayEmoji, 'COMICS', '#b45309', displayName);
    }
    if (els.actorFb) {
        els.actorFb.classList.remove('hidden');
        els.actorFb.innerHTML = buildComicFallbackHtml('🎬', 'ACTOR', '#0369a1', displayRole || displayName);
    }

    els.modal.classList.remove('hidden');

    let resolvedComic = comicUrl || null;
    let resolvedActor = actorUrl || null;

    if ((!resolvedComic || !resolvedActor) && id) {
        const pair = await resolvePortraitPair(id);
        if (token !== activeRequestToken) return;
        resolvedComic = resolvedComic || pair.comicUrl;
        resolvedActor = resolvedActor || pair.actorUrl;
        if (!displayRole && pair.actor && els.actorName) {
            els.actorName.textContent = `รับบทโดย: ${pair.actor}`;
        }
    }

    if (resolvedComic && els.comicImg) {
        els.comicImg.onload = () => {
            if (token !== activeRequestToken) return;
            els.comicImg.classList.remove('hidden');
            if (els.comicFb) els.comicFb.classList.add('hidden');
        };
        els.comicImg.onerror = () => {
            els.comicImg.classList.add('hidden');
            if (els.comicFb) els.comicFb.classList.remove('hidden');
        };
        els.comicImg.src = resolvedComic;
    }

    if (resolvedActor && els.actorImg) {
        els.actorImg.onload = () => {
            if (token !== activeRequestToken) return;
            els.actorImg.classList.remove('hidden');
            if (els.actorFb) els.actorFb.classList.add('hidden');
        };
        els.actorImg.onerror = () => {
            els.actorImg.classList.add('hidden');
            if (els.actorFb) els.actorFb.classList.remove('hidden');
        };
        els.actorImg.src = resolvedActor;
    }
}

export function initPortraitModal() {
    if (isInitialized) return;
    isInitialized = true;

    const { modal, card, closeBtn } = getModalEls();

    if (modal) {
        modal.addEventListener('click', () => closePortraitModal());
    }
    if (card) {
        card.addEventListener('click', (e) => e.stopPropagation());
    }
    if (closeBtn) {
        closeBtn.addEventListener('click', () => closePortraitModal());
    }

    // Escape key closes portrait modal
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && modal && !modal.classList.contains('hidden')) {
            closePortraitModal();
        }
    });

    // Delegated handler for any Portrait Pair rendered by buildPortraitPairHtml
    document.addEventListener('click', (e) => {
        const trigger = e.target.closest?.('[data-portrait-trigger="1"]');
        if (!trigger) return;
        const id = trigger.getAttribute('data-portrait-id') || '';
        const name = trigger.getAttribute('data-portrait-name') || '';
        const emoji = trigger.getAttribute('data-portrait-emoji') || '🦸';
        const role = trigger.getAttribute('data-portrait-role') || '';
        const comicImg = trigger.querySelector('img[data-kind="comic"]');
        const actorImg = trigger.querySelector('img[data-kind="actor"]');
        openPortraitModal({
            id,
            name,
            role,
            emoji,
            comicUrl: (comicImg && comicImg.naturalWidth > 0) ? comicImg.src : null,
            actorUrl: (actorImg && actorImg.naturalWidth > 0) ? actorImg.src : null
        });
    });

    document.addEventListener('keydown', (e) => {
        if (e.key !== 'Enter' && e.key !== ' ') return;
        const trigger = e.target.closest?.('[data-portrait-trigger="1"]');
        if (!trigger) return;
        e.preventDefault();
        trigger.click();
    });
}
