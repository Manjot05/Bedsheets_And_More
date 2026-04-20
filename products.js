let cart = JSON.parse(localStorage.getItem('bam_cart') || '[]');
let popupTimeout;
 
const PRODUCT_FALLBACK_IMAGE = 'https://images.unsplash.com/photo-1555041469-a586c61ea9bc?w=500&q=80&fit=crop';
const PRODUCT_IMAGE_FALLBACKS = {
  'Royal Floral King Bedsheet': 'https://images.unsplash.com/photo-1616627561950-9f746e330187?w=500&q=80&fit=crop',
  'Solid King Bedsheet': 'https://images.unsplash.com/photo-1540518614846-7eded433c457?w=500&q=80&fit=crop',
  'Elegant Stripe King Bedsheet': 'https://images.unsplash.com/photo-1616594039964-ae9021a400a0?w=500&q=80&fit=crop',
  'Abstract King Bedsheet': 'https://images.unsplash.com/photo-1631049307264-da0ec9d70304?w=500&q=80&fit=crop',
  'Floral Queen Bedsheet': 'https://images.unsplash.com/photo-1588046542815-ffa9e7e0d7f5?w=500&q=80&fit=crop',
  'Solid Queen Bedsheet': 'https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?w=500&q=80&fit=crop',
  'Printed Queen Bedsheet': 'https://images.unsplash.com/photo-1540518614846-7eded433c457?w=500&q=80&fit=crop',
  'Minimal Queen Bedsheet': 'https://images.unsplash.com/photo-1616594039964-ae9021a400a0?w=500&q=80&fit=crop',
  'Blue Fitted Bedsheet': 'img/Blue(F).jpeg',
  'Grey Fitted Bedsheet': 'https://images.unsplash.com/photo-1586023492125-27b2c045efd7?w=500&q=80&fit=crop',
  'Floral Fitted Bedsheet': 'https://images.unsplash.com/photo-1560185007-cde436f6a4d0?w=500&q=80&fit=crop',
  'Minimal Fitted Bedsheet': 'https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?w=500&q=80&fit=crop',
  'Soft Microfibre Pillow (Pack of 2)': 'img/Microfiber(P).jpg',
  'Memory Foam Pillow': 'img/Memory(P).jpg',
  'Blue Floral Double Dohar': 'img/Blue.jpeg',
  'Green Floral Double Dohar': 'img/BrownD.jpeg',
  'Pink Floral Double Dohar': 'img/PinkD.jpeg',
  'Geometric Print Dohar': 'img/StripedD.jpeg',
  'Grey Double Dohar': 'img/GreyD.jpeg'
};
 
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
    document.getElementById('main-nav')?.classList.toggle('open');
  });
}
 
// Scroll reveal
const observer = new IntersectionObserver((entries) => {
  entries.forEach(e => { if (e.isIntersecting) e.target.classList.add('revealed'); });
}, { threshold: 0.1 });
document.querySelectorAll('.scroll-reveal').forEach(el => observer.observe(el));
 
// Cart
function saveCart() { localStorage.setItem('bam_cart', JSON.stringify(cart)); }
 
function updateCartCount() {
  const total = cart.reduce((s, i) => s + i.qty, 0);
  document.querySelectorAll('#cartCount').forEach(el => el.textContent = total);
}
 
function addToCart(name, price, el) {
  const item = cart.find(i => i.name === name);
  if (item) { item.qty++; }
  else { cart.push({ name, price, qty: 1 }); }
  saveCart();
  updateCartCount();
  renderCart();
  showAddedPopup(name, price);
  animateBtn(el);
}
 
function animateBtn(el) {
  if (!el) return;
  const btn = el.tagName === 'BUTTON' ? el : null;
  if (!btn) return;
  const orig = btn.textContent;
  btn.style.background = '#2E7D52';
  btn.textContent = '✓ Added!';
  setTimeout(() => {
    btn.style.background = '';
    btn.textContent = 'Add to Cart';
  }, 1800);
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
  document.getElementById('cartSidebar')?.classList.toggle('open');
  document.getElementById('cartOverlay')?.classList.toggle('open');
}
 
function checkout() {
  if (cart.length === 0) { showToast('Your cart is empty!'); return; }
  saveCart();
  window.location.href = 'payment.html';
}
 
// Popup
function showAddedPopup(name, price) {
  const popup = document.getElementById('cartPopup');
  const overlay = document.getElementById('popupOverlay');
  if (!popup) return;
  document.getElementById('popupName').textContent = name;
  document.getElementById('popupPrice').textContent = '₹' + price.toLocaleString('en-IN');
  overlay.classList.add('open');
  popup.classList.add('active');
  clearTimeout(popupTimeout);
  popupTimeout = setTimeout(() => closePopup(), 4500);
}
 
function closePopup() {
  document.getElementById('cartPopup')?.classList.remove('active');
  document.getElementById('popupOverlay')?.classList.remove('open');
}
 
function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}
 
function getProductImage(product) {
  // FIX (ISSUE 2): Local image filenames (e.g. "img/Blue Floral(K).jpeg") must be
  // served via the /images/ route configured in server.js.
  // Full URLs (http/https) are used as-is.
  const raw = product.image || PRODUCT_IMAGE_FALLBACKS[product.name] || PRODUCT_FALLBACK_IMAGE;
  if (raw && !raw.startsWith('http')) {
    return '/images/' + raw;
  }
  return raw;
}
 
function renderMongoCategory(containerId, products, emptyMessage, defaultSubtitle) {
  const container = document.getElementById(containerId);
  if (!container) return;
 
  if (!Array.isArray(products) || products.length === 0) {
    container.innerHTML = `<p style="padding:1rem 0;color:#7A5C4A;font-size:0.9rem;">${emptyMessage}</p>`;
    return;
  }
 
  container.innerHTML = products.map((product) => {
    const oldPrice = Number(product.oldPrice);
    const hasOldPrice = Number.isFinite(oldPrice) && oldPrice > Number(product.price);
    const discount = hasOldPrice
      ? Math.round((1 - Number(product.price) / oldPrice) * 100)
      : null;
 
    const productName = JSON.stringify(String(product.name || ''));
    const productPrice = Number(product.price) || 0;
 
    return `
      <div class="product scroll-reveal" data-name="${escapeHtml(product.name)}" data-price="${productPrice}" data-category="${escapeHtml(product.category)}">
        <div class="product-img-wrap">
          <img src="${escapeHtml(getProductImage(product))}" onerror="this.onerror=null;this.src='${PRODUCT_FALLBACK_IMAGE}';" alt="${escapeHtml(product.name)}">
          <div class="quick-add" onclick='addToCart(${productName}, ${productPrice}, this)'><i class="fa fa-plus"></i> Quick Add</div>
        </div>
        <div class="product-card-body">
          <h3>${escapeHtml(product.name)}</h3>
          <p class="product-sub">${escapeHtml(product.subtitle || defaultSubtitle)}</p>
          <p class="price">₹${productPrice.toLocaleString('en-IN')}${hasOldPrice ? ` <span class="old-price">₹${oldPrice.toLocaleString('en-IN')}</span> <span class="discount">${discount}% Off</span>` : ''}</p>
          <button onclick='addToCart(${productName}, ${productPrice}, this)'>Add to Cart</button>
        </div>
      </div>
    `;
  }).join('');
 
  container.querySelectorAll('.scroll-reveal').forEach(el => observer.observe(el));
}
 
async function loadMongoProducts() {
  const containers = ['kingProducts', 'queenProducts', 'fittedProducts', 'pillowProducts', 'doharProducts', 'towelProducts', 'tablematProducts'];
  if (!containers.some((id) => document.getElementById(id))) {
    return;
  }
 
  try {
    const response = await fetch('/api/products');
    if (!response.ok) throw new Error('Failed to load products');
 
    const data = await response.json();
    const allProducts = data.products || [];
 
    renderMongoCategory('kingProducts',     allProducts.filter((p) => p.category === 'king'),       'No king bedsheets found.',     '100% Cotton · 200 TC');
    renderMongoCategory('queenProducts',    allProducts.filter((p) => p.category === 'queen'),      'No queen bedsheets found.',    '100% Cotton · 180 TC');
    renderMongoCategory('fittedProducts',   allProducts.filter((p) => p.category === 'fitted'),     'No fitted bedsheets found.',   '100% Cotton · Elastic Fit');
    renderMongoCategory('pillowProducts',   allProducts.filter((p) => p.category === 'pillows'),    'No pillows found.',            'Microfibre / Memory Foam');
    renderMongoCategory('doharProducts',    allProducts.filter((p) => p.category === 'dohars'),     'No dohars found.',             'MUL Cotton · Double');
    renderMongoCategory('towelProducts',    allProducts.filter((p) => p.category === 'towels'),     'No towels found.',             '100% Cotton · Bath');
    renderMongoCategory('tablematProducts', allProducts.filter((p) => p.category === 'tablemats'),  'No table mats found.',         '100% Cotton · Home');
  } catch (err) {
    ['kingProducts', 'queenProducts', 'fittedProducts', 'pillowProducts', 'doharProducts', 'towelProducts', 'tablematProducts'].forEach((id) => {
      const container = document.getElementById(id);
      if (container) {
        container.innerHTML = '<p style="padding:1rem 0;color:#7A5C4A;font-size:0.9rem;">Unable to load products. Please refresh the page.</p>';
      }
    });
  }
}
 
// Filter
function filterProducts() {
  const q = document.getElementById('searchInput')?.value.toLowerCase() || '';
  const cat = document.getElementById('categorySelect')?.value || 'all';
  const sort = document.getElementById('sortSelect')?.value || 'default';
 
  const products = Array.from(document.querySelectorAll('.product[data-name]'));
 
  products.forEach(p => {
    const name = p.dataset.name.toLowerCase();
    const pCat = p.dataset.category;
    const matchQ = name.includes(q);
    const matchCat = cat === 'all' || pCat === cat;
    p.style.display = matchQ && matchCat ? '' : 'none';
  });
 
  // Show only the selected category section (or all sections for "all").
  const sections = Array.from(document.querySelectorAll('.category-section'));
  sections.forEach(section => {
    const sectionProducts = Array.from(section.querySelectorAll('.product[data-name]'));
    const hasVisibleProducts = sectionProducts.some(card => card.style.display !== 'none');
    const isSelectedCategory = cat === 'all' || section.id === cat;
    section.style.display = isSelectedCategory && hasVisibleProducts ? '' : 'none';
  });
 
  // Hide top-level groups when none of their sections are visible.
  const groups = Array.from(document.querySelectorAll('.main-cat-group'));
  groups.forEach(group => {
    const hasVisibleSection = Array.from(group.querySelectorAll('.category-section'))
      .some(section => section.style.display !== 'none');
    group.style.display = hasVisibleSection ? '' : 'none';
  });
 
  // Sort
  if (sort !== 'default') {
    const grids = document.querySelectorAll('.products');
    grids.forEach(grid => {
      const items = Array.from(grid.children).filter(c => c.dataset.price);
      items.sort((a, b) => {
        const pa = parseInt(a.dataset.price), pb = parseInt(b.dataset.price);
        return sort === 'low' ? pa - pb : pb - pa;
      });
      items.forEach(item => grid.appendChild(item));
    });
  }
 
  // Scroll to category
  if (cat !== 'all') {
    const sec = document.getElementById(cat);
    if (sec) sec.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
}
 
// Hash navigation
if (window.location.hash) {
  setTimeout(() => {
    const target = document.querySelector(window.location.hash);
    if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, 200);
}
 
// Toast
function showToast(msg) {
  const toast = document.getElementById('toast');
  if (!toast) return;
  toast.textContent = msg;
  toast.classList.add('show');
  setTimeout(() => toast.classList.remove('show'), 2800);
}
 
// Init
document.addEventListener('DOMContentLoaded', async () => {
  await loadMongoProducts();
  updateCartCount();
  renderCart();
});
 