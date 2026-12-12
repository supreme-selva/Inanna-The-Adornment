import { supabase } from '../supabase-client.js';
import { state, setState } from '../state-manager.js';
import { SITE_CONFIG } from '../config.js';
import { openPanel, closePanel, showEditorToast } from './editor-panel.js';
import { uploadProductImages, listProductImages, buildUploadZone, renderUploadPreviews } from './editor-upload.js';
import { formatCategory, renderProducts, productUrl } from '../products.js';

const CATEGORIES = ['necklaces', 'earrings', 'cuffs', 'rings', 'bracelets'];

// ── Supabase helpers ───────────────────────────────────────────
async function saveProduct(id, updates) {
  const { error } = await supabase
    .from('products')
    .update({ ...updates, updated_at: new Date().toISOString() })
    .eq('id', id);
  if (error) throw error;
}

async function createProduct(data) {
  const { data: row, error } = await supabase
    .from('products')
    .insert([data])
    .select()
    .single();
  if (error) throw error;
  return row;
}

// ── Normalize product fields (Supabase snake_case ↔ JS camelCase) ──
function normalize(p) {
  return {
    ...p,
    originalPrice: p.original_price ?? p.originalPrice ?? 0,
    inStock: p.in_stock ?? p.inStock ?? true,
    images: p.images || [],
    display_mode: p.display_mode || 'single',
  };
}

// ── Re-render a single product card in the DOM ─────────────────
function refreshCardInDOM(product) {
  const p = normalize(product);
  const card = document.querySelector(`.product-card[data-id="${p.id}"]`);
  if (!card) return;

  const isWishlisted = state.wishlist.includes(p.id);
  const disc = Math.round(((p.originalPrice - p.price) / p.originalPrice) * 100);

  const imgHTML = p.display_mode === 'carousel' && p.images.length > 1
    ? buildCarouselHTML(p.images)
    : `<img src="${p.image}" alt="${p.name}" class="product-img" loading="lazy" />`;

  card.className = `product-card${p.display_mode === 'carousel' ? ' carousel-mode' : ''} editable-product`;
  card.innerHTML = `
    <div class="edit-card-overlay">
      <button class="edit-card-btn" data-action="edit-product" data-id="${p.id}">
        <i class="fas fa-pen"></i> Edit Product
      </button>
    </div>
    <div class="product-img-wrap" onclick="window.location.href='${productUrl(p.id)}'">
      ${imgHTML}
      <span class="badge-tag">${p.badge || 'Anti-Tarnish'}</span>
      <button class="wishlist-btn ${isWishlisted ? 'active' : ''}"
              onclick="event.stopPropagation();window.toggleWishlist('${p.id}')"
              title="Save to Wishlist">
        <i class="${isWishlisted ? 'fas' : 'far'} fa-heart"></i>
      </button>
    </div>
    <div class="product-details">
      <span class="product-category">${formatCategory(p.category)}</span>
      <h4 class="product-name">
        <a href="${productUrl(p.id)}">${p.name}</a>
      </h4>
      <div class="price-row">
        <span class="current-price">${SITE_CONFIG.currency}${p.price}</span>
        <span class="original-price">${SITE_CONFIG.currency}${p.originalPrice}</span>
        <span class="discount-badge">${disc}% OFF</span>
      </div>
      <div class="card-actions">
        <button class="btn-add-cart" onclick="window.addToCart('${p.id}')">Add to Bag</button>
        <button class="btn-quick-view" onclick="window.openQuickView('${p.id}')" title="Quick View">
          <i class="fas fa-eye"></i>
        </button>
      </div>
    </div>
  `;

  // update state
  const idx = state.products.findIndex(x => x.id === p.id);
  if (idx > -1) state.products[idx] = { ...state.products[idx], ...p };
}

function buildCarouselHTML(images) {
  const dur = images.length * 3;
  const perImg = 3;
  return `
    <div class="carousel-imgs" style="--total:${dur}s">
      ${images.map((src, i) => `
        <img src="${src}" alt="product image ${i + 1}"
             style="animation-delay:${i * perImg}s;animation-duration:${dur}s"
             class="product-img" />
      `).join('')}
    </div>
  `;
}

// ── Init overlays on all product cards ────────────────────────
export function initProductEditorOverlays() {
  document.querySelectorAll('.product-card[data-id]').forEach(card => {
    card.classList.add('editable-product');

    if (!card.querySelector('.edit-card-overlay')) {
      const overlay = document.createElement('div');
      overlay.className = 'edit-card-overlay';
      overlay.innerHTML = `
        <button class="edit-card-btn" data-action="edit-product" data-id="${card.dataset.id}">
          <i class="fas fa-pen"></i> Edit Product
        </button>
      `;
      card.prepend(overlay);
    }
  });

  document.addEventListener('click', e => {
    const btn = e.target.closest('[data-action="edit-product"]');
    if (btn) {
      e.preventDefault();
      e.stopPropagation();
      openEditProductPanel(btn.dataset.id);
    }
  });

  // Floating Add Product button on collection pages
  if (document.getElementById('productGrid') && !document.getElementById('editorAddProductBtn')) {
    const addBtn = document.createElement('button');
    addBtn.id = 'editorAddProductBtn';
    addBtn.innerHTML = '<i class="fas fa-plus"></i> Add Product';
    addBtn.addEventListener('click', openAddProductPanel);
    document.body.appendChild(addBtn);
  }
}

// ── Edit existing product ─────────────────────────────────────
async function openEditProductPanel(productId) {
  const product = normalize(state.products.find(p => p.id === productId) || {});
  if (!product.id) return;

  let pendingFiles = [];
  let selectedImageUrl = product.image || '';
  let currentMode = product.display_mode || 'single';
  let existingImages = [...(product.images || [])];

  // Load images from storage
  let storageImages = [];
  try {
    storageImages = await listProductImages(product.category, product.id);
    if (storageImages.length) existingImages = storageImages;
  } catch (_) {}

  const bodyHTML = buildEditFormHTML(product, existingImages, currentMode);

  openPanel({
    title: 'Edit Product',
    bodyHTML,
    onSave: async () => {
      const name = document.getElementById('epName').value.trim();
      const category = document.getElementById('epCategory').value;
      const price = parseInt(document.getElementById('epPrice').value);
      const originalPrice = parseInt(document.getElementById('epOriginalPrice').value);
      const badge = document.getElementById('epBadge').value.trim();
      const description = document.getElementById('epDescription').value.trim();
      const specs = document.getElementById('epSpecs').value.trim();
      const inStock = document.getElementById('epInStock').checked;
      const hidden = document.getElementById('epHidden').checked;
      const mode = document.querySelector('.image-mode-btn.active')?.dataset.mode || 'single';

      let newImageUrls = [];
      if (pendingFiles.length) {
        showEditorToast('Uploading images...');
        newImageUrls = await uploadProductImages(pendingFiles, category, productId);
      }

      const allImages = [...existingImages, ...newImageUrls].filter(Boolean);
      const displayImage = mode === 'carousel'
        ? (allImages[0] || product.image)
        : (selectedImageUrl || allImages[0] || product.image);

      await saveProduct(productId, {
        name, category, price,
        original_price: originalPrice,
        badge, description, specs,
        in_stock: inStock, hidden,
        image: displayImage,
        images: allImages,
        display_mode: mode,
      });

      refreshCardInDOM({
        ...product,
        name, category, price,
        originalPrice, badge, description, specs,
        inStock, hidden,
        image: displayImage,
        images: allImages,
        display_mode: mode,
      });

      showEditorToast('Product updated!');
    }
  });

  // Wire up after panel is open
  wireEditForm({ product, existingImages, pendingFiles, selectedImageUrl, currentMode,
    onModeChange: (m) => { currentMode = m; },
    onImageSelect: (url) => { selectedImageUrl = url; },
    onFilesAdd: (files) => {
      pendingFiles = [...pendingFiles, ...files];
      renderUploadPreviews('epUploadPreviews', pendingFiles, (idx) => {
        pendingFiles.splice(idx, 1);
        renderUploadPreviews('epUploadPreviews', pendingFiles, arguments.callee);
      });
    }
  });
}

function buildEditFormHTML(product, images, mode) {
  const disc = product.price && product.originalPrice
    ? Math.round(((product.originalPrice - product.price) / product.originalPrice) * 100)
    : 0;

  return `
    <span class="ep-section-label">Image Display</span>
    <div class="image-mode-selector">
      <button class="image-mode-btn ${mode === 'carousel' ? 'active' : ''}" data-mode="carousel">
        <i class="fas fa-film"></i> Carousel (auto-slide)
      </button>
      <button class="image-mode-btn ${mode === 'single' ? 'active' : ''}" data-mode="single">
        <i class="fas fa-image"></i> Choose One
      </button>
    </div>

    <div id="epCarouselView" style="display:${mode === 'carousel' ? 'block' : 'none'}">
      <div class="carousel-info">
        <i class="fas fa-info-circle"></i>
        All product images will auto-slide on the card
      </div>
      <div class="carousel-preview">
        ${images.length
          ? images.map(src => `<img src="${src}" alt="" />`).join('')
          : '<p class="image-picker-empty">No images yet</p>'}
      </div>
    </div>

    <div id="epPickerView" style="display:${mode === 'single' ? 'block' : 'none'}">
      <div class="image-picker-grid" id="epImagePicker">
        ${images.length
          ? images.map(src => `
              <div class="image-picker-item ${src === product.image ? 'selected' : ''}" data-url="${src}">
                <img src="${src}" alt="" />
              </div>`).join('')
          : '<div class="image-picker-empty">No images yet — upload some below</div>'}
      </div>
    </div>

    <span class="ep-section-label">Upload More Images</span>
    <div class="upload-zone" id="epUploadZone">
      <input type="file" multiple accept="image/*" />
      <div class="upload-zone-label">
        <i class="fas fa-cloud-arrow-up"></i>
        <strong>Click or drop images here</strong>
        <span>JPG, PNG, WEBP supported</span>
      </div>
    </div>
    <div class="upload-previews" id="epUploadPreviews"></div>

    <span class="ep-section-label">Product Details</span>
    <div class="form-group">
      <label class="form-label">Name</label>
      <input type="text" class="form-control" id="epName" value="${product.name || ''}" required />
    </div>
    <div class="form-row">
      <div class="form-group">
        <label class="form-label">Category</label>
        <select class="form-control" id="epCategory">
          ${CATEGORIES.map(c => `<option value="${c}" ${product.category === c ? 'selected' : ''}>${c}</option>`).join('')}
        </select>
      </div>
      <div class="form-group">
        <label class="form-label">Badge</label>
        <input type="text" class="form-control" id="epBadge" value="${product.badge || ''}" placeholder="Bestseller" />
      </div>
    </div>
    <div class="form-row">
      <div class="form-group">
        <label class="form-label">Price ₹</label>
        <input type="number" class="form-control" id="epPrice" value="${product.price || ''}" min="1" required />
      </div>
      <div class="form-group">
        <label class="form-label">Original ₹</label>
        <input type="number" class="form-control" id="epOriginalPrice" value="${product.originalPrice || ''}" min="1" required />
      </div>
    </div>
    <div class="discount-preview" id="epDiscountPreview">${disc > 0 ? `${disc}% off` : ''}</div>
    <div class="form-group">
      <label class="form-label">Description</label>
      <textarea class="form-control" id="epDescription" rows="3">${product.description || ''}</textarea>
    </div>
    <div class="form-group">
      <label class="form-label">Specs</label>
      <input type="text" class="form-control" id="epSpecs" value="${product.specs || ''}" placeholder="Chain Length: 42cm | 18K Gold PVD" />
    </div>
    <span class="ep-section-label">Status</span>
    <div class="toggle-row">
      <div class="toggle-row-label">
        In Stock
        <small>Show "In Stock" badge on the card</small>
      </div>
      <label class="toggle-label">
        <input type="checkbox" id="epInStock" ${product.inStock !== false ? 'checked' : ''} />
        <span class="toggle-track"><span class="toggle-thumb"></span></span>
      </label>
    </div>
    <div class="toggle-row">
      <div class="toggle-row-label">
        Hidden from store
        <small>Hides this product from customers</small>
      </div>
      <label class="toggle-label">
        <input type="checkbox" id="epHidden" ${product.hidden ? 'checked' : ''} />
        <span class="toggle-track"><span class="toggle-thumb"></span></span>
      </label>
    </div>
  `;
}

function wireEditForm({ product, existingImages, pendingFiles, selectedImageUrl, currentMode,
  onModeChange, onImageSelect, onFilesAdd }) {
  // Mode toggle buttons
  document.querySelectorAll('.image-mode-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.image-mode-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      const mode = btn.dataset.mode;
      onModeChange(mode);
      document.getElementById('epCarouselView').style.display = mode === 'carousel' ? 'block' : 'none';
      document.getElementById('epPickerView').style.display = mode === 'single' ? 'block' : 'none';
    });
  });

  // Image picker click
  document.getElementById('epImagePicker')?.addEventListener('click', e => {
    const item = e.target.closest('.image-picker-item');
    if (!item) return;
    document.querySelectorAll('.image-picker-item').forEach(i => i.classList.remove('selected'));
    item.classList.add('selected');
    onImageSelect(item.dataset.url);
  });

  // Upload zone
  buildUploadZone('epUploadZone', files => {
    onFilesAdd(files);
    renderUploadPreviews('epUploadPreviews', [...pendingFiles, ...files], (idx) => {
      pendingFiles.splice(idx, 1);
      renderUploadPreviews('epUploadPreviews', pendingFiles, () => {});
    });
  });

  // Live discount preview
  const updateDiscount = () => {
    const price = parseInt(document.getElementById('epPrice')?.value) || 0;
    const orig = parseInt(document.getElementById('epOriginalPrice')?.value) || 0;
    const el = document.getElementById('epDiscountPreview');
    if (el && orig > price && price > 0) {
      el.textContent = `${Math.round(((orig - price) / orig) * 100)}% off`;
    } else if (el) {
      el.textContent = '';
    }
  };
  document.getElementById('epPrice')?.addEventListener('input', updateDiscount);
  document.getElementById('epOriginalPrice')?.addEventListener('input', updateDiscount);
}

// ── Add new product ───────────────────────────────────────────
function openAddProductPanel() {
  let pendingFiles = [];

  const bodyHTML = `
    <div class="form-group">
      <label class="form-label">Name</label>
      <input type="text" class="form-control" id="epName" placeholder="e.g. Divina Fan Necklace" required />
    </div>
    <div class="form-row">
      <div class="form-group">
        <label class="form-label">Category</label>
        <select class="form-control" id="epCategory">
          ${CATEGORIES.map(c => `<option value="${c}">${c}</option>`).join('')}
        </select>
      </div>
      <div class="form-group">
        <label class="form-label">Badge</label>
        <input type="text" class="form-control" id="epBadge" placeholder="New Arrival" />
      </div>
    </div>
    <div class="form-row">
      <div class="form-group">
        <label class="form-label">Price ₹</label>
        <input type="number" class="form-control" id="epPrice" placeholder="1299" min="1" required />
      </div>
      <div class="form-group">
        <label class="form-label">Original ₹</label>
        <input type="number" class="form-control" id="epOriginalPrice" placeholder="1999" min="1" required />
      </div>
    </div>
    <div class="discount-preview" id="epDiscountPreview"></div>
    <div class="form-group">
      <label class="form-label">Description</label>
      <textarea class="form-control" id="epDescription" rows="3" placeholder="Describe the product..."></textarea>
    </div>
    <div class="form-group">
      <label class="form-label">Specs</label>
      <input type="text" class="form-control" id="epSpecs" placeholder="Chain Length: 42cm | 18K Gold PVD | ..." />
    </div>

    <span class="ep-section-label">Product Images</span>
    <p style="font-size:11px;color:var(--ink-3);margin-bottom:.75rem;">
      First image becomes the main card image. All images are stored under this product in Supabase.
    </p>
    <div class="upload-zone" id="epUploadZone">
      <input type="file" multiple accept="image/*" />
      <div class="upload-zone-label">
        <i class="fas fa-cloud-arrow-up"></i>
        <strong>Click or drop images here</strong>
        <span>Select multiple — first image will be the main display</span>
      </div>
    </div>
    <div class="upload-previews" id="epUploadPreviews"></div>

    <span class="ep-section-label">Status</span>
    <div class="toggle-row">
      <div class="toggle-row-label">In Stock</div>
      <label class="toggle-label">
        <input type="checkbox" id="epInStock" checked />
        <span class="toggle-track"><span class="toggle-thumb"></span></span>
      </label>
    </div>
    <div class="toggle-row">
      <div class="toggle-row-label">
        Hidden from store
        <small>Save as draft, show later</small>
      </div>
      <label class="toggle-label">
        <input type="checkbox" id="epHidden" />
        <span class="toggle-track"><span class="toggle-thumb"></span></span>
      </label>
    </div>
  `;

  openPanel({
    title: 'Add New Product',
    bodyHTML,
    saveLabel: 'Add Product',
    onSave: async () => {
      const name = document.getElementById('epName').value.trim();
      const category = document.getElementById('epCategory').value;
      const price = parseInt(document.getElementById('epPrice').value);
      const originalPrice = parseInt(document.getElementById('epOriginalPrice').value);
      const badge = document.getElementById('epBadge').value.trim();
      const description = document.getElementById('epDescription').value.trim();
      const specs = document.getElementById('epSpecs').value.trim();
      const inStock = document.getElementById('epInStock').checked;
      const hidden = document.getElementById('epHidden').checked;

      if (!name) throw new Error('Product name is required');
      if (!price || !originalPrice) throw new Error('Price fields are required');
      if (!pendingFiles.length) throw new Error('At least one image is required');

      const productId = `${category.slice(0, 3)}-${Date.now()}`;

      showEditorToast('Uploading images...');
      const imageUrls = await uploadProductImages(pendingFiles, category, productId);

      const newProduct = {
        id: productId,
        name, category, price,
        original_price: originalPrice,
        badge, description, specs,
        in_stock: inStock, hidden,
        image: imageUrls[0],
        images: imageUrls,
        display_mode: 'single',
      };

      const saved = await createProduct(newProduct);

      // Add to state and re-render
      const normalized = {
        ...saved,
        originalPrice: saved.original_price,
        inStock: saved.in_stock,
      };
      setState('products', [normalized, ...state.products]);
      renderProducts();
      showEditorToast('Product added!');
    }
  });

  // Wire upload zone and discount preview
  buildUploadZone('epUploadZone', files => {
    pendingFiles = [...pendingFiles, ...files];
    renderUploadPreviews('epUploadPreviews', pendingFiles, idx => {
      pendingFiles.splice(idx, 1);
      renderUploadPreviews('epUploadPreviews', pendingFiles, () => {});
    });
  });

  const updateDiscount = () => {
    const price = parseInt(document.getElementById('epPrice')?.value) || 0;
    const orig = parseInt(document.getElementById('epOriginalPrice')?.value) || 0;
    const el = document.getElementById('epDiscountPreview');
    if (el && orig > price && price > 0) {
      el.textContent = `${Math.round(((orig - price) / orig) * 100)}% off`;
    } else if (el) {
      el.textContent = '';
    }
  };
  document.getElementById('epPrice')?.addEventListener('input', updateDiscount);
  document.getElementById('epOriginalPrice')?.addEventListener('input', updateDiscount);
}
