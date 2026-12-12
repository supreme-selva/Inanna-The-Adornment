import { clearSession } from '../../admin/js/admin-auth.js';

const SESSION_HIDDEN_KEY = 'inanna_editor_hidden';

export function initEditorBar() {
  if (document.getElementById('editorBar')) return;

  document.body.classList.add('editor-active');

  const bar = document.createElement('div');
  bar.id = 'editorBar';
  bar.innerHTML = `
    <div class="eb-left">
      <i class="fas fa-pen-to-square"></i>
      Editing Mode
    </div>
    <div class="eb-right">
      <a class="eb-btn" href="admin/dashboard.html" target="_blank">
        <i class="fas fa-table-list"></i> Dashboard
      </a>
      <button class="eb-btn" id="ebHideBtn">
        <i class="fas fa-eye-slash"></i> Exit Editor
      </button>
      <button class="eb-btn" id="ebLogoutBtn">
        <i class="fas fa-right-from-bracket"></i> Logout
      </button>
    </div>
  `;
  document.body.prepend(bar);

  // Resume tab (shows when editor is hidden)
  const resumeTab = document.createElement('div');
  resumeTab.id = 'editorResumeTab';
  resumeTab.innerHTML = '<i class="fas fa-pen"></i> Edit';
  document.body.appendChild(resumeTab);

  document.getElementById('ebHideBtn').addEventListener('click', () => {
    sessionStorage.setItem(SESSION_HIDDEN_KEY, '1');
    bar.style.display = 'none';
    document.body.classList.remove('editor-active');
    resumeTab.classList.add('show');
    // Disable all edit overlays visually
    document.querySelectorAll('.editable-wrap').forEach(el => el.classList.add('editor-paused'));
    document.querySelectorAll('.editable-product').forEach(el => el.classList.add('editor-paused'));
    document.getElementById('editorAddProductBtn')?.style.setProperty('display', 'none');
  });

  resumeTab.addEventListener('click', () => {
    sessionStorage.removeItem(SESSION_HIDDEN_KEY);
    bar.style.display = 'flex';
    document.body.classList.add('editor-active');
    resumeTab.classList.remove('show');
    document.querySelectorAll('.editable-wrap').forEach(el => el.classList.remove('editor-paused'));
    document.querySelectorAll('.editable-product').forEach(el => el.classList.remove('editor-paused'));
    document.getElementById('editorAddProductBtn')?.style.removeProperty('display');
  });

  document.getElementById('ebLogoutBtn').addEventListener('click', () => {
    clearSession();
    bar.remove();
    resumeTab.remove();
    document.body.classList.remove('editor-active');
    document.querySelectorAll('.editable-wrap').forEach(wrap => {
      const child = wrap.firstElementChild;
      if (child) wrap.replaceWith(child);
    });
    document.querySelectorAll('.edit-card-overlay').forEach(el => el.remove());
    document.getElementById('editorAddProductBtn')?.remove();
    document.getElementById('editorPanel')?.remove();
    document.getElementById('editorPanelBackdrop')?.remove();
  });
}
