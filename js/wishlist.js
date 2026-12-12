import { state } from './state-manager.js';
import { saveWishlist } from './storage.js';
import { showToast } from './ui.js';

export function toggleWishlist(productId) {
  const index = state.wishlist.indexOf(productId);
  
  if (index > -1) {
    state.wishlist.splice(index, 1);
    showToast("Removed from wishlist");
  } else {
    state.wishlist.push(productId);
    showToast("Saved to your wishlist!");
  }
  
  saveWishlist(state.wishlist);
  updateWishlistUI();
}

export function updateWishlistUI() {
  const wishlistBtn = document.getElementById('wishlistCounterBtn');
  if (wishlistBtn) {
    const count = state.wishlist.length;
    wishlistBtn.innerHTML = `<i class="far fa-heart"></i>${count > 0 ? `<span class="cart-counter">${count}</span>` : ''}`;
  }
}

export function initWishlist() {
  updateWishlistUI();
}
