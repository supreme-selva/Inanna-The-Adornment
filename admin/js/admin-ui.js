export function showToast(message) {
  const toast = document.getElementById('adminToast');
  if (!toast) return;
  toast.textContent = message;
  toast.classList.add('show');
  clearTimeout(window._adminToastTimer);
  window._adminToastTimer = setTimeout(() => toast.classList.remove('show'), 3000);
}

export function openModal(id) {
  document.getElementById(id)?.classList.add('active');
}

export function closeModal(id) {
  document.getElementById(id)?.classList.remove('active');
}

export function formatCategory(cat) {
  const map = {
    necklaces: 'Necklaces',
    earrings: 'Earrings',
    cuffs: 'Cuffs',
    rings: 'Rings',
    bracelets: 'Bracelets'
  };
  return map[cat] || cat;
}

export function updateStats(products) {
  const total = products.length;
  const hidden = products.filter(p => p.hidden).length;
  const visible = total - hidden;
  const outOfStock = products.filter(p => !p.in_stock).length;

  document.getElementById('statTotal').textContent = total;
  document.getElementById('statVisible').textContent = visible;
  document.getElementById('statHidden').textContent = hidden;
  document.getElementById('statOutOfStock').textContent = outOfStock;
}

export function renderTable(products) {
  const tbody = document.getElementById('productTableBody');
  if (!tbody) return;

  if (products.length === 0) {
    tbody.innerHTML = `<tr><td colspan="6" class="table-empty">No products found</td></tr>`;
    return;
  }

  tbody.innerHTML = products.map(p => {
    const discount = Math.round(((p.original_price - p.price) / p.original_price) * 100);
    const isHidden = p.hidden;
    const inStock = p.in_stock !== false;

    return `
      <tr data-id="${p.id}">
        <td>
          <div class="product-cell">
            <img src="${p.image}" alt="${p.name}" class="product-thumb" />
            <div class="product-cell-info">
              <h4>${p.name}</h4>
              <span>${p.id}</span>
            </div>
          </div>
        </td>
        <td>
          <span class="category-chip">${formatCategory(p.category)}</span>
        </td>
        <td class="col-price">
          <div class="price-cell">
            <div class="current">₹${p.price.toLocaleString('en-IN')}</div>
            <div class="original">₹${p.original_price.toLocaleString('en-IN')}</div>
            <div class="discount">${discount}% off</div>
          </div>
        </td>
        <td class="col-stock">
          <span class="stock-badge ${inStock ? 'in-stock' : 'out-of-stock'}">
            <i class="fas fa-circle"></i>
            ${inStock ? 'In Stock' : 'Out of Stock'}
          </span>
        </td>
        <td class="col-status">
          <span class="status-dot ${isHidden ? 'hidden' : 'visible'}">
            ${isHidden ? 'Hidden' : 'Visible'}
          </span>
        </td>
        <td class="col-actions">
          <div class="action-btns">
            <button class="action-btn-icon btn-edit" title="Edit" data-action="edit" data-id="${p.id}">
              <i class="fas fa-pen"></i>
            </button>
            <button class="action-btn-icon btn-hide" 
                    title="${isHidden ? 'Show' : 'Hide'}" 
                    data-action="toggle-visibility" 
                    data-id="${p.id}" 
                    data-hidden="${isHidden}">
              <i class="fas fa-${isHidden ? 'eye' : 'eye-slash'}"></i>
            </button>
            <button class="action-btn-icon btn-delete" title="Delete" data-action="delete" data-id="${p.id}">
              <i class="fas fa-trash"></i>
            </button>
          </div>
        </td>
      </tr>
    `;
  }).join('');
}
