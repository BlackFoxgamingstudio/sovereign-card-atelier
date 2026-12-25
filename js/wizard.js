/**
 * wizard.js — Detailed 6-Step Card Design Wizard with BYOK Gemini Studio +
 * Real-Time 3D Interactive Preview + Shop Publishing.
 */

import { MOTIFS, decontaminatePaperImage } from './artwork-engine.js';
import { EDITIONS, FONT_PAIRS, ICON_STRIPS, OCCASIONS, normalizeCard } from './catalog.js';
import { encodeSharePayload, escapeHtml, mountInteractiveStage, populatePrintContainer } from './card-renderer.js';
import {
  RECOMMENDED_IMAGE_MODELS,
  RECOMMENDED_TEXT_MODELS,
  generateCardCopyWithGemini,
  generateCardImageWithGemini,
  generateOfflineCardCopy,
  verifyAndDiscoverModels,
} from './gemini-client.js';
import {
  getGeminiKeyConfig,
  loadWizardDraft,
  saveUserPublishedCard,
  saveWizardDraft,
  setGeminiKeyConfig,
  setSavedModelPrefs,
} from './storage.js';

const STEPS = [
  { num: 1, title: 'Occasion', sub: 'Recipient & Voice' },
  { num: 2, title: 'Gift Pass', sub: 'Inside Keepsake' },
  { num: 3, title: 'Gemini AI', sub: 'Art & Copy Studio' },
  { num: 4, title: 'Typography', sub: 'Paper & Craft' },
  { num: 5, title: 'Edit Text', sub: 'Fine-Tune Words' },
  { num: 6, title: 'Publish', sub: 'Shop & Share' },
];

export function mountWizardView(container, { initialCard = null, onPublished = null, onOpenKeyModal = null } = {}) {
  let step = 1;
  let previewView = 'front';
  let stageCtrl = null;
  let brief = {
    occasion: 'christmas',
    occasionLabel: 'Christmas & Holiday',
    recipient: 'Mom',
    relationship: 'Mother',
    tone: 'Warm & Heartfelt',
    voice: 'I',
    passAmount: '$150',
    passActivity: 'a fun night out at the casino — one of your favorite things to do',
    personalDetails: 'Explain that the $150 inside the card is strictly for her to enjoy at the casino and keep every penny she wins.',
    artStyle: 'Botanical Watercolor & Antique Gold Leaf',
    motifPrompt: 'evergreen pine wreath with winterberries, burgundy bow, and subtle gold playing card suit charms',
  };

  let card = normalizeCard(initialCard || loadWizardDraft() || {});
  if (initialCard) saveWizardDraft(card);

  let aiStatus = '';
  let aiStatusKind = '';
  let publishStatus = '';
  let discoveredTextModels = RECOMMENDED_TEXT_MODELS.map((m) => m.id);
  let discoveredImageModels = RECOMMENDED_IMAGE_MODELS.map((m) => m.id);

  function updateCard(patch) {
    card = normalizeCard({ ...card, ...patch });
    saveWizardDraft(card);
    refreshPreview();
  }

  function refreshPreview() {
    const previewBox = container.querySelector('[data-wiz-preview]');
    if (!previewBox) return;
    stageCtrl = mountInteractiveStage(previewBox, card, {
      initialView: previewView,
      onViewChange: (v) => { previewView = v; },
    });
    populatePrintContainer(card);
  }

  function render() {
    const keyCfg = getGeminiKeyConfig();
    const hasKey = Boolean(keyCfg.apiKey);

    container.innerHTML = `
      <div class="wizard-shell">
        <section class="panel-card" aria-label="Card Design Wizard">
          <div class="stepper-bar" role="tablist" aria-label="Wizard steps">
            ${STEPS.map(
              (s) => `
              <button type="button" class="step-tab ${step === s.num ? 'is-active' : ''}" data-step-nav="${s.num}" role="tab" aria-selected="${step === s.num}">
                <span class="step-num">Step ${s.num}</span>
                <span class="step-lbl">${escapeHtml(s.title)}</span>
              </button>`
            ).join('')}
          </div>
          <div class="wizard-step-body" data-step-body>
            ${renderStepBody(keyCfg, hasKey)}
          </div>
          <div class="wizard-footer">
            <div>
              <button type="button" class="btn btn-sm" data-wiz-prev ${step === 1 ? 'disabled' : ''}>Back</button>
              <button type="button" class="btn btn-sm" data-wiz-new>Start Blank Card</button>
            </div>
            <div>
              ${
                step < 6
                  ? `<button type="button" class="btn btn-primary" data-wiz-next>Next: ${escapeHtml(STEPS[step].sub)} &rarr;</button>`
                  : `<button type="button" class="btn btn-primary" data-wiz-publish>Publish Card to Shop</button>`
              }
            </div>
          </div>
        </section>

        <aside class="panel-card wizard-preview-sticky" aria-label="Live 3D card preview">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:12px;">
            <div>
              <strong style="font-family:var(--font-display-heritage);font-size:18px;font-weight:400;">Live Studio Preview</strong>
              <div style="font-size:12px;color:var(--app-text-muted);">Updates instantaneously as you design</div>
            </div>
            <button type="button" class="btn btn-sm btn-primary" data-wiz-print>Print Card</button>
          </div>
          <div class="wizard-card-scale" data-wiz-preview></div>
        </aside>
      </div>
    `;

    bindStepEvents();
    refreshPreview();
  }

  function renderStepBody(keyCfg, hasKey) {
    if (step === 1) {
      return `
        <h3>Step 1 — Occasion, Recipient &amp; Voice</h3>
        <p class="step-desc">Set who the card is for and the emotional tone before generating copy or artwork.</p>
        <div class="field">
          <span class="field-label">Occasion</span>
          <div class="choice-grid">
            ${OCCASIONS.map(
              (o) => `<button type="button" class="choice-btn ${card.occasion === o.id ? 'is-active' : ''}" data-occ="${o.id}">${escapeHtml(o.label)}</button>`
            ).join('')}
          </div>
        </div>
        <div class="grid-2">
          <div class="field">
            <label for="wiz-recipient">Recipient Name</label>
            <input class="input" id="wiz-recipient" type="text" value="${escapeHtml(card.focalName)}" placeholder="Mom, Dad, Sarah..."/>
          </div>
          <div class="field">
            <label for="wiz-rel">Relationship</label>
            <input class="input" id="wiz-rel" type="text" value="${escapeHtml(brief.relationship)}" placeholder="Mother, Partner, Best Friend"/>
          </div>
        </div>
        <div class="grid-2">
          <div class="field">
            <label for="wiz-tone">Emotional Tone</label>
            <select class="select" id="wiz-tone">
              ${['Warm & Heartfelt', 'Playful & Fun', 'Classic & Elegant', 'Poetic & Literary'].map(
                (t) => `<option value="${escapeHtml(t)}" ${brief.tone === t ? 'selected' : ''}>${escapeHtml(t)}</option>`
              ).join('')}
            </select>
          </div>
          <div class="field">
            <span class="field-label">Perspective</span>
            <div class="grid-2">
              <button type="button" class="choice-btn ${card.voice === 'I' ? 'is-active' : ''}" data-wiz-voice="I">Just Me ("I")</button>
              <button type="button" class="choice-btn ${card.voice === 'We' ? 'is-active' : ''}" data-wiz-voice="We">From Us ("We")</button>
            </div>
          </div>
        </div>
        <div class="field">
          <label for="wiz-sig">Printed Signature (Leave empty to sign by hand in pen)</label>
          <input class="input" id="wiz-sig" type="text" value="${escapeHtml(card.signature)}" placeholder="Optional printed calligraphy signature"/>
        </div>`;
    }

    if (step === 2) {
      return `
        <h3>Step 2 — Inside Left Keepsake Gift / Voucher Pass</h3>
        <p class="step-desc">Highlight enclosed cash, a casino trip, spa day, or tickets in a dedicated keepsake pass—or switch to a pure literary quote.</p>
        <div class="field">
          <span class="field-label">Inside Left Layout Mode</span>
          <div class="grid-2">
            <button type="button" class="choice-btn ${card.showPass ? 'is-active' : ''}" data-show-pass="true">Include Gift / Voucher Pass</button>
            <button type="button" class="choice-btn ${!card.showPass ? 'is-active' : ''}" data-show-pass="false">Literary Quote &amp; Floral Only</button>
          </div>
        </div>
        <div ${card.showPass ? '' : 'hidden'}>
          <div class="grid-2">
            <div class="field">
              <label for="wiz-pass-amt">Gift Value / Headline</label>
              <input class="input" id="wiz-pass-amt" type="text" value="${escapeHtml(card.passAmount)}" placeholder="$150"/>
            </div>
            <div class="field">
              <label for="wiz-pass-sub">Pass Subtitle</label>
              <input class="input" id="wiz-pass-sub" type="text" value="${escapeHtml(card.passSubtitle)}" placeholder="Mom's Lucky Night Out"/>
            </div>
          </div>
          <div class="field">
            <label for="wiz-pass-act">What the Gift Is For (feeds AI &amp; Offline Copy)</label>
            <input class="input" id="wiz-pass-act" type="text" value="${escapeHtml(brief.passActivity)}"/>
          </div>
          <div class="field">
            <label for="wiz-pass-desc">Pass Explanation Note</label>
            <textarea class="textarea" id="wiz-pass-desc" style="min-height:66px;">${escapeHtml(card.passDescription)}</textarea>
          </div>
          <div class="grid-3">
            <div class="field">
              <label for="wiz-l1-lbl">Rule 1 Label</label>
              <input class="input" id="wiz-l1-lbl" type="text" value="${escapeHtml(card.ledger1Label)}"/>
              <input class="input" id="wiz-l1-val" type="text" style="margin-top:4px;" value="${escapeHtml(card.ledger1Value)}"/>
            </div>
            <div class="field">
              <label for="wiz-l2-lbl">Rule 2 Label</label>
              <input class="input" id="wiz-l2-lbl" type="text" value="${escapeHtml(card.ledger2Label)}"/>
              <input class="input" id="wiz-l2-val" type="text" style="margin-top:4px;" value="${escapeHtml(card.ledger2Value)}"/>
            </div>
            <div class="field">
              <label for="wiz-l3-lbl">Rule 3 Label</label>
              <input class="input" id="wiz-l3-lbl" type="text" value="${escapeHtml(card.ledger3Label)}"/>
              <input class="input" id="wiz-l3-val" type="text" style="margin-top:4px;" value="${escapeHtml(card.ledger3Value)}"/>
            </div>
          </div>
        </div>
        <div class="field">
          <label for="wiz-toast">Inside Left Quote / Toast</label>
          <input class="input" id="wiz-toast" type="text" value="${escapeHtml(card.leftToast)}"/>
        </div>`;
    }

    if (step === 3) {
      return `
        <h3>Step 3 — Gemini AI Studio &amp; Custom Artwork (BYOK)</h3>
        <p class="step-desc">Connect your own Google Gemini API key (stays strictly in your browser) to draft custom copy &amp; Nano Banana artwork—or pick from curated built-in motifs and your own photos.</p>

        <div class="gemini-box">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:10px;">
            <strong style="font-size:14px;">Gemini API Key Vault ${hasKey ? '· Connected' : '· Not Set'}</strong>
            <button type="button" class="btn btn-sm" data-wiz-key-modal>${hasKey ? 'Manage Key' : 'Open Full Key Vault'}</button>
          </div>
          <div class="grid-2">
            <div class="field" style="margin-bottom:8px;">
              <label for="wiz-inline-key">Your Gemini API Key</label>
              <input class="input" id="wiz-inline-key" type="password" value="${escapeHtml(keyCfg.apiKey)}" placeholder="AIza... (stored in browser only)" autocomplete="off"/>
            </div>
            <div class="field" style="margin-bottom:8px;">
              <label for="wiz-text-model">Text Model</label>
              <select class="select" id="wiz-text-model">
                ${discoveredTextModels.map((id) => `<option value="${escapeHtml(id)}" ${keyCfg.models.textModel === id ? 'selected' : ''}>${escapeHtml(id)}</option>`).join('')}
              </select>
            </div>
          </div>
          <div class="grid-2" style="align-items:end;">
            <div class="field" style="margin-bottom:0;">
              <label for="wiz-img-model">Artwork Model (Nano Banana)</label>
              <select class="select" id="wiz-img-model">
                ${discoveredImageModels.map((id) => `<option value="${escapeHtml(id)}" ${keyCfg.models.imageModel === id ? 'selected' : ''}>${escapeHtml(id)}</option>`).join('')}
              </select>
            </div>
            <div style="display:flex;gap:8px;flex-wrap:wrap;">
              <button type="button" class="btn btn-sm" data-wiz-test-key>Test Key &amp; Load Models</button>
              <label style="display:inline-flex;align-items:center;gap:6px;font-size:12px;cursor:pointer;">
                <input type="checkbox" id="wiz-remember-key" ${keyCfg.rememberDevice ? 'checked' : ''}/> Remember on device
              </label>
            </div>
          </div>
        </div>

        <div class="grid-2">
          <div class="field">
            <label for="wiz-art-style">Art Direction Style</label>
            <select class="select" id="wiz-art-style">
              ${[
                'Botanical Watercolor & Antique Gold Leaf',
                'Minimalist Letterpress & Gold Foil',
                'Cozy Winter Cabin Gouache',
                'Art Deco Velvet & Champagne',
                'Pressed Wildflower Editorial Collage',
              ].map((s) => `<option value="${escapeHtml(s)}" ${brief.artStyle === s ? 'selected' : ''}>${escapeHtml(s)}</option>`).join('')}
            </select>
          </div>
          <div class="field">
            <label for="wiz-motif-prompt">Artwork Motif Prompt</label>
            <input class="input" id="wiz-motif-prompt" type="text" value="${escapeHtml(brief.motifPrompt)}"/>
          </div>
        </div>

        <div class="field">
          <label for="wiz-personal-notes">Personal Story / Inside Details for AI Letter</label>
          <textarea class="textarea" id="wiz-personal-notes" style="min-height:64px;">${escapeHtml(brief.personalDetails)}</textarea>
        </div>

        <div style="display:flex;flex-wrap:wrap;gap:8px;">
          <button type="button" class="btn btn-primary" data-ai-full>Generate Full Card with Gemini</button>
          <button type="button" class="btn" data-ai-copy>Gemini Copy Only</button>
          <button type="button" class="btn" data-ai-art>Gemini Artwork Only</button>
          <button type="button" class="btn" data-offline-draft>Instant No-Key Copy Draft</button>
        </div>
        ${aiStatus ? `<div class="status-banner ${aiStatusKind === 'err' ? 'is-err' : 'is-ok'}" role="status">${escapeHtml(aiStatus)}</div>` : ''}

        <hr style="border:none;border-top:1px solid var(--app-border);margin:18px 0;"/>

        <div class="field">
          <span class="field-label">Or Choose Built-In Curated Motif / Upload Your Own Image</span>
          <div class="choice-grid" style="margin-bottom:10px;">
            ${MOTIFS.map(
              (m) => `<button type="button" class="choice-btn ${card.motifId === m.id && !card.customFrontArtUrl ? 'is-active' : ''}" data-pick-motif="${m.id}">${escapeHtml(m.name)}</button>`
            ).join('')}
          </div>
          <div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;">
            <label class="btn btn-sm" style="cursor:pointer;">
              Upload Front Cover Image
              <input type="file" id="wiz-upload-front" accept="image/*" hidden/>
            </label>
            <label style="display:inline-flex;align-items:center;gap:5px;font-size:12px;">
              <input type="checkbox" id="wiz-auto-alpha" checked/> Auto-remove light paper background
            </label>
            ${card.customFrontArtUrl ? `<button type="button" class="btn btn-sm" data-clear-custom-art>Revert to Motif</button>` : ''}
          </div>
        </div>`;
    }

    if (step === 4) {
      return `
        <h3>Step 4 — Paper Stock, Typography &amp; Framing</h3>
        <p class="step-desc">Pick your cardstock palette, editorial font pairing, border architecture, and foil accent symbols.</p>
        <div class="field">
          <span class="field-label">Cardstock Paper Edition</span>
          <div class="choice-grid">
            ${EDITIONS.map(
              (ed) => `<button type="button" class="choice-btn swatch-chip ${card.edition === ed.id ? 'is-active' : ''}" data-wiz-edition="${ed.id}">
                <span class="swatch-dot" style="background:${ed.swatch};"></span><span>${escapeHtml(ed.name)}</span>
              </button>`
            ).join('')}
          </div>
        </div>
        <div class="field">
          <label for="wiz-font-pair">Typography Pairing</label>
          <select class="select" id="wiz-font-pair">
            ${FONT_PAIRS.map((fp) => `<option value="${fp.id}" ${card.fontPair === fp.id ? 'selected' : ''}>${escapeHtml(fp.name)}</option>`).join('')}
          </select>
        </div>
        <div class="grid-2">
          <div class="field">
            <span class="field-label">Gold Foil Border Style</span>
            <div class="grid-3">
              ${[
                ['double', 'Double'],
                ['single', 'Single'],
                ['none', 'Clean'],
              ].map(([id, lbl]) => `<button type="button" class="choice-btn ${card.frameStyle === id ? 'is-active' : ''}" data-wiz-frame="${id}">${lbl}</button>`).join('')}
            </div>
          </div>
          <div class="field">
            <label for="wiz-icon-strip">Emblem Icon Strip</label>
            <select class="select" id="wiz-icon-strip">
              ${ICON_STRIPS.map((is) => `<option value="${is.id}" ${card.iconStrip === is.id ? 'selected' : ''}>${escapeHtml(is.name)}</option>`).join('')}
            </select>
          </div>
        </div>
        <div class="field">
          <span class="field-label">Front Wreath Medallion Ring</span>
          <div class="grid-2">
            <button type="button" class="choice-btn ${card.showMedallion ? 'is-active' : ''}" data-wiz-med="true">Show Gold Medallion Ring</button>
            <button type="button" class="choice-btn ${!card.showMedallion ? 'is-active' : ''}" data-wiz-med="false">Clean Open Artwork</button>
          </div>
        </div>`;
    }

    if (step === 5) {
      return `
        <h3>Step 5 — Line-by-Line Editorial Polish</h3>
        <p class="step-desc">Refine every headline, medallion line, inside letter paragraph, and back cover hallmark.</p>
        <div class="grid-2">
          <div class="field">
            <label for="wiz-eyebrow">Front Eyebrow</label>
            <input class="input" id="wiz-eyebrow" type="text" value="${escapeHtml(card.eyebrow)}"/>
          </div>
          <div class="field">
            <label for="wiz-front-title">Front Greeting</label>
            <input class="input" id="wiz-front-title" type="text" value="${escapeHtml(card.frontTitle)}"/>
          </div>
        </div>
        <div class="grid-2">
          <div class="field">
            <label for="wiz-focal-name">Front Script Focal Name</label>
            <input class="input" id="wiz-focal-name" type="text" value="${escapeHtml(card.focalName)}"/>
          </div>
          <div class="field">
            <label for="wiz-med-main">Medallion Center Text</label>
            <input class="input" id="wiz-med-main" type="text" value="${escapeHtml(card.medallionMain.replace(/\n/g, ' / '))}"/>
          </div>
        </div>
        <div class="field">
          <label for="wiz-salutation">Inside Right Salutation</label>
          <input class="input" id="wiz-salutation" type="text" value="${escapeHtml(card.salutation)}"/>
        </div>
        <div class="field">
          <label for="wiz-letter-paras">Inside Letter Paragraphs (separate paragraphs with a blank line)</label>
          <textarea class="textarea" id="wiz-letter-paras" style="min-height:150px;">${escapeHtml(card.letterParagraphs.join('\n\n'))}</textarea>
        </div>
        <div class="grid-2">
          <div class="field">
            <label for="wiz-closing">Closing Phrase</label>
            <input class="input" id="wiz-closing" type="text" value="${escapeHtml(card.closingPhrase)}"/>
          </div>
          <div class="field">
            <label for="wiz-back-note">Back Cover Colophon Note</label>
            <input class="input" id="wiz-back-note" type="text" value="${escapeHtml(card.backNote)}"/>
          </div>
        </div>`;
    }

    return `
      <h3>Step 6 — Publish to Card Shop, Print &amp; Share</h3>
      <p class="step-desc">Publish your creation into the live Atelier Card Shop so anyone browsing can preview, buy, print, or remix it.</p>
      <div class="grid-2">
        <div class="field">
          <label for="wiz-pub-title">Shop Listing Title</label>
          <input class="input" id="wiz-pub-title" type="text" value="${escapeHtml(card.title)}"/>
        </div>
        <div class="field">
          <label for="wiz-pub-creator">Creator / Designer Name</label>
          <input class="input" id="wiz-pub-creator" type="text" value="${escapeHtml(card.creator)}"/>
        </div>
      </div>
      <div class="field">
        <label for="wiz-pub-desc">Marketplace Listing Description</label>
        <textarea class="textarea" id="wiz-pub-desc" style="min-height:68px;">${escapeHtml(card.description)}</textarea>
      </div>
      <div class="grid-3">
        <div class="field">
          <label for="wiz-pub-dig">Digital Print Price ($)</label>
          <input class="input" id="wiz-pub-dig" type="number" step="0.01" min="0" value="${Number(card.priceDigital || 0).toFixed(2)}"/>
        </div>
        <div class="field">
          <label for="wiz-pub-print">Luxury Linen Print ($)</label>
          <input class="input" id="wiz-pub-print" type="number" step="0.01" min="0" value="${Number(card.pricePrint || 12).toFixed(2)}"/>
        </div>
        <div class="field" style="display:flex;align-items:end;padding-bottom:6px;">
          <label style="display:flex;align-items:center;gap:6px;text-transform:none;letter-spacing:0;font-size:13px;cursor:pointer;">
            <input type="checkbox" id="wiz-pub-free" ${card.isFreeCommunity ? 'checked' : ''}/> Free Community Edition
          </label>
        </div>
      </div>
      <div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:8px;">
        <button type="button" class="btn btn-primary" data-wiz-publish>Publish Card to Shop</button>
        <button type="button" class="btn" data-wiz-share>Copy Shareable Link</button>
        <button type="button" class="btn" data-wiz-export-json>Export .sovereigncard.json</button>
      </div>
      ${publishStatus ? `<div class="status-banner is-ok" role="status">${escapeHtml(publishStatus)}</div>` : ''}`;
  }

  function bindStepEvents() {
    container.querySelectorAll('[data-step-nav]').forEach((b) => {
      b.addEventListener('click', () => { step = Number(b.dataset.stepNav); render(); });
    });
    container.querySelector('[data-wiz-prev]')?.addEventListener('click', () => { if (step > 1) { step--; render(); } });
    container.querySelector('[data-wiz-next]')?.addEventListener('click', () => { if (step < 6) { step++; render(); } });
    container.querySelector('[data-wiz-print]')?.addEventListener('click', () => { populatePrintContainer(card); window.print(); });
    container.querySelector('[data-wiz-new]')?.addEventListener('click', () => {
      card = normalizeCard({
        id: 'card-' + Date.now().toString(36),
        title: 'My Custom Greeting Card',
        creator: 'Atelier Creator',
        isUserPublished: true,
        customFrontArtUrl: '',
        customSwagArtUrl: '',
        motifId: 'winter-holly-starlight',
        signature: '',
      });
      saveWizardDraft(card);
      aiStatus = '';
      publishStatus = '';
      render();
    });

    if (step === 1) {
      container.querySelectorAll('[data-occ]').forEach((b) => {
        b.addEventListener('click', () => {
          const occ = OCCASIONS.find((o) => o.id === b.dataset.occ);
          brief.occasion = b.dataset.occ;
          brief.occasionLabel = occ?.label || b.dataset.occ;
          updateCard({ occasion: b.dataset.occ });
          render();
        });
      });
      container.querySelector('#wiz-recipient')?.addEventListener('input', (e) => {
        brief.recipient = e.target.value;
        updateCard({ focalName: e.target.value || 'Mom', salutation: `Dear ${e.target.value || 'Mom'},` });
      });
      container.querySelector('#wiz-rel')?.addEventListener('input', (e) => { brief.relationship = e.target.value; });
      container.querySelector('#wiz-tone')?.addEventListener('change', (e) => { brief.tone = e.target.value; });
      container.querySelectorAll('[data-wiz-voice]').forEach((b) => {
        b.addEventListener('click', () => {
          brief.voice = b.dataset.wizVoice;
          updateCard({ voice: brief.voice });
          render();
        });
      });
      container.querySelector('#wiz-sig')?.addEventListener('input', (e) => updateCard({ signature: e.target.value }));
    }

    if (step === 2) {
      container.querySelectorAll('[data-show-pass]').forEach((b) => {
        b.addEventListener('click', () => {
          updateCard({ showPass: b.dataset.showPass === 'true' });
          render();
        });
      });
      container.querySelector('#wiz-pass-amt')?.addEventListener('input', (e) => {
        brief.passAmount = e.target.value;
        updateCard({ passAmount: e.target.value });
      });
      container.querySelector('#wiz-pass-sub')?.addEventListener('input', (e) => updateCard({ passSubtitle: e.target.value }));
      container.querySelector('#wiz-pass-act')?.addEventListener('input', (e) => { brief.passActivity = e.target.value; });
      container.querySelector('#wiz-pass-desc')?.addEventListener('input', (e) => updateCard({ passDescription: e.target.value }));
      container.querySelector('#wiz-l1-lbl')?.addEventListener('input', (e) => updateCard({ ledger1Label: e.target.value }));
      container.querySelector('#wiz-l1-val')?.addEventListener('input', (e) => updateCard({ ledger1Value: e.target.value }));
      container.querySelector('#wiz-l2-lbl')?.addEventListener('input', (e) => updateCard({ ledger2Label: e.target.value }));
      container.querySelector('#wiz-l2-val')?.addEventListener('input', (e) => updateCard({ ledger2Value: e.target.value }));
      container.querySelector('#wiz-l3-lbl')?.addEventListener('input', (e) => updateCard({ ledger3Label: e.target.value }));
      container.querySelector('#wiz-l3-val')?.addEventListener('input', (e) => updateCard({ ledger3Value: e.target.value }));
      container.querySelector('#wiz-toast')?.addEventListener('input', (e) => updateCard({ leftToast: e.target.value }));
    }

    if (step === 3) {
      const saveInlineKey = () => {
        const key = container.querySelector('#wiz-inline-key')?.value || '';
        const rem = Boolean(container.querySelector('#wiz-remember-key')?.checked);
        const cfg = getGeminiKeyConfig();
        setGeminiKeyConfig({ apiKey: key, rememberDevice: rem, proxyUrl: cfg.proxyUrl });
      };
      container.querySelector('#wiz-inline-key')?.addEventListener('change', saveInlineKey);
      container.querySelector('#wiz-remember-key')?.addEventListener('change', saveInlineKey);
      container.querySelector('[data-wiz-key-modal]')?.addEventListener('click', () => {
        if (onOpenKeyModal) onOpenKeyModal(() => render());
      });
      container.querySelector('#wiz-text-model')?.addEventListener('change', (e) => {
        const cfg = getGeminiKeyConfig();
        setSavedModelPrefs({ ...cfg.models, textModel: e.target.value });
      });
      container.querySelector('#wiz-img-model')?.addEventListener('change', (e) => {
        const cfg = getGeminiKeyConfig();
        setSavedModelPrefs({ ...cfg.models, imageModel: e.target.value });
      });
      container.querySelector('#wiz-art-style')?.addEventListener('change', (e) => { brief.artStyle = e.target.value; });
      container.querySelector('#wiz-motif-prompt')?.addEventListener('input', (e) => { brief.motifPrompt = e.target.value; });
      container.querySelector('#wiz-personal-notes')?.addEventListener('input', (e) => { brief.personalDetails = e.target.value; });

      container.querySelector('[data-wiz-test-key]')?.addEventListener('click', async () => {
        saveInlineKey();
        const cfg = getGeminiKeyConfig();
        aiStatus = 'Testing Gemini API key and discovering live models...';
        aiStatusKind = 'ok';
        render();
        try {
          const info = await verifyAndDiscoverModels({ apiKey: cfg.apiKey, proxyUrl: cfg.proxyUrl });
          discoveredTextModels = info.textModels;
          discoveredImageModels = info.imageModels;
          aiStatus = `Key verified! Found ${info.totalModels} models (${info.textModels[0]} + ${info.imageModels[0]} ready).`;
          aiStatusKind = 'ok';
        } catch (err) {
          aiStatus = err.message;
          aiStatusKind = 'err';
        }
        render();
      });

      container.querySelector('[data-offline-draft]')?.addEventListener('click', () => {
        const drafted = generateOfflineCardCopy({ ...brief, showPass: card.showPass });
        updateCard(drafted);
        aiStatus = 'Generated tailored copy locally (no Gemini API key needed).';
        aiStatusKind = 'ok';
        previewView = 'inside';
        render();
      });

      const runCopy = async () => {
        saveInlineKey();
        const cfg = getGeminiKeyConfig();
        const generated = await generateCardCopyWithGemini({
          apiKey: cfg.apiKey,
          proxyUrl: cfg.proxyUrl,
          textModel: cfg.models.textModel,
          brief: { ...brief, showPass: card.showPass },
        });
        updateCard(generated);
      };

      const runArt = async () => {
        saveInlineKey();
        const cfg = getGeminiKeyConfig();
        const frontArt = await generateCardImageWithGemini({
          apiKey: cfg.apiKey,
          proxyUrl: cfg.proxyUrl,
          imageModel: cfg.models.imageModel,
          styleName: brief.artStyle,
          motifPrompt: brief.motifPrompt,
          slot: 'front',
        });
        updateCard({ customFrontArtUrl: frontArt });
      };

      container.querySelector('[data-ai-copy]')?.addEventListener('click', async () => {
        aiStatus = 'Writing bespoke card copy with Gemini...';
        aiStatusKind = 'ok';
        render();
        try {
          await runCopy();
          aiStatus = 'Gemini copy applied cleanly across Front, Keepsake Pass, Letter & Back Cover!';
          aiStatusKind = 'ok';
          previewView = 'inside';
        } catch (err) {
          aiStatus = err.message;
          aiStatusKind = 'err';
        }
        render();
      });

      container.querySelector('[data-ai-art]')?.addEventListener('click', async () => {
        aiStatus = 'Painting custom cover artwork with Gemini Nano Banana & blending paper alpha...';
        aiStatusKind = 'ok';
        render();
        try {
          await runArt();
          aiStatus = 'Custom Gemini artwork generated and blended onto your cardstock!';
          aiStatusKind = 'ok';
          previewView = 'front';
        } catch (err) {
          aiStatus = err.message;
          aiStatusKind = 'err';
        }
        render();
      });

      container.querySelector('[data-ai-full]')?.addEventListener('click', async () => {
        aiStatus = 'Generating full Gemini card (custom copy + bespoke Nano Banana cover art)...';
        aiStatusKind = 'ok';
        render();
        try {
          await Promise.all([runCopy(), runArt()]);
          aiStatus = 'Complete Gemini card generated! Inspect Front & Open Inside Spread in preview.';
          aiStatusKind = 'ok';
          previewView = 'front';
        } catch (err) {
          aiStatus = err.message;
          aiStatusKind = 'err';
        }
        render();
      });

      container.querySelectorAll('[data-pick-motif]').forEach((b) => {
        b.addEventListener('click', () => {
          updateCard({ motifId: b.dataset.pickMotif, customFrontArtUrl: '', customSwagArtUrl: '' });
          render();
        });
      });

      container.querySelector('#wiz-upload-front')?.addEventListener('change', async (e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        const autoAlpha = Boolean(container.querySelector('#wiz-auto-alpha')?.checked);
        const reader = new FileReader();
        reader.onload = async () => {
          let dataUrl = String(reader.result || '');
          if (autoAlpha) {
            try { dataUrl = await decontaminatePaperImage(dataUrl); } catch {}
          }
          updateCard({ customFrontArtUrl: dataUrl });
          render();
        };
        reader.readAsDataURL(file);
      });

      container.querySelector('[data-clear-custom-art]')?.addEventListener('click', () => {
        updateCard({ customFrontArtUrl: '', customSwagArtUrl: '' });
        render();
      });
    }

    if (step === 4) {
      container.querySelectorAll('[data-wiz-edition]').forEach((b) => {
        b.addEventListener('click', () => { updateCard({ edition: b.dataset.wizEdition }); render(); });
      });
      container.querySelector('#wiz-font-pair')?.addEventListener('change', (e) => updateCard({ fontPair: e.target.value }));
      container.querySelectorAll('[data-wiz-frame]').forEach((b) => {
        b.addEventListener('click', () => { updateCard({ frameStyle: b.dataset.wizFrame }); render(); });
      });
      container.querySelector('#wiz-icon-strip')?.addEventListener('change', (e) => updateCard({ iconStrip: e.target.value }));
      container.querySelectorAll('[data-wiz-med]').forEach((b) => {
        b.addEventListener('click', () => { updateCard({ showMedallion: b.dataset.wizMed === 'true' }); render(); });
      });
    }

    if (step === 5) {
      container.querySelector('#wiz-eyebrow')?.addEventListener('input', (e) => updateCard({ eyebrow: e.target.value }));
      container.querySelector('#wiz-front-title')?.addEventListener('input', (e) => updateCard({ frontTitle: e.target.value }));
      container.querySelector('#wiz-focal-name')?.addEventListener('input', (e) => updateCard({ focalName: e.target.value }));
      container.querySelector('#wiz-med-main')?.addEventListener('input', (e) => updateCard({ medallionMain: e.target.value.replace(/\s*\/\s*/g, '\n') }));
      container.querySelector('#wiz-salutation')?.addEventListener('input', (e) => updateCard({ salutation: e.target.value }));
      container.querySelector('#wiz-letter-paras')?.addEventListener('input', (e) => {
        const paras = e.target.value.split(/\n{2,}/).map((p) => p.trim()).filter(Boolean);
        updateCard({ letterParagraphs: paras.length ? paras : [''] });
      });
      container.querySelector('#wiz-closing')?.addEventListener('input', (e) => updateCard({ closingPhrase: e.target.value }));
      container.querySelector('#wiz-back-note')?.addEventListener('input', (e) => updateCard({ backNote: e.target.value }));
    }

    if (step === 6) {
      container.querySelector('#wiz-pub-title')?.addEventListener('input', (e) => updateCard({ title: e.target.value }));
      container.querySelector('#wiz-pub-creator')?.addEventListener('input', (e) => updateCard({ creator: e.target.value }));
      container.querySelector('#wiz-pub-desc')?.addEventListener('input', (e) => updateCard({ description: e.target.value }));
      container.querySelector('#wiz-pub-dig')?.addEventListener('input', (e) => updateCard({ priceDigital: Math.max(0, Number(e.target.value || 0)) }));
      container.querySelector('#wiz-pub-print')?.addEventListener('input', (e) => updateCard({ pricePrint: Math.max(0, Number(e.target.value || 0)) }));
      container.querySelector('#wiz-pub-free')?.addEventListener('change', (e) => {
        const free = Boolean(e.target.checked);
        updateCard({ isFreeCommunity: free, priceDigital: free ? 0 : Math.max(4.99, card.priceDigital || 4.99) });
        render();
      });

      container.querySelector('[data-wiz-share]')?.addEventListener('click', async () => {
        const { encoded, strippedCustomArt } = encodeSharePayload(card);
        const url = `${location.origin}${location.pathname}#share=${encoded}`;
        try { await navigator.clipboard.writeText(url); } catch {}
        publishStatus = strippedCustomArt
          ? 'Share link copied! (Note: uploaded/AI custom image stayed local to avoid URL limits; layout & text are encoded.)'
          : 'Shareable card link copied to clipboard!';
        render();
      });

      container.querySelector('[data-wiz-export-json]')?.addEventListener('click', () => {
        const blob = new Blob([JSON.stringify(card, null, 2)], { type: 'application/json' });
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = `${(card.title || 'custom-card').toLowerCase().replace(/[^a-z0-9]+/g, '-')}.sovereigncard.json`;
        a.click();
        URL.revokeObjectURL(a.href);
      });
    }

    container.querySelectorAll('[data-wiz-publish]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        if (!card.id || card.id === 'mom-christmas-casino-2026') {
          card = normalizeCard({ ...card, id: 'user-' + Date.now().toString(36) });
        }
        const saved = await saveUserPublishedCard(card);
        saveWizardDraft(saved);
        publishStatus = `"${saved.title}" is now published live in the Card Shop!`;
        if (onPublished) onPublished(saved);
        else render();
      });
    });
  }

  render();
}
