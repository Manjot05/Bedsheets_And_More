# 🛏️ Bedsheets & More

A full-stack e-commerce web application for selling bedsheets, pillows, dohars, towels, and home furnishings. Built with vanilla HTML/CSS/JS on the frontend and Node.js + Express + MongoDB on the backend, with Razorpay payment integration.

---

## 📋 Table of Contents

- [Features](#features)
- [Tech Stack](#tech-stack)
- [Project Structure](#project-structure)
- [Getting Started](#getting-started)
- [Environment Variables](#environment-variables)
- [Running the App](#running-the-app)
- [Pages](#pages)
- [API Reference](#api-reference)
- [Payment Integration](#payment-integration)
- [Admin Panel](#admin-panel)
- [Database Models](#database-models)

---

## ✨ Features

- 🛍️ Product catalog with categories (King, Queen, Fitted, Pillows, Dohars, Towels, Table Mats)
- 🔐 User authentication — Signup, Login, JWT sessions
- 🛒 Cart system (localStorage-based)
- 💳 Online payment via Razorpay (UPI, Cards, Net Banking, Wallets)
- 🚚 Cash on Delivery (COD) orders — requires login
- 📦 Order history page for logged-in users
- 📬 Contact form — saves messages to MongoDB
- 🧾 Order success page with payment details
- 🔧 Admin panel — view all orders, confirm UPI payments
- 📱 Responsive design with smooth animations

---

## 🛠️ Tech Stack

| Layer      | Technology                              |
|------------|-----------------------------------------|
| Frontend   | HTML5, CSS3, Vanilla JavaScript         |
| Backend    | Node.js, Express.js                     |
| Database   | MongoDB (Mongoose ODM)                  |
| Auth       | JWT (jsonwebtoken), bcryptjs            |
| Payments   | Razorpay Checkout SDK                   |
| Other      | dotenv, qrcode                          |

---

## 📁 Project Structure

```
project/
├── index.html            # Homepage — hero, products preview, contact form
├── products.html         # Full product catalog with filters
├── payment.html          # Checkout page — address + payment
├── success.html          # Order success confirmation
├── orders.html           # My Orders page (login required)
├── login.html            # Login / Signup page
├── admin.html            # Admin panel (password protected)
├── shipping.html         # Shipping policy
├── return.html           # Return & exchange policy
├── exchange.html         # Exchange request page
│
├── server.js             # Express backend — all API routes
├── main.js               # Homepage JS (cart, contact form, animations)
├── products.js           # Product catalog JS
├── payment.js            # Checkout & Razorpay integration JS
├── orders.js             # My Orders page JS
├── login.js              # Auth (signup/login) JS
├── admin.js              # Admin panel JS
├── bm-animations.js      # Page animations & effects
│
├── style.css             # Main stylesheet
├── products-extra.css    # Products page extra styles
│
├── package.json
├── .env                  # Environment variables (do not commit)
└── .env.example          # Sample env file
```

---

## 🚀 Getting Started

### Prerequisites

- [Node.js](https://nodejs.org/) v18 or higher
- [MongoDB](https://www.mongodb.com/) running locally on port 27017, or a MongoDB Atlas URI

### Installation

```bash
# 1. Unzip and enter the project folder
cd project

# 2. Install dependencies
npm install

# 3. Set up your environment variables
cp .env.example .env
# Then edit .env with your actual values (see below)

# 4. Start the server
npm start
```

Open your browser at **http://localhost:3000**

---

## ⚙️ Environment Variables

Create a `.env` file in the project root (copy from `.env.example`):

```env
PORT=3000
JWT_SECRET=replace-with-a-strong-random-secret

# MongoDB
MONGODB_URI=mongodb://127.0.0.1:27017/bedsheets_and_more

# Admin Panel Password
ADMIN_PASSWORD=your-admin-password

# Razorpay Keys (get from dashboard.razorpay.com)
RAZORPAY_KEY_ID=rzp_test_xxxxxxxxxxxx
RAZORPAY_KEY_SECRET=your_razorpay_secret

# Static UPI (optional — for manual UPI QR flow)
STATIC_UPI_ID=yourname@upi
STATIC_UPI_PAYEE_NAME=Bedsheets and More
STATIC_UPI_NOTE_PREFIX=Bedsheets and More order
```

> ⚠️ **Never commit your `.env` file.** It contains secrets.

---

## ▶️ Running the App

| Command       | Description                          |
|---------------|--------------------------------------|
| `npm start`   | Start server with Node.js            |
| `npm run dev` | Start with nodemon (auto-restart)    |

Server runs on **http://localhost:3000** by default.

---

## 📄 Pages

| Page              | URL                  | Description                                      |
|-------------------|----------------------|--------------------------------------------------|
| Homepage          | `/`                  | Hero banner, featured products, contact form     |
| Shop              | `/products.html`     | Full catalog with category filters               |
| Checkout          | `/payment.html`      | Shipping address + Razorpay / COD payment        |
| Order Success     | `/success.html`      | Confirmation after successful payment            |
| My Orders         | `/orders.html`       | Order history (login required)                   |
| Login / Signup    | `/login.html`        | User authentication                              |
| Admin Panel       | `/admin.html`        | Manage orders, confirm payments (password gated) |
| Shipping Policy   | `/shipping.html`     | Delivery timelines and charges                   |
| Returns Policy    | `/return.html`       | Return and refund policy                         |
| Exchange          | `/exchange.html`     | Exchange request form                            |

---

## 📡 API Reference

### Auth

| Method | Endpoint           | Auth     | Description              |
|--------|--------------------|----------|--------------------------|
| POST   | `/api/auth/signup` | None     | Create a new account     |
| POST   | `/api/auth/login`  | None     | Login, returns JWT token |
| GET    | `/api/me`          | Bearer   | Get current user profile |

### Products

| Method | Endpoint        | Auth | Description            |
|--------|-----------------|------|------------------------|
| GET    | `/api/products` | None | Get all products       |

### Orders

| Method | Endpoint                      | Auth   | Description                          |
|--------|-------------------------------|--------|--------------------------------------|
| POST   | `/api/orders`                 | Bearer | Place a COD or UPI order             |
| GET    | `/api/orders`                 | Bearer | Get logged-in user's orders          |
| PATCH  | `/api/orders/:orderId/verify` | Bearer | User confirms they made UPI payment  |

### Razorpay

| Method | Endpoint                      | Auth | Description                              |
|--------|-------------------------------|------|------------------------------------------|
| GET    | `/api/razorpay/key`           | None | Get Razorpay publishable key             |
| POST   | `/api/razorpay/create-order`  | None | Create Razorpay order (returns order_id) |
| POST   | `/api/razorpay/save-order`    | Bearer (optional) | Verify signature & save order to DB |

### Contact

| Method | Endpoint        | Auth | Description                    |
|--------|-----------------|------|--------------------------------|
| POST   | `/api/contact`  | None | Save contact form message to DB|

### Admin

| Method | Endpoint                              | Auth  | Description                     |
|--------|---------------------------------------|-------|---------------------------------|
| GET    | `/api/admin/orders`                   | Admin | Get all orders                  |
| GET    | `/api/admin/orders/pending`           | Admin | Get orders pending verification |
| PATCH  | `/api/admin/orders/:orderId/confirm`  | Admin | Mark an order as paid           |
| GET    | `/api/admin/contact-messages`         | Admin | View all contact form messages  |

> **Admin auth:** Send `x-admin-password: <your_password>` header (set `ADMIN_PASSWORD` in `.env`).

### Health

| Method | Endpoint       | Description        |
|--------|----------------|--------------------|
| GET    | `/api/health`  | Server status check|

---

## 💳 Payment Integration

### Razorpay (Online)

The checkout flow works as follows:

1. Frontend calls `POST /api/razorpay/create-order` with the cart total
2. Backend creates a Razorpay order and returns `order_id`
3. Razorpay Checkout popup opens — customer pays via UPI / Card / Net Banking / Wallet
4. On success, frontend calls `POST /api/razorpay/save-order` with payment details + JWT token
5. Backend verifies the HMAC signature, saves the order to MongoDB under the logged-in user's ID
6. Customer is redirected to `/success.html`

### Test Credentials

Use these in Razorpay's test mode:

| Method      | Test Details                                |
|-------------|---------------------------------------------|
| UPI         | `success@razorpay`                          |
| Card        | `4111 1111 1111 1111` · Any future expiry · CVV `123` |
| Net Banking | Select any bank → proceed without real login|

> 💡 Make sure UPI is enabled in your Razorpay Dashboard under **Settings → Payment Methods**.

---

## 🔧 Admin Panel

Access the admin panel at `/admin.html`. You will be prompted for the admin password (set via `ADMIN_PASSWORD` in `.env`).

From the admin panel you can:
- View all orders (COD + Razorpay)
- See orders pending payment verification
- Confirm / mark orders as paid
- View contact form messages submitted by customers

---

## 🗄️ Database Models

### User
| Field        | Type    | Notes                    |
|--------------|---------|--------------------------|
| firstName    | String  | Required                 |
| lastName     | String  | Required                 |
| email        | String  | Unique, lowercase        |
| phone        | String  |                          |
| city         | String  |                          |
| passwordHash | String  | bcrypt hash              |
| newsletter   | Boolean |                          |
| joinedDate   | String  |                          |

### Order
| Field           | Type   | Notes                                      |
|-----------------|--------|--------------------------------------------|
| id              | String | Unique order ID (`o_timestamp` or `rzp_timestamp`) |
| userId          | String | Linked to User `_id`                       |
| items           | Array  | `[{ id, name, price, qty }]`               |
| shippingAddress | Object | fullName, phone, address, city, state, pincode |
| payment         | Object | method, status, utr, amount, verifiedAt    |
| createdAt       | Date   |                                            |

**Payment status values:** `pending` · `pending_verification` · `paid`

### ContactMessage
| Field     | Type   | Notes              |
|-----------|--------|--------------------|
| name      | String | Required           |
| email     | String | Required, lowercase|
| message   | String | Required           |
| createdAt | Date   | Auto-set           |

---

## 📝 Notes

- Cart data is stored in `localStorage` (`bam_cart`) — it persists across page reloads
- JWT tokens are stored in `localStorage` (`bam_auth_token`) — valid for 7 days
- COD orders require the user to be logged in; Razorpay orders work as guest but are linked to the user if logged in
- Products are seeded automatically into MongoDB when the server starts — no manual setup needed
