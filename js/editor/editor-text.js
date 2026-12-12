import { supabase } from '../supabase-client.js';
import { state } from '../state-manager.js';
import { openPanel, showEditorToast } from './editor-panel.js';

const SUPABASE_BASE = 'https://uiwrfualldwkczbiwpco.supabase.co/storage/v1/object/public/inanna-products';

let siteContent = {};
let selectedImageUrl = '';

// Called for EVERYONE on every page load — applies saved content to DOM
export async function applySavedContent() {
  await loadSiteContent();
  applyContentToDOM();
}

// Called only for admins in edit mode — adds edit overlays on top
export async function initTextEditor() {
  if (!Object.keys(siteContent).length) {
    await loadSiteContent();
    applyContentToDOM();
  }
  wrapEditableElements();
}

async function loadSiteContent() {
  try {
    const { data } = await supabase
      .from('site_config')
      .select('value')
      .eq('key', 'site_content')
      .single();
    siteContent = data?.value || {};
  } catch (_) {
    siteContent = {};
  }
}

function applyContentToDOM() {
  document.querySelectorAll('[data-edit-key]').forEach(el => {
    const key = el.getAttribute('data-edit-key');
    const type = el.getAttribute('data-edit-type') || 'text';

    // Store the HTML default as fallback (only once)
    if (type === 'image' && el.tagName === 'IMG' && !el.dataset.defaultSrc) {
      el.dataset.defaultSrc = el.src;
    }

    if (!(key in siteContent)) return;
    const val = siteContent[key];
    applyValueToEl(el, type, val);
  });
}

function wrapEditableElements() {
  // Handle collection tiles as a unit — one edit button per tile
  document.querySelectorAll('.collection-tile').forEach(tile => {
    if (tile.querySelector('.tile-edit-btn')) return;

    const btn = document.createElement('button');
    btn.className = 'tile-edit-btn';
    btn.innerHTML = '<i class="fas fa-pen"></i>';
    btn.title = 'Edit this collection tile';
    tile.appendChild(btn);

    btn.addEventListener('click', e => {
      e.preventDefault();
      e.stopPropagation();
      openCollectionTilePanel(tile);
    });
  });

  // All other editable elements (non-tile)
  document.querySelectorAll('[data-edit-key]').forEach(el => {
    if (el.closest('.editable-wrap')) return;
    if (el.closest('.collection-tile')) return; // handled above

    const isBlock = window.getComputedStyle(el).display !== 'inline';
    const wrap = document.createElement('div');
    wrap.className = `editable-wrap${isBlock ? ' block' : ''}`;
    wrap.title = `Edit: ${el.getAttribute('data-edit-label') || el.getAttribute('data-edit-key')}`;

    el.parentNode.insertBefore(wrap, el);
    wrap.appendChild(el);

    wrap.addEventListener('click', e => {
      e.stopPropagation();
      openTextEditPanel(el);
    });
  });
}

function openTextEditPanel(el) {
  const key = el.getAttribute('data-edit-key');
  const type = el.getAttribute('data-edit-type') || 'text';
  const label = el.getAttribute('data-edit-label') || key;

  // Collection tile images → product picker
  if (type === 'image' && key.startsWith('collection.') && key.endsWith('.tileImage')) {
    const category = key.split('.')[1]; // e.g. 'necklaces'
    openCollectionTileImagePanel(el, key, label, category);
    return;
  }

  // Other images → product image picker with carousel/single
  if (type === 'image') {
    openImagePickerPanel(el, key, label);
    return;
  }

  const currentValue = siteContent[key] ?? getElValue(el, type);

  openPanel({
    title: `Edit: ${label}`,
    bodyHTML: buildTextFormHTML(type, currentValue, label),
    onSave: async () => {
      const newValue = getFormValue(type);
      await saveSiteContent(key, newValue);
      applyValueToEl(el, type, newValue);
      showEditorToast('Saved!');
    }
  });

  wireListEvents(type);
}

// ── Collection tile unified editor ────────────────────────────
function openCollectionTilePanel(tile) {
  const products = state.products || [];
  const categories = ['all', 'necklaces', 'earrings', 'cuffs', 'rings', 'bracelets'];

  // Collect all editable fields inside this tile
  const fields = {};
  tile.querySelectorAll('[data-edit-key]').forEach(el => {
    const key = el.getAttribute('data-edit-key');
    const type = el.getAttribute('data-edit-type') || 'text';
    const label = el.getAttribute('data-edit-label') || key;
    fields[key] = { el, type, label };
  });

  // Find the image key and category from the tile
  const imgKey = Object.keys(fields).find(k => fields[k].type === 'image');
  const tileCategory = tile.dataset.category || 'all';
  const currentImgUrl = imgKey ? (siteContent[imgKey] ?? fields[imgKey].el.src) : '';
  selectedImageUrl = currentImgUrl;

  let activeCategory = tileCategory !== 'all' ? tileCategory : 'all';

  function buildBody(cat) {
    const filtered = cat === 'all' ? products : products.filter(p => p.category === cat);

    const textFields = Object.entries(fields)
      .filter(([, f]) => f.type === 'text')
      .map(([key, f]) => `
        <div class="form-group">
          <label class="form-label">${f.label}</label>
          <input type="text" class="form-control tile-field-input"
                 data-key="${key}"
                 value="${(siteContent[key] ?? f.el.textContent).trim()}" />
        </div>
      `).join('');

    return `
      ${textFields ? `
        <span class="ep-section-label" style="margin-top:0;">Text</span>
        ${textFields}
      ` : ''}

      <span class="ep-section-label">Tile Image — choose from catalog</span>
      <div class="ip-category-tabs">
        ${categories.map(c => `
          <button class="ip-cat-tab ${c === cat ? 'active' : ''}" data-cat="${c}">
            ${c === 'all' ? 'All' : c.charAt(0).toUpperCase() + c.slice(1)}
          </button>
        `).join('')}
      </div>

      ${currentImgUrl ? `
        <div style="margin-bottom:.75rem;">
          <img src="${selectedImageUrl || currentImgUrl}"
               id="tileCurrentImg"
               style="width:80px;height:80px;object-fit:cover;border:2px solid var(--accent);" />
        </div>
      ` : ''}

      <div class="ip-product-grid" id="ipProductGrid">
        ${filtered.length === 0
          ? '<p style="color:var(--ink-3);font-size:12px;">No products found</p>'
          : filtered.map(p => `
              <div class="ip-product-item ${p.image === selectedImageUrl ? 'selected' : ''}" data-url="${p.image}">
                <img src="${p.image}" alt="${p.name}" />
                <div class="ip-product-label">
                  <strong>${p.name}</strong>
                  <span>${p.category} · ₹${p.price}</span>
                </div>
              </div>
            `).join('')
        }
      </div>
    `;
  }

  openPanel({
    title: 'Edit Collection Tile',
    bodyHTML: buildBody(activeCategory),
    onSave: async () => {
      // Save text fields
      document.querySelectorAll('.tile-field-input').forEach(input => {
        const key = input.dataset.key;
        const val = input.value.trim();
        siteContent[key] = val;
        if (fields[key]) applyValueToEl(fields[key].el, 'text', val);
      });

      // Save image
      if (imgKey && selectedImageUrl) {
        siteContent[imgKey] = selectedImageUrl;
        applyValueToEl(fields[imgKey].el, 'image', selectedImageUrl);
      }

      const { error } = await supabase
        .from('site_config')
        .upsert({ key: 'site_content', value: siteContent }, { onConflict: 'key' });

      if (error) throw error;
      showEditorToast('Tile updated!');
    }
  });

  // Wire category tabs and product picker
  const body = document.getElementById('epBody');
  if (!body) return;

  body.addEventListener('click', e => {
    const tab = e.target.closest('.ip-cat-tab');
    if (tab) {
      activeCategory = tab.dataset.cat;
      body.innerHTML = buildBody(activeCategory);
      body.addEventListener('click', arguments.callee);
      return;
    }

    const item = e.target.closest('.ip-product-item');
    if (item) {
      selectedImageUrl = item.dataset.url;
      body.querySelectorAll('.ip-product-item').forEach(i => i.classList.remove('selected'));
      item.classList.add('selected');
      const preview = document.getElementById('tileCurrentImg');
      if (preview) preview.src = selectedImageUrl;
    }
  });
}

// ── Image picker panel (hero + feature images) ─────────────────
function openImagePickerPanel(el, key, label) {
  const products = state.products || [];
  const categories = ['all', 'necklaces', 'earrings', 'cuffs', 'rings', 'bracelets'];
  const currentUrl = siteContent[key] ?? (el.tagName === 'IMG' ? el.src : '');
  selectedImageUrl = currentUrl;

  let activeCategory = 'all';

  function buildPickerBody(cat) {
    const filtered = cat === 'all' ? products : products.filter(p => p.category === cat);
    return `
      <p style="font-size:11px;color:var(--ink-3);margin-bottom:1rem;">
        Choose a product image from your catalog. All images come from Supabase.
      </p>

      <div class="ip-category-tabs">
        ${categories.map(c => `
          <button class="ip-cat-tab ${c === cat ? 'active' : ''}" data-cat="${c}">
            ${c === 'all' ? 'All' : c.charAt(0).toUpperCase() + c.slice(1)}
          </button>
        `).join('')}
      </div>

      ${currentUrl ? `
        <div class="ip-current">
          <span class="ep-section-label" style="margin-top:0;">Current image</span>
          <img src="${currentUrl}" style="width:80px;height:80px;object-fit:cover;border:2px solid var(--accent);" />
        </div>
      ` : ''}

      <span class="ep-section-label">Pick from catalog</span>
      <div class="ip-product-grid" id="ipProductGrid">
        ${filtered.length === 0
          ? '<p style="color:var(--ink-3);font-size:12px;">No products found</p>'
          : filtered.map(p => {
              const imgs = (p.images && p.images.length) ? p.images : [p.image];
              return imgs.map((src, i) => `
                <div class="ip-product-item ${src === selectedImageUrl ? 'selected' : ''}" data-url="${src}">
                  <img src="${src}" alt="${p.name}" />
                  <div class="ip-product-label">
                    <strong>${p.name}</strong>
                    <span>${p.category}${imgs.length > 1 ? ` · img ${i + 1}` : ''}</span>
                  </div>
                </div>
              `).join('');
            }).join('')
        }
      </div>
    `;
  }

  openPanel({
    title: `Edit image: ${label}`,
    bodyHTML: buildPickerBody(activeCategory),
    onSave: async () => {
      if (!selectedImageUrl) throw new Error('Select an image first');
      await saveSiteContent(key, selectedImageUrl);
      applyValueToEl(el, 'image', selectedImageUrl);
      showEditorToast('Image updated!');
    }
  });

  wireImagePickerEvents(buildPickerBody, (cat) => { activeCategory = cat; });
}

// ── Collection tile panel — pick a product as the tile face ────
function openCollectionTileImagePanel(el, key, label, category) {
  const products = state.products || [];
  const categories = ['all', 'necklaces', 'earrings', 'cuffs', 'rings', 'bracelets'];
  const currentUrl = siteContent[key] ?? (el.tagName === 'IMG' ? el.src : '');
  selectedImageUrl = currentUrl;

  let activeCategory = category !== 'all' ? category : 'all';

  function buildBody(cat) {
    const filtered = cat === 'all' ? products : products.filter(p => p.category === cat);
    return `
      <p style="font-size:11px;color:var(--ink-3);margin-bottom:1rem;">
        Choose a product — its main image will become the face of the <strong>${label}</strong> tile.
      </p>

      <div class="ip-category-tabs">
        ${categories.map(c => `
          <button class="ip-cat-tab ${c === cat ? 'active' : ''}" data-cat="${c}">
            ${c === 'all' ? 'All' : c.charAt(0).toUpperCase() + c.slice(1)}
          </button>
        `).join('')}
      </div>

      ${currentUrl ? `
        <div class="ip-current">
          <span class="ep-section-label" style="margin-top:0;">Current tile image</span>
          <img src="${currentUrl}" style="width:80px;height:80px;object-fit:cover;border:2px solid var(--accent);" />
        </div>
      ` : ''}

      <span class="ep-section-label">Choose product</span>
      <div class="ip-product-grid" id="ipProductGrid">
        ${filtered.length === 0
          ? '<p style="color:var(--ink-3);font-size:12px;">No products found</p>'
          : filtered.map(p => `
              <div class="ip-product-item ${p.image === selectedImageUrl ? 'selected' : ''}" data-url="${p.image}">
                <img src="${p.image}" alt="${p.name}" />
                <div class="ip-product-label">
                  <strong>${p.name}</strong>
                  <span>${p.category} · ₹${p.price}</span>
                </div>
              </div>
            `).join('')
        }
      </div>
    `;
  }

  openPanel({
    title: label,
    bodyHTML: buildBody(activeCategory),
    onSave: async () => {
      if (!selectedImageUrl) throw new Error('Select a product first');
      await saveSiteContent(key, selectedImageUrl);
      applyValueToEl(el, 'image', selectedImageUrl);
      showEditorToast('Tile image updated!');
    }
  });

  wireImagePickerEvents(buildBody, (cat) => { activeCategory = cat; });
}

// ── Shared wiring for image picker panels ──────────────────────
function wireImagePickerEvents(buildBodyFn, onCategoryChange) {
  const body = document.getElementById('epBody');
  if (!body) return;

  body.addEventListener('click', e => {
    // Category tab click
    const tab = e.target.closest('.ip-cat-tab');
    if (tab) {
      const cat = tab.dataset.cat;
      onCategoryChange(cat);
      body.innerHTML = buildBodyFn(cat);
      wireImagePickerEvents(buildBodyFn, onCategoryChange);
      return;
    }

    // Product item click
    const item = e.target.closest('.ip-product-item');
    if (item) {
      selectedImageUrl = item.dataset.url;
      body.querySelectorAll('.ip-product-item').forEach(i => i.classList.remove('selected'));
      item.classList.add('selected');
    }
  });
}

// ── Text / list / richtext form helpers ───────────────────────
function buildTextFormHTML(type, currentValue, label) {
  if (type === 'list') {
    const items = Array.isArray(currentValue) ? currentValue : [];
    return `
      <p style="font-size:11px;color:var(--ink-3);margin-bottom:1rem;">One item per line</p>
      <div id="epListItems">
        ${items.map((item) => `
          <div class="form-group" style="display:flex;gap:.5rem;align-items:center;">
            <input type="text" class="form-control ep-list-item" value="${item}" />
            <button type="button" class="upload-preview-remove ep-list-remove">
              <i class="fas fa-times"></i>
            </button>
          </div>
        `).join('')}
      </div>
      <button type="button" class="btn-outline" id="epAddListItem" style="margin-top:.5rem;font-size:11px;">
        <i class="fas fa-plus"></i> Add item
      </button>
    `;
  }

  if (type === 'richtext') {
    return `
      <div class="form-group">
        <label class="form-label">${label}</label>
        <textarea class="form-control" id="epTextValue" rows="5">${currentValue || ''}</textarea>
        <p style="font-size:10px;color:var(--ink-3);margin-top:.4rem;">HTML tags allowed</p>
      </div>
    `;
  }

  return `
    <div class="form-group">
      <label class="form-label">${label}</label>
      <input type="text" class="form-control" id="epTextValue" value="${currentValue || ''}" />
    </div>
  `;
}

function wireListEvents(type) {
  if (type !== 'list') return;
  document.getElementById('epListItems')?.addEventListener('click', e => {
    if (e.target.closest('.ep-list-remove')) e.target.closest('.form-group').remove();
  });
  document.getElementById('epAddListItem')?.addEventListener('click', () => {
    const container = document.getElementById('epListItems');
    const div = document.createElement('div');
    div.className = 'form-group';
    div.style.cssText = 'display:flex;gap:.5rem;align-items:center;';
    div.innerHTML = `
      <input type="text" class="form-control ep-list-item" value="" />
      <button type="button" class="upload-preview-remove ep-list-remove"><i class="fas fa-times"></i></button>
    `;
    container.appendChild(div);
    div.querySelector('input').focus();
  });
}

function getFormValue(type) {
  if (type === 'list') {
    return Array.from(document.querySelectorAll('.ep-list-item'))
      .map(i => i.value.trim()).filter(Boolean);
  }
  return document.getElementById('epTextValue')?.value || '';
}

function getElValue(el, type) {
  if (type === 'image') return el.tagName === 'IMG' ? el.src : '';
  if (type === 'list') return Array.from(el.querySelectorAll('li')).map(li => li.textContent);
  if (type === 'richtext') return el.innerHTML;
  return el.textContent;
}

function applyValueToEl(el, type, val) {
  if (type === 'image') {
    if (el.tagName === 'IMG') el.src = val;
  } else if (type === 'richtext') {
    el.innerHTML = val;
  } else if (type === 'list') {
    const items = Array.isArray(val) ? val : [];
    el.innerHTML = items.map(it => `<li>${it}</li>`).join('');
  } else {
    el.textContent = val;
  }
}

async function saveSiteContent(key, value) {
  siteContent[key] = value;
  const { error } = await supabase
    .from('site_config')
    .upsert({ key: 'site_content', value: siteContent }, { onConflict: 'key' });
  if (error) throw error;
}
