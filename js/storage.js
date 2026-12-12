export function saveCart(cart) {
  localStorage.setItem('inanna_cart', JSON.stringify(cart));
}

export function loadCart() {
  const saved = localStorage.getItem('inanna_cart');
  return saved ? JSON.parse(saved) : [];
}

export function saveWishlist(wishlist) {
  localStorage.setItem('inanna_wishlist', JSON.stringify(wishlist));
}

export function loadWishlist() {
  const saved = localStorage.getItem('inanna_wishlist');
  return saved ? JSON.parse(saved) : [];
}

export function saveProfile(profile) {
  localStorage.setItem('inanna_profile', JSON.stringify(profile));
}

export function loadProfile() {
  const saved = localStorage.getItem('inanna_profile');
  return saved ? JSON.parse(saved) : { name:'', phone:'', email:'', address:'', city:'', state:'', pincode:'' };
}

export function saveOrders(orders) {
  localStorage.setItem('inanna_orders', JSON.stringify(orders));
}

export function loadOrders() {
  const saved = localStorage.getItem('inanna_orders');
  return saved ? JSON.parse(saved) : [];
}
