export const state = {
  products: [],
  cart: [],
  wishlist: [],
  currentCategory: 'all',
  searchQuery: '',
  sortBy: 'featured',
  userProfile: { name:'', phone:'', email:'', address:'', city:'', state:'', pincode:'' },
  giftWrap: false,
  orders: []
};

export function setState(key, value) {
  state[key] = value;
}

export function getState(key) {
  return state[key];
}
