import { state } from './state-manager.js';
import { saveCart } from './storage.js';
import { SITE_CONFIG } from './config.js';
import { showToast } from './ui.js';

export function addToCart(productId) {
  const product = state.products.find(p => p.id === productId);
  if (!product) return;
  
  const existing = state.cart.find(item => item.id === productId);
  if (existing) {
    existing.qty += 1;
  } else {
    state.cart.push({
      id: product.id,
      name: product.name,
      price: product.price,
      image: product.image,
      category: product.category,
      qty: 1
    });
  }
  
  saveCart(state.cart);
  updateCartUI();
  showToast(`Added "${product.name}" to your bag!`);
  openCart();
}

export function updateCartQty(productId, delta) {
  const item = state.cart.find(i => i.id === productId);
  if (!item) return;
  
  item.qty += delta;
  if (item.qty <= 0) {
    state.cart = state.cart.filter(i => i.id !== productId);
  }
  
  saveCart(state.cart);
  updateCartUI();
}

export function removeFromCart(productId) {
  state.cart = state.cart.filter(i => i.id !== productId);
  saveCart(state.cart);
  updateCartUI();
  showToast("Item removed from bag");
}

export function updateCartUI() {
  const totalItems = state.cart.reduce((sum, item) => sum + item.qty, 0);
  const cartCounter = document.getElementById('cartCounter');
  
  if (cartCounter) {
    cartCounter.innerText = totalItems;
    cartCounter.style.display = totalItems > 0 ? 'flex' : 'none';
  }
  
  const drawerBody = document.getElementById('cartItemsList');
  const subtotalElem = document.getElementById('cartSubtotal');
  const shippingElem = document.getElementById('cartShipping');
  const totalElem = document.getElementById('cartTotal');
  const meterFill = document.getElementById('meterFill');
  const meterText = document.getElementById('meterText');
  
  const subtotal = state.cart.reduce((sum, item) => sum + (item.price * item.qty), 0);
  const giftWrapFee = state.giftWrap ? SITE_CONFIG.giftWrapPrice : 0;
  const isFreeShipping = subtotal >= SITE_CONFIG.freeShippingThreshold || subtotal === 0;
  const shippingFee = isFreeShipping ? 0 : SITE_CONFIG.defaultShippingFee;
  const grandTotal = subtotal + shippingFee + giftWrapFee;
  
  if (subtotalElem) subtotalElem.innerText = SITE_CONFIG.currency + subtotal;
  if (shippingElem) shippingElem.innerText = isFreeShipping ? 'FREE' : SITE_CONFIG.currency + shippingFee;
  if (totalElem) totalElem.innerText = SITE_CONFIG.currency + grandTotal;
  
  if (meterFill && meterText) {
    if (subtotal >= SITE_CONFIG.freeShippingThreshold) {
      meterFill.style.width = '100%';
      meterText.innerHTML = '<strong>Free shipping unlocked!</strong>';
    } else {
      const needed = SITE_CONFIG.freeShippingThreshold - subtotal;
      meterFill.style.width = Math.min(100, Math.round((subtotal / SITE_CONFIG.freeShippingThreshold) * 100)) + '%';
      meterText.innerHTML = `Add <strong>${SITE_CONFIG.currency}${needed}</strong> more for free shipping`;
    }
  }
  
  if (!drawerBody) return;
  
  if (state.cart.length === 0) {
    drawerBody.innerHTML = `
      <div class="cart-empty-state">
        <h4>Your jewellery bag is empty</h4>
        <p style="margin-top:.5rem;font-size:.85rem">Explore our 18K gold anti-tarnish collection.</p>
        <button class="btn-luxury" style="margin-top:1.5rem" onclick="window.closeCart()">Browse Collection</button>
      </div>
    `;
    return;
  }
  
  drawerBody.innerHTML = state.cart.map(item => `
    <div class="cart-item">
      <img src="${item.image}" alt="${item.name}" class="cart-item-img" />
      <div class="cart-item-info">
        <h5>${item.name}</h5>
        <div class="cart-item-price">${SITE_CONFIG.currency}${item.price}</div>
        <div class="qty-control">
          <button class="qty-btn" onclick="window.updateCartQty('${item.id}',-1)">-</button>
          <span class="qty-num">${item.qty}</span>
          <button class="qty-btn" onclick="window.updateCartQty('${item.id}',1)">+</button>
        </div>
      </div>
      <button class="cart-item-delete" onclick="window.removeFromCart('${item.id}')" title="Remove">
        <i class="fas fa-trash-alt"></i>
      </button>
    </div>
  `).join('');
}

export function openCart() {
  document.getElementById('cartDrawer')?.classList.add('active');
  document.getElementById('drawerBackdrop')?.classList.add('active');
  document.body.style.overflow = 'hidden';
}

export function closeCart() {
  document.getElementById('cartDrawer')?.classList.remove('active');
  document.getElementById('drawerBackdrop')?.classList.remove('active');
  document.body.style.overflow = '';
}

export function getCartTotal() {
  const subtotal = state.cart.reduce((sum, item) => sum + (item.price * item.qty), 0);
  const giftWrapFee = state.giftWrap ? SITE_CONFIG.giftWrapPrice : 0;
  const isFreeShipping = subtotal >= SITE_CONFIG.freeShippingThreshold;
  const shippingFee = isFreeShipping ? 0 : SITE_CONFIG.defaultShippingFee;
  
  return {
    subtotal,
    shippingFee,
    giftWrapFee,
    grandTotal: subtotal + shippingFee + giftWrapFee,
    isFreeShipping
  };
}

export function initCart() {
  updateCartUI();
  
  const cartTrigger = document.getElementById('cartTriggerBtn');
  const cartCloseBtn = document.getElementById('cartCloseBtn');
  const drawerBackdrop = document.getElementById('drawerBackdrop');
  
  if (cartTrigger) cartTrigger.addEventListener('click', openCart);
  if (cartCloseBtn) cartCloseBtn.addEventListener('click', closeCart);
  if (drawerBackdrop) drawerBackdrop.addEventListener('click', closeCart);
  
  const giftWrapCheckbox = document.getElementById('giftWrapCheckbox');
  if (giftWrapCheckbox) {
    giftWrapCheckbox.addEventListener('change', e => {
      state.giftWrap = e.target.checked;
      updateCartUI();
    });
  }
}
