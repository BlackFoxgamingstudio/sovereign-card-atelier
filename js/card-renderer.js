/**
 * card-renderer.js — Universal 4-Panel Luxury Greeting Card Renderer,
 * 3D Interactive Fold Stage, Print Sheet Imposition, and Shareable URL Codec.
 */

import { getEditionSvgPalette, getMotifById } from './artwork-engine.js';

export function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function svgSuit(kind, color) {
  const paths = {
    spade: 'M12 2C9 6 4 9.5 4 13.5C4 16 6 18 8.4 18C9.8 18 10.9 17.3 11.4 16.4L10.3 21H13.7L12.6 16.4C13.1 17.3 14.2 18 15.6 18C18 18 20 16 20 13.5C20 9.5 15 6 12 2Z',
    heart: 'M12 20.5C12 20.5 4 15.1 4 9.4C4 6.5 6.2 4.3 8.9 4.3C10.5 4.3 11.5 5.2 12 6.2C12.5 5.2 13.5 4.3 15.1 4.3C17.8 4.3 20 6.5 20 9.4C20 15.1 12 20.5 12 20.5Z',
    diamond: 'M12 2.2L19.2 12L12 21.8L4.8 12L12 2.2Z',
    club: 'M12 3C9.9 3 8.3 4.6 8.3 6.6C8.3 7.8 8.9 8.9 9.8 9.5C8.9 9.2 8 9.1 7 9.4C5.1 9.9 3.9 11.8 4.4 13.7C4.9 15.6 6.8 16.8 8.7 16.3C10.1 16 11.1 14.9 11.4 13.7L10.4 20.5H13.6L12.6 13.7C12.9 14.9 13.9 16 15.3 16.3C17.2 16.8 19.1 15.6 19.6 13.7C20.1 11.8 18.9 9.9 17 9.4C16 9.1 15.1 9.2 14.2 9.5C15.1 8.9 15.7 7.8 15.7 6.6C15.7 4.6 14.1 3 12 3Z',
    star: 'M12 1.5L14.2 9.8L22.5 12L14.2 14.2L12 22.5L9.8 14.2L1.5 12L9.8 9.8Z',
  };
  return `<svg viewBox="0 0 24 24" style="width:2.7cqw;height:2.7cqw;display:inline-block;vertical-align:middle;" aria-hidden="true"><path d="${paths[kind]}" fill="${color}"/></svg>`;
}

function renderIconStrip(stripId, lightOnDark = false) {
  if (stripId === 'none') return '';
  const gold = lightOnDark ? 'var(--card-gold-bright)' : 'var(--card-gold-deep)';
  const accent = lightOnDark ? 'var(--card-gold-bright)' : 'var(--card-accent)';
  if (stripId === 'stars') {
    return `${svgSuit('star', gold)}${svgSuit('star', accent)}${svgSuit('star', gold)}`;
  }
  if (stripId === 'hearts') {
    return `${svgSuit('heart', accent)}${svgSuit('star', gold)}${svgSuit('heart', accent)}`;
  }
  return `${svgSuit('spade', gold)}${svgSuit('heart', accent)}${svgSuit('club', gold)}${svgSuit('diamond', accent)}`;
}

function renderCornersHtml() {
  const mk = (corner, transform) => `
    <span class="corner ${corner}">
      <svg viewBox="0 0 48 48" aria-hidden="true">
        <g ${transform} fill="none" stroke="var(--card-gold-foil)" stroke-width="1.35" stroke-linecap="round">
          <path d="M4 32V8C4 5.8 5.8 4 8 4H32"/>
          <path d="M8.5 26V10.5C8.5 9.4 9.4 8.5 10.5 8.5H26" stroke-width="0.85" opacity="0.78"/>
          <path d="M4 16C9 16 16 9 16 4" stroke-width="0.95"/>
          <circle cx="10.5" cy="10.5" r="1.4" fill="var(--card-gold-foil)" stroke="none"/>
        </g>
      </svg>
    </span>`;
  return (
    mk('tl', '') +
    mk('tr', 'transform="translate(48,0) scale(-1,1)"') +
    mk('bl', 'transform="translate(0,48) scale(1,-1)"') +
    mk('br', 'transform="translate(48,48) scale(-1,-1)"')
  );
}

function renderBackEmblemSvg() {
  return `
    <svg class="back-emblem-svg" viewBox="0 0 96 96" aria-hidden="true">
      <circle cx="48" cy="48" r="42" fill="none" stroke="var(--card-gold-foil)" stroke-width="1.2"/>
      <circle cx="48" cy="48" r="36" fill="none" stroke="var(--card-gold-foil)" stroke-width="0.6" stroke-dasharray="2.2 2.4"/>
      <path d="M48 16L52.5 43.5L80 48L52.5 52.5L48 80L43.5 52.5L16 48L43.5 43.5Z" fill="var(--card-gold-foil)" opacity="0.22"/>
      <path d="M48 23L51 45L73 48L51 51L48 73L45 51L23 48L45 45Z" fill="none" stroke="var(--card-gold-deep)" stroke-width="1.25"/>
      <circle cx="48" cy="48" r="4.5" fill="var(--card-accent)"/>
      <circle cx="48" cy="48" r="2.0" fill="var(--card-gold-bright)"/>
    </svg>`;
}

function renderFrontArtwork(card) {
  if (card.customFrontArtUrl) {
    return `<img src="${escapeHtml(card.customFrontArtUrl)}" alt="Custom greeting card cover artwork"/>`;
  }
  const motif = getMotifById(card.motifId);
  if (motif.frontAsset) {
    return `<img src="${escapeHtml(motif.frontAsset)}" alt="${escapeHtml(motif.name)}"/>`;
  }
  const palette = getEditionSvgPalette(card.edition);
  return motif.frontSvg ? motif.frontSvg(palette) : '';
}

function renderSwagArtwork(card) {
  if (card.customSwagArtUrl) {
    return `<img src="${escapeHtml(card.customSwagArtUrl)}" alt="Custom inside card botanical accent"/>`;
  }
  const motif = getMotifById(card.motifId);
  if (motif.swagAsset) {
    return `<img src="${escapeHtml(motif.swagAsset)}" alt="${escapeHtml(motif.name)} swag"/>`;
  }
  const palette = getEditionSvgPalette(card.edition);
  return motif.swagSvg ? motif.swagSvg(palette) : '';
}

function renderPanelFrames(card) {
  return `<div class="frame-outer"></div><div class="frame-inner"></div>${renderCornersHtml()}`;
}

export function renderFrontPanelHtml(card, extraClass = '') {
  const star = svgSuit('star', 'var(--card-gold-deep)');
  const strip = renderIconStrip(card.iconStrip, false);
  const medLines = escapeHtml(card.medallionMain || '').replace(/\n/g, '<br/>');
  return `
    <article class="card-face ${extraClass}" data-edition="${escapeHtml(card.edition)}" data-font-pair="${escapeHtml(card.fontPair)}" data-frame="${escapeHtml(card.frameStyle)}" aria-label="Front Cover">
      ${renderPanelFrames(card)}
      <div class="front-art-slot">${renderFrontArtwork(card)}</div>
      <div class="front-header">
        <div class="eyebrow">${star}<span>${escapeHtml(card.eyebrow)}</span>${star}</div>
        <div class="front-title">${escapeHtml(card.frontTitle)}</div>
        <div class="front-focal">${escapeHtml(card.focalName)}</div>
        ${strip ? `<div class="front-rule">${strip}</div>` : ''}
      </div>
      ${
        card.showMedallion
          ? `<div class="medallion">
               <div class="med-ring"></div>
               <div class="med-content">
                 <div class="med-small">${escapeHtml(card.medallionTop)}</div>
                 <div class="med-main">${medLines}</div>
                 ${strip ? `<div class="med-suits">${strip}</div>` : ''}
               </div>
             </div>`
          : ''
      }
    </article>`;
}

export function renderInsideLeftPanelHtml(card, extraClass = '') {
  const starBright = svgSuit('star', 'var(--card-gold-bright)');
  const stripBright = renderIconStrip(card.iconStrip, true);
  const passBlock = card.showPass
    ? `<div>
         <div class="pass-kicker">${escapeHtml(card.passKicker)}</div>
         <div class="casino-pass">
           <div class="casino-pass-inner">
             <div class="pass-badge">${starBright}<span>${escapeHtml(card.passBadge)}</span>${starBright}</div>
             <div class="pass-amount">${escapeHtml(card.passAmount)}</div>
             <div class="pass-subtitle">${escapeHtml(card.passSubtitle)}</div>
             ${stripBright ? `<div class="pass-rule">${stripBright}</div>` : ''}
             <p class="pass-desc">${escapeHtml(card.passDescription)}</p>
             <div class="pass-ledger">
               <div><span class="ledger-lbl">${escapeHtml(card.ledger1Label)}</span><span class="ledger-val">${escapeHtml(card.ledger1Value)}</span></div>
               <div><span class="ledger-lbl">${escapeHtml(card.ledger2Label)}</span><span class="ledger-val">${escapeHtml(card.ledger2Value)}</span></div>
               <div><span class="ledger-lbl">${escapeHtml(card.ledger3Label)}</span><span class="ledger-val">${escapeHtml(card.ledger3Value)}</span></div>
             </div>
           </div>
         </div>
       </div>
       <div class="swag-slot">${renderSwagArtwork(card)}</div>
       <p class="left-toast">${escapeHtml(card.leftToast)}</p>`
    : `<div class="quote-only-panel">
         <div class="swag-slot">${renderSwagArtwork(card)}</div>
         <p class="quote-only-text">${escapeHtml(card.leftToast)}</p>
         <div class="letter-emblem">${renderIconStrip(card.iconStrip, false)}</div>
       </div>`;

  return `
    <article class="card-face ${extraClass}" data-edition="${escapeHtml(card.edition)}" data-font-pair="${escapeHtml(card.fontPair)}" data-frame="${escapeHtml(card.frameStyle)}" aria-label="Inside Left Panel">
      ${renderPanelFrames(card)}
      <div class="pass-wrap">${passBlock}</div>
    </article>`;
}

export function renderInsideRightPanelHtml(card, extraClass = '') {
  const strip = renderIconStrip(card.iconStrip, false);
  const paras = (card.letterParagraphs || [])
    .map((p) => `<p class="letter-p">${escapeHtml(p)}</p>`)
    .join('');
  const sig = (card.signature || '').trim()
    ? `<div class="sig-printed">${escapeHtml(card.signature)}</div>`
    : `<div class="sig-blank" aria-label="Handwritten signature space"></div>`;

  return `
    <article class="card-face ${extraClass}" data-edition="${escapeHtml(card.edition)}" data-font-pair="${escapeHtml(card.fontPair)}" data-frame="${escapeHtml(card.frameStyle)}" aria-label="Inside Right Letter">
      ${renderPanelFrames(card)}
      <div class="letter-wrap">
        ${strip ? `<div class="letter-emblem">${strip}</div>` : ''}
        <h2 class="letter-salutation">${escapeHtml(card.salutation)}</h2>
        ${paras}
        <div class="letter-closing">
          <div class="closing-phrase">${escapeHtml(card.closingPhrase)}</div>
          ${sig}
        </div>
        <div class="letter-foot">
          <span class="foot-left">${escapeHtml(card.footerLeft)}</span>
          <span class="foot-right">${escapeHtml(card.footerRight)}</span>
        </div>
      </div>
    </article>`;
}

export function renderBackPanelHtml(card, extraClass = '') {
  const strip = renderIconStrip(card.iconStrip, false);
  return `
    <article class="card-face ${extraClass}" data-edition="${escapeHtml(card.edition)}" data-font-pair="${escapeHtml(card.fontPair)}" data-frame="${escapeHtml(card.frameStyle)}" aria-label="Back Cover">
      ${renderPanelFrames(card)}
      ${renderBackEmblemSvg()}
      ${strip ? `<div class="back-suits">${strip}</div>` : ''}
      <div class="back-title">${escapeHtml(card.backTitle)}</div>
      <div class="back-year">${escapeHtml(card.backYear)}</div>
      <p class="back-note">${escapeHtml(card.backNote)}</p>
    </article>`;
}

export function renderDuplexSheetsHtml(card) {
  return `
    <div>
      <div class="sheet-caption">Page 1 of 2 &mdash; Outside Spread (Back Cover Left &middot; Front Cover Right)</div>
      <div class="sheet-duplex" data-edition="${escapeHtml(card.edition)}">
        ${renderBackPanelHtml(card, 'sheet-panel back-card-single')}
        ${renderFrontPanelHtml(card, 'sheet-panel')}
      </div>
    </div>
    <div>
      <div class="sheet-caption">Page 2 of 2 &mdash; Inside Spread (Keepsake Left &middot; Letter Right)</div>
      <div class="sheet-duplex" data-edition="${escapeHtml(card.edition)}">
        ${renderInsideLeftPanelHtml(card, 'sheet-panel')}
        ${renderInsideRightPanelHtml(card, 'sheet-panel')}
      </div>
    </div>`;
}

export function populatePrintContainer(card) {
  const p1 = document.getElementById('print-page-1');
  const p2 = document.getElementById('print-page-2');
  if (!p1 || !p2) return;
  p1.setAttribute('data-edition', card.edition);
  p2.setAttribute('data-edition', card.edition);
  p1.innerHTML =
    renderBackPanelHtml(card, 'back-card-single') +
    renderFrontPanelHtml(card, '');
  p2.innerHTML =
    renderInsideLeftPanelHtml(card, '') +
    renderInsideRightPanelHtml(card, '');
}

/**
 * Renders a complete interactive 3D card stage with Front / Open Inside / Back / Print Sheets tabs.
 */
export function mountInteractiveStage(container, card, { initialView = 'front', onViewChange = null } = {}) {
  let currentView = initialView;
  let mobileSub = 'pass';

  container.innerHTML = `
    <div class="stage-controls">
      <div class="pill-row" role="tablist" aria-label="Card stage view">
        <button type="button" class="nav-pill" data-stage-view="front" role="tab">Front Cover</button>
        <button type="button" class="nav-pill" data-stage-view="inside" role="tab">Open Inside</button>
        <button type="button" class="nav-pill" data-stage-view="back" role="tab">Back Cover</button>
        <button type="button" class="nav-pill" data-stage-view="sheets" role="tab">Print Sheets</button>
      </div>
      <span class="stage-hint" data-stage-hint>Click the card cover to open inside</span>
    </div>
    <div class="pill-row" data-mobile-sub hidden style="margin-bottom:12px;">
      <button type="button" class="nav-pill is-active" data-msub="pass">Inside Left</button>
      <button type="button" class="nav-pill" data-msub="letter">Inside Right</button>
    </div>
    <div class="scene-3d" data-stage-3d>
      <div class="book-wrap" data-book-wrap data-mobile-view="front">
        ${renderInsideRightPanelHtml(card, 'inside-right-base')}
        <div class="cover-leaf" data-cover-leaf tabindex="0" role="button" aria-label="Open or close greeting card">
          ${renderFrontPanelHtml(card, 'leaf-side leaf-front')}
          ${renderInsideLeftPanelHtml(card, 'leaf-side leaf-inside-left')}
        </div>
      </div>
    </div>
    <div class="back-stage-wrap" data-stage-back hidden>
      ${renderBackPanelHtml(card, 'back-card-single')}
    </div>
    <div class="sheet-preview-stack" data-stage-sheets hidden>
      ${renderDuplexSheetsHtml(card)}
    </div>
  `;

  const bookWrap = container.querySelector('[data-book-wrap]');
  const coverLeaf = container.querySelector('[data-cover-leaf]');
  const stage3d = container.querySelector('[data-stage-3d]');
  const stageBack = container.querySelector('[data-stage-back]');
  const stageSheets = container.querySelector('[data-stage-sheets]');
  const hint = container.querySelector('[data-stage-hint]');
  const mobileBar = container.querySelector('[data-mobile-sub]');

  function applyView(v) {
    currentView = v;
    container.querySelectorAll('[data-stage-view]').forEach((btn) => {
      const active = btn.dataset.stageView === v;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-selected', String(active));
    });
    stage3d.hidden = v === 'back' || v === 'sheets';
    stageBack.hidden = v !== 'back';
    stageSheets.hidden = v !== 'sheets';

    const isOpen = v === 'inside';
    bookWrap.classList.toggle('is-open', isOpen);
    if (isOpen) {
      bookWrap.dataset.mobileView = mobileSub;
      mobileBar.hidden = window.innerWidth > 920;
      hint.textContent = 'Inside spread open — click cover edge to close';
    } else if (v === 'front') {
      bookWrap.dataset.mobileView = 'front';
      mobileBar.hidden = true;
      hint.textContent = 'Click the card cover to open inside';
    } else if (v === 'back') {
      mobileBar.hidden = true;
      hint.textContent = 'Back cover colophon & maker seal';
    } else {
      mobileBar.hidden = true;
      hint.textContent = '2-page US Letter Landscape duplex imposition';
    }
    if (onViewChange) onViewChange(v);
  }

  coverLeaf.addEventListener('click', () => applyView(currentView === 'inside' ? 'front' : 'inside'));
  coverLeaf.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      applyView(currentView === 'inside' ? 'front' : 'inside');
    }
  });
  container.querySelectorAll('[data-stage-view]').forEach((btn) => {
    btn.addEventListener('click', () => applyView(btn.dataset.stageView));
  });
  mobileBar.querySelectorAll('[data-msub]').forEach((btn) => {
    btn.addEventListener('click', () => {
      mobileSub = btn.dataset.msub;
      mobileBar.querySelectorAll('[data-msub]').forEach((b) => b.classList.toggle('is-active', b === btn));
      bookWrap.dataset.mobileView = mobileSub;
    });
  });

  applyView(currentView);
  return {
    getView: () => currentView,
    setView: applyView,
  };
}

/**
 * Portable URL Share Codec (#share=<base64url JSON>).
 * Omits oversized custom binary images to stay safe inside browser URL length limits.
 */
export function encodeSharePayload(card) {
  const portable = { ...card };
  let strippedCustomArt = false;
  if (portable.customFrontArtUrl && portable.customFrontArtUrl.length > 16000) {
    portable.customFrontArtUrl = '';
    strippedCustomArt = true;
  }
  if (portable.customSwagArtUrl && portable.customSwagArtUrl.length > 16000) {
    portable.customSwagArtUrl = '';
    strippedCustomArt = true;
  }
  const bytes = new TextEncoder().encode(JSON.stringify(portable));
  let bin = '';
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  const b64 = btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  return { encoded: b64, strippedCustomArt };
}

export function decodeSharePayload(encoded) {
  const padded = encoded.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((encoded.length + 3) % 4);
  const bin = atob(padded);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return JSON.parse(new TextDecoder().decode(bytes));
}
