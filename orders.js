/**
 * orders.js — My Orders page logic
 * Fully redesigned to match checkout page design system.
 */

// ── Helpers ──────────────────────────────────────────────────────────────────

function fmtCurrency(amount) {
  return '₹' + Number(amount || 0).toLocaleString('en-IN');
}

function fmtDate(isoStr) {
  try {
    return new Date(isoStr).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' });
  } catch { return isoStr || '—'; }
}

function getOrderTotal(order) {
  if (typeof order.total === 'number') return order.total;
  return (order.items || []).reduce((sum, item) => {
    return sum + (Number(item.price || 0) * Number(item.qty || 0));
  }, 0);
}

function getPayBadge(method, status) {
  if (status === 'paid') {
    return `<span class="pay-badge paid"><i class="fa fa-check-circle"></i> Paid</span>`;
  }
  if (status === 'pending_verification') {
    return `<span class="pay-badge verify"><i class="fa fa-clock"></i> Pending Verification</span>`;
  }
  if (method === 'cod') {
    return `<span class="pay-badge cod"><i class="fa fa-truck"></i> Cash on Delivery</span>`;
  }
  return `<span class="pay-badge pending"><i class="fa fa-hourglass-half"></i> Pending</span>`;
}

function getMethodIcon(method) {
  if (method === 'upi') return '<i class="fa fa-mobile-alt"></i> UPI';
  if (method === 'cod') return '<i class="fa fa-money-bill-wave"></i> Cash on Delivery';
  return '<i class="fa fa-credit-card"></i> ' + (method || 'Online').toUpperCase();
}

// ── Verify Order ──────────────────────────────────────────────────────────────

async function verifyOrder(orderId, btnEl) {
  if (!confirm('Confirm that you have successfully made the UPI payment?')) return;

  const token = localStorage.getItem('bam_auth_token');
  if (btnEl) { btnEl.disabled = true; btnEl.innerHTML = '<i class="fa fa-spinner fa-spin"></i> Verifying...'; }

  try {
    const res = await fetch(`/api/orders/${orderId}/verify`, {
      method: 'PATCH',
      headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({})
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.message || 'Failed to verify order');

    // Reload orders to reflect updated status
    loadOrders();
  } catch (err) {
    alert('Error: ' + err.message);
    if (btnEl) {
      btnEl.disabled = false;
      btnEl.innerHTML = '<i class="fa fa-check"></i> Confirm Payment';
    }
  }
}

// ── Render Orders ─────────────────────────────────────────────────────────────

function renderOrders(orders) {
  const container = document.getElementById('ordersContainer');

  if (!orders.length) {
    container.innerHTML = `
      <div class="state-card">
        <div class="state-icon">🛍️</div>
        <h3>No orders yet</h3>
        <p>You haven't placed any orders. Start shopping and your orders will appear here.</p>
        <a href="products.html" class="btn-primary"><i class="fa fa-store"></i> Browse Products</a>
      </div>`;
    return;
  }

  container.innerHTML = orders.map((order) => {
    const payment = order.payment || {};
    const address = order.shippingAddress || {};
    const total   = getOrderTotal(order);
    const method  = payment.method || 'cod';
    const status  = payment.status || 'pending';

    const addressStr = address.fullName
      ? `${address.fullName}, ${address.phone} — ${address.addressLine1}${address.addressLine2 ? ', ' + address.addressLine2 : ''}, ${address.city}, ${address.state} ${address.pincode}`
      : '—';

    const itemRows = (order.items || []).map(item => `
      <tr>
        <td class="item-name">${escapeHtml(item.name || 'Product')}</td>
        <td class="item-qty"><span class="qty-pill">×${item.qty || 0}</span></td>
        <td>${fmtCurrency(item.price)}</td>
        <td class="item-subtotal">${fmtCurrency((item.price || 0) * (item.qty || 0))}</td>
      </tr>`
    ).join('');

    const verifyBtn = status === 'pending_verification'
      ? `<button class="btn-verify" onclick="verifyOrder('${escapeHtml(order.id)}', this)">
           <i class="fa fa-check"></i> Confirm Payment
         </button>`
      : '';

    const utrHtml = payment.utr
      ? `<span class="utr-chip"><i class="fa fa-barcode"></i> UTR: ${escapeHtml(payment.utr)}</span>`
      : '';

    return `
      <article class="order-card">
        <div class="order-card-header">
          <div style="display:flex;gap:1.5rem;align-items:center;flex-wrap:wrap;">
            <div class="order-id-block">
              <span class="order-id-label">Order ID</span>
              <span class="order-id-value">${escapeHtml(order.id)}</span>
            </div>
            <div class="order-date">
              <i class="fa fa-calendar-alt"></i> ${fmtDate(order.createdAt)}
            </div>
          </div>
          ${getPayBadge(method, status)}
        </div>

        <div class="order-card-body">
          <div class="order-meta-row">
            <div class="meta-block">
              <label><i class="fa fa-map-marker-alt"></i> &nbsp;Shipping Address</label>
              <p>${escapeHtml(addressStr)}</p>
            </div>
            <div class="meta-block">
              <label><i class="fa fa-rupee-sign"></i> &nbsp;Order Total</label>
              <p class="amount">${fmtCurrency(total)}</p>
            </div>
          </div>

          ${payment.utr ? `<div style="margin-bottom:.85rem;">${utrHtml}</div>` : ''}

          <div class="card-divider"></div>

          <h4 class="order-items-title">Items Ordered</h4>
          <table class="order-items-table">
            <thead>
              <tr>
                <th>Product</th>
                <th>Qty</th>
                <th>Unit Price</th>
                <th>Subtotal</th>
              </tr>
            </thead>
            <tbody>${itemRows}</tbody>
          </table>
        </div>

        <div class="order-card-footer">
          <div style="display:flex;gap:1.25rem;align-items:center;flex-wrap:wrap;">
            <div class="footer-method">${getMethodIcon(method)}</div>
            <div class="footer-total">Total: <strong>${fmtCurrency(total)}</strong></div>
          </div>
          ${verifyBtn}
        </div>
      </article>`;
  }).join('');
}

// ── Escape HTML ───────────────────────────────────────────────────────────────

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

// ── Load Orders ───────────────────────────────────────────────────────────────

async function loadOrders() {
  const container = document.getElementById('ordersContainer');
  const token = localStorage.getItem('bam_auth_token');

  // Show skeleton while loading
  container.innerHTML = `
    <div class="skeleton-card">
      <div class="skeleton-line tall"></div>
      <div class="skeleton-line long"></div>
      <div class="skeleton-line medium"></div>
      <div class="skeleton-line short"></div>
    </div>
    <div class="skeleton-card">
      <div class="skeleton-line tall"></div>
      <div class="skeleton-line long"></div>
      <div class="skeleton-line medium"></div>
    </div>`;

  if (!token) {
    container.innerHTML = `
      <div class="state-card error-state">
        <div class="state-icon"><i class="fa fa-lock"></i></div>
        <h3>Login Required</h3>
        <p>Please log in to view your orders.</p>
        <a href="login.html" class="btn-primary"><i class="fa fa-sign-in-alt"></i> Login / Sign Up</a>
      </div>`;
    return;
  }

  try {
    const res = await fetch('/api/orders', {
      headers: { Authorization: `Bearer ${token}` }
    });

    if (res.status === 401) {
      localStorage.removeItem('bam_auth_token');
      localStorage.removeItem('bam_current_user');
      container.innerHTML = `
        <div class="state-card error-state">
          <div class="state-icon"><i class="fa fa-clock"></i></div>
          <h3>Session Expired</h3>
          <p>Your session has expired. Please log in again to view your orders.</p>
          <a href="login.html" class="btn-primary"><i class="fa fa-sign-in-alt"></i> Login Again</a>
        </div>`;
      return;
    }

    const data = await res.json();
    if (!res.ok) throw new Error(data.message || 'Could not load orders');

    const orders = Array.isArray(data) ? data : (data.orders || []);
    renderOrders(orders);

  } catch (err) {
    container.innerHTML = `
      <div class="state-card error-state">
        <div class="state-icon"><i class="fa fa-exclamation-circle"></i></div>
        <h3>Could Not Load Orders</h3>
        <p>${escapeHtml(err.message)}</p>
        <button class="btn-primary" onclick="loadOrders()">
          <i class="fa fa-redo"></i> Try Again
        </button>
      </div>`;
  }
}

window.addEventListener('DOMContentLoaded', () => {
  loadOrders();

  // Hamburger menu
  const hamburger = document.getElementById('hamburger');
  if (hamburger) {
    hamburger.addEventListener('click', () => {
      document.getElementById('main-nav')?.classList.toggle('open');
    });
  }
});
