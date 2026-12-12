export function showToast(message, duration = 3000) {
  const existing = document.querySelector('.toast-notification');
  if (existing) existing.remove();
  
  const toast = document.createElement('div');
  toast.className = 'toast-notification';
  toast.textContent = message;
  document.body.appendChild(toast);
  
  setTimeout(() => toast.classList.add('show'), 10);
  
  setTimeout(() => {
    toast.classList.remove('show');
    setTimeout(() => toast.remove(), 300);
  }, duration);
}

export function openModal(modalId) {
  const modal = document.getElementById(modalId);
  if (modal) {
    modal.classList.add('active');
    document.body.style.overflow = 'hidden';
  }
}

export function closeModal(modalId) {
  const modal = document.getElementById(modalId);
  if (modal) {
    modal.classList.remove('active');
    document.body.style.overflow = '';
  }
}

export function openDrawer(drawerId) {
  const drawer = document.getElementById(drawerId);
  const backdrop = document.getElementById('drawerBackdrop');
  
  if (drawer) drawer.classList.add('active');
  if (backdrop) backdrop.classList.add('active');
  document.body.style.overflow = 'hidden';
}

export function closeDrawer(drawerId) {
  const drawer = document.getElementById(drawerId);
  const backdrop = document.getElementById('drawerBackdrop');
  
  if (drawer) drawer.classList.remove('active');
  if (backdrop) backdrop.classList.remove('active');
  document.body.style.overflow = '';
}

export function initModals() {
  const checkoutModalClose = document.getElementById('checkoutModalClose');
  if (checkoutModalClose) {
    checkoutModalClose.addEventListener('click', () => closeModal('checkoutModal'));
  }
  
  const accountModalClose = document.getElementById('accountModalClose');
  if (accountModalClose) {
    accountModalClose.addEventListener('click', () => closeModal('accountModal'));
  }
  
  const quickViewClose = document.getElementById('quickViewClose');
  if (quickViewClose) {
    quickViewClose.addEventListener('click', () => closeModal('quickViewModal'));
  }
  
  const orderSuccessClose = document.getElementById('orderSuccessClose');
  if (orderSuccessClose) {
    orderSuccessClose.addEventListener('click', () => closeModal('orderSuccessModal'));
  }
}
