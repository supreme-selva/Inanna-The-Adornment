import { supabase } from '../supabase-client.js';
import { openPanel, showEditorToast } from './editor-panel.js';

let siteContent = {};

export async function initTextEditor() {
  await loadSiteContent();
  applyContentToDOM();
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
    if (!(key in siteContent)) return;
    const type = el.getAttribute('data-edit-type') || 'text';
    const val = siteContent[key];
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
  });
}

function wrapEditableElements() {
  document.querySelectorAll('[data-edit-key]').forEach(el => {
    if (el.closest('.editable-wrap')) return;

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
  const currentValue = siteContent[key] ?? getElValue(el, type);

  const bodyHTML = buildTextFormHTML(type, currentValue, label);

  openPanel({
    title: `Edit: ${label}`,
    bodyHTML,
    onSave: async () => {
      const newValue = getFormValue(type);
      await saveSiteContent(key, newValue);
      applyValueToEl(el, type, newValue);
      showEditorToast('Content saved!');
    }
  });
}

function buildTextFormHTML(type, currentValue, label) {
  if (type === 'image') {
    return `
      <div style="margin-bottom:1rem;">
        <img id="epTextImagePreview" src="${currentValue || ''}"
             style="max-width:100%;max-height:200px;object-fit:contain;border:1px solid var(--line);display:${currentValue ? 'block' : 'none'};margin-bottom:.75rem;" />
      </div>
      <div class="form-group">
        <label class="form-label">Image URL</label>
        <input type="text" class="form-control" id="epTextValue" value="${currentValue || ''}" placeholder="https://..." />
        <p style="font-size:10px;color:var(--ink-3);margin-top:.4rem;">Paste a Supabase image URL or any public image URL</p>
      </div>
    `;
  }

  if (type === 'list') {
    const items = Array.isArray(currentValue) ? currentValue : [];
    return `
      <p style="font-size:11px;color:var(--ink-3);margin-bottom:1rem;">One item per line</p>
      <div id="epListItems">
        ${items.map((item, i) => `
          <div class="form-group" style="display:flex;gap:.5rem;align-items:center;">
            <input type="text" class="form-control ep-list-item" value="${item}" />
            <button type="button" class="upload-preview-remove ep-list-remove" data-index="${i}">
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
        <p style="font-size:10px;color:var(--ink-3);margin-top:.4rem;">HTML tags allowed (e.g. &lt;span class="gold-text"&gt;text&lt;/span&gt;)</p>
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

function wireTextForm(type) {
  if (type === 'image') {
    document.getElementById('epTextValue')?.addEventListener('input', e => {
      const preview = document.getElementById('epTextImagePreview');
      if (preview) {
        preview.src = e.target.value;
        preview.style.display = e.target.value ? 'block' : 'none';
      }
    });
  }

  if (type === 'list') {
    document.getElementById('epListItems')?.addEventListener('click', e => {
      if (e.target.closest('.ep-list-remove')) {
        e.target.closest('.form-group').remove();
      }
    });
    document.getElementById('epAddListItem')?.addEventListener('click', () => {
      const container = document.getElementById('epListItems');
      const div = document.createElement('div');
      div.className = 'form-group';
      div.style.cssText = 'display:flex;gap:.5rem;align-items:center;';
      div.innerHTML = `
        <input type="text" class="form-control ep-list-item" value="" />
        <button type="button" class="upload-preview-remove ep-list-remove">
          <i class="fas fa-times"></i>
        </button>
      `;
      container.appendChild(div);
      div.querySelector('input').focus();
    });
  }
}

// Called after openPanel to wire dynamic events
const _origOpenPanel = openPanel;
export { wireTextForm };

function getFormValue(type) {
  if (type === 'list') {
    return Array.from(document.querySelectorAll('.ep-list-item'))
      .map(input => input.value.trim())
      .filter(Boolean);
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
    .update({ value: siteContent })
    .eq('key', 'site_content');
  if (error) throw error;
}
