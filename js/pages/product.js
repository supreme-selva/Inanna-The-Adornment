import { state } from '../state-manager.js';
import { SITE_CONFIG } from '../config.js';
import { formatCategory, productUrl } from '../products.js';

export function renderProductPage() {
  const root = document.getElementById('pdp');
  if (!root) return;
  
  const params = new URLSearchParams(window.location.search);
  const id = params.get('id');
  const product = state.products.find(p => p.id === id);
  
  if (!product) {
    root.innerHTML = `
      <div class="pdp-missing">
        <h2>We couldn't find that piece</h2>
        <p>It may have been removed from the catalogue.</p>
        <a href="collection.html?category=all" class="btn-outline">Browse all jewellery</a>
      </div>
    `;
    return;
  }
  
  document.title = `${product.name} | Inanna`;
  
  const crumbs = document.getElementById('pdpCrumbs');
  if (crumbs) {
    crumbs.innerHTML = `
      <a href="index.html">Home</a><span>/</span>
      <a href="collection.html?category=${product.category}">${formatCategory(product.category)}</a>
      <span>/</span><em>${product.name}</em>
    `;
  }
  
  const alternates = state.products
    .filter(p => p.category === product.category && p.id !== product.id)
    .slice(0, 3)
    .map(p => p.image);
  
  const ownImages = (product.images && product.images.length) ? product.images.slice() : [product.image];
  const gallery = (product.images && product.images.length > 1) ? product.images : [product.image, ...alternates];
  
  const isWishlisted = state.wishlist.includes(product.id);
  const discountPercent = Math.round(((product.originalPrice - product.price) / product.originalPrice) * 100);
  const specItems = (product.specs || '').split('|').map(s => s.trim()).filter(Boolean);
  const stockLabel = product.inStock === false ? 'Sold out' : 'In stock · ships in 2–4 days';
  
  const thumbsHtml = gallery.map((src, i) => `
    <button class="pdp-thumb ${i === 0 ? 'active' : ''}" data-index="${i}" aria-label="View image ${i + 1}">
      <img src="${src}" alt="" />
    </button>
  `).join('');
  
  const priceHtml = product.originalPrice > product.price
    ? `<span class="original-price">${SITE_CONFIG.currency}${product.originalPrice.toLocaleString('en-IN')}</span>
       <span class="discount-badge">${discountPercent}% off</span>`
    : '';
  
  root.innerHTML = `
    <div class="pdp-gallery">
      <div class="pdp-thumbs" id="pdpThumbs">${thumbsHtml}</div>
      <div class="pdp-stage">
        <img id="pdpMainImg" src="${gallery[0]}" alt="${product.name}" />
        <button class="wishlist-btn pdp-wish ${isWishlisted ? 'active' : ''}" 
                id="pdpWishBtn" title="Save to wishlist">
          <i class="${isWishlisted ? 'fas' : 'far'} fa-heart"></i>
        </button>
        <span class="pdp-counter" id="pdpCounter">1 / ${gallery.length}</span>
      </div>
    </div>
    <div class="pdp-info">
      <span class="product-category">${formatCategory(product.category)}</span>
      <h1 class="pdp-title">${product.name}</h1>
      <div class="pdp-price">
        <span class="current-price">${SITE_CONFIG.currency}${product.price.toLocaleString('en-IN')}</span>
        ${priceHtml}
      </div>
      <p class="pdp-desc">${product.description}</p>
      <div class="pdp-option">
        <span class="pdp-option-label">Colour: <strong>Gold</strong></span>
        <span class="pdp-swatch" aria-hidden="true"></span>
      </div>
      <div class="pdp-option">
        <span class="pdp-option-label">Size: <strong>One size</strong></span>
        <span class="pdp-size">One size</span>
      </div>
      <button class="btn-gold pdp-add" id="pdpAddBtn" ${product.inStock === false ? 'disabled' : ''}>
        <i class="fas fa-shopping-bag" style="display:inline"></i>
        ${product.inStock === false ? 'Sold out' : 'Add to bag'}
      </button>
      <p class="pdp-stock">${stockLabel}</p>
      <ul class="pdp-perks">
        <li><i class="fas fa-truck"></i> Free delivery on orders over ${SITE_CONFIG.currency}${SITE_CONFIG.freeShippingThreshold}</li>
        <li><i class="fas fa-rotate-left"></i> 7 days easy exchange</li>
        <li><i class="fas fa-shield-halved"></i> Lifetime anti-tarnish promise</li>
      </ul>
    </div>
  `;
  
  const pdpBelow = document.getElementById('pdpBelow');
  if (pdpBelow) {
    const stripHtml = gallery.slice(0, 3).map(src =>
      `<img src="${src}" alt="${product.name} detail" loading="lazy" />`
    ).join('');
    
    const specHtml = specItems.map(s => `<li>${s}</li>`).join('') +
      '<li>18K gold PVD over 316L stainless steel</li>' +
      '<li>Waterproof, sweatproof and hypoallergenic</li>';
    
    pdpBelow.innerHTML = `
      <div class="pdp-strip">${stripHtml}</div>
      <details class="pdp-details" open>
        <summary>Product details <i class="fas fa-chevron-down"></i></summary>
        <ul>${specHtml}</ul>
      </details>
      <details class="pdp-details">
        <summary>Care <i class="fas fa-chevron-down"></i></summary>
        <ul>
          <li>Safe to wear in the shower, gym and pool</li>
          <li>Let perfume dry before wearing for maximum shine</li>
          <li>Store in the Inanna pouch</li>
        </ul>
      </details>
      <details class="pdp-details">
        <summary>Delivery &amp; payment <i class="fas fa-chevron-down"></i></summary>
        <ul>
          <li>Pan-India shipping, 2-4 business days</li>
          <li>Order confirmed on WhatsApp, pay via UPI / GPay / bank transfer</li>
        </ul>
      </details>
    `;
  }
  
  const mainImg = document.getElementById('pdpMainImg');
  const counter = document.getElementById('pdpCounter');
  
  root.querySelectorAll('.pdp-thumb').forEach(btn => {
    btn.addEventListener('click', () => {
      const i = Number(btn.dataset.index);
      mainImg.src = gallery[i];
      counter.textContent = `${i + 1} / ${gallery.length}`;
      root.querySelectorAll('.pdp-thumb').forEach(b => {
        b.classList.toggle('active', b === btn);
      });
    });
  });
  
  const addBtn = document.getElementById('pdpAddBtn');
  if (addBtn) {
    addBtn.addEventListener('click', () => window.addToCart(product.id));
  }
  
  const wishBtn = document.getElementById('pdpWishBtn');
  if (wishBtn) {
    wishBtn.addEventListener('click', () => {
      window.toggleWishlist(product.id);
      const on = state.wishlist.includes(product.id);
      wishBtn.classList.toggle('active', on);
      wishBtn.innerHTML = `<i class="${on ? 'fas' : 'far'} fa-heart"></i>`;
    });
  }
  
  const related = document.getElementById('pdpRelated');
  const picks = state.products
    .filter(p => p.id !== product.id && p.category === product.category)
    .slice(0, 4);
  const fill = state.products
    .filter(p => p.id !== product.id && picks.indexOf(p) === -1)
    .slice(0, 4 - picks.length);
  const items = [...picks, ...fill];
  
  if (related && items.length) {
    related.innerHTML = `
      <h2 class="pdp-related-title">You may also like</h2>
      <div class="product-grid">
        ${items.map(p => `
          <a class="product-card" href="${productUrl(p.id)}">
            <div class="product-img-wrap">
              <img src="${p.image}" alt="${p.name}" class="product-img" loading="lazy" />
            </div>
            <div class="product-details">
              <span class="product-category">${formatCategory(p.category)}</span>
              <h4 class="product-name">${p.name}</h4>
              <div class="price-row">
                <span class="current-price">${SITE_CONFIG.currency}${p.price}</span>
              </div>
            </div>
          </a>
        `).join('')}
      </div>
    `;
  }
}
