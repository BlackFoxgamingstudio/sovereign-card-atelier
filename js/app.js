/**
 * app.js — Sovereign Card Atelier Root Router & Application Controller.
 */

import { EDITIONS, normalizeCard } from './catalog.js';
import {
  decodeSharePayload,
  encodeSharePayload,
  escapeHtml,
  mountInteractiveStage,
  populatePrintContainer,
} from './card-renderer.js';
import { verifyAndDiscoverModels } from './gemini-client.js';
import { mountShopView, renderCartDrawer } from './shop.js';
import {
  clearGeminiKeyConfig,
  findCardById,
  getAllShopCards,
  getGeminiKeyConfig,
  getStudioTheme,
  loadCart,
  setGeminiKeyConfig,
  setStudioTheme,
} from './storage.js';
import { mountWizardView } from './wizard.js';

let activeView = 'showcase';
let activeCard = null;
let showcaseStage = null;
let shopCtrl = null;
let cartDrawerCtrl = null;

function updateHeaderStatus() {
  const keyDot = document.getElementById('header-key-dot');
  const keyLabel = document.getElementById('header-key-label');
  const keyCfg = getGeminiKeyConfig();
  if (keyDot) keyDot.classList.toggle('is-ready', Boolean(keyCfg.apiKey));
  if (keyLabel) keyLabel.textContent = keyCfg.apiKey ? 'Gemini Ready' : 'API Key';

  const cartCount = document.getElementById('header-cart-count');
  if (cartCount) {
    const totalQty = loadCart().reduce((s, it) => s + Number(it.qty || 1), 0);
    cartCount.textContent = String(totalQty);
  }

  const themeBtn = document.getElementById('btn-theme-toggle');
  const theme = getStudioTheme();
  if (themeBtn) {
    themeBtn.textContent = theme === 'dark' ? 'Light Mode' : 'Dark Mode';
    themeBtn.setAttribute('aria-pressed', String(theme === 'dark'));
  }
}

function setNavActive(route) {
  document.querySelectorAll('[data-nav-route]').forEach((btn) => {
    const match = btn.dataset.navRoute === route;
    btn.classList.toggle('is-active', match);
    btn.setAttribute('aria-current', match ? 'page' : 'false');
  });
}

async function renderShowcase(cardOverride = null) {
  const root = document.getElementById('app-view-root');
  if (!root) return;
  if (!cardOverride) {
    const all = await getAllShopCards();
    activeCard = normalizeCard(all.find((c) => c.id === 'mom-christmas-casino-2026') || all[0]);
  } else {
    activeCard = normalizeCard(cardOverride);
  }

  // Keep working editable copy for quick personalizer on showcase
  let quickCard = normalizeCard({ ...activeCard });

  root.innerHTML = `
    <div class="hero-banner">
      <div>
        <h2>Hand-Crafted Luxury Cards &middot; Powered by Your Own Gemini API Key</h2>
        <p>Start with our flagship <strong>Merry Christmas, Mom ($150 Casino Edition)</strong> card ready to print tonight, design your own card step-by-step with Gemini AI, and publish directly to the Card Shop.</p>
      </div>
      <div class="hero-actions">
        <button type="button" class="btn btn-primary" id="hero-go-wizard">Design Your Own Card</button>
        <button type="button" class="btn" id="hero-go-shop">Explore Card Shop</button>
      </div>
    </div>

    <div class="showcase-grid">
      <section class="panel-card" aria-label="Featured 3D Card Showcase">
        <div id="showcase-stage"></div>
      </section>

      <aside class="panel-card" aria-label="Quick personalize and print">
        <h3 style="margin:0 0 4px;font-family:var(--font-display-heritage);font-size:21px;font-weight:400;">Quick Personalize &amp; Print</h3>
        <p style="margin:0 0 14px;font-size:12.5px;color:var(--app-text-muted);">Edit Mom&rsquo;s greeting right here or launch the full 6-step Design Wizard to create any card from scratch.</p>

        <div class="field">
          <label for="sc-mom">Recipient Name</label>
          <input class="input" id="sc-mom" type="text" value="${escapeHtml(quickCard.focalName)}"/>
        </div>
        <div class="field">
          <label for="sc-amt">Gift Amount</label>
          <input class="input" id="sc-amt" type="text" value="${escapeHtml(quickCard.passAmount)}"/>
        </div>
        <div class="field">
          <label for="sc-casino">Favorite Casino (Optional)</label>
          <input class="input" id="sc-casino" type="text" placeholder="Leave blank for &ldquo;at the casino&rdquo;"/>
        </div>
        <div class="field">
          <label for="sc-sig">Printed Signature (Optional)</label>
          <input class="input" id="sc-sig" type="text" value="${escapeHtml(quickCard.signature)}" placeholder="Leave blank to sign by hand in pen"/>
        </div>
        <div class="field">
          <span class="field-label">Card Paper Edition</span>
          <div class="grid-2">
            ${EDITIONS.slice(0, 2)
              .map(
                (ed) => `<button type="button" class="choice-btn swatch-chip ${quickCard.edition === ed.id ? 'is-active' : ''}" data-sc-edition="${ed.id}">
                  <span class="swatch-dot" style="background:${ed.swatch};"></span><span>${escapeHtml(ed.name)}</span>
                </button>`
              )
              .join('')}
          </div>
        </div>

        <div style="display:grid;gap:8px;margin-top:10px;">
          <button type="button" class="btn btn-primary" id="sc-print-btn">Print Half-Fold Card (US Letter)</button>
          <button type="button" class="btn" id="sc-open-wizard">Open Full 6-Step Design Wizard</button>
          <button type="button" class="btn" id="sc-share-btn">Copy Shareable Card Link</button>
        </div>
        <div id="sc-status" style="font-size:12px;color:var(--app-success);margin-top:8px;"></div>

        <div style="margin-top:16px;padding:12px;border-radius:12px;background:var(--app-surface-elevated);border:1px solid var(--app-border);font-size:12px;">
          <strong style="display:block;margin-bottom:6px;">Pre-Built Vector Print PDFs (Mom 2026)</strong>
          <div style="display:grid;gap:6px;">
            <a class="btn btn-sm" href="./pdf/Mom_Christmas_Card_2026_Home_HalfFold_USLetter.pdf" target="_blank" rel="noopener">Home Half-Fold PDF (8.5&times;11)</a>
            <a class="btn btn-sm" href="./pdf/Mom_Christmas_Card_2026_ProPrint_5x7_Bleed.pdf" target="_blank" rel="noopener">Commercial 5&times;7 Bleed &amp; Crop PDF</a>
          </div>
        </div>
      </aside>
    </div>
  `;

  const stageEl = document.getElementById('showcase-stage');
  const redrawStage = (preserveView = true) => {
    const view = preserveView && showcaseStage ? showcaseStage.getView() : 'front';
    showcaseStage = mountInteractiveStage(stageEl, quickCard, { initialView: view });
    populatePrintContainer(quickCard);
  };
  redrawStage(false);

  document.getElementById('hero-go-wizard')?.addEventListener('click', () => navigate('wizard', { remixCard: quickCard }));
  document.getElementById('hero-go-shop')?.addEventListener('click', () => navigate('shop'));
  document.getElementById('sc-open-wizard')?.addEventListener('click', () => navigate('wizard', { remixCard: quickCard }));
  document.getElementById('sc-print-btn')?.addEventListener('click', () => {
    populatePrintContainer(quickCard);
    window.print();
  });

  document.getElementById('sc-mom')?.addEventListener('input', (e) => {
    const val = e.target.value.trim() || 'Mom';
    quickCard = normalizeCard({
      ...quickCard,
      focalName: val,
      salutation: `Dear ${val},`,
      passSubtitle: `${val}'s Lucky Night Out`,
      backTitle: `Specially Made For ${val}`,
    });
    redrawStage(true);
  });

  const updateCasinoOrAmount = () => {
    const amt = document.getElementById('sc-amt')?.value.trim() || '$150';
    const casinoRaw = document.getElementById('sc-casino')?.value.trim() || '';
    const casinoPhrase = casinoRaw
      ? (/^(at|in|to)\s+/i.test(casinoRaw) ? casinoRaw : `at ${casinoRaw}`)
      : 'at the casino';
    quickCard = normalizeCard({
      ...quickCard,
      passAmount: amt,
      passDescription: `The ${amt} tucked inside this card has one joyful job: a fun night out ${casinoPhrase} — one of your absolute favorite things to do!`,
      footerLeft: `${(quickCard.focalName || 'MOM').toUpperCase()}'S CASINO NIGHT FUND · ${amt}`,
      letterParagraphs: [
        `Merry Christmas to the very best ${quickCard.focalName || 'Mom'}.`,
        'You spend the whole year looking out for everyone around you and filling our lives with warmth, kindness, and laughter. This Christmas, I wanted your gift to be pure fun — no errands, no practical obligations, just something made strictly for you to enjoy.',
        `The ${amt} inside this card is your official casino fun fund! Since going to the casino is one of your favorite things to do, take it out for a bright, exciting night ${casinoPhrase}, play your favorite machines or tables, treat yourself while you are there, and remember our golden house rule: every penny you win is yours to keep.`,
        'Thank you for everything you do and for being the heart of our family. Wishing you a magical Christmas, a healthy and joyful New Year, and all the luck in the world!',
      ],
    });
    redrawStage(true);
  };
  document.getElementById('sc-amt')?.addEventListener('input', updateCasinoOrAmount);
  document.getElementById('sc-casino')?.addEventListener('input', updateCasinoOrAmount);
  document.getElementById('sc-sig')?.addEventListener('input', (e) => {
    quickCard = normalizeCard({ ...quickCard, signature: e.target.value });
    redrawStage(true);
  });
  document.querySelectorAll('[data-sc-edition]').forEach((b) => {
    b.addEventListener('click', () => {
      document.querySelectorAll('[data-sc-edition]').forEach((x) => x.classList.toggle('is-active', x === b));
      quickCard = normalizeCard({ ...quickCard, edition: b.dataset.scEdition });
      redrawStage(true);
    });
  });

  document.getElementById('sc-share-btn')?.addEventListener('click', async () => {
    const { encoded } = encodeSharePayload(quickCard);
    const url = `${location.origin}${location.pathname}#share=${encoded}`;
    try { await navigator.clipboard.writeText(url); } catch {}
    document.getElementById('sc-status').textContent = 'Shareable card link copied!';
  });
}

function renderWizard(remixCard = null) {
  const root = document.getElementById('app-view-root');
  if (!root) return;
  mountWizardView(root, {
    initialCard: remixCard,
    onPublished: () => {
      navigate('shop');
    },
    onOpenKeyModal: (afterSave) => openApiKeyModal(afterSave),
  });
}

function renderShop() {
  const root = document.getElementById('app-view-root');
  if (!root) return;
  shopCtrl = mountShopView(root, {
    onRemix: (card) => navigate('wizard', { remixCard: card }),
    onDisplayCard: (card) => openDedicatedReader(card),
    onCartUpdated: () => updateHeaderStatus(),
  });
}

function openDedicatedReader(card) {
  activeView = 'reader';
  setNavActive('');
  const root = document.getElementById('app-view-root');
  if (!root) return;
  const clean = normalizeCard(card);
  populatePrintContainer(clean);
  root.innerHTML = `
    <div class="hero-banner">
      <div>
        <h2>${escapeHtml(clean.title)}</h2>
        <p>Designed by <strong>${escapeHtml(clean.creator)}</strong> &middot; Click the cover to open inside &middot; Print ready on standard US Letter</p>
      </div>
      <div class="hero-actions">
        <button type="button" class="btn btn-primary" id="reader-print">Print Half-Fold Card</button>
        <button type="button" class="btn" id="reader-remix">Remix in Wizard</button>
        <button type="button" class="btn" id="reader-shop">Back to Shop</button>
      </div>
    </div>
    <section class="panel-card"><div id="reader-stage"></div></section>
  `;
  mountInteractiveStage(document.getElementById('reader-stage'), clean, { initialView: 'front' });
  document.getElementById('reader-print')?.addEventListener('click', () => { populatePrintContainer(clean); window.print(); });
  document.getElementById('reader-remix')?.addEventListener('click', () => navigate('wizard', { remixCard: clean }));
  document.getElementById('reader-shop')?.addEventListener('click', () => navigate('shop'));
}

async function navigate(route, opts = {}) {
  activeView = route;
  setNavActive(route);
  if (opts.updateHash !== false) {
    history.replaceState(null, '', `#${route}`);
  }
  if (route === 'wizard') renderWizard(opts.remixCard || null);
  else if (route === 'shop') renderShop();
  else await renderShowcase(opts.card || null);
}

/* ============================================================
   API KEY VAULT MODAL
   ============================================================ */
function openApiKeyModal(onAfterSave = null) {
  const modal = document.getElementById('api-key-modal');
  const keyInput = document.getElementById('modal-api-key');
  const proxyInput = document.getElementById('modal-proxy-url');
  const remCheck = document.getElementById('modal-remember-key');
  const statusEl = document.getElementById('modal-key-status');
  if (!modal || !keyInput) return;

  const cfg = getGeminiKeyConfig();
  keyInput.value = cfg.apiKey;
  if (proxyInput) proxyInput.value = cfg.proxyUrl;
  if (remCheck) remCheck.checked = cfg.rememberDevice;
  if (statusEl) statusEl.textContent = cfg.apiKey ? 'A Gemini API key is currently loaded in your browser.' : '';
  modal.hidden = false;

  const saveBtn = document.getElementById('modal-key-save');
  const testBtn = document.getElementById('modal-key-test');
  const clearBtn = document.getElementById('modal-key-clear');

  saveBtn.onclick = () => {
    setGeminiKeyConfig({
      apiKey: keyInput.value,
      rememberDevice: Boolean(remCheck?.checked),
      proxyUrl: proxyInput?.value || '',
    });
    updateHeaderStatus();
    modal.hidden = true;
    if (onAfterSave) onAfterSave();
  };

  testBtn.onclick = async () => {
    setGeminiKeyConfig({
      apiKey: keyInput.value,
      rememberDevice: Boolean(remCheck?.checked),
      proxyUrl: proxyInput?.value || '',
    });
    updateHeaderStatus();
    statusEl.className = 'status-banner is-ok';
    statusEl.textContent = 'Connecting to Google Gemini API...';
    try {
      const info = await verifyAndDiscoverModels(getGeminiKeyConfig());
      statusEl.className = 'status-banner is-ok';
      statusEl.textContent = `Verified! ${info.totalModels} models active (${info.textModels[0]} + ${info.imageModels[0]}).`;
      if (onAfterSave) onAfterSave();
    } catch (err) {
      statusEl.className = 'status-banner is-err';
      statusEl.textContent = err.message;
    }
  };

  clearBtn.onclick = () => {
    clearGeminiKeyConfig();
    keyInput.value = '';
    updateHeaderStatus();
    statusEl.className = 'status-banner is-ok';
    statusEl.textContent = 'Gemini API key cleared from browser storage.';
    if (onAfterSave) onAfterSave();
  };
}

/* ============================================================
   BOOT & HASH ROUTING
   ============================================================ */
async function boot() {
  setStudioTheme(getStudioTheme());
  updateHeaderStatus();

  cartDrawerCtrl = renderCartDrawer({
    onCartChanged: () => updateHeaderStatus(),
    onOrderCompleted: () => {
      if (activeView === 'shop' && shopCtrl) shopCtrl.refresh();
    },
  });

  document.querySelectorAll('[data-nav-route]').forEach((btn) => {
    btn.addEventListener('click', () => navigate(btn.dataset.navRoute));
  });
  document.getElementById('btn-open-key-vault')?.addEventListener('click', () => {
    openApiKeyModal(() => {
      if (activeView === 'wizard') renderWizard();
    });
  });
  document.getElementById('btn-open-cart')?.addEventListener('click', () => cartDrawerCtrl.open());
  document.getElementById('btn-close-cart')?.addEventListener('click', () => cartDrawerCtrl.close());
  document.getElementById('btn-close-qv')?.addEventListener('click', () => {
    document.getElementById('shop-quickview-modal').hidden = true;
  });
  document.getElementById('btn-close-key-modal')?.addEventListener('click', () => {
    document.getElementById('api-key-modal').hidden = true;
  });
  document.getElementById('btn-theme-toggle')?.addEventListener('click', () => {
    setStudioTheme(getStudioTheme() === 'dark' ? 'light' : 'dark');
    updateHeaderStatus();
  });
  document.getElementById('btn-header-print')?.addEventListener('click', () => {
    if (activeCard) populatePrintContainer(activeCard);
    window.print();
  });

  // Check initial URL hash (#showcase, #wizard, #shop, #card=<id>, #share=<b64>)
  const hash = location.hash || '';
  if (hash.startsWith('#share=')) {
    try {
      const shared = decodeSharePayload(hash.slice('#share='.length));
      openDedicatedReader(shared);
      return;
    } catch {}
  } else if (hash.startsWith('#card=')) {
    const found = await findCardById(decodeURIComponent(hash.slice('#card='.length)));
    if (found) {
      openDedicatedReader(found);
      return;
    }
  } else if (hash === '#wizard') {
    navigate('wizard', { updateHash: false });
    return;
  } else if (hash === '#shop') {
    navigate('shop', { updateHash: false });
    return;
  }

  await navigate('showcase', { updateHash: false });
}

boot();
