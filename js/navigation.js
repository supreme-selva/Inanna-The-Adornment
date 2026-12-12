export function initNavigation() {
  initMobileNav();
}

function initMobileNav() {
  const hamburger = document.getElementById('navHamburger');
  const drawer = document.getElementById('navDrawer');
  const backdrop = document.getElementById('navDrawerBackdrop');
  const closeBtn = document.getElementById('navDrawerClose');
  
  if (!hamburger || !drawer) return;
  
  function openNav() {
    drawer.classList.add('open');
    if (backdrop) backdrop.classList.add('open');
    hamburger.classList.add('open');
    hamburger.setAttribute('aria-expanded', 'true');
    document.body.style.overflow = 'hidden';
  }
  
  function closeNav() {
    drawer.classList.remove('open');
    if (backdrop) backdrop.classList.remove('open');
    hamburger.classList.remove('open');
    hamburger.setAttribute('aria-expanded', 'false');
    document.body.style.overflow = '';
  }
  
  hamburger.addEventListener('click', () => {
    drawer.classList.contains('open') ? closeNav() : openNav();
  });
  
  if (closeBtn) closeBtn.addEventListener('click', closeNav);
  if (backdrop) backdrop.addEventListener('click', closeNav);
  
  drawer.querySelectorAll('a').forEach(a => {
    a.addEventListener('click', closeNav);
  });
  
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') closeNav();
  });
}
