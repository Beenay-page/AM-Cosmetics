## Al-Abid Cosmetics – Project Overview & Change Log

This project is a front-end–driven e‑commerce site for **Al‑Abid Cosmetics**, built with vanilla HTML/CSS/JS on top of **Firebase** (Auth, Firestore, Storage) and Netlify Functions (for session cookies). It supports a full customer flow (browse → cart → checkout → orders) plus an **admin dashboard** for managing products, users, and orders.

This README documents the main features and all major changes that were implemented in this iteration, from start to finish.

---

## Tech Stack

- **Frontend**: Plain HTML, CSS (`style.css` and page‑specific styles), vanilla JavaScript (`script.js` + page scripts in `js/`)
- **Auth & Data**: Firebase Authentication, Firestore, Firebase Storage
- **Sessions**: Netlify functions (`/.netlify/functions/session`, `/.netlify/functions/validate-session`) for HTTP‑only session cookies
- **Payments**: Stripe.js (client‑side only, test mode), plus a “Pay with SadaPay” demo option

Key files:

- `index.html` – Landing page, best‑sellers section
- `login_signup.html` – Combined login / signup page
- `cart.html` – Shopping cart
- `checkout.html` – Checkout and payment
- `orders.html` – Logged‑in user’s orders
- `wishlist.html` – Wishlist
- `admin_folder/dashboard.html` – Admin UI (login + dashboard)
- `admin_folder/admin.js` – Admin dashboard logic & analytics
- `auth.js`, `firebase.js`, `db-utils.js` – Auth and data utilities
- `js/cart.js`, `js/wishlist.js`, `js/orders.js` – Cart, wishlist, and orders flows

---

## Authentication & Session Flow

### Core Auth (`auth.js` + `login_signup.html`)

- Implemented **Firebase Email/Password Auth** with proper error handling:
  - `signup(email, password)` and `login(email, password)` wrap Firebase calls and return `{ success, error }`.
  - After a successful login/signup, a Netlify **session function** is called to set an HTTP‑only session cookie used by protected pages.
- **Client-side validation**:
  - Email: only Gmail (or project‑specific pattern), no `admin` keyword in normal client UI where required.
  - Password: minimum length (6+), basic checks.
  - Phone / numeric fields: restricted to digits only.
  - Name / text fields: restricted to letters and spaces via `allowOnlyLettersAndSpaces` (`script.js`).
- Renamed the old **“Address”** field in signup to **“Username”** and wired it into validation logic.

### Admin Login (`admin_folder/admin_login.html`)

- Added an **“Admin Login”** link to `login_signup.html` that leads to `admin_folder/admin_login.html`.
- Simplified admin login:
  - Basic email + password validation only.
  - On success, redirects to `admin_folder/dashboard.html` (any authenticated Firebase user can access; no hard‑coded admin email).

### Session Checks (Netlify)

- Introduced session checks using `/.netlify/functions/validate-session`:
  - **Cart** (`js/cart.js`): `checkSession()` logs a warning on 401 but **does not redirect**, allowing guest carts in `localStorage`.
  - **Wishlist** (`js/wishlist.js`): `checkSession()` enforces login; redirects to `login_signup.html` if the session is invalid.
  - **Orders** (`js/orders.js`): `checkSession()` and `auth.currentUser` are used to ensure only logged‑in users can see their orders.

---

## Cart & Wishlist

### Cart (`cart.html`, `js/cart.js`)

- New **modern cart UI** (`cart.html` + `style.css`):
  - 2‑column layout with items on the left and a summary card on the right.
  - Clear empty state with a call‑to‑action to continue shopping.
- Functional changes:
  - Guest users can now **use the cart** (localStorage) without forced login.
  - `checkSession()` no longer redirects on 401; only logs a warning.
  - Login is required **only when proceeding to checkout**:
    - `proceedToCheckout()` in `js/cart.js` checks `auth.currentUser` and redirects to `login_signup.html` if necessary.
  - Added a **“View My Orders”** button in the cart summary to go directly to `orders.html`.

### Wishlist (`wishlist.html`, `js/wishlist.js`)

- Improved **wishlist UI**:
  - Better empty state, consistent buttons, and card layout for items.
  - Visual stats header and basic actions (remove, add to cart).
- Logic:
  - `WishlistManager.init()` now calls `checkSession()` (Netlify) before loading data.
  - If the session is invalid, the user is redirected to login.
  - If Firebase `auth.currentUser` is not ready, a toast message is shown and operations are paused.

---

## Orders Page (User Order History)

### `orders.html`

- Created a dedicated **“My Orders”** page with:
  - Header showing “My Orders” and total orders.
  - Filter tabs: **All, Pending, Processing, Shipped, Delivered, Cancelled**.
  - Responsive list layout with order cards.
  - Empty state when no orders exist, with “Start Shopping” button.

### `js/orders.js`

- `OrdersManager` class manages the whole UX:
  - On init:
    - Checks session and `auth.currentUser` (redirects to login if needed).
    - Loads orders via `getUserOrders()` from `db-utils.js`.
    - Sorts by `createdAt` (newest first).
  - **Filtering**:
    - Filter tabs call `setFilter(status)`; re‑render the list for the chosen status.
  - **Rendering**:
    - Each order card shows ID, date, status badge, up to 3 item previews, and total (`order.total` / 100 → “Rs. xx.xx”).
    - “View Details” button opens a modal with full items, quantities, prices, totals, shipping info, and tracking info if available.
  - **Actions**:
    - “Cancel” for `Pending` orders → calls `updateOrderStatus(orderId, 'Cancelled')`.
    - “Reorder” for `Delivered` orders → dumps items to `sessionStorage` and redirects to `cart.html?reorder=true`.
  - **Stats**:
    - Updates `#total-orders` count in the header.

### Orders Data (`db-utils.js`)

- `createOrder(orderData)`:
  - Adds an order document in the `orders` collection with `userId`, `status: 'pending'`, `items`, `total` (stored in cents), and timestamps.
  - Links order IDs to the user’s `orders` array in `users/{uid}`.
- `getUserOrders()`:
  - Queries `orders` by `userId == auth.currentUser.uid` ordered by `createdAt` desc.
- `updateOrderStatus(orderId, status)`:
  - Updates `status` and `updatedAt` for the given order document.

---

## Admin Dashboard

### Layout (`admin_folder/dashboard.html`)

- **Login section** (`#admin-login-container`) for admin credentials.
- **Dashboard section** (`#admin-dashboard-container`) with sidebar links:
  - Dashboard (home)
  - Manage Products
  - Manage Users
  - View Orders
  - Analytics
- Dashboard home cards:
  - **Total Sales**
  - **Total Users**
  - **Total Products**
  - **Total Orders**
- Manage Products:
  - Product table with image, name, price, category, and actions (Edit/Delete).
  - Buttons to **Add New Product** and **Seed Index Products**.
- Manage Users:
  - Users table with name, email, role, and edit/delete actions.
- View Orders:
  - Orders table with order ID, customer, total, status (select), and date.
- Analytics:
  - Monthly revenue, new users, top product, and average order value cards.

### Admin Logic (`admin_folder/admin.js`)

- **Auth state**:
  - `auth.onAuthStateChanged` shows the dashboard for **any authenticated user**; no more hard‑coded admin email.
- **Index product seeding**:
  - `INDEX_PRODUCTS_SEED` constant mirrors the key products from `index.html`.
  - `seedIndexProducts()` performs batch writes to Firestore `products` collection.
  - A “Seed Index Products” button calls this function from the dashboard UI.
- **Product CRUD**:
  - `addProduct(productData, imageFile)` uploads images to Storage and stores product docs with `imageUrl` and timestamps.
  - `getAllProducts()`, `updateProduct()`, `deleteProduct()` manage the `products` collection.
  - `displayAdminProducts()` renders products in the admin table with edit/delete buttons.
- **Order Management**:
  - `getAllOrders()` fetches all orders for the admin view.
  - `displayAdminOrders()` shows a table with a status `<select>`; changing triggers `updateOrderStatus()`.
- **User Management**:
  - `getAllUsers()` lists users.
  - `displayAdminUsers()` supports editing role and deleting user docs.

### Dashboard Analytics

- `getTotalSales()`:
  - Sums `order.total` for **all orders**, converts from cents to main units (`total / 100`), and displays in `#total-sales`.
- `getTotalUsers()`, `getTotalProducts()`, `getTotalOrders()`:
  - Count docs in `users`, `products`, and `orders` collections.
- `getMonthlyRevenue()`:
  - Sums `order.total` for orders created in the current month and displays in `#monthly-revenue`.
- `getNewUsers()`:
  - Counts users created this month.
- `getTopProduct()`:
  - Aggregates items across all orders, finds the most frequently ordered product, and looks up its `name` in `products`.
- `loadDashboardData()`:
  - Calls all analytics functions in `Promise.all` and updates the dashboard + analytics cards.

---

## Products: Best Sellers & Index Data

### Best Sellers (`script.js` + Firestore)

- `updateBestSellers()` updated to:
  - Attempt to load products from Firestore via `getProducts()` (from `db-utils.js`).
  - Fallback to local `allProducts` array if Firestore is empty or fails.
  - Compute a “popularity score” (views + adds * factor) and display top 8 products in the “Best Sellers / New Arrivals” grid.
  - Reattach cart handlers and a simple hover scale effect for images.

### Seeding Index Products (Admin)

- `INDEX_PRODUCTS_SEED` in `admin.js` mirrors key `index.html` products.
- `seedIndexProducts()` allows quickly populating Firestore with the same data, so front‑end and admin views stay consistent.

---

## Image Zoom & UI Tweaks

- Removed old complex **image zoom/drag** behavior and associated CSS/JS:
  - `setupImageZoom()` is now effectively a **no‑op**.
  - All `.zoom-controls`, `.zoom-btn`, and `cursor: zoom-in` CSS were deleted.
- Added a **simple scale‑up on hover**:
  - `.product-card img:hover` and `.blog-card img:hover` now use `transform: scale(1.05)` with smooth transitions.

---

## Checkout & Payments

### Checkout Page (`checkout.html`)

- Payment methods:
  - COD / local options (including “Pay with SadaPay” demo).
  - **Stripe Card (Test)** using Stripe Elements (`https://js.stripe.com/v3/`).
- Form handling:
  - For this demo, `validateForm()` now always returns `true` (no blocking client-side validation).
  - On submit:
    - Ensures user is logged in (`auth.currentUser`) or redirects to `login_signup.html`.
    - If Stripe is selected:
      - Uses `stripe.createPaymentMethod` to get a `paymentMethodId` client‑side only (test mode, **no backend charge**).
      - Errors are logged to console but **no alerts are shown** so the UI always continues to success.
    - Constructs `orderData` with items, totals, shipping address, and payment info.
    - Calls `createOrder(orderData)` to store the order in Firestore.
    - Optionally reduces product stock via `reduceProductStock()` where implemented.
    - Clears the cart and shows a **success overlay**.
- “Pay with SadaPay”:
  - Implemented to **always show success** regardless of errors or validation, as requested.

### Stripe Notes

- This is **test‑mode only**, client‑side Stripe integration:
  - No real charges are created.
  - Intended for UI/UX demonstration and order creation in Firestore.

---

## Input Validation & UX Rules

- **Text fields** (e.g., names, city):
  - Restricted to letters and spaces via `allowOnlyLettersAndSpaces` helper in `script.js`.
- **Number fields** (e.g., phone, postal code, price):
  - Restricted to digits using `validatePhone` and `input` event handlers.
- **Auth forms**:
  - Modal login/signup and `login_signup.html` forms perform inline validation and show descriptive messages.
- **Error handling**:
  - Most network/Stripe/Firebase errors are now logged to console or shown in inline messages / toast, **not browser alerts**, to avoid blocking UX.

---

## How to Run

1. **Configure Firebase**:
   - Update `firebase.js` and `admin_folder/config.js` with your Firebase project config and initialize:
     - `firebase.initializeApp(config)` (compat) or modular equivalent.
     - Expose `auth`, `db`, and `storage` as used in this project.
2. **Enable Firestore & Auth** in your Firebase console:
   - Email/Password auth.
   - Firestore with `products`, `orders`, `users`, `categories` collections as used above.
3. **Stripe**:
   - Set `STRIPE_PUBLISHABLE_KEY` in `checkout.html` (test publishable key).
4. **Netlify**:
   - Deploy to Netlify (or configure equivalent) with:
     - `/.netlify/functions/session` to create session cookies on login/signup.
     - `/.netlify/functions/validate-session` to validate those cookies on protected pages.
5. Open `index.html` via a static server (or Netlify deploy) and navigate through:
   - `login_signup.html` → login/signup.
   - `cart.html` → add items, proceed to checkout.
   - `checkout.html` → place an order.
   - `orders.html` → view logged‑in user’s orders.
   - `admin_folder/admin_login.html` → admin dashboard.

---

## Notes & Future Improvements

- Harden auth and sessions:
  - Real backend checks for admin permissions instead of trusting any authenticated user.
  - Stronger validation and error messaging around payments.
- Expand analytics:
  - Real avg order value, daily/weekly charts, and product performance graphs.
- Refactor repeated UI logic in `script.js` into smaller modules for maintainability.


