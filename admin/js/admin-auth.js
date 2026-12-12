import { supabase } from '../../js/supabase-client.js';

const ADMIN_SESSION_KEY = 'inanna_admin_session';

export function isAuthenticated() {
  const session = localStorage.getItem(ADMIN_SESSION_KEY);
  if (!session) return false;
  const { expiry } = JSON.parse(session);
  if (Date.now() > expiry) {
    localStorage.removeItem(ADMIN_SESSION_KEY);
    return false;
  }
  return true;
}

export function setSession() {
  const expiry = Date.now() + (4 * 60 * 60 * 1000); // 4 hours
  localStorage.setItem(ADMIN_SESSION_KEY, JSON.stringify({ expiry }));
}

export function clearSession() {
  localStorage.removeItem(ADMIN_SESSION_KEY);
}

export function requireAuth() {
  if (!isAuthenticated()) {
    window.location.href = 'index.html';
  }
}

async function verifyPassword(password) {
  const { data, error } = await supabase
    .from('site_config')
    .select('value')
    .eq('key', 'admin_password')
    .single();

  if (error || !data) return false;
  return data.value === password;
}

// Login page init
const form = document.getElementById('loginForm');
if (form) {
  if (isAuthenticated()) {
    window.location.href = 'dashboard.html';
  }

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const password = document.getElementById('adminPassword').value;
    const errorEl = document.getElementById('loginError');
    const btn = form.querySelector('button[type="submit"]');

    btn.textContent = 'Verifying...';
    btn.disabled = true;
    errorEl.textContent = '';

    const valid = await verifyPassword(password);

    if (valid) {
      setSession();
      window.location.href = 'dashboard.html';
    } else {
      errorEl.textContent = 'Incorrect password.';
      btn.textContent = 'Enter Dashboard';
      btn.disabled = false;
    }
  });
}
