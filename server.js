const express = require('express');
const path = require('path');
const mongoose = require('mongoose');
const QRCode = require('qrcode');
require('dotenv').config();
console.log('[DEBUG] MONGODB_URI:', process.env.MONGODB_URI); 
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
 
const app = express();
const PORT = process.env.PORT || 3000;
const JWT_SECRET = process.env.JWT_SECRET || 'dev-secret-change-this';
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb+srv://kunwardeepsingh797_db_user:FICLK0KJtwoi7qAc@cluster0.670lg1y.mongodb.net/bedsheets_and_more?retryWrites=true&w=majority&appName=Cluster0';
const STATIC_UPI_ID = (process.env.STATIC_UPI_ID || '').trim();
const STATIC_UPI_PAYEE_NAME = (process.env.STATIC_UPI_PAYEE_NAME || 'Bedsheets and More').trim();
const STATIC_UPI_NOTE_PREFIX = (process.env.STATIC_UPI_NOTE_PREFIX || 'Bedsheets and More order').trim();
const ADMIN_PASSWORD = (process.env.ADMIN_PASSWORD || '').trim();
 
console.log('[DEBUG] STATIC_UPI_ID:', STATIC_UPI_ID);
console.log('[DEBUG] STATIC_UPI_PAYEE_NAME:', STATIC_UPI_PAYEE_NAME);
 
// =====================================================================
// MIDDLEWARE
// =====================================================================
app.use(express.json());
 
// FIX (ISSUE 2): Serve images from the project root directory.
// Images like "img/Blue Floral(K).jpeg" sit in the same folder as server.js.
// This maps GET /images/<filename> → __dirname/<filename>
// The frontend must use: <img src="/images/img/Blue Floral(K).jpeg">
app.use('/images', express.static(path.join(__dirname)));
 
// Serve all other static files (HTML, CSS, JS) from the project root
app.use(express.static(__dirname));
 
// =====================================================================
// MONGOOSE SCHEMAS
// =====================================================================
const userSchema = new mongoose.Schema(
  {
    firstName:    { type: String, required: true, trim: true },
    lastName:     { type: String, required: true, trim: true },
    email:        { type: String, required: true, unique: true, lowercase: true, trim: true },
    phone:        { type: String, default: '' },
    city:         { type: String, default: '' },
    passwordHash: { type: String, required: true },
    newsletter:   { type: Boolean, default: false },
    joinedDate:   { type: String, required: true }
  },
  { versionKey: false }
);
 
const productSchema = new mongoose.Schema(
  {
    id:       { type: String, required: true, unique: true },
    name:     { type: String, required: true },
    price:    { type: Number, required: true },
    category: { type: String, required: true },
    image:    { type: String, default: '' },
    subtitle: { type: String, default: '' },
    oldPrice: { type: Number, default: null }
  },
  { versionKey: false }
);
 
const orderItemSchema = new mongoose.Schema(
  { id: { type: String }, name: { type: String }, price: { type: Number }, qty: { type: Number } },
  { _id: false }
);
 
const shippingAddressSchema = new mongoose.Schema(
  {
    fullName:     { type: String, required: true },
    phone:        { type: String, required: true },
    addressLine1: { type: String, required: true },
    addressLine2: { type: String, default: '' },
    city:         { type: String, required: true },
    state:        { type: String, required: true },
    pincode:      { type: String, required: true }
  },
  { _id: false }
);
 
const paymentSchema = new mongoose.Schema(
  {
    method:     { type: String, enum: ['cod', 'upi'], required: true },
    status:     { type: String, enum: ['pending', 'pending_verification', 'paid'], required: true },
    utr:        { type: String, default: '' },
    upiId:      { type: String, default: '' },
    amount:     { type: Number, required: true },
    verifiedAt: { type: Date, default: null }
  },
  { _id: false }
);
 
const orderSchema = new mongoose.Schema(
  {
    id:              { type: String, required: true, unique: true },
    userId:          { type: String, required: true, index: true },
    items:           { type: [orderItemSchema], default: [] },
    shippingAddress: { type: shippingAddressSchema, required: true },
    payment:         { type: paymentSchema, required: true },
    createdAt:       { type: Date, default: Date.now }
  },
  { versionKey: false }
);
 
const User    = mongoose.model('User', userSchema);
const Product = mongoose.model('Product', productSchema);
const Order   = mongoose.model('Order', orderSchema);

// ── Contact Message Schema ────────────────────────────────────
const contactMessageSchema = new mongoose.Schema(
  {
    name:      { type: String, required: true, trim: true },
    email:     { type: String, required: true, trim: true, lowercase: true },
    message:   { type: String, required: true, trim: true },
    createdAt: { type: Date, default: Date.now }
  },
  { versionKey: false }
);
const ContactMessage = mongoose.model('ContactMessage', contactMessageSchema);
 
// =====================================================================
// HELPERS
// =====================================================================
function sanitizeUser(user) {
  return {
    id: user._id?.toString() || user.id,
    firstName: user.firstName,
    lastName: user.lastName,
    email: user.email,
    phone: user.phone || '',
    city: user.city || '',
    newsletter: !!user.newsletter,
    joinedDate: user.joinedDate
  };
}
 
function authMiddleware(req, res, next) {
  const authHeader = req.headers.authorization || '';
  console.log('[AUTH] Authorization header:', authHeader ? authHeader.slice(0, 30) + '...' : 'MISSING');
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : null;
  if (!token) return res.status(401).json({ message: 'Missing token — please log in first' });
  try {
    const payload = jwt.verify(token, JWT_SECRET);
    req.userId = payload.userId;
    next();
  } catch (err) {
    console.log('[AUTH] Token verify failed:', err.message);
    return res.status(401).json({ message: 'Invalid or expired token — please log in again' });
  }
}
 
function adminMiddleware(req, res, next) {
  const adminPassword = req.headers['x-admin-password'] || '';
  if (!ADMIN_PASSWORD || adminPassword !== ADMIN_PASSWORD) {
    return res.status(401).json({ message: 'Unauthorized: Invalid admin password' });
  }
  next();
}
 
async function connectDatabase() {
 // In server.js, line 163:
await mongoose.connect(MONGODB_URI, {
  serverSelectionTimeoutMS: 15000,   // 10s instead of 5s
  family: 4,
  tls: true
});
}
 
function calculateOrderTotal(items) {
  return Array.isArray(items)
    ? items.reduce((sum, item) => sum + (Number(item.price) || 0) * (Number(item.qty) || 0), 0)
    : 0;
}
 
function buildStaticUpiUri(amount, orderRef) {
  const params = new URLSearchParams({
    pa: STATIC_UPI_ID,
    pn: STATIC_UPI_PAYEE_NAME,
    am: amount.toFixed(2),
    cu: 'INR',
    tn: `${STATIC_UPI_NOTE_PREFIX} ${orderRef}`
  });
  return `upi://pay?${params.toString()}`;
}
 
// =====================================================================
// SEED PRODUCTS
// =====================================================================
async function ensureSeedProducts() {
  const seedProducts = [
    // ── King Bedsheets ──────────────────────────────────────────────────────
    { id: 'k1', name: 'Blue Floral King Bedsheet',            price: 1499, category: 'king',        image: 'img/Blue Floral(K).jpeg',          subtitle: '100% Cotton · 200 TC · King',                 oldPrice: 2999 },
    { id: 'k2', name: 'Multi-Color King Bedsheet',            price: 1499, category: 'king',        image: 'img/Multicolor Floral(K).jpeg',    subtitle: '100% Cotton · 210 TC · King',                 oldPrice: 2999 },
    { id: 'k3', name: 'Pink Floral King Bedsheet',            price: 1499, category: 'king',        image: 'img/Pink Floral(K).jpeg',          subtitle: '100% Cotton · 180 TC · King',                 oldPrice: 2999 },
    { id: 'k4', name: 'White King Bedsheet',                  price: 1499, category: 'king',        image: 'img/White(K).jpeg',                subtitle: '100% Cotton · 300 TC · King',                 oldPrice: 2999 },
    // ── Queen Bedsheets ─────────────────────────────────────────────────────
    { id: 'q1', name: 'Classic Folk Print Queen Bedsheet',    price: 1299, category: 'queen',       image: 'img/Classic Folk Print(Q).jpeg',   subtitle: '100% Cotton · 180 TC · Queen',                oldPrice: 2799 },
    { id: 'q2', name: 'Mandala Print Queen Bedsheet',         price: 1299, category: 'queen',       image: 'img/Mandala Print(Q).jpeg',        subtitle: '100% Cotton · 210 TC · Queen',                oldPrice: 2799 },
    { id: 'q3', name: 'Maroon Print Queen Bedsheet',          price: 1299, category: 'queen',       image: 'img/Maroon Print(Q).jpeg',         subtitle: '100% Cotton · 180 TC · Queen',                oldPrice: 2799 },
    { id: 'q4', name: 'Olive Geometric Print Queen Bedsheet', price: 1299, category: 'queen',       image: 'img/Olive Geometric Print(Q).jpeg',subtitle: '100% Cotton · 144 TC · Queen',                oldPrice: 2799 },
    // ── Fitted Bedsheets ────────────────────────────────────────────────────
    { id: 'f1', name: 'Blue Fitted Bedsheet',                 price: 1599, category: 'fitted',      image: 'img/Blue(F).jpeg',                 subtitle: '100% Cotton · Elastic Fit · Solid',           oldPrice: 2999 },
    { id: 'f2', name: 'Grey Fitted Bedsheet',                 price: 1199, category: 'fitted',      image: 'img/Grey Floral(F).jpeg',          subtitle: '100% Cotton · Elastic Fit · Grey',            oldPrice: 2299 },
    { id: 'f3', name: 'Floral Fitted Bedsheet',               price: 1299, category: 'fitted',      image: 'img/Floral(F).jpeg',               subtitle: '100% Cotton · Elastic Fit · Floral',          oldPrice: 2499 },
    { id: 'f4', name: 'Jaipuri Fitted Bedsheet',              price: 999,  category: 'fitted',      image: 'img/Jaipuri(F).jpeg',              subtitle: '100% Cotton · Elastic Fit · Jaipuri',         oldPrice: 1899 },
    // ── Pillows ─────────────────────────────────────────────────────────────
    { id: 'p1', name: 'Soft Microfibre Pillow (Pack of 2)',   price: 1199, category: 'pillows',     image: 'img/Microfiber(P).jpg',            subtitle: 'Microfibre Fill · Anti-Allergy · Pack of 2',  oldPrice: 1599 },
    { id: 'p2', name: 'Memory Foam Pillow',                   price: 1099, category: 'pillows',     image: 'img/Memory(P).jpg',                subtitle: 'Memory Foam · Orthopedic Support · Single',   oldPrice: 1699 },
    // ── Dohars ──────────────────────────────────────────────────────────────
    { id: 'd1', name: 'Blue Floral Double Dohar',             price: 1999, category: 'dohars',      image: 'img/Blue.jpeg',                    subtitle: 'MUL Cotton · Double · Floral',                oldPrice: 4499 },
    { id: 'd2', name: 'Green Floral Double Dohar',            price: 1999, category: 'dohars',      image: 'img/BrownD.jpeg',                  subtitle: 'MUL Cotton · Double · Floral',                oldPrice: 4499 },
    { id: 'd3', name: 'Pink Floral Double Dohar',             price: 1999, category: 'dohars',      image: 'img/PinkD.jpeg',                   subtitle: 'MUL Cotton · Double · Floral',                oldPrice: 4499 },
    { id: 'd4', name: 'Geometric Print Dohar',                price: 1999, category: 'dohars',      image: 'img/StripedD.jpeg',                subtitle: 'MUL Cotton · Double · Geometric Print',       oldPrice: 4499 },
    { id: 'd5', name: 'Grey Double Dohar',                    price: 1999, category: 'dohars',      image: 'img/GreyD.jpeg',                   subtitle: 'MUL Cotton · Double · Lightweight',           oldPrice: 4499 },
    // ── Towels (Bath) ────────────────────────────────────────────────────────
    { id: 't1', name: 'Cotton Bath Towel (Pack of 2)',        price: 699,  category: 'towels',      image: 'img/Blue(T).jpeg',             subtitle: '100% Cotton · 500 GSM · Pack of 2',           oldPrice: 1299 },
    { id: 't2', name: 'Hygro Quick-Dry Towel',               price: 899,  category: 'towels',      image: 'img/Brown(T).jpeg',            subtitle: 'Hygro Cotton · 600 GSM · Single',             oldPrice: 1599 },
    { id: 't3', name: 'Luxury Bath Sheet',                   price: 1199, category: 'towels',      image: 'img/Grey(T).jpeg',             subtitle: 'Egyptian Cotton · 700 GSM · Single',          oldPrice: 2199 },
    { id: 't4', name: 'Red Cotton Towel',                    price: 349,  category: 'towels',      image: 'img/Red(T).jpeg',              subtitle: '100% Cotton · 500 GSM · Single',              oldPrice: 699  },
    // ── Table Mats (Home Furnishing) ─────────────────────────────────────────
    { id: 'm1', name: 'Cotton Table Mat Set (Set of 6)',      price: 399,  category: 'tablemats',   image: 'img/Multicolor(M).jpeg',       subtitle: '100% Cotton · Printed · Set of 6',            oldPrice: 799  },
    { id: 'm2', name: 'Jute Table Mat Set (Set of 4)',        price: 499,  category: 'tablemats',   image: 'img/Red(M).jpeg',              subtitle: 'Jute Blend · Natural · Set of 4',             oldPrice: 899  },
    { id: 'm3', name: 'White Cotton Table Mat Set (Set of 6)',price: 449,  category: 'tablemats',   image: 'img/White(M).jpeg',            subtitle: '100% Cotton · Solid White · Set of 6',        oldPrice: 849  }
  ];

  // Upsert all seed products (never destructively delete — only update/insert)
  await Product.bulkWrite(
    seedProducts.map((product) => ({
      updateOne: {
        filter: { id: product.id },
        update: { $set: product },
        upsert: true
      }
    }))
  );
}
 
// =====================================================================
// ROUTES
// =====================================================================
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', date: new Date().toISOString() });
});
 
// ----- AUTH -----
app.post('/api/auth/signup', async (req, res) => {
  // DEBUG logs — remove after confirming signup works
  console.log('[SIGNUP] Route hit');
  console.log('[SIGNUP] req.body:', req.body);
 
  try {
    const { firstName, lastName, email, phone, city, password, newsletter } = req.body;
 
    if (!firstName || !lastName || !email || !password) {
      return res.status(400).json({ message: 'firstName, lastName, email and password are required' });
    }
 
    const emailLower = String(email).trim().toLowerCase();
    const existingUser = await User.findOne({ email: emailLower }).lean();
 
    if (existingUser) {
      return res.status(409).json({ message: 'An account with this email already exists' });
    }
 
    const passwordHash = await bcrypt.hash(password, 10);
 
    console.log('[SIGNUP] Saving user to MongoDB...');
    const user = await User.create({
      firstName: String(firstName).trim(),
      lastName:  String(lastName).trim(),
      email:     emailLower,
      phone:     String(phone || '').trim(),
      city:      String(city || '').trim(),
      passwordHash,
      newsletter: !!newsletter,
      joinedDate: new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
    });
    console.log('[SIGNUP] User saved! _id:', user._id);
 
    const token = jwt.sign({ userId: user._id.toString() }, JWT_SECRET, { expiresIn: '7d' });
 
    return res.status(201).json({
      message: 'Account created successfully',
      token,
      user: sanitizeUser(user)
    });
  } catch (err) {
    console.error('[SIGNUP] Error:', err);
    if (err && err.code === 11000) {
      return res.status(409).json({ message: 'An account with this email already exists' });
    }
    return res.status(500).json({ message: 'Failed to sign up', detail: err.message });
  }
});
 
app.post('/api/auth/login', async (req, res) => {
  console.log('[LOGIN] Route hit, req.body:', req.body);
  try {
    const { email, password } = req.body;
 
    if (!email || !password) {
      return res.status(400).json({ message: 'email and password are required' });
    }
 
    const emailLower = String(email).trim().toLowerCase();
    const user = await User.findOne({ email: emailLower });
 
    if (!user) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }
 
    const isMatch = await bcrypt.compare(password, user.passwordHash);
    if (!isMatch) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }
 
    const token = jwt.sign({ userId: user._id.toString() }, JWT_SECRET, { expiresIn: '7d' });
 
    return res.json({
      message: 'Login successful',
      token,
      user: sanitizeUser(user)
    });
  } catch (err) {
    console.error('[LOGIN] Error:', err);
    return res.status(500).json({ message: 'Failed to login' });
  }
});
 
app.get('/api/me', authMiddleware, (req, res) => {
  User.findById(req.userId)
    .lean()
    .then((user) => {
      if (!user) return res.status(404).json({ message: 'User not found' });
      return res.json({ user: sanitizeUser(user) });
    })
    .catch(() => res.status(404).json({ message: 'User not found' }));
});
 
// ----- PRODUCTS -----
app.get('/api/products', async (req, res) => {
  try {
    const products = await Product.find({}).lean();
    res.json({ products });
  } catch (err) {
    res.status(500).json({ message: 'Failed to load products' });
  }
});
 
// ----- PAYMENTS -----
app.get('/api/payments/static-upi-qr', async (req, res) => {
  if (!STATIC_UPI_ID) {
    return res.status(503).json({ message: 'Static UPI is not configured on the server' });
  }
 
  const amount = Number(req.query.amount);
  if (!Number.isFinite(amount) || amount <= 0) {
    return res.status(400).json({ message: 'A valid amount is required to generate UPI QR' });
  }
 
  const roundedAmount = Math.round(amount * 100) / 100;
  const orderRef = `preview-${Date.now()}`;
  const upiUri = buildStaticUpiUri(roundedAmount, orderRef);
 
  try {
    const qrDataUrl = await QRCode.toDataURL(upiUri, {
      width: 320, margin: 1,
      color: { dark: '#1f1f1f', light: '#ffffff' }
    });
    return res.json({ qrDataUrl, upiUri, upiId: STATIC_UPI_ID, payeeName: STATIC_UPI_PAYEE_NAME, amount: roundedAmount });
  } catch (err) {
    return res.status(500).json({ message: 'Failed to generate UPI QR' });
  }
});
 
// ----- ORDERS -----
app.post('/api/orders', authMiddleware, async (req, res) => {
  const { items, shippingAddress, payment } = req.body;
 
  if (!Array.isArray(items) || items.length === 0) {
    return res.status(400).json({ message: 'Order items are required' });
  }
 
  if (!shippingAddress || !shippingAddress.fullName || !shippingAddress.phone ||
      !shippingAddress.addressLine1 || !shippingAddress.city ||
      !shippingAddress.state || !shippingAddress.pincode) {
    return res.status(400).json({ message: 'Shipping address is required' });
  }
 
  const total = calculateOrderTotal(items);
  if (total <= 0) {
    return res.status(400).json({ message: 'Order total must be greater than zero' });
  }
 
  const paymentMethod = payment?.method === 'upi' ? 'upi' : 'cod';
  let paymentRecord;
 
  if (paymentMethod === 'upi') {
    const utr = String(payment?.utr || '').trim();
    if (!STATIC_UPI_ID) {
      return res.status(503).json({ message: 'Static UPI is not configured on the server' });
    }
    if (!/^[A-Za-z0-9-]{8,30}$/.test(utr)) {
      return res.status(400).json({ message: 'A valid UTR/reference number is required for UPI payments' });
    }
    paymentRecord = { method: 'upi', status: 'pending_verification', utr, upiId: STATIC_UPI_ID, amount: total, verifiedAt: null };
  } else {
    paymentRecord = { method: 'cod', status: 'pending', utr: '', upiId: '', amount: total, verifiedAt: null };
  }
 
  const order = {
    id: `o_${Date.now()}`,
    userId: req.userId,
    items,
    shippingAddress,
    payment: paymentRecord,
    createdAt: new Date().toISOString()
  };
 
  await Order.create(order);
 
  return res.status(201).json({
    message: paymentMethod === 'upi' ? 'UPI payment submitted for verification' : 'Order placed successfully',
    orderId: order.id,
    paymentStatus: paymentRecord.status
  });
});
 
app.get('/api/orders', authMiddleware, async (req, res) => {
  try {
    const orders = (await Order.find({ userId: req.userId }).lean())
      .map((order) => {
        const total = Array.isArray(order.items)
          ? order.items.reduce((sum, item) => sum + (Number(item.price) || 0) * (Number(item.qty) || 0), 0)
          : 0;
        return {
          ...order,
          createdAt: new Date(order.createdAt).toISOString(),
          total,
          payment: order.payment || { method: 'cod', status: 'pending', utr: '', upiId: '', amount: total, verifiedAt: null }
        };
      })
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    return res.json({ orders });
  } catch (err) {
    return res.status(500).json({ message: 'Failed to load orders' });
  }
});
 
app.patch('/api/orders/:orderId/verify', authMiddleware, async (req, res) => {
  try {
    const { orderId } = req.params;
    const order = await Order.findOne({ id: orderId, userId: req.userId });
    if (!order) return res.status(404).json({ message: 'Order not found' });
 
    if (!order.payment || order.payment.status !== 'pending_verification') {
      return res.status(400).json({ message: `Order cannot be verified. Current status: ${order.payment?.status || 'unknown'}` });
    }
 
    order.payment.status = 'paid';
    order.payment.verifiedAt = new Date().toISOString();
    await order.save();
 
    return res.status(200).json({ message: 'Order verified and payment confirmed', orderId: order.id, paymentStatus: 'paid' });
  } catch (err) {
    console.error('Error verifying order:', err);
    return res.status(500).json({ message: 'Failed to verify order' });
  }
});
 
// ----- ADMIN -----
app.get('/api/admin/orders/pending', adminMiddleware, async (req, res) => {
  try {
    const orders = (await Order.find({ 'payment.status': 'pending_verification' }).lean())
      .map((order) => {
        const total = calculateOrderTotal(order.items);
        return { ...order, createdAt: new Date(order.createdAt).toISOString(), total };
      })
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    return res.json({ orders });
  } catch (err) {
    return res.status(500).json({ message: 'Failed to load pending orders' });
  }
});
 
app.get('/api/admin/orders', adminMiddleware, async (req, res) => {
  try {
    const orders = (await Order.find({}).lean())
      .map((order) => {
        const total = calculateOrderTotal(order.items);
        return { ...order, createdAt: new Date(order.createdAt).toISOString(), total };
      })
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    return res.json({ orders });
  } catch (err) {
    return res.status(500).json({ message: 'Failed to load orders' });
  }
});
 
app.patch('/api/admin/orders/:orderId/confirm', adminMiddleware, async (req, res) => {
  try {
    const { orderId } = req.params;
    const { notes } = req.body;
    const order = await Order.findOne({ id: orderId });
    if (!order) return res.status(404).json({ message: 'Order not found' });
    if (!order.payment) return res.status(400).json({ message: 'Order has no payment information' });
 
    order.payment.status = 'paid';
    order.payment.verifiedAt = new Date().toISOString();
    if (notes) order.payment.adminNotes = notes;
    await order.save();
 
    return res.status(200).json({ message: 'Order confirmed by admin', orderId: order.id, paymentStatus: 'paid' });
  } catch (err) {
    console.error('Error confirming order:', err);
    return res.status(500).json({ message: 'Failed to confirm order' });
  }
});
 
// =====================================================================
// CONTACT MESSAGES
// =====================================================================

// POST /api/contact — save a contact form submission to MongoDB
app.post('/api/contact', async (req, res) => {
  try {
    const { name, email, message } = req.body;

    if (!name || !name.trim())    return res.status(400).json({ message: 'Name is required' });
    if (!email || !email.trim())  return res.status(400).json({ message: 'Email is required' });
    if (!message || !message.trim()) return res.status(400).json({ message: 'Message is required' });

    const contact = await ContactMessage.create({
      name:    name.trim(),
      email:   email.trim().toLowerCase(),
      message: message.trim()
    });

    console.log('[Contact] Message saved from:', contact.email);
    return res.status(201).json({ message: 'Message received! We\'ll get back to you soon.' });
  } catch (err) {
    console.error('[Contact] Error saving message:', err.message);
    return res.status(500).json({ message: 'Failed to save message. Please try again.' });
  }
});

// GET /api/admin/contact-messages — fetch all messages (admin only)
app.get('/api/admin/contact-messages', adminMiddleware, async (req, res) => {
  try {
    const messages = await ContactMessage.find({})
      .sort({ createdAt: -1 })
      .lean();
    return res.json({ messages });
  } catch (err) {
    return res.status(500).json({ message: 'Failed to load contact messages' });
  }
});

// =====================================================================
// RAZORPAY ROUTES (TASK 4 & 5)
// =====================================================================
const Razorpay = require('razorpay');
const crypto   = require('crypto');

const RAZORPAY_KEY_ID     = (process.env.RAZORPAY_KEY_ID     || '').trim();
const RAZORPAY_KEY_SECRET = (process.env.RAZORPAY_KEY_SECRET || '').trim();

function getRazorpayInstance() {
  if (!RAZORPAY_KEY_ID || !RAZORPAY_KEY_SECRET) {
    throw new Error('Razorpay keys are not configured. Set RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET in .env');
  }
  return new Razorpay({ key_id: RAZORPAY_KEY_ID, key_secret: RAZORPAY_KEY_SECRET });
}

// GET /api/razorpay/key — return the publishable key to the frontend
app.get('/api/razorpay/key', (req, res) => {
  if (!RAZORPAY_KEY_ID) {
    return res.status(503).json({ message: 'Razorpay not configured' });
  }
  res.json({ key: RAZORPAY_KEY_ID });
});

// POST /api/razorpay/create-order — create a Razorpay order
app.post('/api/razorpay/create-order', async (req, res) => {
  try {
    const { amount } = req.body;
    if (!amount || isNaN(amount) || Number(amount) <= 0) {
      return res.status(400).json({ message: 'Valid amount is required' });
    }

    const instance = getRazorpayInstance();
    const order = await instance.orders.create({
      amount: Math.round(Number(amount) * 100), // paise
      currency: 'INR',
      receipt: `receipt_${Date.now()}`
    });

    return res.json({ orderId: order.id, amount: order.amount, currency: order.currency });
  } catch (err) {
    console.error('[Razorpay] create-order error:', err.message);
    return res.status(500).json({ message: err.message || 'Failed to create Razorpay order' });
  }
});

// POST /api/razorpay/save-order — verify payment signature & save to MongoDB
app.post('/api/razorpay/save-order', async (req, res) => {
  try {
    const {
      razorpay_payment_id,
      razorpay_order_id,
      razorpay_signature,
      items,
      totalAmount,
      shippingAddress
    } = req.body;

    if (!razorpay_payment_id || !razorpay_order_id || !razorpay_signature) {
      return res.status(400).json({ message: 'Missing Razorpay payment details' });
    }

    // Verify signature
    const body        = razorpay_order_id + '|' + razorpay_payment_id;
    const expectedSig = crypto
      .createHmac('sha256', RAZORPAY_KEY_SECRET)
      .update(body)
      .digest('hex');

    if (expectedSig !== razorpay_signature) {
      console.error('[Razorpay] Signature mismatch!');
      return res.status(400).json({ message: 'Payment verification failed: invalid signature' });
    }

    // ── FIX: resolve real userId from Authorization header (if logged in) ──
    // Previously hardcoded 'razorpay-guest' which meant orders never appeared for the user.
    let userId = 'razorpay-guest';
    const authHeader = req.headers.authorization || '';
    if (authHeader.startsWith('Bearer ')) {
      try {
        const payload = jwt.verify(authHeader.slice(7), JWT_SECRET);
        userId = payload.userId;
      } catch (_) { /* token invalid/expired — keep guest */ }
    }

    // Save order to MongoDB
    const orderId = `rzp_${Date.now()}`;
    const order = await Order.create({
      id: orderId,
      userId,                               // ← real user ID now
      items: Array.isArray(items) ? items : [],
      shippingAddress: shippingAddress || {
        fullName: 'Razorpay Customer', phone: '0000000000',
        addressLine1: 'N/A', city: 'N/A', state: 'N/A', pincode: '000000'
      },
      payment: {
        method: 'upi',
        status: 'paid',
        utr: razorpay_payment_id,
        upiId: `razorpay:${razorpay_order_id}`,
        amount: Number(totalAmount) || 0,
        verifiedAt: new Date()
      },
      createdAt: new Date()
    });

    console.log('[Razorpay] Order saved:', order.id, 'payment:', razorpay_payment_id);
    return res.status(201).json({
      message: 'Payment verified and order saved',
      orderId: order.id,
      paymentId: razorpay_payment_id
    });
  } catch (err) {
    console.error('[Razorpay] save-order error:', err.message);
    return res.status(500).json({ message: err.message || 'Failed to save order' });
  }
});

// ----- CATCH-ALL (must be last) -----
// If the requested path matches an actual HTML file on disk, serve it.
// Otherwise fall back to index.html (SPA behaviour).
const fs = require('fs');
app.get('*', (req, res) => {
  // Strip leading slash and query string to get bare filename
  const bare = req.path.replace(/^\/+/, '') || 'index.html';
  const filePath = path.join(__dirname, bare);

  // Only serve existing .html files — avoids leaking other files
  if (bare.endsWith('.html') && fs.existsSync(filePath)) {
    console.log(`[STATIC] Serving: ${bare}`);
    return res.sendFile(filePath);
  }

  // Default SPA fallback
  res.sendFile(path.join(__dirname, 'index.html'));
});
 
// =====================================================================
// START
// =====================================================================
async function startServer() {
  try {
    await connectDatabase();
    console.log(`[DB] MongoDB connected: ${MONGODB_URI}`);
    await ensureSeedProducts();
    console.log('[DB] Seed products synced.');
 
    app.listen(PORT, () => {
      console.log(`[SERVER] Running on http://localhost:${PORT}`);
    });
  } catch (err) {
    console.error('[SERVER] Failed to start:', err.message);
    process.exit(1);
  }
}
 
startServer();
