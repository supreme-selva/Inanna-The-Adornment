import { state } from './state-manager.js';
import { SITE_CONFIG } from './config.js';

export function formatCategory(cat) {
  const map = {
    necklaces: 'Neck Chain & Pendant',
    earrings: 'Earrings & Huggies',
    cuffs: 'Hand Cuff & Bangle',
    rings: 'Statement Ring',
    bracelets: 'Bracelet & Anklet'
  };
  return map[cat] || cat;
}

export function productUrl(id) {
  return `product.html?id=${encodeURIComponent(id)}`;
}

export function filterProducts(category) {
  state.currentCategory = category;
  renderProducts();
}

export function searchProducts(query) {
  state.searchQuery = query.toLowerCase().trim();
  renderProducts();
}

export function sortProducts(sortBy) {
  state.sortBy = sortBy;
  renderProducts();
}

export function renderProducts() {
  const grid = document.getElementById('productGrid');
  if (!grid) return;
  
  let filtered = state.products.filter(item => {
    const matchCategory = state.currentCategory === 'all' || item.category === state.currentCategory;
    const matchSearch = item.name.toLowerCase().includes(state.searchQuery) || 
                       (item.description && item.description.toLowerCase().includes(state.searchQuery));
    return matchCategory && matchSearch;
  });
  
  if (state.sortBy === 'price-low') {
    filtered.sort((a, b) => a.price - b.price);
  } else if (state.sortBy === 'price-high') {
    filtered.sort((a, b) => b.price - a.price);
  } else if (state.sortBy === 'discount') {
    filtered.sort((a, b) => (b.originalPrice - b.price) - (a.originalPrice - a.price));
  }
  
  if (filtered.length === 0) {
    const isComingSoon = ['nosepins', 'hipchains'].includes(state.currentCategory);
    grid.innerHTML = `
      <div style="grid-column:1/-1;text-align:center;padding:4rem 1rem">
        <h3>${isComingSoon ? 'This edit is coming soon' : 'No matching jewellery found'}</h3>
        <p style="color:var(--ink-2)">${isComingSoon ? 'We are carefully curating this collection. Check back soon.' : 'Try changing your search keywords.'}</p>
      </div>
    `;
    return;
  }
  
  grid.innerHTML = filtered.map(product => {
    const isWishlisted = state.wishlist.includes(product.id);
    const discountPercent = Math.round(((product.originalPrice - product.price) / product.originalPrice) * 100);
    
    return `
      <div class="product-card" data-id="${product.id}">
        <div class="product-img-wrap" onclick="window.location.href='${productUrl(product.id)}'">
          <img src="${product.image}" alt="${product.name}" class="product-img" loading="lazy" />
          <span class="badge-tag">${product.badge || 'Anti-Tarnish'}</span>
          <button class="wishlist-btn ${isWishlisted ? 'active' : ''}" 
                  onclick="event.stopPropagation();window.toggleWishlist('${product.id}')" 
                  title="Save to Wishlist">
            <i class="${isWishlisted ? 'fas' : 'far'} fa-heart"></i>
          </button>
        </div>
        <div class="product-details">
          <span class="product-category">${formatCategory(product.category)}</span>
          <h4 class="product-name">
            <a href="${productUrl(product.id)}">${product.name}</a>
          </h4>
          <div class="price-row">
            <span class="current-price">${SITE_CONFIG.currency}${product.price}</span>
            <span class="original-price">${SITE_CONFIG.currency}${product.originalPrice}</span>
            <span class="discount-badge">${discountPercent}% OFF</span>
          </div>
          <div class="card-actions">
            <button class="btn-add-cart" onclick="window.addToCart('${product.id}')">Add to Bag</button>
            <button class="btn-quick-view" onclick="window.openQuickView('${product.id}')" title="Quick View">
              <i class="fas fa-eye"></i>
            </button>
          </div>
        </div>
      </div>
    `;
  }).join('');

  // Soft hook — runs only when admin editor is active
  window.initProductEditOverlays?.();
}

export function openQuickView(productId) {
  const product = state.products.find(p => p.id === productId);
  if (!product) return;
  
  const container = document.getElementById('quickViewContent');
  if (!container) return;
  
  const discountPercent = Math.round(((product.originalPrice - product.price) / product.originalPrice) * 100);
  
  container.innerHTML = `
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:2rem;align-items:center">
      <div style="overflow:hidden;border:1px solid var(--line)">
        <img src="${product.image}" alt="${product.name}" 
             style="width:100%;height:380px;object-fit:cover;display:block" />
      </div>
      <div>
        <span class="product-category">${formatCategory(product.category)}</span>
        <h3 style="font-size:1.6rem;margin:.3rem 0 .8rem">${product.name}</h3>
        <div class="price-row" style="margin-bottom:1.25rem">
          <span class="current-price" style="font-size:1.4rem">${SITE_CONFIG.currency}${product.price}</span>
          <span class="original-price">${SITE_CONFIG.currency}${product.originalPrice}</span>
          <span class="discount-badge">${discountPercent}% OFF</span>
        </div>
        <p style="font-size:.9rem;color:var(--ink-2);line-height:1.6;margin-bottom:1.25rem">
          ${product.description}
        </p>
        <div style="background:var(--bone);padding:1rem;font-size:.82rem;margin-bottom:1.5rem">
          ${product.specs || ''}
        </div>
        <button class="btn-gold" style="width:100%;justify-content:center" 
                onclick="window.addToCart('${product.id}');window.closeModal('quickViewModal')">
          <i class="fas fa-shopping-bag" style="display:inline"></i> Add To Bag
        </button>
      </div>
    </div>
  `;
  
  window.openModal('quickViewModal');
}

export function initProducts() {
  const categoryPills = document.querySelectorAll('.category-pill');
  categoryPills.forEach(pill => {
    pill.addEventListener('click', () => {
      categoryPills.forEach(p => p.classList.remove('active'));
      pill.classList.add('active');
      filterProducts(pill.dataset.category);
    });
  });
  
  const collectionTiles = document.querySelectorAll('.collection-tile[data-category]');
  collectionTiles.forEach(tile => {
    tile.addEventListener('click', () => {
      const category = tile.dataset.category;
      filterProducts(category);
      
      categoryPills.forEach(pill => {
        pill.classList.toggle('active', pill.dataset.category === category);
      });
      
      collectionTiles.forEach(item => {
        item.classList.toggle('active', item === tile);
      });
      
      const pg = document.getElementById('productGrid');
      if (pg) pg.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  });
  
  const searchInput = document.getElementById('catalogSearch');
  if (searchInput) {
    searchInput.addEventListener('input', e => searchProducts(e.target.value));
  }
  
  const sortSelect = document.getElementById('catalogSort');
  if (sortSelect) {
    sortSelect.addEventListener('change', e => sortProducts(e.target.value));
  }
}
