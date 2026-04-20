/**
 * payment.js — Checkout page logic
 * Supports: Razorpay online payment + COD
 * Tasks 4 & 5: Razorpay integration, signature verify, MongoDB save
 */

// ── Helpers ──────────────────────────────────────────────────
function getCart() {
  try { return JSON.parse(localStorage.getItem('bam_cart') || '[]'); } catch { return []; }
}

function getCartTotal(items) {
  return items.reduce((s, i) => s + (Number(i.price) || 0) * (Number(i.qty) || 0), 0);
}

function fmt(amount) {
  return '₹' + Number(amount).toLocaleString('en-IN');
}

function setStatus(msg, type = 'info') {
  const el = document.getElementById('payStatus');
  if (!el) return;
  el.className = type; // 'error' | 'success' | 'info'
  el.textContent = msg;
}

function clearStatus() {
  const el = document.getElementById('payStatus');
  if (el) { el.className = ''; el.textContent = ''; }
}

function getShipping() {
  const fullName    = document.getElementById('fullName')?.value.trim();
  const phone       = document.getElementById('phone')?.value.trim();
  const addressLine1 = document.getElementById('addressLine1')?.value.trim();
  const addressLine2 = document.getElementById('addressLine2')?.value.trim();
  const city        = document.getElementById('city')?.value.trim();
  const state       = document.getElementById('state')?.value.trim();
  const pincode     = document.getElementById('pincode')?.value.trim();

  if (!fullName)     { throw new Error('Please enter your full name.'); }
  if (!/^\d{10}$/.test(phone)) { throw new Error('Phone number must be 10 digits.'); }
  if (!addressLine1) { throw new Error('Please enter your address.'); }
  if (!city)         { throw new Error('Please enter your city.'); }
  if (!state)        { throw new Error('Please enter your state.'); }
  if (!/^\d{6}$/.test(pincode)) { throw new Error('Pincode must be 6 digits.'); }

  return { fullName, phone, addressLine1, addressLine2, city, state, pincode };
}

// ── Render order summary ──────────────────────────────────────
function renderSummary(items) {
  const list    = document.getElementById('summaryList');
  const totalEl = document.getElementById('summaryTotal');
  if (!items.length) {
    if (list)    list.innerHTML = '<li><span>Your cart is empty.</span></li>';
    if (totalEl) totalEl.textContent = fmt(0);
    return;
  }
  if (list) {
    list.innerHTML = items.map(i => `
      <li>
        <span>${i.name} &times; ${i.qty}</span>
        <strong>${fmt((i.price || 0) * (i.qty || 0))}</strong>
      </li>
    `).join('');
  }
  if (totalEl) totalEl.textContent = fmt(getCartTotal(items));
}

// ── Method tab switch ─────────────────────────────────────────
window.switchMethod = function(method) {
  document.querySelectorAll('.method-tab').forEach(t => {
    t.classList.toggle('active', t.dataset.method === method);
  });
  document.querySelectorAll('.method-panel').forEach(p => {
    p.classList.toggle('active', p.id === `panel-${method}`);
  });
  clearStatus();
};

// ── Razorpay Payment (Task 4) ─────────────────────────────────
window.handleRazorpayPayment = async function() {
  const items = getCart();
  if (!items.length) { setStatus('Your cart is empty!', 'error'); return; }

  let shippingAddress;
  try { shippingAddress = getShipping(); }
  catch (err) { setStatus(err.message, 'error'); return; }

  const btn = document.getElementById('razorpayBtn');
  btn.disabled = true;
  btn.innerHTML = '<i class="fa fa-spinner fa-spin"></i> Opening Payment...';
  clearStatus();

  try {
    // 1. Fetch Razorpay key from backend
    const keyRes  = await fetch('/api/razorpay/key');
    const keyData = await keyRes.json();
    if (!keyRes.ok) throw new Error(keyData.message || 'Failed to fetch Razorpay key');

    const totalAmount = getCartTotal(items);

    // 2. Create Razorpay order
    const orderRes  = await fetch('/api/razorpay/create-order', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ amount: totalAmount })
    });
    const orderData = await orderRes.json();
    if (!orderRes.ok) throw new Error(orderData.message || 'Failed to create order');

    // 3. Open Razorpay checkout popup
    const options = {
      key: keyData.key,
      amount: orderData.amount,
      currency: orderData.currency,
      name: 'Bedsheets & More',
      description: `Order of ${items.length} item(s)`,
      order_id: orderData.orderId,
      theme: { color: '#C2714F' },
      // ── FIX 1: method must come BEFORE config so UPI is enabled when display is parsed ──
      method: {
        upi:        true,
        card:       true,
        netbanking: true,
        wallet:     true,
        emi:        false
      },
      // ── FIX 2: block key must be 'upi' not 'banks'; sequence must be 'block.upi' ──
      config: {
        display: {
          blocks: {
            upi: { name: 'Pay via UPI', instruments: [{ method: 'upi' }] }
          },
          sequence: ['block.upi'],
          preferences: { show_default_blocks: true }
        }
      },
      // ── FIX 3: contact needs +91 prefix so Razorpay can surface UPI apps ──
      prefill: {
        name:    shippingAddress.fullName,
        contact: '+91' + shippingAddress.phone
      },
      readonly: { contact: true },
      handler: async function(response) {
        // 4. Payment successful — verify & save to MongoDB (Task 5)
        setStatus('Verifying payment...', 'info');
        try {
          // ── FIX: send auth token so server saves order under the real userId ──
          const token = localStorage.getItem('bam_auth_token') || '';
          const saveRes = await fetch('/api/razorpay/save-order', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              ...(token ? { 'Authorization': `Bearer ${token}` } : {})
            },
            body: JSON.stringify({
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_order_id:   response.razorpay_order_id,
              razorpay_signature:  response.razorpay_signature,
              items,
              totalAmount,
              shippingAddress
            })
          });
          const saveData = await saveRes.json();
          if (!saveRes.ok) throw new Error(saveData.message || 'Failed to save order');

          // Clear cart
          localStorage.removeItem('bam_cart');

          // Redirect to success page with payment details
          const params = new URLSearchParams({
            paymentId: response.razorpay_payment_id,
            orderId:   saveData.orderId,
            amount:    totalAmount
          });
          window.location.href = 'success.html?' + params.toString();

        } catch (err) {
          setStatus('Payment was received but order save failed: ' + err.message, 'error');
          btn.disabled = false;
          btn.innerHTML = '<i class="fa fa-lock"></i> Pay Now with Razorpay';
        }
      },
      modal: {
        ondismiss: function() {
          setStatus('Payment cancelled. You can try again.', 'info');
          btn.disabled = false;
          btn.innerHTML = '<i class="fa fa-lock"></i> Pay Now with Razorpay';
        }
      }
    };

    const rzp = new Razorpay(options);
    rzp.on('payment.failed', function(resp) {
      setStatus('Payment failed: ' + (resp.error?.description || 'Unknown error'), 'error');
      btn.disabled = false;
      btn.innerHTML = '<i class="fa fa-lock"></i> Pay Now with Razorpay';
    });
    rzp.open();

  } catch (err) {
    setStatus(err.message, 'error');
    btn.disabled = false;
    btn.innerHTML = '<i class="fa fa-lock"></i> Pay Now with Razorpay';
  }
};

// ── Auth status helper ────────────────────────────────────────
function getAuthToken() {
  return localStorage.getItem('bam_auth_token') || null;
}

function isLoggedIn() {
  return !!getAuthToken();
}

function showAuthBanner() {
  const existingBanner = document.getElementById('codAuthBanner');
  if (existingBanner) return;

  const panel = document.getElementById('panel-cod');
  if (!panel) return;

  const banner = document.createElement('div');
  banner.id = 'codAuthBanner';
  banner.style.cssText = `
    background: #FFF3CD;
    border: 1px solid #FFC107;
    border-radius: 8px;
    padding: 12px 16px;
    margin-bottom: 12px;
    font-size: .85rem;
    color: #856404;
    display: flex;
    align-items: center;
    gap: 10px;
    flex-wrap: wrap;
  `;
  banner.innerHTML = `
    <i class="fa fa-exclamation-triangle" style="color:#FFC107;font-size:1rem;"></i>
    <span>You must be logged in to place a Cash on Delivery order.</span>
    <a href="login.html" style="
      background:#C2714F;color:#fff;padding:5px 14px;border-radius:20px;
      text-decoration:none;font-size:.8rem;font-weight:600;white-space:nowrap;
    "><i class="fa fa-sign-in-alt"></i> Login / Sign Up</a>
  `;
  panel.insertBefore(banner, panel.firstChild);

  const codBtn = document.getElementById('codBtn');
  if (codBtn) codBtn.disabled = true;
}

// ── COD Order ─────────────────────────────────────────────────
window.handleCodOrder = async function() {
  const items = getCart();
  if (!items.length) { setStatus('Your cart is empty!', 'error'); return; }

  // Auth check FIRST — before validating form
  const token = getAuthToken();
  if (!token) {
    setStatus('⚠️ Please log in first to place a COD order. Redirecting...', 'error');
    setTimeout(() => { window.location.href = 'login.html'; }, 1500);
    return;
  }

  let shippingAddress;
  try { shippingAddress = getShipping(); }
  catch (err) { setStatus(err.message, 'error'); return; }

  const btn = document.getElementById('codBtn');
  btn.disabled = true;
  btn.innerHTML = '<i class="fa fa-spinner fa-spin"></i> Placing Order...';
  clearStatus();

  try {
    console.log('[COD] Sending order with token:', token ? token.slice(0, 20) + '...' : 'MISSING');

    const res = await fetch('/api/orders', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify({
        items,
        shippingAddress,
        payment: { method: 'cod' }
      })
    });

    console.log('[COD] Response status:', res.status);
    const data = await res.json();
    console.log('[COD] Response data:', data);

    if (res.status === 401) {
      // Token expired — clear and redirect to login
      localStorage.removeItem('bam_auth_token');
      localStorage.removeItem('bam_current_user');
      throw new Error('Session expired. Please log in again.');
    }

    if (!res.ok) throw new Error(data.message || 'Failed to place order');

    localStorage.removeItem('bam_cart');

    const params = new URLSearchParams({
      paymentId: 'COD',
      orderId:   data.orderId,
      amount:    getCartTotal(items),
      method:    'cod'
    });
    window.location.href = 'success.html?' + params.toString();

  } catch (err) {
    console.error('[COD] Error:', err.message);
    if (err.message.includes('log in') || err.message.includes('Session expired')) {
      setStatus('⚠️ ' + err.message + ' Redirecting to login...', 'error');
      setTimeout(() => { window.location.href = 'login.html'; }, 2000);
    } else {
      setStatus('❌ ' + err.message, 'error');
    }
    btn.disabled = false;
    btn.innerHTML = '<i class="fa fa-box"></i> Place COD Order';
  }
};

// ── Init ──────────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  const items = getCart();
  renderSummary(items);

  if (!items.length) {
    setStatus('Your cart is empty. Please add products first.', 'error');
    const rzpBtn = document.getElementById('razorpayBtn');
    const codBtn = document.getElementById('codBtn');
    if (rzpBtn) rzpBtn.disabled = true;
    if (codBtn) codBtn.disabled = true;
  }

  // Show auth status in COD panel
  const authStatusEl = document.getElementById('codAuthStatus');
  if (authStatusEl) {
    const token = getAuthToken();
    const user = (() => { try { return JSON.parse(localStorage.getItem('bam_current_user') || 'null'); } catch { return null; } })();

    if (token && user) {
      authStatusEl.innerHTML = `
        <div style="background:#E8F5E9;border:1px solid #4CAF50;border-radius:8px;padding:10px 14px;
          margin-bottom:12px;font-size:.82rem;color:#2E7D32;display:flex;align-items:center;gap:8px;">
          <i class="fa fa-check-circle" style="color:#4CAF50"></i>
          Logged in as <strong>${user.firstName} ${user.lastName}</strong> — COD is available.
        </div>`;
    } else {
      authStatusEl.innerHTML = `
        <div style="background:#FFF3CD;border:1px solid #FFC107;border-radius:8px;padding:10px 14px;
          margin-bottom:12px;font-size:.82rem;color:#856404;display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
          <i class="fa fa-exclamation-triangle" style="color:#FFC107"></i>
          <span>You must be logged in to place a COD order.</span>
          <a href="login.html" style="background:#C2714F;color:#fff;padding:4px 12px;border-radius:20px;
            text-decoration:none;font-size:.78rem;font-weight:600;white-space:nowrap;">
            <i class="fa fa-sign-in-alt"></i> Login / Sign Up
          </a>
        </div>`;
      const codBtn = document.getElementById('codBtn');
      if (codBtn) codBtn.disabled = true;
    }
  }
});
