import { supabase } from '../supabase-client.js';

const BUCKET = 'inanna-products';

export async function uploadProductImages(files, category, productId) {
  const urls = [];
  for (const file of files) {
    const ext = file.name.split('.').pop();
    const filename = `${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;
    const path = `${category}/${productId}/${filename}`;

    const { error } = await supabase.storage
      .from(BUCKET)
      .upload(path, file, { upsert: false });

    if (error) throw new Error(`Upload failed: ${error.message}`);

    const { data } = supabase.storage.from(BUCKET).getPublicUrl(path);
    urls.push(data.publicUrl);
  }
  return urls;
}

export async function listProductImages(category, productId) {
  const { data, error } = await supabase.storage
    .from(BUCKET)
    .list(`${category}/${productId}`, { sortBy: { column: 'created_at', order: 'asc' } });

  if (error || !data) return [];

  return data
    .filter(f => f.name && !f.name.startsWith('.'))
    .map(f => {
      const { data: urlData } = supabase.storage
        .from(BUCKET)
        .getPublicUrl(`${category}/${productId}/${f.name}`);
      return urlData.publicUrl;
    });
}

export function buildUploadZone(containerId, onFilesSelected) {
  const container = document.getElementById(containerId);
  if (!container) return;

  container.addEventListener('dragover', e => {
    e.preventDefault();
    container.classList.add('drag-over');
  });
  container.addEventListener('dragleave', () => container.classList.remove('drag-over'));
  container.addEventListener('drop', e => {
    e.preventDefault();
    container.classList.remove('drag-over');
    const files = Array.from(e.dataTransfer.files).filter(f => f.type.startsWith('image/'));
    if (files.length) onFilesSelected(files);
  });

  const input = container.querySelector('input[type="file"]');
  if (input) {
    input.addEventListener('change', () => {
      const files = Array.from(input.files).filter(f => f.type.startsWith('image/'));
      if (files.length) onFilesSelected(files);
      input.value = '';
    });
  }
}

export function renderUploadPreviews(containerId, files, onRemove) {
  const container = document.getElementById(containerId);
  if (!container) return;
  container.innerHTML = files.map((f, i) => {
    const url = f instanceof File ? URL.createObjectURL(f) : f;
    return `
      <div class="upload-preview-item">
        <img src="${url}" alt="preview ${i + 1}" />
        <button class="upload-preview-remove" data-index="${i}" title="Remove">
          <i class="fas fa-times"></i>
        </button>
      </div>
    `;
  }).join('');

  container.querySelectorAll('.upload-preview-remove').forEach(btn => {
    btn.addEventListener('click', e => {
      e.stopPropagation();
      onRemove(parseInt(btn.dataset.index));
    });
  });
}
