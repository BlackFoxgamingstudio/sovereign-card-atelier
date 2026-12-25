/**
 * artwork-engine.js — Bespoke Botanical & Luxury Vector Motifs +
 * Client-Side HTML5 Canvas Ivory-Paper Alpha Decontamination.
 */

export const MOTIFS = [
  {
    id: 'mom-christmas-wreath',
    name: 'Holiday Wreath & Lucky Charms (Hand-Painted)',
    occasion: 'christmas',
    frontAsset: './assets/mom_wreath_alpha.png',
    swagAsset: './assets/mom_swag_alpha.png',
  },
  {
    id: 'winter-holly-starlight',
    name: 'Evergreen Pine & Starlight Garland',
    occasion: 'christmas',
    frontSvg: (c) => `
      <svg viewBox="0 0 340 420" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <g fill="none" stroke="${c.gold}" stroke-width="1.2">
          <circle cx="170" cy="242" r="128" stroke-opacity="0.45"/>
          <circle cx="170" cy="242" r="118" stroke-dasharray="3 4" stroke-opacity="0.55"/>
        </g>
        <g stroke="${c.primary}" stroke-width="2.2" fill="none" stroke-linecap="round">
          <path d="M170 112 C110 118, 60 165, 58 242 C58 318, 112 368, 170 370"/>
          <path d="M170 112 C230 118, 280 165, 282 242 C282 318, 228 368, 170 370"/>
          <path d="M70 185 L44 172 M64 218 L34 216 M66 258 L38 268 M84 302 L58 320 M112 342 L95 366"/>
          <path d="M270 185 L296 172 M276 218 L306 216 M274 258 L302 268 M256 302 L282 320 M228 342 L245 366"/>
        </g>
        <g fill="${c.accent}">
          <circle cx="96" cy="148" r="5"/><circle cx="106" cy="142" r="4"/>
          <circle cx="244" cy="148" r="5"/><circle cx="234" cy="142" r="4"/>
          <circle cx="72" cy="282" r="5"/><circle cx="268" cy="282" r="5"/>
        </g>
        <g fill="${c.gold}">
          <path d="M170 86 L175 102 L191 107 L175 112 L170 128 L165 112 L149 107 L165 102 Z"/>
          <circle cx="122" cy="118" r="2.5"/><circle cx="218" cy="118" r="2.5"/>
          <circle cx="90" cy="336" r="2.5"/><circle cx="250" cy="336" r="2.5"/>
        </g>
        <path d="M148 366 Q170 352 192 366 Q178 390 170 374 Q162 390 148 366 Z" fill="${c.accent}"/>
      </svg>`,
    swagSvg: (c) => defaultSwagSvg(c),
  },
  {
    id: 'champagne-celebration',
    name: 'Champagne Toast & Art Deco Sunburst',
    occasion: 'birthday',
    frontSvg: (c) => `
      <svg viewBox="0 0 340 420" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <g stroke="${c.gold}" stroke-width="1.15" fill="none">
          <path d="M60 368 L60 190 A110 110 0 0 1 280 190 L280 368 Z" stroke-opacity="0.7"/>
          <path d="M74 358 L74 196 A96 96 0 0 1 266 196 L266 358 Z" stroke-opacity="0.4" stroke-dasharray="3 3"/>
          <line x1="170" y1="74" x2="170" y2="108"/>
          <line x1="112" y1="92" x2="132" y2="122"/>
          <line x1="228" y1="92" x2="208" y2="122"/>
        </g>
        <g fill="${c.gold}">
          <path d="M170 54 L173 66 L185 69 L173 72 L170 84 L167 72 L155 69 L167 66 Z"/>
          <circle cx="96" cy="140" r="2.6"/><circle cx="244" cy="140" r="2.6"/>
          <circle cx="88" cy="240" r="2.2"/><circle cx="252" cy="240" r="2.2"/>
          <circle cx="110" cy="340" r="2.5"/><circle cx="230" cy="340" r="2.5"/>
        </g>
        <path d="M110 356 C140 338, 200 338, 230 356" stroke="${c.accent}" stroke-width="2" fill="none"/>
      </svg>`,
    swagSvg: (c) => defaultSwagSvg(c),
  },
  {
    id: 'botanical-olive-blooms',
    name: 'Pressed Olive & Wildflower Crest',
    occasion: 'thankyou',
    frontSvg: (c) => `
      <svg viewBox="0 0 340 420" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <g fill="none" stroke="${c.primary}" stroke-width="1.8" stroke-linecap="round">
          <path d="M170 375 C112 360, 74 300, 82 215 C90 150, 128 115, 170 112"/>
          <path d="M170 375 C228 360, 266 300, 258 215 C250 150, 212 115, 170 112"/>
        </g>
        <g fill="${c.primary}" fill-opacity="0.72">
          <ellipse cx="76" cy="250" rx="16" ry="7" transform="rotate(-35 76 250)"/>
          <ellipse cx="264" cy="250" rx="16" ry="7" transform="rotate(35 264 250)"/>
          <ellipse cx="92" cy="185" rx="14" ry="6" transform="rotate(-25 92 185)"/>
          <ellipse cx="248" cy="185" rx="14" ry="6" transform="rotate(25 248 185)"/>
          <ellipse cx="106" cy="316" rx="15" ry="6.5" transform="rotate(-55 106 316)"/>
          <ellipse cx="234" cy="316" rx="15" ry="6.5" transform="rotate(55 234 316)"/>
        </g>
        <g fill="${c.accent}">
          <circle cx="118" cy="136" r="6"/><circle cx="222" cy="136" r="6"/>
          <circle cx="170" cy="375" r="7"/>
        </g>
        <g fill="${c.gold}">
          <circle cx="170" cy="108" r="3.5"/>
          <circle cx="144" cy="364" r="3"/><circle cx="196" cy="364" r="3"/>
        </g>
      </svg>`,
    swagSvg: (c) => defaultSwagSvg(c),
  },
  {
    id: 'anniversary-velvet-arch',
    name: 'Celestial Moon & Twin Hearts Arch',
    occasion: 'anniversary',
    frontSvg: (c) => `
      <svg viewBox="0 0 340 420" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <g fill="none" stroke="${c.gold}" stroke-width="1.2">
          <rect x="64" y="114" width="212" height="252" rx="106" stroke-opacity="0.72"/>
          <rect x="74" y="124" width="192" height="232" rx="96" stroke-opacity="0.38" stroke-dasharray="2.5 3"/>
        </g>
        <g fill="${c.accent}">
          <path d="M161 344 C161 344 148 335 148 326 C148 321 152 318 156 318 C158.5 318 160 319.5 161 321 C162 319.5 163.5 318 166 318 C170 318 174 321 174 326 C174 335 161 344 161 344 Z"/>
          <path d="M179 344 C179 344 166 335 166 326 C166 321 170 318 174 318 C176.5 318 178 319.5 179 321 C180 319.5 181.5 318 184 318 C188 318 192 321 192 326 C192 335 179 344 179 344 Z" fill-opacity="0.78"/>
        </g>
        <g fill="${c.gold}">
          <path d="M170 92 L173 102 L183 105 L173 108 L170 118 L167 108 L157 105 L167 102 Z"/>
          <circle cx="96" cy="148" r="2.2"/><circle cx="244" cy="148" r="2.2"/>
        </g>
      </svg>`,
    swagSvg: (c) => defaultSwagSvg(c),
  },
  {
    id: 'golden-compass-weekend',
    name: 'Heritage Compass & Oak Laurel',
    occasion: 'fathersday',
    frontSvg: (c) => `
      <svg viewBox="0 0 340 420" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <g fill="none" stroke="${c.gold}" stroke-width="1.3">
          <circle cx="170" cy="240" r="120" stroke-opacity="0.65"/>
          <circle cx="170" cy="240" r="108" stroke-dasharray="2 4" stroke-opacity="0.5"/>
          <path d="M170 95 L170 120 M170 360 L170 385 M35 240 L60 240 M280 240 L305 240"/>
        </g>
        <g stroke="${c.primary}" stroke-width="2" fill="none">
          <path d="M90 326 C56 286, 56 198, 94 152"/>
          <path d="M250 326 C284 286, 284 198, 246 152"/>
        </g>
        <g fill="${c.accent}">
          <polygon points="170,114 176,126 170,138 164,126"/>
          <polygon points="170,342 176,354 170,366 164,354"/>
        </g>
      </svg>`,
    swagSvg: (c) => defaultSwagSvg(c),
  },
];

function defaultSwagSvg(c) {
  return `
    <svg viewBox="0 0 360 110" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <g fill="none" stroke="${c.primary}" stroke-width="1.8" stroke-linecap="round">
        <path d="M24 44 C95 82, 265 82, 336 44"/>
        <path d="M62 58 L46 42 M95 70 L78 52 M134 76 L120 60 M226 76 L240 60 M265 70 L282 52 M298 58 L314 42"/>
      </g>
      <g fill="${c.accent}">
        <circle cx="110" cy="66" r="4"/><circle cx="118" cy="72" r="3.2"/>
        <circle cx="250" cy="66" r="4"/><circle cx="242" cy="72" r="3.2"/>
      </g>
      <g fill="${c.gold}">
        <path d="M180 62 L183 72 L193 75 L183 78 L180 88 L177 78 L167 75 L177 72 Z"/>
        <circle cx="72" cy="40" r="2.3"/><circle cx="288" cy="40" r="2.3"/>
      </g>
    </svg>`;
}

export function getMotifById(id) {
  return MOTIFS.find((m) => m.id === id) || MOTIFS[0];
}

export function getEditionSvgPalette(edition) {
  const map = {
    ivory: { primary: '#143629', accent: '#7f1d28', gold: '#b58932' },
    velvet: { primary: '#b5d6c3', accent: '#e7b96a', gold: '#e4c77f' },
    burgundy: { primary: '#f4e6cf', accent: '#e9c77f', gold: '#f2d996' },
    porcelain: { primary: '#172b40', accent: '#9b5a28', gold: '#b78548' },
    champagne: { primary: '#2d1f16', accent: '#8c3728', gold: '#9e6f28' },
    midnight: { primary: '#dce4ea', accent: '#dfb96f', gold: '#e2c588' },
  };
  return map[edition] || map.ivory;
}

/**
 * Client-side Canvas paper-background removal & color decontamination.
 * Converts uniform light-paper generated images or scans into clean transparent PNG data URLs
 * so they blend seamlessly onto any cardstock palette (including Emerald Velvet & Burgundy Reserve).
 */
export async function decontaminatePaperImage(dataUrl, { lowThresh = 12, highThresh = 32 } = {}) {
  const img = await new Promise((resolve, reject) => {
    const el = new Image();
    el.crossOrigin = 'anonymous';
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error('Unable to load image for Canvas processing.'));
    el.src = dataUrl;
  });

  const maxDim = 1024;
  const scale = Math.min(1, maxDim / Math.max(img.naturalWidth || 1, img.naturalHeight || 1));
  const w = Math.max(1, Math.round((img.naturalWidth || 800) * scale));
  const h = Math.max(1, Math.round((img.naturalHeight || 1000) * scale));

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  ctx.drawImage(img, 0, 0, w, h);

  const imageData = ctx.getImageData(0, 0, w, h);
  const d = imageData.data;

  // Estimate border background RGB from outer 12px perimeter
  let sumR = 0, sumG = 0, sumB = 0, cnt = 0;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (x < 12 || x >= w - 12 || y < 12 || y >= h - 12) {
        const idx = (y * w + x) * 4;
        sumR += d[idx];
        sumG += d[idx + 1];
        sumB += d[idx + 2];
        cnt++;
      }
    }
  }
  const bgR = sumR / Math.max(1, cnt);
  const bgG = sumG / Math.max(1, cnt);
  const bgB = sumB / Math.max(1, cnt);

  // Only dissolve when perimeter is bright paper/linen background
  const luminance = 0.2126 * bgR + 0.7152 * bgG + 0.0722 * bgB;
  if (luminance < 185) {
    return canvas.toDataURL('image/png');
  }

  const bgRb = bgR - bgB;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const idx = (y * w + x) * 4;
      const r = d[idx], g = d[idx + 1], b = d[idx + 2];
      const dr = r - bgR, dg = g - bgG, db = b - bgB;
      const dist = Math.sqrt(dr * dr + dg * dg + db * db);
      const goldBoost = Math.max(0, Math.min(14, ((r - b) - bgRb) * 0.9));
      const eff = dist + goldBoost;

      let alpha = Math.max(0, Math.min(1, (eff - lowThresh) / (highThresh - lowThresh)));
      const edgeDist = Math.min(x, w - 1 - x, y, h - 1 - y);
      alpha *= Math.max(0, Math.min(1, edgeDist / 12));

      if (alpha > 0.04 && alpha < 0.98) {
        const denom = Math.max(alpha, 0.35);
        const deR = Math.max(0, Math.min(255, (r - (1 - alpha) * bgR) / denom));
        const deG = Math.max(0, Math.min(255, (g - (1 - alpha) * bgG) / denom));
        const deB = Math.max(0, Math.min(255, (b - (1 - alpha) * bgB) / denom));
        const mix = (1 - alpha) * 0.85;
        d[idx] = Math.round(r * (1 - mix) + deR * mix);
        d[idx + 1] = Math.round(g * (1 - mix) + deG * mix);
        d[idx + 2] = Math.round(b * (1 - mix) + deB * mix);
      }
      d[idx + 3] = Math.round(alpha * 255);
    }
  }

  ctx.putImageData(imageData, 0, 0);
  return canvas.toDataURL('image/png');
}
