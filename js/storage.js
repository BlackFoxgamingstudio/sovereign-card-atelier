/**
 * storage.js — IndexedDB Published Card Vault (supports full Gemini artwork blobs) +
 * Session/Local API Key Vault + Shopping Bag & Orders persistence.
 */

import { BUILTIN_SHOP_CARDS, normalizeCard } from './catalog.js';

const DB_NAME = 'sovereign_card_atelier_db_v1';
const STORE_CARDS = 'published_cards';
const LS_FALLBACK_CARDS = 'sca_fallback_published_cards_v1';
const LS_DRAFT = 'sca_wizard_draft_v1';
const LS_CART = 'sca_shopping_cart_v1';
const LS_ORDERS = 'sca_completed_orders_v1';
const LS_THEME = 'sca_studio_theme_v1';
const LS_KEY_REMEMBER = 'sca_gemini_api_key_local_v1';
const SS_KEY_SESSION = 'sca_gemini_api_key_session_v1';
const LS_PROXY = 'sca_gemini_proxy_url_v1';
const LS_MODELS = 'sca_gemini_models_pref_v1';

function openDb() {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_CARDS)) {
        db.createObjectStore(STORE_CARDS, { keyPath: 'id' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error('IndexedDB open error'));
  });
}

export async function listUserPublishedCards() {
  try {
    const db = await openDb();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_CARDS, 'readonly');
      const req = tx.objectStore(STORE_CARDS).getAll();
      req.onsuccess = () => {
        const list = (req.result || []).map((c) => normalizeCard({ ...c, isUserPublished: true }));
        list.sort((a, b) => String(b.publishedAt).localeCompare(String(a.publishedAt)));
        resolve(list);
      };
      req.onerror = () => reject(req.error);
    });
  } catch {
    try {
      const arr = JSON.parse(localStorage.getItem(LS_FALLBACK_CARDS) || '[]');
      return arr.map((c) => normalizeCard({ ...c, isUserPublished: true }));
    } catch {
      return [];
    }
  }
}

export async function saveUserPublishedCard(card) {
  const clean = normalizeCard({
    ...card,
    isUserPublished: true,
    publishedAt: new Date().toISOString(),
  });
  try {
    const db = await openDb();
    await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_CARDS, 'readwrite');
      tx.objectStore(STORE_CARDS).put(clean);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    const existing = await listUserPublishedCards();
    const filtered = existing.filter((c) => c.id !== clean.id);
    filtered.unshift(clean);
    localStorage.setItem(LS_FALLBACK_CARDS, JSON.stringify(filtered));
  }
  return clean;
}

export async function deleteUserPublishedCard(id) {
  try {
    const db = await openDb();
    await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_CARDS, 'readwrite');
      tx.objectStore(STORE_CARDS).delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    const existing = await listUserPublishedCards();
    localStorage.setItem(LS_FALLBACK_CARDS, JSON.stringify(existing.filter((c) => c.id !== id)));
  }
}

export async function getAllShopCards() {
  const userCards = await listUserPublishedCards();
  const userIds = new Set(userCards.map((c) => c.id));
  const builtins = BUILTIN_SHOP_CARDS.filter((c) => !userIds.has(c.id));
  return [...userCards, ...builtins];
}

export async function findCardById(id) {
  const all = await getAllShopCards();
  return all.find((c) => c.id === id) || null;
}

/* API Key Vault (Never touches Git/server; Session default or explicit Local opt-in) */
export function getGeminiKeyConfig() {
  const localVal = localStorage.getItem(LS_KEY_REMEMBER) || '';
  const sessVal = sessionStorage.getItem(SS_KEY_SESSION) || '';
  return {
    apiKey: localVal || sessVal,
    rememberDevice: Boolean(localVal),
    proxyUrl: localStorage.getItem(LS_PROXY) || '',
    models: getSavedModelPrefs(),
  };
}

export function setGeminiKeyConfig({ apiKey, rememberDevice, proxyUrl }) {
  const cleanKey = String(apiKey || '').trim();
  const cleanProxy = String(proxyUrl || '').trim().replace(/\/+$/, '');
  if (cleanProxy) localStorage.setItem(LS_PROXY, cleanProxy);
  else localStorage.removeItem(LS_PROXY);

  sessionStorage.removeItem(SS_KEY_SESSION);
  localStorage.removeItem(LS_KEY_REMEMBER);
  if (cleanKey) {
    if (rememberDevice) localStorage.setItem(LS_KEY_REMEMBER, cleanKey);
    else sessionStorage.setItem(SS_KEY_SESSION, cleanKey);
  }
}

export function clearGeminiKeyConfig() {
  sessionStorage.removeItem(SS_KEY_SESSION);
  localStorage.removeItem(LS_KEY_REMEMBER);
}

export function getSavedModelPrefs() {
  try {
    return {
      textModel: 'gemini-helium',
      imageModel: 'gemini-nano-banana-2.1',
      ...JSON.parse(localStorage.getItem(LS_MODELS) || '{}'),
    };
  } catch {
    return { textModel: 'gemini-helium', imageModel: 'gemini-nano-banana-2.1' };
  }
}

export function setSavedModelPrefs(prefs) {
  localStorage.setItem(LS_MODELS, JSON.stringify(prefs));
}

/* Wizard Draft */
export function loadWizardDraft() {
  try {
    const raw = JSON.parse(localStorage.getItem(LS_DRAFT) || 'null');
    return raw ? normalizeCard(raw) : null;
  } catch {
    return null;
  }
}

export function saveWizardDraft(card) {
  try {
    // Store full object; omit giant custom base64 >1.5MB if localStorage complains
    localStorage.setItem(LS_DRAFT, JSON.stringify(card));
  } catch {
    try {
      const trimmed = { ...card, customFrontArtUrl: '', customSwagArtUrl: '' };
      localStorage.setItem(LS_DRAFT, JSON.stringify(trimmed));
    } catch {}
  }
}

/* Shopping Cart & Orders */
export function loadCart() {
  try {
    return JSON.parse(localStorage.getItem(LS_CART) || '[]');
  } catch {
    return [];
  }
}

export function saveCart(items) {
  localStorage.setItem(LS_CART, JSON.stringify(items));
}

export function loadOrders() {
  try {
    return JSON.parse(localStorage.getItem(LS_ORDERS) || '[]');
  } catch {
    return [];
  }
}

export function appendOrder(order) {
  const existing = loadOrders();
  existing.unshift(order);
  localStorage.setItem(LS_ORDERS, JSON.stringify(existing.slice(0, 20)));
}

/* Studio Theme */
export function getStudioTheme() {
  return localStorage.getItem(LS_THEME) || 'light';
}

export function setStudioTheme(theme) {
  localStorage.setItem(LS_THEME, theme);
  document.documentElement.setAttribute('data-studio-theme', theme);
}
