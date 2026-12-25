/**
 * shop.js — Card Marketplace, Quick-View 3D Inspector, Remix Loader & Shopping Bag Checkout.
 */

import { OCCASIONS } from './catalog.js';
import {
  encodeSharePayload,
  escapeHtml,
  mountInteractiveStage,
  populatePrintContainer,
  renderFrontPanelHtml,
} from './card-renderer.js';
import {
  appendOrder,
  deleteUserPublishedCard,
  findCardById,
  getAllShopCards,
  loadCart,
  loadOrders,
  saveCart,
} from './storage.js';

export function mountShopView(container, { onRemix = null, onDisplayCard = null, onCartUpdated = null } = {}) {
  let query = '';
  let occasionFilter = 'all';
  let sortMode = 'featured';
  let allCards = [];

  async function refresh() {
    allCards = await getAllShopCards();
    render();
  }

  function filteredCards() {
    let list = [...allCards];
    if (occasionFilter === 'mine') {
      list = list.filter((c) => c.isUserPublished);
    } else if (occasionFilter !== 'all') {
      list = list.filter((c) => c.occasion === occasionFilter);
    }
    if (query.trim()) {
      const q = query.trim().toLowerCase();
      list = list.filter((c) =>
        `${c.title} ${c.creator} ${c.description} ${c.focalName} ${c.occasion}`.toLowerCase().includes(q)
      );
    }
    if (sortMode === 'newest') {
      list.sort((a, b) => String(b.publishedAt).localeCompare(String(a.publishedAt)));
    } else if (sortMode === 'price-asc') {
      list.sort((a, b) => Number(a.priceDigital) - Number(b.priceDigital));
    } else if (sortMode === 'price-desc') {
      list.sort((a, b) => Number(b.pricePrint) - Number(a.pricePrint));
    } else {
      list.sort((a, b) => {
        if (Boolean(a.isUserPublished) !== Boolean(b.isUserPublished)) return a.isUserPublished ? -1 : 1;
        if (Boolean(a.isFeatured) !== Boolean(b.isFeatured)) return a.isFeatured ? -1 : 1;
        return String(b.publishedAt).localeCompare(String(a.publishedAt));
      });
    }
    return list;
  }

  function addToCart(card, format = 'digital') {
    const cart = loadCart();
    const unitPrice = format === 'digital' ? Number(card.priceDigital || 0) : Number(card.pricePrint || 12);
    const existing = cart.find((i) => i.cardId === card.id && i.format === format);
    if (existing) {
      existing.qty += 1;
    } else {
      cart.push({
        cardId: card.id,
        title: card.title,
        creator: card.creator,
        edition: card.edition,
        format,
        unitPrice,
        qty: 1,
      });
    }
    saveCart(cart);
    if (onCartUpdated) onCartUpdated();
  }

  function openQuickView(card) {
    const modal = document.getElementById('shop-quickview-modal');
    const body = document.getElementById('shop-quickview-body');
    const titleEl = document.getElementById('shop-quickview-title');
    if (!modal || !body || !titleEl) return;

    titleEl.textContent = card.title;
    body.innerHTML = `
      <div class="showcase-grid" style="grid-template-columns:minmax(0,1fr) 310px;">
        <div data-qv-stage></div>
        <div style="display:flex;flex-direction:column;gap:12px;">
          <div class="shop-badges">
            ${card.isUserPublished ? '<span class="tag-badge is-user">Published by You</span>' : ''}
            ${card.isFeatured ? '<span class="tag-badge is-featured">Flagship</span>' : ''}
            <span class="tag-badge">${escapeHtml(card.occasion)}</span>
            <span class="tag-badge">${escapeHtml(card.edition)}</span>
          </div>
          <p style="margin:0;font-size:13.5px;color:var(--app-text-muted);">${escapeHtml(card.description)}</p>
          <div style="font-size:12.5px;color:var(--app-text-muted);">Designed by <strong>${escapeHtml(card.creator)}</strong></div>
          <div class="panel-card" style="padding:12px;background:var(--app-surface-elevated);">
            <div style="display:flex;justify-content:space-between;margin-bottom:8px;">
              <span>Digital Print Studio</span>
              <strong>${card.priceDigital === 0 ? 'Free' : '$' + Number(card.priceDigital).toFixed(2)}</strong>
            </div>
            <button type="button" class="btn btn-primary" style="width:100%;margin-bottom:8px;" data-qv-add="digital">
              ${card.priceDigital === 0 ? 'Add Free Digital Print to Bag' : 'Add Digital Edition to Bag'}
            </button>
            <div style="display:flex;justify-content:space-between;margin:8px 0;">
              <span>Luxury Linen Physical Print</span>
              <strong>$${Number(card.pricePrint || 12).toFixed(2)}</strong>
            </div>
            <button type="button" class="btn" style="width:100%;" data-qv-add="print">Add Physical Linen Card to Bag</button>
          </div>
          <button type="button" class="btn" data-qv-remix>Remix in 6-Step Wizard</button>
          <button type="button" class="btn" data-qv-display>Open Fullscreen Card Reader</button>
          <button type="button" class="btn" data-qv-print-now>Print Half-Fold PDF Now</button>
          <button type="button" class="btn" data-qv-share>Copy Shareable Link</button>
          ${card.isUserPublished ? '<button type="button" class="btn btn-crimson" data-qv-delete>Delete from My Shop</button>' : ''}
          <div data-qv-status style="font-size:12px;color:var(--app-success);"></div>
        </div>
      </div>`;

    mountInteractiveStage(body.querySelector('[data-qv-stage]'), card, { initialView: 'front' });
    modal.hidden = false;

    const status = body.querySelector('[data-qv-status]');
    body.querySelectorAll('[data-qv-add]').forEach((b) => {
      b.addEventListener('click', () => {
        addToCart(card, b.dataset.qvAdd);
        status.textContent = 'Added to your Shopping Bag!';
      });
    });
    body.querySelector('[data-qv-remix]')?.addEventListener('click', () => {
      modal.hidden = true;
      if (onRemix) onRemix(card);
    });
    body.querySelector('[data-qv-display]')?.addEventListener('click', () => {
      modal.hidden = true;
      if (onDisplayCard) onDisplayCard(card);
    });
    body.querySelector('[data-qv-print-now]')?.addEventListener('click', () => {
      populatePrintContainer(card);
      window.print();
    });
    body.querySelector('[data-qv-share]')?.addEventListener('click', async () => {
      const { encoded } = encodeSharePayload(card);
      const url = `${location.origin}${location.pathname}#share=${encoded}`;
      try { await navigator.clipboard.writeText(url); } catch {}
      status.textContent = 'Shareable card URL copied!';
    });
    body.querySelector('[data-qv-delete]')?.addEventListener('click', async () => {
      await deleteUserPublishedCard(card.id);
      modal.hidden = true;
      refresh();
    });
  }

  function render() {
    const cards = filteredCards();
    const userCount = allCards.filter((c) => c.isUserPublished).length;
    const recentOrders = loadOrders();

    container.innerHTML = `
      <div class="shop-header">
        <div>
          <h2>Atelier Card Shop &amp; Creator Gallery</h2>
          <p>Browse boutique curated cards alongside every custom card you design &amp; publish in the Wizard. Preview any card in 3D, remix its design, print at home, or check out via your Shopping Bag.</p>
        </div>
        <button type="button" class="btn btn-primary" data-shop-new-design>+ Design &amp; Publish New Card</button>
      </div>

      <div class="shop-toolbar">
        <div class="pill-row" role="tablist" aria-label="Filter cards by category">
          <button type="button" class="nav-pill ${occasionFilter === 'all' ? 'is-active' : ''}" data-shop-cat="all">All (${allCards.length})</button>
          <button type="button" class="nav-pill ${occasionFilter === 'mine' ? 'is-active' : ''}" data-shop-cat="mine">Published by You (${userCount})</button>
          ${OCCASIONS.map(
            (o) => `<button type="button" class="nav-pill ${occasionFilter === o.id ? 'is-active' : ''}" data-shop-cat="${o.id}">${escapeHtml(o.label)}</button>`
          ).join('')}
        </div>
        <div class="shop-search-row">
          <input class="input" id="shop-search" type="search" style="width:220px;" value="${escapeHtml(query)}" placeholder="Search cards, Mom, casino..."/>
          <select class="select" id="shop-sort" style="width:170px;" aria-label="Sort cards">
            <option value="featured" ${sortMode === 'featured' ? 'selected' : ''}>Sort: Featured First</option>
            <option value="newest" ${sortMode === 'newest' ? 'selected' : ''}>Sort: Newest Published</option>
            <option value="price-asc" ${sortMode === 'price-asc' ? 'selected' : ''}>Price: Low to High</option>
            <option value="price-desc" ${sortMode === 'price-desc' ? 'selected' : ''}>Price: High to Low</option>
          </select>
        </div>
      </div>

      ${
        cards.length === 0
          ? `<div class="panel-card" style="text-align:center;padding:40px;">
               <p style="margin:0 0 12px;color:var(--app-text-muted);">No cards match that filter yet. Create &amp; publish your own custom card in the Wizard!</p>
               <button type="button" class="btn btn-primary" data-shop-new-design>Open Card Wizard</button>
             </div>`
          : `<div class="shop-grid">
               ${cards
                 .map(
                   (c) => `
                 <article class="shop-card">
                   <div class="shop-thumb-stage" data-card-open="${escapeHtml(c.id)}" tabindex="0" role="button" aria-label="Preview ${escapeHtml(c.title)}">
                     <div class="shop-thumb-wrap">${renderFrontPanelHtml(c)}</div>
                   </div>
                   <div class="shop-badges">
                     ${c.isUserPublished ? '<span class="tag-badge is-user">Published by You</span>' : ''}
                     ${c.isFeatured ? '<span class="tag-badge is-featured">Featured</span>' : ''}
                     <span class="tag-badge">${escapeHtml(c.occasion)}</span>
                   </div>
                   <h3 class="shop-card-title">${escapeHtml(c.title)}</h3>
                   <p class="shop-card-meta">By ${escapeHtml(c.creator)} &middot; ${escapeHtml(c.description.slice(0, 96))}${c.description.length > 96 ? '...' : ''}</p>
                   <div class="shop-card-price-row">
                     <span class="price-tag">${c.priceDigital === 0 ? 'Free / $' + Number(c.pricePrint).toFixed(2) + ' Print' : '$' + Number(c.priceDigital).toFixed(2)}</span>
                     <div style="display:flex;gap:6px;">
                       <button type="button" class="btn btn-sm" data-card-remix="${escapeHtml(c.id)}">Remix</button>
                       <button type="button" class="btn btn-sm btn-primary" data-card-buy="${escapeHtml(c.id)}">Add to Bag</button>
                     </div>
                   </div>
                 </article>`
                 )
                 .join('')}
             </div>`
      }

      ${
        recentOrders.length
          ? `<section class="panel-card" style="margin-top:26px;">
               <h3 style="margin:0 0 8px;font-family:var(--font-display-heritage);font-size:20px;font-weight:400;">Recent Orders &amp; Instant Downloads</h3>
               <div style="display:grid;gap:8px;">
                 ${recentOrders
                   .slice(0, 4)
                   .map(
                     (o) => `<div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:8px;padding:10px 12px;border-radius:10px;background:var(--app-surface-elevated);border:1px solid var(--app-border);font-size:13px;">
                       <span><strong>${escapeHtml(o.orderId)}</strong> &middot; ${o.items.length} item(s) &middot; Total <strong>$${Number(o.total).toFixed(2)}</strong></span>
                       <div style="display:flex;gap:6px;flex-wrap:wrap;">
                         ${o.items.map((it) => `<button type="button" class="btn btn-sm" data-order-print="${escapeHtml(it.cardId)}">Print: ${escapeHtml(it.title.slice(0, 22))}</button>`).join('')}
                       </div>
                     </div>`
                   )
                   .join('')}
               </div>
             </section>`
          : ''
      }
    `;

    container.querySelectorAll('[data-shop-cat]').forEach((b) => {
      b.addEventListener('click', () => { occasionFilter = b.dataset.shopCat; render(); });
    });
    container.querySelector('#shop-search')?.addEventListener('input', (e) => { query = e.target.value; render(); });
    container.querySelector('#shop-sort')?.addEventListener('change', (e) => { sortMode = e.target.value; render(); });

    container.querySelectorAll('[data-card-open]').forEach((el) => {
      const handler = () => {
        const c = allCards.find((x) => x.id === el.dataset.cardOpen);
        if (c) openQuickView(c);
      };
      el.addEventListener('click', handler);
      el.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); handler(); } });
    });

    container.querySelectorAll('[data-card-remix]').forEach((b) => {
      b.addEventListener('click', () => {
        const c = allCards.find((x) => x.id === b.dataset.cardRemix);
        if (c && onRemix) onRemix(c);
      });
    });

    container.querySelectorAll('[data-card-buy]').forEach((b) => {
      b.addEventListener('click', () => {
        const c = allCards.find((x) => x.id === b.dataset.cardBuy);
        if (c) {
          addToCart(c, c.priceDigital === 0 ? 'digital' : 'digital');
          b.textContent = 'Added!';
          setTimeout(() => { b.textContent = 'Add to Bag'; }, 1000);
        }
      });
    });

    container.querySelectorAll('[data-shop-new-design]').forEach((b) => {
      b.addEventListener('click', () => { if (onRemix) onRemix(null); });
    });

    container.querySelectorAll('[data-order-print]').forEach((b) => {
      b.addEventListener('click', async () => {
        const found = await findCardById(b.dataset.orderPrint);
        if (found) {
          populatePrintContainer(found);
          window.print();
        }
      });
    });
  }

  refresh();
  return { refresh };
}

/* ============================================================
   SHOPPING BAG DRAWER CONTROLLER
   ============================================================ */
export function renderCartDrawer({ onOrderCompleted = null, onCartChanged = null } = {}) {
  const drawer = document.getElementById('cart-drawer');
  const body = document.getElementById('cart-drawer-body');
  if (!drawer || !body) return;

  let promoCode = '';
  let lastOrder = null;

  function draw() {
    const items = loadCart();
    const subtotal = items.reduce((s, it) => s + Number(it.unitPrice) * it.qty, 0);
    const hasPromo = /^(CHRISTMAS2026|MOMLOVE)$/i.test(promoCode.trim());
    const discount = hasPromo ? subtotal * 0.2 : 0;
    const total = Math.max(0, subtotal - discount);

    body.innerHTML = `
      ${
        lastOrder
          ? `<div class="status-banner is-ok" style="margin-bottom:12px;">
               <strong>Order Confirmed (${escapeHtml(lastOrder.orderId)})</strong><br/>
               Total: $${Number(lastOrder.total).toFixed(2)} — Static storefront receipt recorded locally. Your print-ready cards &amp; JSON bundles are unlocked below!
               <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:8px;">
                 ${lastOrder.items.map((it) => `<button type="button" class="btn btn-sm btn-primary" data-cart-print="${escapeHtml(it.cardId)}">Print: ${escapeHtml(it.title.slice(0, 20))}</button>`).join('')}
               </div>
             </div>`
          : ''
      }
      ${
        items.length === 0
          ? `<p style="color:var(--app-text-muted);font-size:13.5px;">Your shopping bag is currently empty. Add any card from the Shop or publish your own custom design!</p>`
          : `<div style="display:flex;flex-direction:column;gap:10px;">
               ${items
                 .map(
                   (it, idx) => `
                 <div class="cart-item">
                   <div class="cart-item-info">
                     <p class="cart-item-title">${escapeHtml(it.title)}</p>
                     <p class="cart-item-sub">${it.format === 'digital' ? 'Digital Print Studio' : 'Luxury Linen Print'} &middot; $${Number(it.unitPrice).toFixed(2)} each</p>
                     <div style="display:flex;gap:6px;align-items:center;">
                       <button type="button" class="btn btn-sm" data-qty-dec="${idx}" aria-label="Decrease quantity">-</button>
                       <strong style="font-size:13px;min-width:18px;text-align:center;">${it.qty}</strong>
                       <button type="button" class="btn btn-sm" data-qty-inc="${idx}" aria-label="Increase quantity">+</button>
                       <button type="button" class="btn btn-sm" data-qty-del="${idx}">Remove</button>
                     </div>
                   </div>
                 </div>`
                 )
                 .join('')}
             </div>
             <div class="field" style="margin-top:14px;">
               <label for="cart-promo">Promo Code (Try CHRISTMAS2026 or MOMLOVE)</label>
               <input class="input" id="cart-promo" type="text" value="${escapeHtml(promoCode)}" placeholder="Optional 20% off promo"/>
             </div>
             <div style="border-top:1px solid var(--app-border);padding-top:12px;font-size:13.5px;display:grid;gap:6px;">
               <div style="display:flex;justify-content:space-between;"><span>Subtotal</span><span>$${subtotal.toFixed(2)}</span></div>
               ${hasPromo ? `<div style="display:flex;justify-content:space-between;color:var(--app-success);"><span>Holiday Promo (20%)</span><span>-$${discount.toFixed(2)}</span></div>` : ''}
               <div style="display:flex;justify-content:space-between;font-size:17px;font-weight:700;"><span>Total</span><span>$${total.toFixed(2)}</span></div>
             </div>
             <p style="font-size:11.5px;color:var(--app-text-muted);margin:8px 0;">
               Static GitHub Pages Storefront: checkout creates an instant local order receipt and unlocks immediate print/download—no card numbers collected.
             </p>
             <button type="button" class="btn btn-primary" style="width:100%;" id="btn-complete-order">Complete Order &amp; Unlock Print Studio</button>`
      }
    `;

    body.querySelectorAll('[data-qty-dec]').forEach((b) => {
      b.addEventListener('click', () => {
        const idx = Number(b.dataset.qtyDec);
        const next = loadCart();
        if (next[idx].qty > 1) next[idx].qty--;
        else next.splice(idx, 1);
        saveCart(next);
        if (onCartChanged) onCartChanged();
        draw();
      });
    });
    body.querySelectorAll('[data-qty-inc]').forEach((b) => {
      b.addEventListener('click', () => {
        const idx = Number(b.dataset.qtyInc);
        const next = loadCart();
        next[idx].qty++;
        saveCart(next);
        if (onCartChanged) onCartChanged();
        draw();
      });
    });
    body.querySelectorAll('[data-qty-del]').forEach((b) => {
      b.addEventListener('click', () => {
        const next = loadCart();
        next.splice(Number(b.dataset.qtyDel), 1);
        saveCart(next);
        if (onCartChanged) onCartChanged();
        draw();
      });
    });
    body.querySelector('#cart-promo')?.addEventListener('input', (e) => {
      promoCode = e.target.value;
      draw();
    });
    body.querySelector('#btn-complete-order')?.addEventListener('click', () => {
      const order = {
        orderId: 'SCA-' + Date.now().toString(36).toUpperCase(),
        createdAt: new Date().toISOString(),
        total,
        items: loadCart(),
      };
      appendOrder(order);
      saveCart([]);
      lastOrder = order;
      if (onCartChanged) onCartChanged();
      if (onOrderCompleted) onOrderCompleted(order);
      draw();
    });
    body.querySelectorAll('[data-cart-print]').forEach((b) => {
      b.addEventListener('click', async () => {
        const found = await findCardById(b.dataset.cartPrint);
        if (found) {
          populatePrintContainer(found);
          window.print();
        }
      });
    });
  }

  return {
    open: () => { lastOrder = null; draw(); drawer.hidden = false; },
    close: () => { drawer.hidden = true; },
    draw,
  };
}
