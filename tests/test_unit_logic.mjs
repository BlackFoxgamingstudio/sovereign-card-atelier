import assert from 'node:assert/strict';
import { BUILTIN_SHOP_CARDS, normalizeCard } from '../js/catalog.js';
import { decodeSharePayload, encodeSharePayload, escapeHtml } from '../js/card-renderer.js';
import { generateOfflineCardCopy } from '../js/gemini-client.js';

// 1. Built-in Shop Catalog validation
assert.ok(BUILTIN_SHOP_CARDS.length >= 8, 'Expected at least 8 built-in shop cards');
const momCard = BUILTIN_SHOP_CARDS.find((c) => c.id === 'mom-christmas-casino-2026');
assert.ok(momCard, 'Mom Christmas Casino card must exist in catalog');
assert.equal(momCard.passAmount, '$150');
assert.ok(momCard.letterParagraphs.join(' ').toLowerCase().includes('casino'));

// 2. Card normalizer ensures safe defaults
const custom = normalizeCard({ focalName: 'Sarah', letterParagraphs: ['Hello Sarah!'] });
assert.equal(custom.focalName, 'Sarah');
assert.equal(custom.letterParagraphs.length, 1);
assert.ok(custom.id.startsWith('card-'));

// 3. Share URL encode/decode roundtrip (including stripping oversized custom data URLs)
const bigArtCard = normalizeCard({
  ...momCard,
  customFrontArtUrl: 'data:image/png;base64,' + 'A'.repeat(25000),
});
const { encoded, strippedCustomArt } = encodeSharePayload(bigArtCard);
assert.equal(strippedCustomArt, true);
const decoded = decodeSharePayload(encoded);
assert.equal(decoded.focalName, 'Mom');
assert.equal(decoded.customFrontArtUrl, '');

// 4. Offline deterministic copy generator
const offline = generateOfflineCardCopy({
  occasion: 'birthday',
  occasionLabel: 'Birthday',
  recipient: 'Elena',
  voice: 'We',
  showPass: true,
  passAmount: '$75',
  passActivity: 'concert tickets',
  personalDetails: 'Have the best night!',
});
assert.equal(offline.focalName, 'Elena');
assert.ok(offline.passDescription.includes('$75'));
assert.ok(offline.letterParagraphs.join(' ').includes('concert tickets'));

// 5. HTML escaping prevents XSS
assert.equal(escapeHtml('<script>alert(1)</script>'), '&lt;script&gt;alert(1)&lt;/script&gt;');

console.log('ALL_UNIT_TESTS_PASS: 5/5 suites verified.');
