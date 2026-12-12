let currentOnSave = null;

export function initPanel() {
  if (document.getElementById('editorPanel')) return;

  const backdrop = document.createElement('div');
  backdrop.id = 'editorPanelBackdrop';
  document.body.appendChild(backdrop);

  const panel = document.createElement('aside');
  panel.id = 'editorPanel';
  panel.innerHTML = `
    <div class="ep-header">
      <h3 id="epTitle">Edit</h3>
      <button class="ep-close" id="epClose">&times;</button>
    </div>
    <div class="ep-body" id="epBody"></div>
    <div class="ep-footer">
      <button class="btn-outline" id="epCancel">Cancel</button>
      <button class="btn-gold" id="epSave">
        <i class="fas fa-check"></i> Save Changes
      </button>
    </div>
  `;
  document.body.appendChild(panel);

  document.getElementById('epClose').addEventListener('click', closePanel);
  document.getElementById('epCancel').addEventListener('click', closePanel);
  backdrop.addEventListener('click', closePanel);

  document.getElementById('epSave').addEventListener('click', async () => {
    if (!currentOnSave) return;
    const btn = document.getElementById('epSave');
    btn.disabled = true;
    btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Saving...';
    try {
      await currentOnSave();
      closePanel();
    } catch (err) {
      showEditorToast('Save failed — ' + (err.message || 'check console'));
      console.error(err);
    } finally {
      btn.disabled = false;
      btn.innerHTML = '<i class="fas fa-check"></i> Save Changes';
    }
  });

  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') closePanel();
  });
}

export function openPanel({ title, bodyHTML, onSave, saveLabel }) {
  currentOnSave = onSave;
  document.getElementById('epTitle').textContent = title;
  document.getElementById('epBody').innerHTML = bodyHTML;
  if (saveLabel) {
    document.getElementById('epSave').innerHTML = `<i class="fas fa-check"></i> ${saveLabel}`;
  }
  document.getElementById('editorPanel').classList.add('open');
  document.getElementById('editorPanelBackdrop').classList.add('open');
  document.body.style.overflow = 'hidden';
}

export function closePanel() {
  document.getElementById('editorPanel')?.classList.remove('open');
  document.getElementById('editorPanelBackdrop')?.classList.remove('open');
  document.body.style.overflow = '';
  currentOnSave = null;
}

export function getPanelBody() {
  return document.getElementById('epBody');
}

export function showEditorToast(message) {
  let toast = document.getElementById('editorToast');
  if (!toast) {
    toast = document.createElement('div');
    toast.id = 'editorToast';
    document.body.appendChild(toast);
  }
  toast.textContent = message;
  toast.classList.add('show');
  clearTimeout(window._editorToastTimer);
  window._editorToastTimer = setTimeout(() => toast.classList.remove('show'), 3000);
}
