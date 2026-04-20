// ===== Bedsheets & More — Enhanced Main JS =====

let cart = JSON.parse(localStorage.getItem('bam_cart') || '[]');
let slideIndex = 0;
let popupTimeout;
let hasAutoScrolledForSearch = false;

// Sticky header
const header = document.getElementById('main-header');
if (header) {
  window.addEventListener('scroll', () => {
    header.classList.toggle('scrolled', window.scrollY > 60);
    const btn = document.getElementById('backToTop');
    if (btn) btn.classList.toggle('visible', window.scrollY > 400);
  });
}

// Back to top
const backToTop = document.getElementById('backToTop');
if (backToTop) {
  backToTop.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));
}

// Hamburger
const hamburger = document.getElementById('hamburger');
if (hamburger) {
  hamburger.addEventListener('click', () => {
    document.getElementById('main-nav').classList.toggle('open');
  });
}

// Scroll reveal
const observer = new IntersectionObserver((entries) => {
  entries.forEach(e => { if (e.isIntersecting) e.target.classList.add('revealed'); });
}, { threshold: 0.1 });
document.querySelectorAll('.scroll-reveal').forEach(el => observer.observe(el));

// ==========================================
// HERO SLIDER
// ==========================================
const slides = [
  {
    tag: 'New Collection — Spring/Summer 2026',
    h1: 'Sleep in <em>Pure Luxury</em>',
    sub: 'Discover 100% cotton bedsheets crafted for comfort, elegance, and lasting softness.',
    bg: 'https://images.unsplash.com/photo-1631049307264-da0ec9d70304?w=1400&q=80&fit=crop'
  },
  {
    tag: 'Cozy Home Essentials',
    h1: 'Wrap Yourself in <em>Warmth</em>',
    sub: 'From premium dohars to all-season comforters — comfort for every temperature.',
    bg: 'https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?w=1400&q=80&fit=crop'
  },
  {
    tag: 'Exclusive Deals',
    h1: 'Up to <em>50% Off</em> Best Sellers',
    sub: 'Luxury-grade fabrics at everyday prices. Limited time offer.',
    bg: 'https://images.unsplash.com/photo-1540518614846-7eded433c457?w=1400&q=80&fit=crop'
  }
];

function goSlide(i) {
  if (typeof i === 'undefined') i = (slideIndex + 1) % slides.length;
  slideIndex = ((i % slides.length) + slides.length) % slides.length;
  const data = slides[slideIndex];
  const bg = document.getElementById('heroBg');
  const dots = document.querySelectorAll('.dot');
  if (!bg) return;
  bg.style.backgroundImage = `url('${data.bg}')`;
  const h1 = document.getElementById('heroH1');
  const tag = document.getElementById('heroTag');
  const sub = document.getElementById('heroSub');
  if (h1) h1.innerHTML = data.h1;
  if (tag) tag.textContent = data.tag;
  if (sub) sub.textContent = data.sub;
  dots.forEach((d, idx) => d.classList.toggle('active', idx === slideIndex));
}

if (document.getElementById('heroBg')) {
  setInterval(() => goSlide(), 5000);
}

// ==========================================
// CART
// ==========================================
function saveCart() {
  localStorage.setItem('bam_cart', JSON.stringify(cart));
}

function addToCart(name, price, el) {
  const item = cart.find(i => i.name === name);
  if (item) { item.qty++; }
  else { cart.push({ name, price, qty: 1 }); }
  saveCart();
  updateCartCount();
  renderCart();
  showAddedPopup(name, price);
  animateAddBtn(el);
}

function animateAddBtn(el) {
  if (!el) return;
  const btn = el.tagName === 'BUTTON' ? el : el.closest('button');
  if (!btn) return;
  btn.style.background = '#2E7D52';
  btn.textContent = '✓ Added';
  setTimeout(() => {
    btn.style.background = '';
    btn.innerHTML = btn.classList.contains('add-btn') ? '<i class="fa fa-plus"></i> Add' : 'Add to Cart';
  }, 1800);
}

function updateCartCount() {
  const total = cart.reduce((s, i) => s + i.qty, 0);
  document.querySelectorAll('#cartCount').forEach(el => el.textContent = total);
}

function renderCart() {
  const list = document.getElementById('cartItems');
  const totalEl = document.getElementById('cartTotal');
  if (!list) return;
  if (cart.length === 0) {
    list.innerHTML = '<li style="text-align:center;padding:40px 0;color:#999;font-size:0.9rem;">Your cart is empty</li>';
    if (totalEl) totalEl.innerHTML = '';
    return;
  }
  list.innerHTML = cart.map((item, i) => `
    <li>
      <span class="item-name">${item.name}</span>
      <span class="item-qty">×${item.qty}</span>
      <span class="item-price">₹${(item.price * item.qty).toLocaleString('en-IN')}</span>
      <button class="remove-btn" onclick="removeFromCart(${i})" title="Remove">✕</button>
    </li>
  `).join('');
  const total = cart.reduce((s, i) => s + i.price * i.qty, 0);
  if (totalEl) totalEl.innerHTML = `<span>Total</span><span>₹${total.toLocaleString('en-IN')}</span>`;
}

function removeFromCart(index) {
  cart.splice(index, 1);
  saveCart();
  updateCartCount();
  renderCart();
}

function toggleCart() {
  const sidebar = document.getElementById('cartSidebar');
  const overlay = document.getElementById('cartOverlay');
  if (!sidebar) return;
  sidebar.classList.toggle('open');
  overlay.classList.toggle('open');
}

function checkout() {
  if (cart.length === 0) { showToast('Your cart is empty!'); return; }
  localStorage.setItem('bam_cart', JSON.stringify(cart));
  window.location.href = 'payment.html';
}

// ==========================================
// POPUP MODAL
// ==========================================
function showAddedPopup(name, price) {
  const popup = document.getElementById('cartPopup');
  const overlay = document.getElementById('popupOverlay');
  const nameEl = document.getElementById('popupName');
  const priceEl = document.getElementById('popupPrice');
  if (!popup) return;

  if (nameEl) nameEl.textContent = name;
  if (priceEl) priceEl.textContent = '₹' + price.toLocaleString('en-IN');

  overlay.classList.add('open');
  popup.classList.add('active');

  clearTimeout(popupTimeout);
  popupTimeout = setTimeout(() => closePopup(), 4500);
}

function closePopup() {
  const popup = document.getElementById('cartPopup');
  const overlay = document.getElementById('popupOverlay');
  if (popup) popup.classList.remove('active');
  if (overlay) overlay.classList.remove('open');
}

// ==========================================
// CATEGORIES SIDEBAR
// ==========================================
function toggleCategories() {
  document.getElementById('catSidebar').classList.toggle('open');
  document.getElementById('catOverlay').classList.toggle('open');
}

// ==========================================
// SEARCH
// ==========================================
function toggleSearch() {
  const wrap = document.getElementById('searchBarWrap');
  if (!wrap) return;
  wrap.classList.toggle('open');
  if (wrap.classList.contains('open')) document.getElementById('globalSearch')?.focus();
}

function liveSearch(val) {
  const q = String(val || '').trim().toLowerCase();
  const rows = Array.from(document.querySelectorAll('.product-row'));
  if (rows.length === 0) return;

  let visibleCount = 0;
  rows.forEach((row) => {
    const haystack = `${row.dataset.name || ''} ${row.textContent || ''}`.toLowerCase();
    const match = q === '' || haystack.includes(q);
    row.style.display = match ? '' : 'none';
    if (match) visibleCount++;
  });
  if (q && !hasAutoScrolledForSearch) {
    const bestSellers = document.getElementById('bestsellers');
    if (bestSellers) bestSellers.scrollIntoView({ behavior: 'smooth', block: 'start' });
    hasAutoScrolledForSearch = true;
  }
  if (!q) {
    hasAutoScrolledForSearch = false;
  }

  let noResultEl = document.getElementById('searchNoResults');
  if (!noResultEl) {
    noResultEl = document.createElement('p');
    noResultEl.id = 'searchNoResults';
    noResultEl.style.cssText = 'text-align:center;padding:16px 0;color:#7A5C4A;font-size:0.9rem;display:none;';
    const list = document.querySelector('.bestsellers .product-list');
    if (list) list.appendChild(noResultEl);
  }

  if (noResultEl) {
    noResultEl.textContent = 'No matching products found.';
    noResultEl.style.display = visibleCount === 0 ? 'block' : 'none';
  }

  let statusEl = document.getElementById('searchStatus');
  if (!statusEl) {
    statusEl = document.createElement('p');
    statusEl.id = 'searchStatus';
    statusEl.style.cssText = 'margin:8px 2px 0;font-size:0.8rem;color:#7A5C4A;display:none;';
    const wrap = document.getElementById('searchBarWrap');
    if (wrap) wrap.appendChild(statusEl);
  }
  if (statusEl) {
    if (!q) {
      statusEl.style.display = 'none';
      statusEl.textContent = '';
    } else {
      statusEl.style.display = 'block';
      statusEl.textContent = `${visibleCount} result${visibleCount === 1 ? '' : 's'} found in Best Sellers`;
    }
  }
}

// ==========================================
// NEWSLETTER & CONTACT
// ==========================================
function handleSubscribe(e) {
  e.preventDefault();
  const msg = document.getElementById('subscribe-msg');
  if (msg) {
    msg.textContent = '✓ Thank you for subscribing! Exclusive deals coming your way.';
    msg.style.color = '#A8DADC';
  }
  e.target.reset();
}

async function handleContact(e) {
  e.preventDefault();
  const msg  = document.getElementById('contact-msg');
  const name    = document.getElementById('cf-name')?.value.trim();
  const email   = document.getElementById('cf-email')?.value.trim();
  const message = document.getElementById('cf-message')?.value.trim();

  if (!name || !email || !message) {
    if (msg) { msg.style.color = '#c0392b'; msg.textContent = 'Please fill in all fields.'; }
    return;
  }

  const btn = e.target.querySelector('button[type="submit"]');
  if (btn) { btn.disabled = true; btn.querySelector('span').textContent = 'Sending...'; }

  try {
    const res  = await fetch('/api/contact', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, email, message })
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.message || 'Failed to send message');

    if (msg) { msg.style.color = '#2d7d46'; msg.textContent = '✓ Message sent! We\'ll get back to you soon.'; }
    e.target.reset();
  } catch (err) {
    if (msg) { msg.style.color = '#c0392b'; msg.textContent = '✗ Could not send message. Please try again.'; }
  } finally {
    if (btn) { btn.disabled = false; btn.querySelector('span').textContent = 'Send Message'; }
  }
}

// ==========================================
// TOAST
// ==========================================
function showToast(msg) {
  const toast = document.getElementById('toast');
  if (!toast) return;
  toast.textContent = msg;
  toast.classList.add('show');
  setTimeout(() => toast.classList.remove('show'), 2800);
}

// ==========================================
// INIT
// ==========================================
document.addEventListener('DOMContentLoaded', () => {
  updateCartCount();
  renderCart();
});
