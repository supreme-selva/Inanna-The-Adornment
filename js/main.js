import { state, setState } from './state-manager.js';
import { loadProducts } from './data-loader.js';
import { loadCart, loadWishlist, loadProfile } from './storage.js';
import { initCart, updateCartUI, addToCart, removeFromCart, updateCartQty, openCart, closeCart } from './cart.js';
import { initWishlist, toggleWishlist, updateWishlistUI } from './wishlist.js';
import { renderProducts, openQuickView, initProducts } from './products.js';
import { initNavigation } from './navigation.js';
import { initModals, openModal, closeModal, showToast } from './ui.js';
import { initCheckout, populateCheckoutForm } from './checkout.js';
import { renderProductPage } from './pages/product.js';
import { applyCollectionPageMeta } from './pages/collection.js';
import { initEditor } from './editor/editor-init.js';
import { applySavedContent } from './editor/editor-text.js';

window.addToCart = addToCart;
window.removeFromCart = removeFromCart;
window.updateCartQty = updateCartQty;
window.openCart = openCart;
window.closeCart = closeCart;
window.toggleWishlist = toggleWishlist;
window.openQuickView = openQuickView;
window.openModal = openModal;
window.closeModal = closeModal;
window.showToast = showToast;
window.saveCart = (cart) => {
  import('./storage.js').then(({ saveCart }) => saveCart(cart));
};
window.updateCartUI = updateCartUI;

async function init() {
  const params = new URLSearchParams(window.location.search);
  const requestedCategory = params.get('category');
  
  if (requestedCategory && ['all', 'necklaces', 'earrings', 'cuffs', 'rings', 'bracelets', 'nosepins', 'hipchains'].includes(requestedCategory)) {
    setState('currentCategory', requestedCategory);
  }
  
  setState('cart', loadCart());
  setState('wishlist', loadWishlist());
  setState('userProfile', loadProfile());

  // Run content + products fetch in parallel — faster overall
  const [products] = await Promise.all([
    loadProducts(),
    applySavedContent(),   // loads Supabase content ASAP, reduces flash
  ]);
  setState('products', products);
  
  initCart();
  initWishlist();
  initNavigation();
  initModals();
  initProducts();
  initCheckout();
  
  renderProducts();
  renderProductPage();
  applyCollectionPageMeta();
  updateCartUI();
  updateWishlistUI();
  populateCheckoutForm();

  // Editor overlays: only for admins who clicked "Edit Site"
  await initEditor();
}

document.addEventListener('DOMContentLoaded', init);
