// Al-Abid Cosmetics Website JavaScript

import { auth } from './firebase.js';
import { saveCart, loadCart, getCurrentUserData, onUserDataChange } from './db-utils.js';
window.firebaseAuth = auth;

// Product data for dynamic best-sellers
const allProducts = [
  // Featured Products
  { id: 'royal-perfume-collection', name: 'Royal Perfume Collection', price: 45.99, category: 'perfume', image: 'images/pe3.jpeg' },
  { id: 'pure-essential-oils', name: 'Pure Essential Oils', price: 25.99, category: 'oil', image: 'images/o3.jpeg' },
  { id: 'premium-nail-paints', name: 'Premium Nail Paints', price: 12.99, category: 'nail', image: 'images/n2.jpeg' },
  { id: 'moisturizing-vaseline', name: 'Moisturizing Vaseline', price: 8.99, category: 'skincare', image: 'images/veseline.jpg' },
  // Best-Sellers (original arrivals)
  { id: 'radiant-glow-perfume', name: 'Radiant Glow Perfume', price: 49.99, category: 'beauty products', image: 'images/pe4.jpeg' },
  { id: 'pure-essential-oil-blend', name: 'Pure Essential Oil Blend', price: 49.99, category: 'beauty products', image: 'images/o1.jpeg' },
  { id: 'vibrant-nail-paint-set', name: 'Vibrant Nail Paint Set', price: 49.99, category: 'beauty products', image: 'images/n1.jpeg' },
  { id: 'hydrating-skincare-cream', name: 'Hydrating Skincare Cream', price: 49.99, category: 'beauty products', image: 'images/lotion.jpg' },
  { id: 'luxe-lip-gloss-palette', name: 'Luxe Lip Gloss Palette', price: 49.99, category: 'beauty products', image: 'images/p1.jpeg' },
  { id: 'anti-aging-serum', name: 'Anti-Aging Serum', price: 49.99, category: 'beauty products', image: 'images/cleanser.jpg' },
  { id: 'eyeshadow-collection', name: 'Eyeshadow Collection', price: 49.99, category: 'beauty products', image: 'images/p2.jpeg' },
  { id: 'foundation-primer-set', name: 'Foundation & Primer Set', price: 49.99, category: 'beauty products', image: 'images/p3.jpeg' },
  // Additional Products from products.html
  { id: 'elite-perfume-collection', name: 'Elite Perfume Collection', price: 65.99, category: 'perfume', image: 'images/pe5.jpeg' },
  { id: 'herbal-hair-oil', name: 'Herbal Hair Oil', price: 35.99, category: 'oil', image: 'images/o2.jpeg' },
  { id: 'nail-paint-cleaner', name: 'Nail Paint cleaner', price: 18.99, category: 'nail', image: 'images/NPremover1.jpg' },
  { id: 'nourishing-face-cream', name: 'Nourishing Face Cream', price: 15.99, category: 'skincare', image: 'images/veseline.jpg' },
  // New additions
  { id: 'mystic-night-perfume', name: 'Mystic Night Perfume', price: 55.99, category: 'perfume', image: 'images/pe6.jpeg' },
  { id: 'lavender-essential-oil', name: 'Lavender Essential Oil', price: 29.99, category: 'oil', image: 'images/oil.jpg' },
  { id: 'matte-finish-nail-paints', name: 'Matte Finish Nail Paints', price: 22.99, category: 'nail', image: 'images/nailpaint1.jpg' },
  { id: 'gentle-facial-cleanser', name: 'Gentle Facial Cleanser', price: 19.99, category: 'skincare', image: 'images/cleanser.jpg' },
  { id: 'complete-makeup-kit', name: 'Complete Makeup Kit', price: 39.99, category: 'beauty products', image: 'images/p4.jpeg' },
  { id: 'designer-luxury-perfume', name: 'Designer Luxury Perfume', price: 75.99, category: 'perfume', image: 'images/perfume4.jpg' },
  { id: 'tea-tree-essential-oil', name: 'Tea Tree Essential Oil', price: 32.99, category: 'oil', image: 'images/oil2.jpg' },
  { id: 'professional-nail-tools-set', name: 'Professional Nail Tools Set', price: 14.99, category: 'nail', image: 'images/NPremover2.jpg' },
  { id: 'hydrating-body-lotion', name: 'Hydrating Body Lotion', price: 24.99, category: 'skincare', image: 'images/lotion.jpg' },
  { id: 'complete-hair-care-set', name: 'Complete Hair Care Set', price: 45.99, category: 'beauty products', image: 'images/p5.jpeg' },
  { id: 'floral-blossom-perfume', name: 'Floral Blossom Perfume', price: 42.99, category: 'perfume', image: 'images/perfume3.jpg' },
  { id: 'eucalyptus-essential-oil', name: 'Eucalyptus Essential Oil', price: 27.99, category: 'oil', image: 'images/oil.jpg' },
  { id: 'glitter-nail-paints', name: 'Glitter Nail Paints', price: 16.99, category: 'nail', image: 'images/nailpaint2.jpg' },
  { id: 'overnight-repair-cream', name: 'Overnight Repair Cream', price: 21.99, category: 'skincare', image: 'images/veseline.jpg' },
  { id: 'daily-skincare-routine-set', name: 'Daily Skincare Routine Set', price: 35.99, category: 'beauty products', image: 'images/p6.jpeg' },
  { id: 'oriental-spice-perfume', name: 'Oriental Spice Perfume', price: 68.99, category: 'perfume', image: 'images/perfume5.jpg' },
  { id: 'peppermint-essential-oil', name: 'Peppermint Essential Oil', price: 31.99, category: 'oil', image: 'images/oil2.jpg' },
  { id: 'french-manicure-kit', name: 'French Manicure Kit', price: 19.99, category: 'nail', image: 'images/nailpaint3.jpg' },
  { id: 'anti-aging-face-cream', name: 'Anti-Aging Face Cream', price: 26.99, category: 'skincare', image: 'images/lotion.jpg' },
  { id: 'complete-nail-care-set', name: 'Complete Nail Care Set', price: 49.99, category: 'beauty products', image: 'images/p7.jpeg' },
  { id: 'citrus-fresh-perfume', name: 'Citrus Fresh Perfume', price: 52.99, category: 'perfume', image: 'images/perfume6.jpg' },
  { id: 'chamomile-essential-oil', name: 'Chamomile Essential Oil', price: 28.99, category: 'oil', image: 'images/oil.jpg' },
  { id: 'decorative-nail-stickers', name: 'Decorative Nail Stickers', price: 13.99, category: 'nail', image: 'images/NPremover3.jpg' },
  { id: 'gentle-exfoliating-scrub', name: 'Gentle Exfoliating Scrub', price: 18.99, category: 'skincare', image: 'images/cleanser.jpg' },
  { id: 'lip-care-collection', name: 'Lip Care Collection', price: 41.99, category: 'beauty products', image: 'images/p8.jpeg' },
  { id: 'woody-earth-perfume', name: 'Woody Earth Perfume', price: 62.99, category: 'perfume', image: 'images/perfume4.jpg' },
  { id: 'jasmine-essential-oil', name: 'Jasmine Essential Oil', price: 34.99, category: 'oil', image: 'images/oil2.jpg' },
  { id: 'home-gel-nail-kit', name: 'Home Gel Nail Kit', price: 25.99, category: 'nail', image: 'images/nailpaint4.jpg' },
  { id: 'hydrating-face-mask', name: 'Hydrating Face Mask', price: 23.99, category: 'skincare', image: 'images/veseline.jpg' },
  { id: 'eye-care-collection', name: 'Eye Care Collection', price: 38.99, category: 'beauty products', image: 'images/p9.jpeg' },
  { id: 'vanilla-dream-perfume', name: 'Vanilla Dream Perfume', price: 59.99, category: 'perfume', image: 'images/perfume3.jpg' },
  { id: 'bergamot-essential-oil', name: 'Bergamot Essential Oil', price: 36.99, category: 'oil', image: 'images/oil.jpg' },
  { id: 'neon-glow-nail-paints', name: 'Neon Glow Nail Paints', price: 17.99, category: 'nail', image: 'images/nailpaint5.jpg' },
  { id: 'vitamin-c-brightening-serum', name: 'Vitamin C Brightening Serum', price: 29.99, category: 'skincare', image: 'images/lotion.jpg' },
  { id: 'bronzer-highlighter-set', name: 'Bronzer & Highlighter Set', price: 43.99, category: 'beauty products', image: 'images/p10.jpeg' },
  { id: 'ocean-breeze-perfume', name: 'Ocean Breeze Perfume', price: 47.99, category: 'perfume', image: 'images/perfume5.jpg' },
  { id: 'lemon-essential-oil', name: 'Lemon Essential Oil', price: 33.99, category: 'oil', image: 'images/oil2.jpg' },
  { id: 'nail-art-design-kit', name: 'Nail Art Design Kit', price: 21.99, category: 'nail', image: 'images/NPremover4.jpg' },
  { id: 'refreshing-face-toner', name: 'Refreshing Face Toner', price: 27.99, category: 'skincare', image: 'images/cleanser.jpg' },
  { id: 'volume-mascara-collection', name: 'Volume Mascara Collection', price: 52.99, category: 'beauty products', image: 'images/p1 (2).jpeg' }
];

// Function to get interaction data from localStorage
function getInteractionData() {
  const data = localStorage.getItem('productInteractions');
  return data ? JSON.parse(data) : {};
}

// Function to save interaction data to localStorage
function saveInteractionData(data) {
  localStorage.setItem('productInteractions', JSON.stringify(data));
}

// Function to track product view
function trackProductView(productId) {
  const data = getInteractionData();
  if (!data[productId]) data[productId] = { views: 0, adds: 0 };
  data[productId].views += 1;
  saveInteractionData(data);
}

// Function to track add to cart
function trackAddToCart(productId) {
  const data = getInteractionData();
  if (!data[productId]) data[productId] = { views: 0, adds: 0 };
  data[productId].adds += 1;
  saveInteractionData(data);
}

// Function to get wishlist from localStorage
function getWishlist() {
  const wishlist = localStorage.getItem('wishlist');
  return wishlist ? JSON.parse(wishlist) : [];
}

// Function to save wishlist to localStorage
function saveWishlist(wishlist) {
  localStorage.setItem('wishlist', JSON.stringify(wishlist));
}

// Function to add product to wishlist
function addToWishlist(productId) {
  const wishlist = getWishlist();
  wishlist.push(productId);
  saveWishlist(wishlist);
  showWishlistNotification('Product added to wishlist!');
}

// Function to remove product from wishlist
function removeFromWishlist(productId) {
  const wishlist = getWishlist();
  const index = wishlist.indexOf(productId);
  if (index > -1) {
    wishlist.splice(index, 1);
    saveWishlist(wishlist);
    showWishlistNotification('Product removed from wishlist!');
  }
}

// Function to check if product is in wishlist
function isInWishlist(productId) {
  const wishlist = getWishlist();
  return wishlist.includes(productId);
}

// Function to show wishlist notification
function showWishlistNotification(message) {
  const notification = document.createElement('div');
  notification.className = 'wishlist-notification';
  notification.textContent = message;
  notification.style.cssText = `
    position: fixed;
    top: 20px;
    right: 20px;
    background: #e84393;
    color: white;
    padding: 10px 20px;
    border-radius: 5px;
    z-index: 1000;
    font-weight: bold;
  `;
  document.body.appendChild(notification);
  setTimeout(() => {
    notification.remove();
  }, 3000);
}

// Function to load cart on page load for authenticated users
async function loadCartOnPageLoad() {
  try {
    const userData = await getCurrentUserData();
    if (userData && userData.uid) {
      const cartData = await loadCart(userData.uid);
      if (cartData && cartData.length > 0) {
        // Store in localStorage temporarily for compatibility with existing cart display logic
        localStorage.setItem('cart', JSON.stringify(cartData));
        // Dispatch cart updated event
        window.dispatchEvent(new CustomEvent('cartUpdated', { detail: { count: cartData.reduce((s, i) => s + (i.qty || 1), 0) } }));
      }
    }
  } catch (error) {
    console.error('Error loading cart from Firestore:', error);
    // Fallback to localStorage if Firestore fails
  }
}

// Function to render wishlist
function renderWishlist() {
  const wishlistGrid = document.getElementById('wishlist-grid');
  const emptyWishlist = document.getElementById('empty-wishlist');
  if (!wishlistGrid) return;

  const wishlist = getWishlist();
  wishlistGrid.innerHTML = '';

  if (wishlist.length === 0) {
    emptyWishlist.style.display = 'block';
    return;
  } else {
    emptyWishlist.style.display = 'none';
  }

  wishlist.forEach(productId => {
    const product = allProducts.find(p => p.id === productId);
    if (product) {
      const card = document.createElement('div');
      card.className = 'product-card';
      card.setAttribute('data-category', product.category);
      card.setAttribute('data-price', product.price);
      card.innerHTML = `
        <div class="image-container">
          <img src="${product.image}" alt="${product.name}">
        </div>
        <h3>${product.name}</h3>
        <p class="price">$${product.price.toFixed(2)}</p>
        <div class="product-actions">
          <button class="add-to-cart">Add To Cart</button>
          <button class="remove-from-wishlist" data-product-id="${product.id}">Remove from Wishlist</button>
        </div>
      `;
      wishlistGrid.appendChild(card);
    }
  });

  // Add event listeners for remove buttons
  document.querySelectorAll('.remove-from-wishlist').forEach(button => {
    button.addEventListener('click', (e) => {
      const productId = e.target.getAttribute('data-product-id');
      removeFromWishlist(productId);
      renderWishlist(); // Re-render the wishlist
    });
  });

  // Add event listeners for add to cart buttons in wishlist
  document.querySelectorAll('#wishlist-grid .add-to-cart').forEach(button => {
    button.addEventListener('click', (e) => {
      const card = e.target.closest('.product-card');
      const productId = card.querySelector('.remove-from-wishlist').getAttribute('data-product-id');
      addToWishlist(productId); // Add to wishlist to allow duplicates
      renderWishlist(); // Re-render to show the duplicate
      trackAddToCart(productId);
      button.textContent = "Added to Cart";
      button.style.background = "#28a745";
      setTimeout(() => {
        button.textContent = "Add to Cart";
        button.style.background = "";
      }, 2000);
      showCartNotification(card.querySelector('h3').textContent);
    });
  });
}

// Function to calculate popularity score
function getPopularityScore(productId) {
  const data = getInteractionData();
  const interactions = data[productId] || { views: 0, adds: 0 };
  return interactions.views * 1 + interactions.adds * 10; // Weight adds more
}

// Function to update best-sellers section
function updateBestSellers() {
  const arrivalsGrid = document.getElementById('arrivals-grid');
  if (!arrivalsGrid) return;

  // Get products from products.html page (simulate by using allProducts array)
  // In a real scenario, this would fetch from products.html or a database
  const productsFromPage = allProducts.filter(product =>
    ['perfume', 'oil', 'nail', 'skincare', 'beauty products'].includes(product.category)
  );

  // Sort products by popularity score descending (views + adds*10)
  const sortedProducts = productsFromPage.sort((a, b) => getPopularityScore(b.id) - getPopularityScore(a.id));

  // Take top 8 for best-sellers
  const topProducts = sortedProducts.slice(0, 8);

  // Clear existing grid
  arrivalsGrid.innerHTML = '';

  // Populate with top products
  topProducts.forEach(product => {
    const card = document.createElement('div');
    card.className = 'product-card';
    card.setAttribute('data-category', product.category);
    card.setAttribute('data-price', product.price);
    card.innerHTML = `
      <img src="${product.image}" alt="${product.name}">
      <div class="product-info">
        <p class="product-category">${product.category.charAt(0).toUpperCase() + product.category.slice(1).replace('-', ' ')}</p>
        <h3>${product.name}</h3>
        <div class="price"><span class="discount">$${product.price.toFixed(2)}</span> <span class="original">$${(product.price * 1.6).toFixed(2)}</span></div>
        <button class="add-to-cart">Add To Cart</button>
      </div>
    `;
    arrivalsGrid.appendChild(card);
  });

  // Re-attach event listeners for the new cards
  setupCartFunctionality();
  setupImageZoom();
  injectShopNowButtons();
}

// Function to check for admin word in input fields
function checkForAdminWord(input) {
  const value = input.value.toLowerCase();
  const errorId = input.id + 'Error';
  let errorElement = document.getElementById(errorId);
  if (!errorElement) {
    errorElement = document.createElement('p');
    errorElement.id = errorId;
    errorElement.className = 'error-msg';
    errorElement.style.color = 'red';
    input.parentNode.insertBefore(errorElement, input.nextSibling);
  }
  if (value.includes('admin')) {
    errorElement.textContent = "You cannot use the word 'admin' in " + (input.type === 'email' ? 'email' : 'name') + ".";
  } else {
    errorElement.textContent = '';
  }
}

// Make function globally available for inline HTML calls
window.checkForAdminWord = checkForAdminWord;

// --- Login / Signup page ---
const container = document.getElementById("container");
const registerBtn = document.getElementById("register");
const loginBtn = document.getElementById("login");

if (registerBtn && loginBtn && container) {
  registerBtn.addEventListener("click", () => container.classList.add("active"));
  loginBtn.addEventListener("click", () => container.classList.remove("active"));
}

// Password visibility toggle
document.addEventListener("DOMContentLoaded", () => {
  document.querySelectorAll(".toggle-password").forEach(button => {
    button.style.cursor = "pointer";
    button.addEventListener("click", async (e) => {
      const targetId = button.getAttribute("data-target");
      const input = document.getElementById(targetId);
      if (!input) return;
      if (input.type === "password") {
        input.type = "text";
        button.classList.replace("fa-eye", "fa-eye-slash");
      } else {
        input.type = "password";
        button.classList.replace("fa-eye-slash", "fa-eye");
      }
    });
  });
});

// --- Firebase Authentication Setup ---
let googleProvider, signInWithPopup;
async function initFirebaseAuth() {
  try {
    const authModule = await import("https://www.gstatic.com/firebasejs/12.4.0/firebase-auth.js");
    googleProvider = new authModule.GoogleAuthProvider();
    signInWithPopup = authModule.signInWithPopup;
    console.log("Firebase auth initialized successfully");
  } catch (error) {
    console.error("Failed to initialize Firebase auth:", error);
  }
}
initFirebaseAuth();



// --- Hamburger Menu & Sidebar ---
document.addEventListener('DOMContentLoaded', () => {
  const menuBtn = document.getElementById('menu-btn');
  const hamburgerMenu = document.querySelector('.hamburger-menu') || document.querySelector('.sidebar');
  const overlay = document.querySelector('.navbar-overlay');
  const closeBtn = document.getElementById('close-hamburger-menu') || document.getElementById('close-sidebar');

  if (menuBtn && hamburgerMenu && overlay && closeBtn) {
    function openSidebar() {
      hamburgerMenu.classList.add('active');
      overlay.classList.add('active');
      menuBtn.classList.add('fa-times');
    }

    function closeSidebar() {
      hamburgerMenu.classList.remove('active');
      overlay.classList.remove('active');
      menuBtn.classList.remove('fa-times');
    }

    menuBtn.addEventListener('click', () => {
      if (hamburgerMenu.classList.contains('active')) {
        closeSidebar();
      } else {
        openSidebar();
      }
    });

    // Close on overlay click
    overlay.addEventListener('click', closeSidebar);

    // Close on close button click
    closeBtn.addEventListener('click', closeSidebar);

    // Escape close
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && hamburgerMenu.classList.contains('active')) {
        closeSidebar();
      }
    });
  }

  // --- Header Search Bar ---
  const headerSearchInput = document.getElementById('header-search-input');
  const headerSearchIcon = document.querySelector('.search-icon-inside');

  if (headerSearchInput) {
    // Handle search icon click
    if (headerSearchIcon) {
      headerSearchIcon.addEventListener('click', () => {
        const query = headerSearchInput.value.trim();
        if (!query) return;

        // If featured products exist on this page (index), filter in-place.
        const featuredSection = document.querySelector('.featured-products');
        if (featuredSection) {
          filterProductsOnPage(query);
        } else {
          // fallback: redirect to products page
          window.location.href = `products.html?search=${encodeURIComponent(query)}`;
        }
      });
    }

    // Handle search input on Enter key
    headerSearchInput.addEventListener('keypress', (e) => {
      if (e.key === 'Enter') {
        const query = headerSearchInput.value.trim();
        if (!query) return;

        // If featured products exist on this page (index), filter in-place.
        const featuredSection = document.querySelector('.featured-products');
        if (featuredSection) {
          filterProductsOnPage(query);
        } else {
          // fallback: redirect to products page
          window.location.href = `products.html?search=${encodeURIComponent(query)}`;
        }
      }
    });

    // Clear search when input is empty and user clicks outside or presses Escape
    headerSearchInput.addEventListener('input', () => {
      if (headerSearchInput.value.trim() === '') {
        if (document.querySelector('.featured-products')) filterProductsOnPage('');
      }
    });

    // Close search on Escape key
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        headerSearchInput.value = '';
        if (document.querySelector('.featured-products')) filterProductsOnPage('');
      }
    });
  }

  // --- User Dropdown Menu ---
  const userDropdown = document.getElementById('user-dropdown');
  const userBtn = document.getElementById('user-btn');
  const userMenu = document.getElementById('user-menu');
  const loginSignupOption = document.getElementById('login-signup-option');
  const profileOption = document.getElementById('profile-option');
  const logoutOption = document.getElementById('logout-option');

  // Only initialize if elements exist
  if (userBtn && userDropdown && userMenu && loginSignupOption && profileOption && logoutOption) {
    // Import Firebase auth functions
    import("https://www.gstatic.com/firebasejs/12.4.0/firebase-auth.js").then(({ onAuthStateChanged, signOut: firebaseSignOut }) => {
      // Check authentication state and update menu
      onAuthStateChanged(auth, (user) => {
        if (user) {
          // User is logged in
          loginSignupOption.style.display = 'none';
          profileOption.style.display = 'flex';
          logoutOption.style.display = 'flex';
        } else {
          // User is not logged in
          loginSignupOption.style.display = 'flex';
          profileOption.style.display = 'none';
          logoutOption.style.display = 'none';
        }
      });

      // Toggle dropdown on button click
      userBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        userMenu.classList.toggle('show');
      });

      // Close dropdown when clicking outside
      document.addEventListener('click', (e) => {
        if (!userDropdown.contains(e.target)) {
          userMenu.classList.remove('show');
        }
      });

      // Handle logout
      logoutOption.addEventListener('click', async (e) => {
        e.preventDefault();
        try {
          await firebaseSignOut(auth);
          // Clear local cart and wishlist on logout
          localStorage.removeItem('cart');
          localStorage.removeItem('wishlist');
          sessionStorage.removeItem('userUID');
          sessionStorage.removeItem('userEmail');
          // Close menu and redirect
          userMenu.classList.remove('show');
          window.location.href = "index.html";
        } catch (error) {
          console.error('Error signing out:', error);
          alert('Error signing out. Please try again.');
        }
      });

      // Handle profile link
      profileOption.addEventListener('click', (e) => {
        e.preventDefault();
        userMenu.classList.remove('show');
        // Navigate to profile page
        window.location.href = "profile.html";
      });

      // Handle login/signup link
      loginSignupOption.addEventListener('click', (e) => {
        e.preventDefault();
        userMenu.classList.remove('show');
        window.location.href = "login_signup.html";
      });
    });
  }
});

// --- Google Sign-In ---
document.addEventListener("DOMContentLoaded", () => {
  document.querySelectorAll(".google-btn").forEach(button => {
    button.addEventListener("click", async (e) => {
      e.preventDefault();
      if (!window.firebaseAuth || !signInWithPopup || !googleProvider) {
        console.error("Firebase auth not ready");
        return;
      }
      try {
        const result = await signInWithPopup(window.firebaseAuth, googleProvider);
        console.log("User signed in with Google:", result.user);
        window.location.href = "index.html";
      } catch (error) {
        console.error("Google sign-in error:", error);
        const formContainer = button.closest(".form-container");
        if (formContainer) {
          const errorMsg = document.createElement("p");
          errorMsg.className = "error-msg";
          errorMsg.style.color = "red";
          errorMsg.textContent = error.message || "Sign-in failed. Please try again.";
          formContainer.appendChild(errorMsg);
          setTimeout(() => errorMsg.remove(), 5000);
        }
      }
    });
  });
});

// --- Signup Form Validation ---
const signupForm = document.getElementById("signupForm");
if (signupForm) {
  signupForm.addEventListener("submit", async e => {
    e.preventDefault();
    const signupError = document.getElementById("signupError");
    signupError.textContent = "";

    const name = document.getElementById("signupName").value.trim();
    const email = document.querySelector("#signupForm input[type='email']").value.trim();
    const phone = document.getElementById("signupPhone").value.trim();
    const address = document.getElementById("signupAddress").value.trim();
    const password = document.getElementById("signupPassword").value.trim();
    const confirmPass = document.getElementById("confirmPassword").value.trim();

    if (!name || !email || !phone || !address || !password || !confirmPass) {
      signupError.textContent = "All fields are required.";
      return;
    }
    if (password !== confirmPass) {
      signupError.textContent = "Passwords do not match.";
      return;
    }
    if (name.toLowerCase().includes("admin") || email.toLowerCase().includes("admin")) {
      signupError.textContent = "You cannot use the word 'admin' in name or email.";
      return;
    }
    if (password.length < 6) {
      signupError.textContent = "Password must be at least 6 characters.";
      return;
    }

    try {
      const { createUserWithEmailAndPassword } = await import("https://www.gstatic.com/firebasejs/12.4.0/firebase-auth.js");
      const userCredential = await createUserWithEmailAndPassword(window.firebaseAuth, email, password);
      signupError.style.color = "green";
      signupError.textContent = "Account created successfully!";
      signupForm.reset();
      window.location.href = "index.html";
    } catch (error) {
      signupError.textContent = error.code === "auth/email-already-in-use"
        ? "This email is already registered."
        : error.message;
    }
  });
}

// Function to validate phone (only allow numbers)
function validatePhone(input) {
  input.value = input.value.replace(/\D/g, '');
}

// Add event listeners for real-time validation
document.addEventListener("DOMContentLoaded", () => {
  const signupName = document.getElementById("signupName");
  const signupEmail = document.getElementById("signupEmail");
  const signupPhone = document.getElementById("signupPhone");
  const signinEmail = document.getElementById("signinEmail");
  const signupPassword = document.getElementById("signupPassword");
  const confirmPassword = document.getElementById("confirmPassword");

  if (signupName) signupName.addEventListener("input", () => checkForAdminWord(signupName));
  if (signupEmail) {
    signupEmail.addEventListener("input", () => {
      checkForAdminWord(signupEmail);
      validateEmail(signupEmail);
      checkEmailExists(signupEmail);
    });
  }
  if (signupPhone) signupPhone.addEventListener("input", () => validatePhone(signupPhone));
  if (signinEmail) {
    signinEmail.addEventListener("input", () => {
      checkForAdminWord(signinEmail);
      validateEmail(signinEmail);
    });
  }
  if (signupPassword) signupPassword.addEventListener("input", () => validatePassword(signupPassword));
  if (confirmPassword) confirmPassword.addEventListener("input", () => validateConfirmPassword());
});

// Function to validate email (must be @gmail.com)
function validateEmail(input) {
  const email = input.value.trim();
  const errorId = input.id + 'Error';
  let errorElement = document.getElementById(errorId);
  if (!errorElement) {
    errorElement = document.createElement('p');
    errorElement.id = errorId;
    errorElement.className = 'error-msg';
    errorElement.style.color = 'red';
    input.parentNode.insertBefore(errorElement, input.nextSibling);
  }
  if (email && !email.toLowerCase().endsWith('@gmail.com')) {
    errorElement.textContent = 'Email must be a Gmail address (e.g., example@gmail.com).';
  } else {
    errorElement.textContent = '';
  }
}

// Function to validate password
function validatePassword(input) {
  const password = input.value;
  const errorId = input.id + 'Error';
  let errorElement = document.getElementById(errorId);
  if (!errorElement) {
    errorElement = document.createElement('p');
    errorElement.id = errorId;
    errorElement.className = 'error-msg';
    errorElement.style.color = 'red';
    input.parentNode.insertBefore(errorElement, input.nextSibling);
  }
  if (password && password.length < 6) {
    errorElement.textContent = 'Password must be at least 6 characters.';
  } else {
    errorElement.textContent = '';
  }
}

// Function to check if email already exists
async function checkEmailExists(input) {
  const email = input.value.trim();
  const errorId = input.id + 'Error';
  let errorElement = document.getElementById(errorId);
  if (!errorElement) {
    errorElement = document.createElement('p');
    errorElement.id = errorId;
    errorElement.className = 'error-msg';
    errorElement.style.color = 'red';
    input.parentNode.insertBefore(errorElement, input.nextSibling);
  }

  if (email && email.toLowerCase().endsWith('@gmail.com')) {
    try {
      const { fetchSignInMethodsForEmail } = await import("https://www.gstatic.com/firebasejs/12.4.0/firebase-auth.js");
      const methods = await fetchSignInMethodsForEmail(window.firebaseAuth, email);
      if (input.id === 'signinEmail') {
        if (methods.length === 0) {
          errorElement.textContent = 'This email is not registered.';
        } else {
          // Clear error if email is registered
          if (errorElement.textContent === 'This email is not registered.') {
            errorElement.textContent = '';
          }
        }
      } else if (input.id === 'signupEmail') {
        if (methods.length > 0) {
          errorElement.textContent = 'This email is already registered.';
        } else {
          // Clear existence error if email is valid and not registered
          if (errorElement.textContent === 'This email is already registered.') {
            errorElement.textContent = '';
          }
        }
      }
    } catch (error) {
      console.error("Error checking email existence:", error);
      // Don't clear other errors
    }
  } else {
    // If not @gmail.com, clear existence-related errors
    if (errorElement.textContent === 'This email is already registered.' || errorElement.textContent === 'This email is not registered.') {
      errorElement.textContent = '';
    }
  }
  // Let validateEmail handle @gmail.com validation
}

// Function to validate confirm password
function validateConfirmPassword() {
  const password = document.getElementById("signupPassword").value;
  const confirm = document.getElementById("confirmPassword").value;
  const errorId = 'confirmPasswordError';
  let errorElement = document.getElementById(errorId);
  if (!errorElement) {
    errorElement = document.createElement('p');
    errorElement.id = errorId;
    errorElement.className = 'error-msg';
    errorElement.style.color = 'red';
    document.getElementById("confirmPassword").parentNode.insertBefore(errorElement, document.getElementById("confirmPassword").nextSibling);
  }
  if (confirm && password !== confirm) {
    errorElement.textContent = 'Passwords do not match.';
  } else {
    errorElement.textContent = '';
  }
}


// --- Signin Form ---
const signinForm = document.getElementById("signinForm");
if (signinForm) {
  const signinError = document.createElement("p");
  signinError.className = "error-msg";
  signinError.style.color = "red";
  signinError.style.marginTop = "10px";
  signinError.style.marginBottom = "15px";
  const googleSigninDiv = document.querySelector('.google-signin');
  if (googleSigninDiv) {
    signinForm.insertBefore(signinError, googleSigninDiv);
  } else {
    signinForm.appendChild(signinError);
  }

  signinForm.addEventListener("submit", async e => {
    e.preventDefault();
    signinError.textContent = "";
    const email = document.getElementById("signinEmail").value.trim();
    const password = document.getElementById("signinPassword").value.trim();

    if (!email || !password) {
      signinError.textContent = "All fields are required.";
      return;
    }
    if (email.toLowerCase().includes("admin")) {
      signinError.textContent = "You cannot use the word 'admin' in email.";
      return;
    }

    try {
      const { signInWithEmailAndPassword } = await import("https://www.gstatic.com/firebasejs/12.4.0/firebase-auth.js");
      await signInWithEmailAndPassword(window.firebaseAuth, email, password);
      signinError.style.color = "green";
      signinError.textContent = "Signed in successfully!";
      signinForm.reset();
      console.log("Redirecting to index.html after sign-in");
      window.location.href = "index.html";
    } catch (error) {
      signinError.textContent = error.message;
    }
  });
}

// --- Catalogue & Products ---
document.addEventListener("DOMContentLoaded", () => {
  // Load cart for authenticated users first
  loadCartOnPageLoad();

  setupNavigation();
  setupCatalogueFilters();
  setupCartFunctionality();
  setupImageZoom();
  setupScrollAnimations();
  setupScrollNavigation();
  injectShopNowButtons();

  // Update best-sellers on page load if arrivals grid exists
  if (document.getElementById('arrivals-grid')) {
    updateBestSellers();
  }

  // Render wishlist on page load if wishlist grid exists
  if (document.getElementById('wishlist-grid')) {
    renderWishlist();
  }
});

function setupNavigation() {
  const currentPage = window.location.pathname.split("/").pop();
  document.querySelectorAll("nav a").forEach(link => {
    if (link.getAttribute("href") === currentPage) link.classList.add("active");
  });
}

// Inject a "Shop Now" button into each product card site-wide
function injectShopNowButtons(){
  const cards = document.querySelectorAll('.product-card');
  if(!cards || !cards.length) return;

  // Remove any wishlist/shop-now buttons that ended up inside blog cards previously
  document.querySelectorAll('.blogs .product-card .wishlist-btn, .blogs .product-card .shop-now-btn').forEach(b=>b.remove());

  cards.forEach(card => {
    // skip blog cards (do not add Wishlist button to blog posts)
    if(card.classList.contains('blog-card') || card.closest('.blogs')) return;

    // avoid adding multiple wishlist buttons
    if(card.querySelector('.wishlist-btn')) return;

    const btn = document.createElement('button');
    btn.className = 'wishlist-btn add-to-cart';
    btn.textContent = 'Wishlist';
    // use existing .add-to-cart styles so Wishlist button matches Add to Cart visually
    btn.setAttribute('aria-label','Add to wishlist');
    btn.addEventListener('click', (e)=>{
      e.stopPropagation();
      const id = card.id || card.dataset.productId || card.dataset.id || card.querySelector('h3')?.textContent?.toLowerCase().replace(/\s+/g,'-').replace(/[^a-z0-9-]/g,'');
      if(id){
        try{ addToWishlist(id); }catch(err){ console.warn('addToWishlist not available', err); }
      } else {
        // fallback: derive from title and add
        const fallbackId = card.querySelector('h3')?.textContent?.trim();
        if(fallbackId){ try{ addToWishlist(fallbackId); }catch(e){} }
      }
      // optionally provide quick visual feedback on the button
      btn.textContent = 'Added';
      btn.disabled = true;
      setTimeout(()=>{ btn.textContent = 'Wishlist'; btn.disabled = false; }, 1200);
    });

    // Append into product-actions or product-info if present, otherwise append to card
    const actions = card.querySelector('.product-actions') || card.querySelector('.product-info') || card;
    actions.appendChild(btn);
  });
}

function setupCatalogueFilters() {
  const categoryFilter = document.getElementById("category-filter");
  const priceFilter = document.getElementById("price-filter");
  const searchFilter = document.getElementById("search-filter");
  const products = document.querySelectorAll(".product-card");
  if (!categoryFilter || !priceFilter || !searchFilter) return;

  function filterProducts() {
    const cat = categoryFilter.value;
    const price = priceFilter.value;
    const term = searchFilter.value.toLowerCase();

    products.forEach(p => {
      const prodCat = p.dataset.category;
      const prodPrice = parseFloat(p.dataset.price);
      const prodName = p.querySelector("h3").textContent.toLowerCase();

      let show = true;
      if (cat !== "all" && prodCat !== cat) show = false;

      if (price !== "all") {
        const [min, max] = price.split("-").map(v => parseFloat(v.replace("+", "")));
        if (max) {
          if (prodPrice < min || prodPrice > max) show = false;
        } else {
          if (prodPrice < min) show = false;
        }
      }

      if (term && !prodName.includes(term)) show = false;
      p.style.display = show ? "block" : "none";
    });
  }

  categoryFilter.addEventListener("change", filterProducts);
  priceFilter.addEventListener("change", filterProducts);
  searchFilter.addEventListener("input", filterProducts);
}

async function setupCartFunctionality() {
  document.querySelectorAll(".add-to-cart").forEach(button => {
    button.addEventListener("click", async (e) => {
      e.stopPropagation();
      e.preventDefault();
      const card = button.closest(".product-card");
      if(!card) return;
      const titleEl = card.querySelector('h3') || card.querySelector('h2') || card.querySelector('.product-info h3');
      const name = titleEl ? titleEl.textContent.trim() : 'Product';
      // price may be in .price text or data-price attribute
      let priceText = card.dataset.price || (card.querySelector('.price') && card.querySelector('.price').textContent) || '';
      // normalize price to number
      let priceFloat = 0;
      if(typeof priceText === 'string'){
        const m = priceText.match(/\d+[\d\.\,]*/);
        if(m) priceFloat = parseFloat(m[0].replace(/,/g,''));
      }
      if(!priceFloat){
        // fallback to look inside span.discount
        const disc = card.querySelector('.discount');
        if(disc) priceFloat = parseFloat(disc.textContent.replace(/[^0-9\.]/g,'')) || 0;
      }
      const img = card.querySelector('img') ? card.querySelector('img').getAttribute('src') : '';
      const id = card.id || name.toLowerCase().replace(/\s+/g,'-').replace(/[^a-z0-9-]/g,'');

      // Create cart item
      const item = { id, name, price: Math.round((priceFloat||0)*100), qty: 1, img };

      try {
        // Try to save to Firestore if user is authenticated
        const user = auth.currentUser;
        if (user) {
          const userData = await getCurrentUserData();
          const currentCart = userData.cart || [];
          const existingItem = currentCart.find(cartItem => cartItem.id === id);

          if (existingItem) {
            existingItem.qty += 1;
          } else {
            currentCart.push(item);
          }

          await saveCart(currentCart);
          // Update localStorage for immediate UI updates
          localStorage.setItem('cart', JSON.stringify(currentCart));
        } else {
          // Fallback to localStorage for non-authenticated users
          const existing = JSON.parse(localStorage.getItem('cart')) || [];
          const found = existing.find(c => c.id === id);
          if(found) found.qty = (found.qty||1) + 1; else existing.push(item);
          localStorage.setItem('cart', JSON.stringify(existing));
        }

        // Dispatch cart updated event
        const cartData = JSON.parse(localStorage.getItem('cart')) || [];
        window.dispatchEvent(new CustomEvent('cartUpdated',{detail:{count: cartData.reduce((s,i)=>s+(i.qty||1),0)}}));

      } catch (error) {
        console.error('Error adding to cart:', error);
        // Fallback to localStorage
        const existing = JSON.parse(localStorage.getItem('cart')) || [];
        const found = existing.find(c => c.id === id);
        if(found) found.qty = (found.qty||1) + 1; else existing.push(item);
        localStorage.setItem('cart', JSON.stringify(existing));
        window.dispatchEvent(new CustomEvent('cartUpdated',{detail:{count: existing.reduce((s,i)=>s+(i.qty||1),0)}}));
      }

      // Track add to cart interaction
      const productId = id;
      trackAddToCart(productId);

      // Visual feedback
      button.textContent = "Added to Cart";
      button.style.background = "#28a745";
      setTimeout(() => {
        button.textContent = "Add to Cart";
        button.style.background = "";
      }, 1200);
      showCartNotification(name);
    });
  });
}

// show cart notification helper
function showCartNotification(name){
  const notification = document.createElement('div');
  notification.className = 'cart-notification';
  notification.textContent = `${name} added to cart`;
  notification.style.cssText = `position: fixed; top: 20px; right: 20px; background: #ff6fa8; color: white; padding: 10px 16px; border-radius: 6px; z-index: 1100; font-weight:600;`;
  document.body.appendChild(notification);
  setTimeout(()=> notification.remove(), 1800);
}

 function setupImageZoom() {
  document.querySelectorAll(".product-card").forEach(card => {
    const img = card.querySelector("img");
    const zoomInBtn = card.querySelector(".zoom-in");
    const zoomOutBtn = card.querySelector(".zoom-out");
    if (!img) return;

    let scale = 1;
    let isDragging = false;
    let startX, startY;
    let currentX = 0, currentY = 0;
    const minScale = 1;
    const maxScale = 3;
    const step = 0.2; // zoom increment for buttons

    // --- Helper function to update transform ---
    function updateTransform() {
      img.style.transform = `scale(${scale}) translate(${currentX}px, ${currentY}px)`;
    }

    // --- Zoom buttons ---
    if (zoomInBtn) {
      zoomInBtn.addEventListener("click", (e) => {
        e.preventDefault();
        scale = Math.min(scale + step, maxScale);
        // Adjust currentX/Y to prevent image going out of bounds after scaling
        const maxX = (scale - 1) * img.width / scale;
        const maxY = (scale - 1) * img.height / scale;
        currentX = Math.min(Math.max(currentX, -maxX), 0);
        currentY = Math.min(Math.max(currentY, -maxY), 0);
        updateTransform();
      });
    }

    if (zoomOutBtn) {
      zoomOutBtn.addEventListener("click", (e) => {
        e.preventDefault();
        scale = Math.max(scale - step, minScale);
        const maxX = (scale - 1) * img.width / scale;
        const maxY = (scale - 1) * img.height / scale;
        currentX = Math.min(Math.max(currentX, -maxX), 0);
        currentY = Math.min(Math.max(currentY, -maxY), 0);
        updateTransform();
      });
    }

    // --- Mouse wheel zoom ---
    img.addEventListener('wheel', (e) => {
      e.preventDefault();
      const zoomSpeed = 0.001;
      scale += e.deltaY * -zoomSpeed;
      scale = Math.min(Math.max(scale, minScale), maxScale);

      const maxX = (scale - 1) * img.width / scale;
      const maxY = (scale - 1) * img.height / scale;
      currentX = Math.min(Math.max(currentX, -maxX), 0);
      currentY = Math.min(Math.max(currentY, -maxY), 0);

      updateTransform();
    });

    // --- Dragging ---
    img.addEventListener('mousedown', (e) => {
      isDragging = true;
      startX = e.clientX - currentX;
      startY = e.clientY - currentY;
      img.style.cursor = 'grabbing';
    });

    window.addEventListener('mouseup', () => {
      isDragging = false;
      img.style.cursor = 'grab';
    });

    window.addEventListener('mousemove', (e) => {
      if (!isDragging) return;

      currentX = e.clientX - startX;
      currentY = e.clientY - startY;

      const maxX = (scale - 1) * img.width / scale;
      const maxY = (scale - 1) * img.height / scale;
      currentX = Math.min(Math.max(currentX, -maxX), 0);
      currentY = Math.min(Math.max(currentY, -maxY), 0);

      updateTransform();
    });

    // --- Optional: Reset on click outside zoom-controls ---
    img.addEventListener("click", e => {
      if (!e.target.closest(".zoom-controls")) {
        scale = 1;
        currentX = 0;
        currentY = 0;
        updateTransform();
      }
    });
  });
}

function setupScrollAnimations() {
  const observer = new IntersectionObserver(entries => {
    entries.forEach(entry => { if(entry.isIntersecting) entry.target.classList.add("animate-in"); });
  }, { threshold:0.1, rootMargin:'0px 0px -50px 0px' });
  document.querySelectorAll(".product-card, .category-card, .team-member").forEach(el => observer.observe(el));
}

function setupScrollNavigation() {
  const backToTopBtn = document.getElementById('back-to-top');
  const goToBottomBtn = document.getElementById('go-to-bottom');

  if (!backToTopBtn || !goToBottomBtn) return;

  // Show/hide buttons based on scroll position
  window.addEventListener('scroll', () => {
    const scrollPosition = window.scrollY;
    const docHeight = document.documentElement.scrollHeight - window.innerHeight;

    // Show back to top if scrolled down
    if (scrollPosition > 200) {
      backToTopBtn.classList.add('show');
    } else {
      backToTopBtn.classList.remove('show');
    }

    // Show go to bottom if not at bottom
    if (scrollPosition < docHeight - 200) {
      goToBottomBtn.classList.add('show');
    } else {
      goToBottomBtn.classList.remove('show');
    }
  });

  // Back to Top functionality
  backToTopBtn.addEventListener('click', () => {
    window.scrollTo({
      top: 0,
      behavior: 'smooth'
    });
  });

  // Go to Bottom functionality
  goToBottomBtn.addEventListener('click', () => {
    window.scrollTo({
      top: document.documentElement.scrollHeight,
      behavior: 'smooth'
    });
  });

  // Arrivals grid scroll buttons
  setupArrivalsScroll();
}

function setupArrivalsScroll() {
  const scrollLeftBtn = document.getElementById('scroll-left');
  const scrollRightBtn = document.getElementById('scroll-right');
  const arrivalsGrid = document.getElementById('arrivals-grid');

  if (!scrollLeftBtn || !scrollRightBtn || !arrivalsGrid) return;

  const scrollAmount = 300; // pixels to scroll

  scrollLeftBtn.addEventListener('click', () => {
    arrivalsGrid.scrollBy({
      left: -scrollAmount,
      behavior: 'smooth'
    });
  });

  scrollRightBtn.addEventListener('click', () => {
    arrivalsGrid.scrollBy({
      left: scrollAmount,
      behavior: 'smooth'
    });
  });
}

// Contact form validation and character count
document.addEventListener('DOMContentLoaded', () => {
  const contactForm = document.getElementById('contactForm');
  const messageTextarea = document.getElementById('message');
  const charCount = document.getElementById('charCount');
  const addressIcon = document.getElementById('address-icon');
  const mapSection = document.getElementById('map-section');

  if (contactForm) {
    // Character count for message
    if (messageTextarea && charCount) {
      messageTextarea.addEventListener('input', () => {
        const length = messageTextarea.value.length;
        charCount.textContent = `${length} / 256 characters`;
        if (length > 256) {
          charCount.style.color = 'red';
        } else {
          charCount.style.color = '#666';
        }
      });
    }

    // Address link click to scroll to map
    const addressLink = document.getElementById('address-link');
    if (addressLink && mapSection) {
      addressLink.addEventListener('click', (e) => {
        e.preventDefault();
        console.log('Address link clicked, scrolling to map');
        mapSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    }

    // Form validation
    contactForm.addEventListener('submit', (e) => {
      e.preventDefault();
      let isValid = true;
      const errors = [];

      // Name validation
      const name = document.getElementById('name').value.trim();
      if (!name) {
        errors.push('Full Name is required.');
        isValid = false;
      }

      // Email validation
      const email = document.getElementById('email').value.trim();
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!email) {
        errors.push('Email Address is required.');
        isValid = false;
      } else if (!emailRegex.test(email)) {
        errors.push('Please enter a valid email address.');
        isValid = false;
      }

      // Subject validation
      const subject = document.getElementById('subject').value.trim();
      if (!subject) {
        errors.push('Subject is required.');
        isValid = false;
      }

      // Message validation
      const message = document.getElementById('message').value.trim();
      if (!message) {
        errors.push('Message is required.');
        isValid = false;
      } else if (message.length > 256) {
        errors.push('Message must be 256 characters or less.');
        isValid = false;
      }

      // Display errors or submit
      if (!isValid) {
        alert('Please fix the following errors:\n' + errors.join('\n'));
      } else {
        alert('Form submitted successfully!');
        contactForm.reset();
        if (charCount) charCount.textContent = '0 / 256 characters';
      }
    });
  }
});

// Filter featured products on the current page (index.html)
function filterProductsOnPage(query) {
  const grid = document.querySelector('.featured-products .product-grid');
  if (!grid) return;

  const q = query.toLowerCase();
  const cards = Array.from(grid.querySelectorAll('.product-card'));
  let anyVisible = false;

  cards.forEach(card => {
    const title = (card.querySelector('h3')?.textContent || '').toLowerCase();
    const category = (card.dataset.category || '').toLowerCase();

    // match by product name or category keywords
    const matchesName = title.includes(q);
    const matchesCategory = category.includes(q) || q.includes(category);

    if (matchesName || matchesCategory) {
      card.style.display = '';
      anyVisible = true;
    } else {
      card.style.display = 'none';
    }
  });

  // remove existing no-results message if present
  const existingMsg = grid.parentElement.querySelector('.no-results');
  if (existingMsg) existingMsg.remove();

  if (!anyVisible) {
    const msg = document.createElement('p');
    msg.className = 'no-results';
    msg.textContent = 'Product not found';
    msg.style.marginTop = '18px';
    msg.style.color = '#e84393';
    msg.style.fontWeight = '600';
    grid.parentElement.appendChild(msg);
  }

  // scroll to featured section so user sees the results
  const featured = document.querySelector('.featured-products');
  if (featured) featured.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

/* Inject ad banner into pages that don't already include it.
   This ensures the moving advertisement appears across the whole site
   without editing each HTML file. If a page already has `.ad-banner`
   (like `index.html`), this does nothing. */
(function injectAdBanner(){
  function createAdElement(){
    const ad = document.createElement('div');
    ad.className = 'ad-banner';
    ad.innerHTML = `
      <div class="ad-content">
        <div class="ad-text">🎉 LIMITED TIME OFFER: Get 30% OFF on all perfumes and skincare products! Use code: MYSTIC30</div>
      </div>
    `;
    return ad;
  }

  document.addEventListener('DOMContentLoaded', ()=>{
    // Skip injection on login_signup.html and forgot_password.html
    if (window.location.pathname.includes('login_signup.html') || window.location.pathname.includes('forgot_password.html')) return;

    if (document.querySelector('.ad-banner')) return; // don't duplicate

    const ad = createAdElement();
    const header = document.querySelector('header');
    if (header && header.parentNode) header.parentNode.insertBefore(ad, header);
    else document.body.insertBefore(ad, document.body.firstChild);

    // Extra safety: pause/resume animation on hover (for JS-capable browsers)
    const adText = ad.querySelector('.ad-text');
    ad.addEventListener('mouseenter', ()=> { if(adText) adText.style.animationPlayState = 'paused'; });
    ad.addEventListener('mouseleave', ()=> { if(adText) adText.style.animationPlayState = 'running'; });
  });
})();

// Text-to-Speech for Blog Pages
(function initTextToSpeech() {
  document.addEventListener('DOMContentLoaded', () => {
    const blogContent = document.querySelector('.blog-content');
    if (!blogContent) return; // Only run on blog pages

    // Check if SpeechSynthesis is supported
    if (!('speechSynthesis' in window)) {
      console.warn('Text-to-Speech not supported in this browser.');
      return;
    }

    // Inject TTS controls
    const ttsContainer = document.createElement('div');
    ttsContainer.className = 'tts-controls';
    ttsContainer.innerHTML = `
      <button id="tts-play" aria-label="Listen to article">🔊 Listen to Article</button>
      <button id="tts-pause" aria-label="Pause audio" disabled>⏸️ Pause</button>
      <button id="tts-stop" aria-label="Stop audio" disabled>⏹️ Stop</button>
    `;
    ttsContainer.style.cssText = `
      margin: 30px 0;
      padding: 15px 20px;
      background: linear-gradient(135deg, #fff 0%, #f8f9fa 100%);
      border: 2px solid #e84393;
      border-radius: 12px;
      display: flex;
      gap: 12px;
      align-items: center;
      box-shadow: 0 4px 15px rgba(232, 67, 147, 0.1);
      justify-content: center;
      flex-wrap: wrap;
    `;

    // Add button styles
    const style = document.createElement('style');
    style.textContent = `
      .tts-controls button {
        background: linear-gradient(135deg, #e84393 0%, #ff6fa8 100%);
        color: white;
        border: none;
        padding: 10px 16px;
        border-radius: 8px;
        font-size: 14px;
        font-weight: 600;
        cursor: pointer;
        transition: all 0.3s ease;
        box-shadow: 0 2px 8px rgba(232, 67, 147, 0.3);
        min-width: 120px;
      }
      .tts-controls button:hover:not(:disabled) {
        transform: translateY(-2px);
        box-shadow: 0 4px 12px rgba(232, 67, 147, 0.4);
      }
      .tts-controls button:active:not(:disabled) {
        transform: translateY(0);
      }
      .tts-controls button:disabled {
        background: #ccc;
        cursor: not-allowed;
        box-shadow: none;
        transform: none;
      }
      .tts-controls button#tts-play {
        background: linear-gradient(135deg, #28a745 0%, #20c997 100%);
        box-shadow: 0 2px 8px rgba(40, 167, 69, 0.3);
      }
      .tts-controls button#tts-play:hover:not(:disabled) {
        box-shadow: 0 4px 12px rgba(40, 167, 69, 0.4);
      }
      .tts-controls button#tts-pause {
        background: linear-gradient(135deg, #ffc107 0%, #fd7e14 100%);
        box-shadow: 0 2px 8px rgba(255, 193, 7, 0.3);
      }
      .tts-controls button#tts-pause:hover:not(:disabled) {
        box-shadow: 0 4px 12px rgba(255, 193, 7, 0.4);
      }
      .tts-controls button#tts-stop {
        background: linear-gradient(135deg, #dc3545 0%, #fd7e14 100%);
        box-shadow: 0 2px 8px rgba(220, 53, 69, 0.3);
      }
      .tts-controls button#tts-stop:hover:not(:disabled) {
        box-shadow: 0 4px 12px rgba(220, 53, 69, 0.4);
      }
      @media (max-width: 768px) {
        .tts-controls {
          padding: 12px 15px;
          gap: 8px;
        }
        .tts-controls button {
          padding: 8px 12px;
          font-size: 13px;
          min-width: 100px;
        }
      }
    `;
    document.head.appendChild(style);

    // Insert after blog header
    const blogHeader = document.querySelector('.blog-header');
    if (blogHeader) {
      blogHeader.insertAdjacentElement('afterend', ttsContainer);
    } else {
      blogContent.insertAdjacentElement('beforebegin', ttsContainer);
    }

    const playBtn = document.getElementById('tts-play');
    const pauseBtn = document.getElementById('tts-pause');
    const stopBtn = document.getElementById('tts-stop');

    let utterance = null;
    let isPaused = false;

    // Function to get text content from blog
    function getBlogText() {
      const elements = blogContent.querySelectorAll('h1, h2, h3, h4, h5, h6, p, li');
      let text = '';
      elements.forEach(el => {
        if (el.tagName === 'LI') {
          text += el.textContent + '. ';
        } else {
          text += el.textContent + ' ';
        }
      });
      return text.trim();
    }

    // Play TTS
    playBtn.addEventListener('click', () => {
      if (isPaused && utterance) {
        speechSynthesis.resume();
        isPaused = false;
        playBtn.textContent = '🔊 Listening...';
        pauseBtn.disabled = false;
        stopBtn.disabled = false;
        return;
      }

      // Stop any existing speech
      speechSynthesis.cancel();

      const text = getBlogText();
      if (!text) {
        alert('No text found to read.');
        return;
      }

      utterance = new SpeechSynthesisUtterance(text);
      utterance.rate = 1; // Speed
      utterance.pitch = 1; // Pitch
      utterance.volume = 1; // Volume

      // Set voice (prefer English if available)
      const voices = speechSynthesis.getVoices();
      const englishVoice = voices.find(voice => voice.lang.startsWith('en'));
      if (englishVoice) {
        utterance.voice = englishVoice;
      }

      utterance.onstart = () => {
        playBtn.textContent = '🔊 Listening...';
        pauseBtn.disabled = false;
        stopBtn.disabled = false;
      };

      utterance.onend = () => {
        playBtn.textContent = '🔊 Listen to Article';
        pauseBtn.disabled = true;
        stopBtn.disabled = true;
        isPaused = false;
      };

      utterance.onerror = (e) => {
        console.error('TTS Error:', e);
        playBtn.textContent = '🔊 Listen to Article';
        pauseBtn.disabled = true;
        stopBtn.disabled = true;
      };

      speechSynthesis.speak(utterance);
    });

    // Pause TTS
    pauseBtn.addEventListener('click', () => {
      if (speechSynthesis.speaking && !speechSynthesis.paused) {
        speechSynthesis.pause();
        isPaused = true;
        playBtn.textContent = '▶️ Resume';
        pauseBtn.disabled = true;
      }
    });

    // Stop TTS
    stopBtn.addEventListener('click', () => {
      speechSynthesis.cancel();
      playBtn.textContent = '🔊 Listen to Article';
      pauseBtn.disabled = true;
      stopBtn.disabled = true;
      isPaused = false;
    });

    // Keyboard support
    document.addEventListener('keydown', (e) => {
      if (e.key === ' ' && e.target === document.body) { // Spacebar to play/pause
        e.preventDefault();
        if (speechSynthesis.speaking) {
          if (speechSynthesis.paused) {
            playBtn.click();
          } else {
            pauseBtn.click();
          }
        } else {
          playBtn.click();
        }
      }
      if (e.key === 'Escape') { // Escape to stop
        stopBtn.click();
      }
    });
  });
})();
