import { isAuthenticated } from '../../admin/js/admin-auth.js';

const SESSION_HIDDEN_KEY = 'inanna_editor_hidden';

// Editor only activates if:
// 1. Admin is authenticated
// 2. User explicitly enabled edit mode from the admin dashboard
const EDIT_MODE_KEY = 'inanna_edit_mode';

export function isEditModeEnabled() {
  return isAuthenticated() && sessionStorage.getItem(EDIT_MODE_KEY) === '1';
}

export function enableEditMode() {
  sessionStorage.setItem(EDIT_MODE_KEY, '1');
}

export function disableEditMode() {
  sessionStorage.removeItem(EDIT_MODE_KEY);
  sessionStorage.removeItem(SESSION_HIDDEN_KEY);
}

export async function initEditor() {
  // Only runs if admin explicitly turned on edit mode from dashboard
  if (!isEditModeEnabled()) return;

  const [barMod, panelMod, textMod, productsMod] = await Promise.all([
    import('./editor-bar.js'),
    import('./editor-panel.js'),
    import('./editor-text.js'),
    import('./editor-products.js'),
  ]);

  panelMod.initPanel();
  barMod.initEditorBar();

  const isHidden = sessionStorage.getItem(SESSION_HIDDEN_KEY);

  if (!isHidden) {
    textMod.initTextEditor();
    productsMod.initProductEditorOverlays();
  }

  window.initProductEditOverlays = productsMod.initProductEditorOverlays;
}
