/**
 * gemini-client.js — Browser BYOK (Bring Your Own Key) Gemini API Engine
 * Calls official Google Gemini REST v1beta endpoints with user-supplied API key.
 * Zero server required; works natively on GitHub Pages static hosting.
 */

import { decontaminatePaperImage } from './artwork-engine.js';

const DEFAULT_API_BASE = 'https://generativelanguage.googleapis.com';

export const RECOMMENDED_TEXT_MODELS = [
  { id: 'gemini-helium', label: 'Gemini Helium (Fast, Recommended)' },
  { id: 'gemini-4-neon', label: 'Gemini 4 Neon (Frontier Fast)' },
  { id: 'gemini-4-carbon', label: 'Gemini 4 Carbon (Deepest Reasoning)' },
  { id: 'gemini-3.5-flash-lite', label: 'Gemini 3.5 Flash-Lite (Ultra Fast)' },
];

export const RECOMMENDED_IMAGE_MODELS = [
  { id: 'gemini-nano-banana-2.1', label: 'Nano Banana 2.1 (High-Efficiency Artwork)' },
  { id: 'gemini-nano-banana-3', label: 'Nano Banana 3 (Paid Tier, Native Alpha PNG)' },
  { id: 'gemini-3-pro-image', label: 'Nano Banana Pro (High Quality)' },
  { id: 'gemini-3.1-flash-lite-image', label: 'Nano Banana 2 Lite (Ultra Fast)' },
];

function resolveBase(proxyUrl) {
  return (proxyUrl && String(proxyUrl).trim().replace(/\/+$/, '')) || DEFAULT_API_BASE;
}

/**
 * Simple CORS GET request to verify the user's Gemini API key and list available models.
 */
export async function verifyAndDiscoverModels({ apiKey, proxyUrl = '' }) {
  const key = String(apiKey || '').trim();
  if (!key) throw new Error('Please paste your Gemini API key first.');

  const url = `${resolveBase(proxyUrl)}/v1beta/models?key=${encodeURIComponent(key)}&pageSize=100`;
  const resp = await fetch(url, { method: 'GET' });
  const data = await resp.json().catch(() => ({}));
  if (!resp.ok) {
    const msg = data?.error?.message || `HTTP ${resp.status} checking Gemini API key.`;
    throw new Error(msg);
  }

  const rawModels = Array.isArray(data.models) ? data.models : [];
  const names = rawModels
    .map((m) => String(m.name || '').replace(/^models\//, ''))
    .filter(Boolean);

  const imageModels = names.filter((n) => /nano-banana|image/i.test(n) && !/embedding/i.test(n));
  const textModels = names.filter(
    (n) =>
      /gemini/i.test(n) &&
      !/image|tts|transcribe|embedding|live|decision|omni|genie/i.test(n) &&
      !/^gemini-(1\.5|2\.0|2\.5)/.test(n)
  );

  return {
    ok: true,
    totalModels: names.length,
    textModels: textModels.length ? textModels : RECOMMENDED_TEXT_MODELS.map((m) => m.id),
    imageModels: imageModels.length ? imageModels : RECOMMENDED_IMAGE_MODELS.map((m) => m.id),
  };
}

function buildCopySchema() {
  return {
    type: 'object',
    properties: {
      eyebrow: { type: 'string' },
      frontTitle: { type: 'string' },
      focalName: { type: 'string' },
      medallionTop: { type: 'string' },
      medallionMain: { type: 'string' },
      passKicker: { type: 'string' },
      passBadge: { type: 'string' },
      passSubtitle: { type: 'string' },
      passDescription: { type: 'string' },
      ledger1Label: { type: 'string' },
      ledger1Value: { type: 'string' },
      ledger2Label: { type: 'string' },
      ledger2Value: { type: 'string' },
      ledger3Label: { type: 'string' },
      ledger3Value: { type: 'string' },
      leftToast: { type: 'string' },
      salutation: { type: 'string' },
      letterParagraphs: {
        type: 'array',
        items: { type: 'string' },
      },
      closingPhrase: { type: 'string' },
      footerLeft: { type: 'string' },
      footerRight: { type: 'string' },
      backTitle: { type: 'string' },
      backYear: { type: 'string' },
      backNote: { type: 'string' },
    },
    required: [
      'eyebrow',
      'frontTitle',
      'focalName',
      'medallionTop',
      'medallionMain',
      'salutation',
      'letterParagraphs',
      'closingPhrase',
      'backTitle',
      'backNote',
    ],
  };
}

function extractTextFromInteractions(payload) {
  const steps = Array.isArray(payload?.steps) ? payload.steps : [];
  const chunks = [];
  for (const step of steps) {
    if (step?.type === 'model_output' && Array.isArray(step.content)) {
      for (const item of step.content) {
        if (item?.type === 'text' && item.text) chunks.push(item.text);
      }
    }
  }
  if (chunks.length) return chunks.join('\n').trim();
  if (typeof payload?.output_text === 'string') return payload.output_text.trim();
  return '';
}

function extractTextFromGenerateContent(payload) {
  const parts = payload?.candidates?.[0]?.content?.parts || [];
  return parts.map((p) => p?.text || '').join('\n').trim();
}

function parseJsonSafe(rawText) {
  const cleaned = String(rawText || '')
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/```\s*$/, '');
  return JSON.parse(cleaned);
}

/**
 * Generates full bespoke greeting card copy using the user's Gemini API key.
 * Tries official /v1beta/interactions first; falls back to :generateContent if preflight/endpoint differs.
 */
export async function generateCardCopyWithGemini({ apiKey, proxyUrl = '', textModel = 'gemini-helium', brief }) {
  const key = String(apiKey || '').trim();
  if (!key) throw new Error('Gemini API key is required for AI copy generation.');
  const base = resolveBase(proxyUrl);

  const prompt = `You are a master luxury stationery copywriter (Rifle Paper Co. meets Savoy editorial elegance).
Write warm, genuine, typo-free plain-English copy for a foldable greeting card with these specifications:
- Occasion: ${brief.occasionLabel}
- Recipient name/title: ${brief.recipient}
- Relationship: ${brief.relationship}
- Desired tone: ${brief.tone}
- Sender voice: ${brief.voice === 'We' ? 'First-person plural ("we / our")' : 'First-person singular ("I / my")'}
- Include inside left Keepsake Pass/Voucher: ${brief.showPass ? `Yes — Amount/Value: "${brief.passAmount}", Title/Activity: "${brief.passActivity}"` : 'No gift voucher box (instead write a thoughtful literary quote in leftToast)'}
- Personal notes / special details to weave in: ${brief.personalDetails || 'None specified — keep heartfelt, specific, and warm.'}

Formatting rules:
- frontTitle: 1 to 3 short words (e.g., "Merry Christmas,", "Happy Birthday,", "Thank You,")
- focalName: recipient's featured name (e.g., "Mom")
- medallionMain: 2 short lines separated by \\n (e.g., "A Lucky\\nNight Out")
- letterParagraphs: 3 to 4 crisp, warm paragraphs (around 130-190 words total so it fits comfortably on one 5.5x8.5 page without crowding). If a gift/voucher amount is included, explain clearly and cheerfully what it is for!
- Return strictly valid JSON matching the requested schema.`;

  const schema = buildCopySchema();

  // Attempt 1: Interactions API (POST /v1beta/interactions)
  try {
    const res = await fetch(`${base}/v1beta/interactions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': key,
      },
      body: JSON.stringify({
        model: textModel,
        input: prompt,
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema,
        },
      }),
    });
    if (res.ok) {
      const data = await res.json();
      const txt = extractTextFromInteractions(data);
      if (txt) return parseJsonSafe(txt);
    } else if (res.status === 401 || res.status === 403) {
      const errData = await res.json().catch(() => ({}));
      throw new Error(errData?.error?.message || `Authentication error (${res.status}). Check your Gemini API key.`);
    }
  } catch (err) {
    if (/Authentication error|API key/i.test(String(err?.message || ''))) throw err;
  }

  // Fallback: Standard :generateContent with ?key=
  const gcUrl = `${base}/v1beta/models/${encodeURIComponent(textModel)}:generateContent?key=${encodeURIComponent(key)}`;
  const gcRes = await fetch(gcUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: {
        responseMimeType: 'application/json',
        responseSchema: schema,
      },
    }),
  });
  const gcData = await gcRes.json().catch(() => ({}));
  if (!gcRes.ok) {
    throw new Error(gcData?.error?.message || `Gemini request failed (HTTP ${gcRes.status}).`);
  }
  const gcText = extractTextFromGenerateContent(gcData);
  if (!gcText) throw new Error('Gemini returned an empty response.');
  return parseJsonSafe(gcText);
}

/**
 * Generates bespoke card artwork (front cover or inside botanical swag) using Nano Banana models.
 * Automatically runs HTML5 Canvas paper-background decontamination on opaque outputs so art blends cleanly.
 */
export async function generateCardImageWithGemini({
  apiKey,
  proxyUrl = '',
  imageModel = 'gemini-nano-banana-2.1',
  styleName = 'Botanical Gouache & Gold Leaf',
  motifPrompt = 'evergreen pine wreath with winterberries and delicate gold charms',
  slot = 'front', // 'front' | 'swag'
  paperColorName = 'warm ivory cream (#F8F4EA)',
}) {
  const key = String(apiKey || '').trim();
  if (!key) throw new Error('Gemini API key is required for AI artwork generation.');
  const base = resolveBase(proxyUrl);

  const isFront = slot === 'front';
  const prompt = isFront
    ? `Create a vertical portrait greeting card illustration in the style of ${styleName} on a uniform soft ${paperColorName} background. Subject: ${motifPrompt}. CRITICAL COMPOSITION: Leave the top 30% AND a clean central oval/circle inside the composition completely calm and uncluttered for crisp typography placement later. CRITICAL NO-TEXT RULE: Include ZERO text, ZERO letters, ZERO numbers, and ZERO words anywhere in the image.`
    : `Create a horizontal wide botanical spot swag illustration in the style of ${styleName} on a uniform soft ${paperColorName} background. Subject: a delicate sweeping garland matching ${motifPrompt}. Leave generous clean background around all edges. CRITICAL NO-TEXT RULE: Include ZERO text, ZERO letters, ZERO numbers, or words anywhere.`;

  const aspectRatio = isFront ? '3:4' : '4:3';
  const isNb3 = imageModel === 'gemini-nano-banana-3';

  let imgDataUrl = '';

  // Attempt 1: Official Interactions API
  try {
    const responseFormat = {
      type: 'image',
      aspect_ratio: aspectRatio,
      mime_type: 'image/png',
    };
    if (isNb3) responseFormat.background = 'transparent';

    const res = await fetch(`${base}/v1beta/interactions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': key,
      },
      body: JSON.stringify({
        model: imageModel,
        input: prompt,
        store: false,
        response_modalities: ['text', 'image'],
        response_format: responseFormat,
      }),
    });
    if (res.ok) {
      const payload = await res.json();
      for (const step of payload?.steps || []) {
        if (step?.type !== 'model_output') continue;
        for (const item of step.content || []) {
          if (item?.type === 'image' && item.data) {
            const mime = item.mime_type || 'image/png';
            imgDataUrl = `data:${mime};base64,${item.data}`;
          }
        }
      }
    } else if (res.status === 401 || res.status === 403) {
      const errData = await res.json().catch(() => ({}));
      throw new Error(errData?.error?.message || `Authentication error (${res.status}). Check your Gemini API key.`);
    }
  } catch (err) {
    if (/Authentication error|API key/i.test(String(err?.message || ''))) throw err;
  }

  // Attempt 2: :generateContent fallback
  if (!imgDataUrl) {
    const gcUrl = `${base}/v1beta/models/${encodeURIComponent(imageModel)}:generateContent?key=${encodeURIComponent(key)}`;
    const gcRes = await fetch(gcUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: {
          responseModalities: ['TEXT', 'IMAGE'],
          imageConfig: { aspectRatio },
        },
      }),
    });
    const gcData = await gcRes.json().catch(() => ({}));
    if (!gcRes.ok) {
      throw new Error(gcData?.error?.message || `Gemini image generation failed (HTTP ${gcRes.status}).`);
    }
    const parts = gcData?.candidates?.[0]?.content?.parts || [];
    for (const p of parts) {
      const inline = p?.inlineData || p?.inline_data;
      if (inline?.data) {
        imgDataUrl = `data:${inline.mimeType || inline.mime_type || 'image/png'};base64,${inline.data}`;
      }
    }
  }

  if (!imgDataUrl) {
    throw new Error('Model completed without returning image bytes. Try Nano Banana 2.1 or check tier permissions.');
  }

  // Dissolve light paper background seamlessly into alpha for multi-edition cardstock support
  if (!isNb3) {
    imgDataUrl = await decontaminatePaperImage(imgDataUrl);
  }
  return imgDataUrl;
}

/**
 * Deterministic Zero-Key Card Copy Generator for instant offline crafting before entering an API key.
 */
export function generateOfflineCardCopy(brief) {
  const recipient = (brief.recipient || 'Mom').trim() || 'Mom';
  const pronoun = brief.voice === 'We' ? 'we' : 'I';
  const possessive = brief.voice === 'We' ? 'our' : 'my';
  const amount = (brief.passAmount || '$100').trim() || '$100';
  const activity = (brief.passActivity || 'a special treat').trim();
  const details = (brief.personalDetails || '').trim();

  const occasionPresets = {
    christmas: {
      eyebrow: 'Christmas 2026',
      frontTitle: 'Merry Christmas,',
      medTop: 'Warmth, Joy &',
      medMain: 'Magic\nAll Season',
      opening: `Merry Christmas to someone truly unforgettable, ${recipient}.`,
      closing: `With all ${possessive} love,`,
      backNote: 'May your holidays sparkle with warmth and joy.',
    },
    birthday: {
      eyebrow: 'Celebrate You',
      frontTitle: 'Happy Birthday,',
      medTop: 'Cheers To',
      medMain: 'Your Best\nYear Yet',
      opening: `Happy Birthday, ${recipient}! Today is all about celebrating everything you bring into ${possessive} life.`,
      closing: `With warmest birthday love,`,
      backNote: 'Here is to a radiant year ahead.',
    },
    anniversary: {
      eyebrow: 'Together Always',
      frontTitle: 'Happy Anniversary,',
      medTop: 'Every Year',
      medMain: 'Sweeter\nTogether',
      opening: `Happy Anniversary, ${recipient}. Every year together gives ${pronoun === 'we' ? 'us' : 'me'} even more reasons to celebrate.`,
      closing: `Forever yours,`,
      backNote: 'To a lifetime of favorite evenings together.',
    },
    thankyou: {
      eyebrow: 'With Gratitude',
      frontTitle: 'Thank You,',
      medTop: 'Heartfelt',
      medMain: 'Thanks\nTo You',
      opening: `Thank you so much, ${recipient}. Your thoughtfulness and generosity made all the difference.`,
      closing: `With sincere gratitude,`,
      backNote: 'Kindness stays with us long after the day passes.',
    },
    fathersday: {
      eyebrow: 'With Love & Pride',
      frontTitle: 'Celebrating,',
      medTop: 'Here Is To',
      medMain: 'The Very\nBest',
      opening: `To the very best ${recipient} — thank you for always showing up with warmth, humor, and care.`,
      closing: `With all ${possessive} love,`,
      backNote: 'Grateful for every memory together.',
    },
    celebration: {
      eyebrow: 'Big Milestone',
      frontTitle: 'Congratulations,',
      medTop: 'Cheers To',
      medMain: 'This New\nChapter',
      opening: `Congratulations, ${recipient}! You earned every bit of this celebration.`,
      closing: `So proud of you,`,
      backNote: 'May every door ahead open effortlessly.',
    },
  };

  const p = occasionPresets[brief.occasion] || occasionPresets.christmas;
  const giftPara = brief.showPass
    ? `The ${amount} inside this card has one joyful purpose: ${activity}. No practical chores or excuses — just go enjoy yourself and savor every minute!`
    : `Wishing you calm, laughter, and every single good thing coming your way this season.`;

  const extraPara = details
    ? details
    : `Thank you for filling ${possessive} days with warmth and kindness. Wishing you joy, health, and the very best ahead!`;

  return {
    eyebrow: p.eyebrow,
    frontTitle: p.frontTitle,
    focalName: recipient,
    medallionTop: p.medTop,
    medallionMain: p.medMain,
    passKicker: 'Special Gift Enclosed Inside',
    passBadge: `Official ${brief.occasionLabel || 'Gift'} Pass`,
    passSubtitle: `${recipient}'s Special Treat`,
    passDescription: `The ${amount} tucked inside this card is dedicated strictly to ${activity}!`,
    ledger1Label: 'Valid For',
    ledger1Value: 'Pure Fun',
    ledger2Label: 'Chores',
    ledger2Value: 'None Allowed',
    ledger3Label: 'Expires',
    ledger3Value: 'Never',
    leftToast: `"Designed with love for ${recipient} — savor every single moment."`,
    salutation: `Dear ${recipient},`,
    letterParagraphs: [p.opening, giftPara, extraPara],
    closingPhrase: p.closing,
    footerLeft: brief.showPass ? `${recipient.toUpperCase()}'S GIFT FUND · ${amount}` : `${p.eyebrow.toUpperCase()}`,
    footerRight: '2026 Edition',
    backTitle: `Specially Made For ${recipient}`,
    backYear: '2026 Edition',
    backNote: p.backNote,
  };
}
