// Admin Dashboard JavaScript

let adminPassword = '';

// ===== Login Functions =====
function handleLogin(event) {
  event.preventDefault();
  
  const password = document.getElementById('password').value.trim();
  if (!password) {
    showLoginError('Please enter the admin password');
    return;
  }

  adminPassword = password;
  sessionStorage.setItem('adminPassword', password);
  
  // Try to fetch protected data to validate password
  fetch('/api/admin/orders/pending', {
    headers: { 'x-admin-password': password }
  })
    .then(r => {
      if (r.status === 401) {
        throw new Error('Invalid admin password');
      }
      return r.json();
    })
    .then(() => {
      // Password is valid, show admin panel
      document.getElementById('loginContainer').classList.remove('active');
      document.getElementById('adminContainer').classList.add('active');
      loadOrders();
    })
    .catch(err => {
      showLoginError('❌ Invalid password. ' + err.message);
    });
}

function showLoginError(msg) {
  document.getElementById('loginError').textContent = msg;
}

function logout() {
  adminPassword = '';
  sessionStorage.removeItem('adminPassword');
  document.getElementById('loginContainer').classList.add('active');
  document.getElementById('adminContainer').classList.remove('active');
  document.getElementById('password').value = '';
  document.getElementById('loginError').textContent = '';
}

// ===== Message Display =====
function showMessage(msg, type = 'success') {
  const box = document.getElementById('messageBox');
  box.innerHTML = `<div class="${type}">${msg}</div>`;
  setTimeout(() => {
    box.innerHTML = '';
  }, 5000);
}

// ===== Format Helpers =====
function formatCurrency(amount) {
  return `₹${Number(amount || 0).toLocaleString('en-IN')}`;
}

function formatDate(isoDate) {
  return new Date(isoDate).toLocaleString('en-IN', {
    dateStyle: 'short',
    timeStyle: 'short'
  });
}

// ===== Load Orders =====
async function loadOrders() {
  try {
    // Load pending verification orders
    const pendingRes = await fetch('/api/admin/orders/pending', {
      headers: { 'x-admin-password': adminPassword }
    });

    if (pendingRes.status === 401) {
      showMessage('❌ Admin password expired. Please login again.', 'error');
      logout();
      return;
    }

    if (!pendingRes.ok) {
      throw new Error('Failed to load pending orders');
    }

    const pendingData = await pendingRes.json();
    renderPendingOrders(pendingData.orders || []);

    // Load all orders
    const allRes = await fetch('/api/admin/orders', {
      headers: { 'x-admin-password': adminPassword }
    });

    if (!allRes.ok) {
      throw new Error('Failed to load all orders');
    }

    const allData = await allRes.json();
    renderAllOrders(allData.orders || []);
  } catch (err) {
    showMessage(`❌ Error loading orders: ${err.message}`, 'error');
  }
}

// ===== Render Pending Orders =====
function renderPendingOrders(orders) {
  const tbody = document.getElementById('pendingOrdersBody');
  document.getElementById('pendingCount').textContent = orders.length;

  if (orders.length === 0) {
    tbody.innerHTML = '<tr><td colspan="7" class="empty-message">✅ No pending orders! All payments verified.</td></tr>';
    return;
  }

  tbody.innerHTML = orders.map((order) => {
    const payment = order.payment || {};
    const address = order.shippingAddress || {};
    const customerName = address.fullName || 'N/A';
    const amount = order.total || 0;
    const date = formatDate(order.createdAt);

    return `
      <tr>
        <td><strong>${order.id}</strong></td>
        <td>
          <div>${customerName}</div>
          <div class="order-details">${address.phone || 'N/A'}</div>
        </td>
        <td><strong>${formatCurrency(amount)}</strong></td>
        <td>${(payment.method || 'upi').toUpperCase()}</td>
        <td>
          ${payment.utr ? `<span class="utr-text">${payment.utr}</span>` : 'N/A'}
        </td>
        <td>${date}</td>
        <td>
          <button class="confirm-btn" onclick="confirmOrder('${order.id}')">
            ✓ Confirm
          </button>
        </td>
      </tr>
    `;
  }).join('');
}

// ===== Render All Orders =====
function renderAllOrders(orders) {
  const tbody = document.getElementById('allOrdersBody');
  document.getElementById('allOrdersCount').textContent = orders.length;

  if (orders.length === 0) {
    tbody.innerHTML = '<tr><td colspan="7" class="empty-message">No orders yet</td></tr>';
    return;
  }

  tbody.innerHTML = orders.map((order) => {
    const payment = order.payment || {};
    const address = order.shippingAddress || {};
    const customerName = address.fullName || 'N/A';
    const amount = order.total || 0;
    const itemCount = (order.items || []).length;
    const date = formatDate(order.createdAt);
    
    const statusBadge = payment.status === 'paid'
      ? `<span class="status-paid">PAID</span>`
      : `<span class="status-pending">PENDING</span>`;

    const methodText = (payment.method || 'cod').toUpperCase();

    return `
      <tr>
        <td><strong>${order.id}</strong></td>
        <td>
          <div>${customerName}</div>
          <div class="order-details">${address.phone || 'N/A'}</div>
        </td>
        <td>${itemCount} item${itemCount !== 1 ? 's' : ''}</td>
        <td><strong>${formatCurrency(amount)}</strong></td>
        <td>${methodText}</td>
        <td>${statusBadge}</td>
        <td>${date}</td>
      </tr>
    `;
  }).join('');
}

// ===== Confirm Order =====
async function confirmOrder(orderId) {
  if (!confirm('Confirm payment for this order?')) return;

  const btn = event.target;
  btn.disabled = true;
  btn.innerHTML = '<span class="spinner"></span>Confirming...';

  try {
    const response = await fetch(`/api/admin/orders/${orderId}/confirm`, {
      method: 'PATCH',
      headers: {
        'x-admin-password': adminPassword,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ notes: 'Verified by admin' })
    });

    if (response.status === 401) {
      showMessage('❌ Admin password expired. Please login again.', 'error');
      logout();
      return;
    }

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || 'Failed to confirm order');
    }

    showMessage(`✅ Order ${orderId} confirmed! Payment marked as paid.`, 'success');
    await loadOrders(); // Reload to update the UI
  } catch (err) {
    showMessage(`❌ Error: ${err.message}`, 'error');
    btn.disabled = false;
    btn.innerHTML = '✓ Confirm';
  }
}

// ===== Initialize =====
window.addEventListener('DOMContentLoaded', () => {
  // Check if already logged in
  const savedPassword = sessionStorage.getItem('adminPassword');
  if (savedPassword) {
    adminPassword = savedPassword;
    document.getElementById('loginContainer').classList.remove('active');
    document.getElementById('adminContainer').classList.add('active');
    loadOrders();
  }
});

// Reload orders every 30 seconds for live updates
setInterval(() => {
  if (adminPassword) {
    loadOrders();
  }
}, 30000);
