import { state } from './state-manager.js';
import { SITE_CONFIG } from './config.js';
import { saveProfile, saveOrders } from './storage.js';
import { getCartTotal } from './cart.js';
import { showToast, openModal, closeModal } from './ui.js';

export function populateCheckoutForm() {
  const form = document.getElementById('checkoutForm');
  if (!form) return;
  
  if (state.userProfile.name) form.customerName.value = state.userProfile.name;
  if (state.userProfile.phone) form.customerPhone.value = state.userProfile.phone;
  if (state.userProfile.email) form.customerEmail.value = state.userProfile.email;
  if (state.userProfile.address) form.customerAddress.value = state.userProfile.address;
  if (state.userProfile.city) form.customerCity.value = state.userProfile.city;
  if (state.userProfile.state) form.customerState.value = state.userProfile.state;
  if (state.userProfile.pincode) form.customerPincode.value = state.userProfile.pincode;
}

export function handleCheckoutSubmit(e) {
  e.preventDefault();
  const form = e.target;
  
  const customerName = form.customerName.value.trim();
  const customerPhone = form.customerPhone.value.trim();
  const customerEmail = form.customerEmail.value.trim();
  const address = form.customerAddress.value.trim();
  const city = form.customerCity.value.trim();
  const stateVal = form.customerState.value.trim();
  const pincode = form.customerPincode.value.trim();
  const paymentMode = form.paymentMode.value || "Google Pay / UPI";
  const orderNotes = form.orderNotes ? form.orderNotes.value.trim() : "";
  
  state.userProfile = {
    name: customerName,
    phone: customerPhone,
    email: customerEmail,
    address: address,
    city: city,
    state: stateVal,
    pincode: pincode
  };
  saveProfile(state.userProfile);
  
  const { subtotal, shippingFee, giftWrapFee, grandTotal, isFreeShipping } = getCartTotal();
  
  const orderId = 'INA-' + Math.floor(1000 + Math.random() * 9000);
  const orderDate = new Date().toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
  
  const orderData = {
    orderId,
    orderDate,
    customer: {
      name: customerName,
      phone: customerPhone,
      email: customerEmail,
      fullAddress: `${address}, ${city}, ${stateVal} - ${pincode}`
    },
    items: [...state.cart],
    subtotal,
    shippingFee,
    giftWrapFee,
    grandTotal,
    paymentMode,
    orderNotes
  };
  
  state.orders.unshift(orderData);
  saveOrders(state.orders);
  
  closeModal('checkoutModal');
  
  const itemsText = orderData.items.map((item, idx) =>
    `${idx + 1}. *${item.name}* (Qty: ${item.qty}) - ${SITE_CONFIG.currency}${item.price * item.qty}`
  ).join('\n');
  
  const whatsappMessage = 
    `NEW INANNA ORDER #${orderId}\n` +
    `Customer: ${customerName}\n` +
    `Phone: ${customerPhone}\n` +
    `Address: ${address}, ${city}, ${stateVal} - ${pincode}\n\n` +
    `ORDER:\n${itemsText}\n\n` +
    `Subtotal: ${SITE_CONFIG.currency}${subtotal}\n` +
    `Shipping: ${isFreeShipping ? 'FREE' : SITE_CONFIG.currency + shippingFee}\n` +
    `TOTAL: ${SITE_CONFIG.currency}${grandTotal}\n` +
    `Payment: ${paymentMode}` +
    (orderNotes ? `\nNotes: ${orderNotes}` : '') +
    `\n\nPlease confirm my order and share your UPI payment link. Thank you!`;
  
  const whatsappUrl = `https://wa.me/${SITE_CONFIG.whatsappNumber}?text=${encodeURIComponent(whatsappMessage)}`;
  
  renderOrderConfirmation(orderData, whatsappUrl);
  
  state.cart = [];
  state.giftWrap = false;
  window.saveCart(state.cart);
  window.updateCartUI();
  
  openModal('orderSuccessModal');
  
  setTimeout(() => window.open(whatsappUrl, '_blank'), 1000);
}

function renderOrderConfirmation(order, whatsappUrl) {
  const container = document.getElementById('orderSuccessContent');
  if (!container) return;
  
  container.innerHTML = `
    <div class="order-success-box">
      <div class="success-icon-wrap"><i class="fas fa-check"></i></div>
      <h3 style="font-size:1.8rem;margin-bottom:.4rem">Order Placed Successfully!</h3>
      <p style="color:var(--ink-2);font-size:.95rem">
        Order Reference: <strong>#${order.orderId}</strong>
      </p>
      <div class="invoice-preview-slip">
        <div class="invoice-row" style="font-weight:700">
          <span>Inanna Anti-Tarnish Jewels</span>
          <span>${order.orderDate}</span>
        </div>
        <div style="font-size:.85rem;margin:.75rem 0;color:var(--ink-2)">
          <strong>Deliver To:</strong> ${order.customer.name} | ${order.customer.phone}<br/>
          ${order.customer.fullAddress}
        </div>
        ${order.items.map(item => `
          <div class="invoice-row">
            <span>${item.qty}x ${item.name}</span>
            <span>${SITE_CONFIG.currency}${item.price * item.qty}</span>
          </div>
        `).join('')}
        <div class="invoice-row" style="font-weight:700;font-size:1.05rem">
          <span>Total Payable</span>
          <span>${SITE_CONFIG.currency}${order.grandTotal}</span>
        </div>
      </div>
      <div style="display:flex;flex-direction:column;gap:.75rem">
        <a href="${whatsappUrl}" target="_blank" class="btn-gold" 
           style="justify-content:center;background:#25D366;color:#fff">
          <i class="fab fa-whatsapp" style="display:inline"></i> Send Order Bill on WhatsApp
        </a>
        <button class="btn-outline" style="justify-content:center" 
                onclick="window.closeModal('orderSuccessModal')">
          Continue Browsing
        </button>
      </div>
    </div>
  `;
}

export function initCheckout() {
  const proceedCheckoutBtn = document.getElementById('proceedCheckoutBtn');
  if (proceedCheckoutBtn) {
    proceedCheckoutBtn.addEventListener('click', () => {
      if (state.cart.length === 0) {
        showToast("Your bag is empty! Add jewellery pieces first.");
        return;
      }
      window.closeCart();
      if (!document.getElementById('checkoutModal')) {
        window.location.href = 'index.html?checkout=1';
        return;
      }
      openModal('checkoutModal');
    });
  }
  
  const checkoutForm = document.getElementById('checkoutForm');
  if (checkoutForm) {
    checkoutForm.addEventListener('submit', handleCheckoutSubmit);
  }
  
  const params = new URLSearchParams(window.location.search);
  if (params.get('checkout') === '1' && state.cart.length > 0) {
    if (document.getElementById('checkoutModal')) {
      openModal('checkoutModal');
    }
  }
}
