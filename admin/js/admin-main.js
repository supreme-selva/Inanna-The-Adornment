import { requireAuth, clearSession } from './admin-auth.js';
import { fetchAllProducts, updateProduct, toggleVisibility, deleteProduct, addProduct } from './admin-products.js';
import { renderTable, updateStats, openModal, closeModal, showToast, formatCategory } from './admin-ui.js';
import { uploadProductImages, listProductImages } from '../../js/editor/editor-upload.js';
import { enableEditMode } from '../../js/editor/editor-init.js';

requireAuth();

let allProducts = [];
let deleteTargetId = null;
let pendingFiles = [];
let existingImageUrls = [];
let primaryImageUrl = '';

// ── Load products ──────────────────────────────────────────────
async function loadProducts() {
  try {
    allProducts = await fetchAllProducts();
    updateStats(allProducts);
    applyFilters();
  } catch (err) {
    console.error(err);
    showToast('Failed to load products');
  }
}

// ── Filter + Search ────────────────────────────────────────────
function applyFilters() {
  const search = document.getElementById('adminSearch').value.toLowerCase().trim();
  const category = document.getElementById('adminCategoryFilter').value;
  const status = document.getElementById('adminStatusFilter').value;

  let filtered = allProducts.filter(p => {
    const matchSearch = !search ||
      p.name.toLowerCase().includes(search) ||
      p.id.toLowerCase().includes(search);
    const matchCategory = category === 'all' || p.category === category;
    const matchStatus =
      status === 'all' ||
      (status === 'visible' && !p.hidden) ||
      (status === 'hidden' && p.hidden) ||
      (status === 'out-of-stock' && !p.in_stock);
    return matchSearch && matchCategory && matchStatus;
  });

  renderTable(filtered);
}

// ── Image grid ─────────────────────────────────────────────────
function renderImageGrid(images, primary) {
  const grid = document.getElementById('editImageGrid');
  if (!grid) return;

  if (!images.length) {
    grid.innerHTML = '<div class="admin-image-grid-empty">No images yet — upload below</div>';
    return;
  }

  grid.innerHTML = images.map((url, i) => `
    <div class="admin-image-item ${url === primary ? 'primary' : ''}" data-url="${url}">
      <img src="${url}" alt="product image ${i + 1}" />
      <button class="admin-image-remove" data-url="${url}" title="Remove image">
        <i class="fas fa-times"></i>
      </button>
    </div>
  `).join('');

  // Click to set as primary
  grid.querySelectorAll('.admin-image-item').forEach(item => {
    item.addEventListener('click', (e) => {
      if (e.target.closest('.admin-image-remove')) return;
      primaryImageUrl = item.dataset.url;
      grid.querySelectorAll('.admin-image-item').forEach(i => i.classList.remove('primary'));
      item.classList.add('primary');
    });
  });

  // Remove image
  grid.querySelectorAll('.admin-image-remove').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const url = btn.dataset.url;
      existingImageUrls = existingImageUrls.filter(u => u !== url);
      if (primaryImageUrl === url) primaryImageUrl = existingImageUrls[0] || '';
      renderImageGrid(existingImageUrls, primaryImageUrl);
    });
  });
}

function renderUploadPreviews() {
  const container = document.getElementById('editUploadPreviews');
  if (!container) return;

  container.innerHTML = pendingFiles.map((f, i) => `
    <div class="admin-upload-preview-item">
      <img src="${URL.createObjectURL(f)}" alt="new ${i}" />
      <button class="admin-upload-preview-remove" data-index="${i}">
        <i class="fas fa-times"></i>
      </button>
    </div>
  `).join('');

  container.querySelectorAll('.admin-upload-preview-remove').forEach(btn => {
    btn.addEventListener('click', () => {
      pendingFiles.splice(parseInt(btn.dataset.index), 1);
      renderUploadPreviews();
    });
  });
}

function wireUploadZone() {
  const zone = document.getElementById('editUploadZone');
  const input = document.getElementById('editImageInput');
  if (!zone || !input) return;

  zone.addEventListener('dragover', e => { e.preventDefault(); zone.classList.add('drag-over'); });
  zone.addEventListener('dragleave', () => zone.classList.remove('drag-over'));
  zone.addEventListener('drop', e => {
    e.preventDefault();
    zone.classList.remove('drag-over');
    const files = Array.from(e.dataTransfer.files).filter(f => f.type.startsWith('image/'));
    if (files.length) { pendingFiles = [...pendingFiles, ...files]; renderUploadPreviews(); }
  });

  input.addEventListener('change', () => {
    const files = Array.from(input.files).filter(f => f.type.startsWith('image/'));
    if (files.length) { pendingFiles = [...pendingFiles, ...files]; renderUploadPreviews(); }
    input.value = '';
  });
}

function wireDiscountPreview() {
  const update = () => {
    const price = parseInt(document.getElementById('editPrice')?.value) || 0;
    const orig = parseInt(document.getElementById('editOriginalPrice')?.value) || 0;
    const el = document.getElementById('editDiscountPreview');
    if (el && orig > price && price > 0) {
      el.textContent = `${Math.round(((orig - price) / orig) * 100)}% off`;
    } else if (el) {
      el.textContent = '';
    }
  };
  document.getElementById('editPrice')?.addEventListener('input', update);
  document.getElementById('editOriginalPrice')?.addEventListener('input', update);
}

// ── Edit existing product ──────────────────────────────────────
async function openEditModal(id) {
  const p = allProducts.find(p => p.id === id);
  if (!p) return;

  pendingFiles = [];
  existingImageUrls = [...(p.images || (p.image ? [p.image] : []))];
  primaryImageUrl = p.image || existingImageUrls[0] || '';

  document.getElementById('editModalTitle').textContent = 'Edit Product';
  document.getElementById('editProductId').value = p.id;
  document.getElementById('editName').value = p.name || '';
  document.getElementById('editCategory').value = p.category || 'necklaces';
  document.getElementById('editPrice').value = p.price || '';
  document.getElementById('editOriginalPrice').value = p.original_price || '';
  document.getElementById('editBadge').value = p.badge || '';
  document.getElementById('editDescription').value = p.description || '';
  document.getElementById('editSpecs').value = p.specs || '';
  document.getElementById('editInStock').checked = p.in_stock !== false;
  document.getElementById('editHidden').checked = p.hidden === true;
  document.getElementById('editDiscountPreview').textContent =
    p.price && p.original_price
      ? `${Math.round(((p.original_price - p.price) / p.original_price) * 100)}% off`
      : '';
  document.getElementById('editUploadPreviews').innerHTML = '';

  renderImageGrid(existingImageUrls, primaryImageUrl);
  openModal('editModal');
  wireUploadZone();
  wireDiscountPreview();

  // Also try loading from Supabase storage
  try {
    const storageImages = await listProductImages(p.category, p.id);
    if (storageImages.length) {
      existingImageUrls = storageImages;
      if (!storageImages.includes(primaryImageUrl)) primaryImageUrl = storageImages[0];
      renderImageGrid(existingImageUrls, primaryImageUrl);
    }
  } catch (_) {}
}

// ── Add new product ────────────────────────────────────────────
function openAddModal() {
  pendingFiles = [];
  existingImageUrls = [];
  primaryImageUrl = '';

  document.getElementById('editModalTitle').textContent = 'Add New Product';
  document.getElementById('editForm').reset();
  document.getElementById('editProductId').value = '';
  document.getElementById('editDiscountPreview').textContent = '';
  document.getElementById('editUploadPreviews').innerHTML = '';
  renderImageGrid([], '');

  openModal('editModal');
  wireUploadZone();
  wireDiscountPreview();
}

// ── Table click delegation ─────────────────────────────────────
document.getElementById('productTableBody').addEventListener('click', async (e) => {
  const btn = e.target.closest('[data-action]');
  if (!btn) return;

  const action = btn.dataset.action;
  const id = btn.dataset.id;

  if (action === 'edit') openEditModal(id);

  if (action === 'toggle-visibility') {
    const isHidden = btn.dataset.hidden === 'true';
    btn.disabled = true;
    try {
      await toggleVisibility(id, !isHidden);
      await loadProducts();
    } catch {
      showToast('Update failed');
      btn.disabled = false;
    }
  }

  if (action === 'delete') {
    const p = allProducts.find(p => p.id === id);
    document.getElementById('deleteProductName').textContent = p?.name || id;
    deleteTargetId = id;
    openModal('deleteModal');
  }
});

// ── Form submit ────────────────────────────────────────────────
document.getElementById('editForm').addEventListener('submit', async (e) => {
  e.preventDefault();

  const id = document.getElementById('editProductId').value;
  const saveBtn = document.getElementById('editSaveBtn');
  const category = document.getElementById('editCategory').value;

  saveBtn.disabled = true;
  saveBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Saving...';

  try {
    // Upload any new files
    if (pendingFiles.length) {
      const productId = id || `${category.slice(0, 3)}-${Date.now()}`;
      const progress = document.getElementById('editUploadProgress');
      if (progress) progress.style.display = 'flex';

      const newUrls = await uploadProductImages(pendingFiles, category, productId);
      existingImageUrls = [...existingImageUrls, ...newUrls];

      if (!primaryImageUrl) primaryImageUrl = existingImageUrls[0];
      if (progress) progress.style.display = 'none';
    }

    const updates = {
      name: document.getElementById('editName').value.trim(),
      category,
      price: parseInt(document.getElementById('editPrice').value),
      original_price: parseInt(document.getElementById('editOriginalPrice').value),
      badge: document.getElementById('editBadge').value.trim(),
      image: primaryImageUrl || existingImageUrls[0] || '',
      images: existingImageUrls,
      description: document.getElementById('editDescription').value.trim(),
      specs: document.getElementById('editSpecs').value.trim(),
      in_stock: document.getElementById('editInStock').checked,
      hidden: document.getElementById('editHidden').checked,
    };

    if (id) {
      await updateProduct(id, updates);
    } else {
      const newId = `${category.slice(0, 3)}-${Date.now()}`;
      if (!updates.image) throw new Error('At least one image is required');
      await addProduct({ id: newId, ...updates });
    }

    closeModal('editModal');
    await loadProducts();
  } catch (err) {
    showToast(err.message || 'Save failed — check inputs');
  } finally {
    saveBtn.disabled = false;
    saveBtn.innerHTML = '<i class="fas fa-check"></i> Save Changes';
  }
});

// ── Delete confirm ─────────────────────────────────────────────
document.getElementById('deleteConfirmBtn').addEventListener('click', async () => {
  if (!deleteTargetId) return;
  const btn = document.getElementById('deleteConfirmBtn');
  btn.disabled = true;
  btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Deleting...';
  try {
    await deleteProduct(deleteTargetId);
    closeModal('deleteModal');
    await loadProducts();
  } catch {
    showToast('Delete failed');
  } finally {
    btn.disabled = false;
    btn.innerHTML = '<i class="fas fa-trash"></i> Delete';
    deleteTargetId = null;
  }
});

// ── Edit Site button ───────────────────────────────────────────
document.getElementById('editSiteBtn').addEventListener('click', () => {
  enableEditMode();
  window.open('../index.html', '_blank');
});

// ── Event wiring ───────────────────────────────────────────────
document.getElementById('addProductBtn').addEventListener('click', openAddModal);
document.getElementById('logoutBtn').addEventListener('click', () => { clearSession(); window.location.href = 'index.html'; });
document.getElementById('editModalClose').addEventListener('click', () => closeModal('editModal'));
document.getElementById('editCancelBtn').addEventListener('click', () => closeModal('editModal'));
document.getElementById('deleteModalClose').addEventListener('click', () => closeModal('deleteModal'));
document.getElementById('deleteCancelBtn').addEventListener('click', () => closeModal('deleteModal'));
document.getElementById('adminSearch').addEventListener('input', applyFilters);
document.getElementById('adminCategoryFilter').addEventListener('change', applyFilters);
document.getElementById('adminStatusFilter').addEventListener('change', applyFilters);

document.querySelectorAll('.admin-modal-overlay').forEach(overlay => {
  overlay.addEventListener('click', e => {
    if (e.target === overlay) overlay.classList.remove('active');
  });
});

// ── Init ───────────────────────────────────────────────────────
loadProducts();
