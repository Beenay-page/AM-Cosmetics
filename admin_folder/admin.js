// --------------------------------------
// 🔥 Firebase Initialization
// --------------------------------------
const firebaseConfig = {
  apiKey: "AIzaSyCmfAL2mUEYiev4PLgtMquQMoj-9AIJ-bM",
  authDomain: "mini-shop-project.firebaseapp.com",
  projectId: "mini-shop-project",
  storageBucket: "mini-shop-project.firebasestorage.app",
  messagingSenderId: "1084510908341",
  appId: "1:1084510908341:web:1869fd5c0cbf76af4473fc",
};

firebase.initializeApp(firebaseConfig);
const auth = firebase.auth();
const db = firebase.firestore();
const storage = firebase.storage();

const adminEmail = "malaikaashfaq.official@gmail.com"; // 🔒 Only admin account allowed

// --------------------------------------
// 🌱 Seed data based on storefront products
// --------------------------------------
const INDEX_PRODUCTS_SEED = [
  { id: "royal-perfume-collection", name: "Royal Perfume Collection", price: 45.99, category: "perfume", imageUrl: "images/pe3.jpeg" },
  { id: "pure-essential-oils", name: "Pure Essential Oils", price: 25.99, category: "oil", imageUrl: "images/o3.jpeg" },
  { id: "premium-nail-paints", name: "Premium Nail Paints", price: 12.99, category: "nail", imageUrl: "images/n2.jpeg" },
  { id: "radiant-glow-perfume", name: "Radiant Glow Perfume", price: 49.99, category: "perfume", imageUrl: "images/pe4.jpeg" },
  { id: "pure-essential-oil-blend", name: "Pure Essential Oil Blend", price: 49.99, category: "oil", imageUrl: "images/o1.jpeg" },
  { id: "vibrant-nail-paint-set", name: "Vibrant Nail Paint Set", price: 49.99, category: "nail", imageUrl: "images/n1.jpeg" },
  { id: "hydrating-skincare-cream", name: "Hydrating Skincare Cream", price: 49.99, category: "skincare", imageUrl: "images/lotion.jpg" },
  { id: "luxe-lip-gloss-palette", name: "Luxe Lip Gloss Palette", price: 49.99, category: "beauty products", imageUrl: "images/p1.jpeg" },
  { id: "anti-aging-serum", name: "Anti-Aging Serum", price: 49.99, category: "skincare", imageUrl: "images/cleanser.jpg" },
  { id: "eyeshadow-collection", name: "Eyeshadow Collection", price: 49.99, category: "beauty products", imageUrl: "images/p2.jpeg" },
  { id: "foundation-primer-set", name: "Foundation & Primer Set", price: 49.99, category: "beauty products", imageUrl: "images/p3.jpeg" },
  { id: "elite-perfume-collection", name: "Elite Perfume Collection", price: 65.99, category: "perfume", imageUrl: "images/perfume6.jpg" },
  { id: "herbal-hair-oil", name: "Herbal Hair Oil", price: 35.99, category: "oil", imageUrl: "images/o2.jpeg" },
  { id: "nail-paint-cleaner", name: "Nail Paint cleaner", price: 18.99, category: "nail", imageUrl: "images/NPremover1.jpg" },
  { id: "nourishing-face-cream", name: "Nourishing Face Cream", price: 15.99, category: "skincare", imageUrl: "images/veseline.jpg" },
];

// --------------------------------------
// 🧠 Admin Access Control
// --------------------------------------
auth.onAuthStateChanged((user) => {
  if (user && user.email === adminEmail) {
    console.log("✅ Admin logged in:", user.email);
    // Hide login and show dashboard
    document.getElementById("admin-login-container").classList.add("hidden");
    document.getElementById("admin-dashboard-container").classList.remove("hidden");
    // Load all dashboard data
    loadDashboardData();
    loadAdminProducts();
    loadAdminOrders();
    loadAdminUsers();
  } else {
    console.warn("⛔ Unauthorized access - showing login form");
    // Show login form
    document.getElementById("admin-login-container").classList.remove("hidden");
    document.getElementById("admin-dashboard-container").classList.add("hidden");
  }
});

// --------------------------------------
// 🌱 Seed storefront products into Firestore
// --------------------------------------
function seedIndexProducts() {
  if (!INDEX_PRODUCTS_SEED || !INDEX_PRODUCTS_SEED.length) return Promise.resolve();

  const batch = db.batch();

  INDEX_PRODUCTS_SEED.forEach((p) => {
    const ref = db.collection("products").doc(p.id);
    batch.set(
      ref,
      {
        name: p.name,
        price: p.price,
        category: p.category,
        imageUrl: p.imageUrl,
        slug: p.id,
        source: "index-seed",
        createdAt: firebase.firestore.FieldValue.serverTimestamp(),
        updatedAt: firebase.firestore.FieldValue.serverTimestamp(),
      },
      { merge: true }
    );
  });

  return batch.commit();
}

// --------------------------------------
// 🛍️ Product CRUD Operations
// --------------------------------------
// Helper function to convert file to base64
function fileToBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => resolve(reader.result);
    reader.onerror = error => reject(error);
  });
}

function addProduct(productData, imageFile) {
  return new Promise(async (resolve, reject) => {
    try {
      let imageUrl = '';
      
      // If image file is provided, convert to base64 (avoids CORS issues with Storage)
      if (imageFile && imageFile.size > 0) {
        try {
          // Validate file
          if (!imageFile.type.startsWith('image/')) {
            throw new Error('Please select an image file');
          }
          if (imageFile.size > 5 * 1024 * 1024) { // 5MB limit
            throw new Error('Image size must be less than 5MB');
          }
          
          // Convert to base64
          imageUrl = await fileToBase64(imageFile);
        } catch (error) {
          console.error('Error processing image:', error);
          reject(error);
          return;
        }
      }
      
      // Add product to Firestore with base64 image
      const productDoc = await db.collection("products").add({
        ...productData,
        imageUrl: imageUrl || productData.imageUrl || '', // Use base64 or existing URL
        image: imageUrl || productData.image || '', // Also store in 'image' field for compatibility
        createdAt: firebase.firestore.FieldValue.serverTimestamp(),
        updatedAt: firebase.firestore.FieldValue.serverTimestamp(),
      });
      
      resolve(productDoc);
    } catch (error) {
      console.error('Error adding product:', error);
      reject(error);
    }
  });
}

function getAllProducts() {
  return db.collection("products").orderBy("createdAt", "desc").get();
}

function updateProduct(productId, updatedData) {
  return db.collection("products").doc(productId).update(updatedData);
}

function deleteProduct(productId) {
  return db.collection("products").doc(productId).delete();
}

// --------------------------------------
// 📦 Orders Management
// --------------------------------------
function getAllOrders() {
  return db.collection("orders").orderBy("createdAt", "desc").get();
}

function updateOrderStatus(orderId, status) {
  return db.collection("orders").doc(orderId).update({ status });
}

// --------------------------------------
// 📊 Analytics Functions
// --------------------------------------
// Sum total sales across all orders (in main currency units)
function getTotalSales() {
  return db.collection("orders").get()
    .then(snapshot => {
      const totalCents = snapshot.docs.reduce((sum, doc) => {
        const data = doc.data() || {};
        return sum + (data.total || 0);
      }, 0);
      return totalCents / 100; // convert from cents to display units
    });
}

function getTotalUsers() {
  return db.collection("users").get().then(snapshot => snapshot.size);
}

function getTotalProducts() {
  return db.collection("products").get().then(snapshot => snapshot.size);
}

function getTotalOrders() {
  return db.collection("orders").get().then(snapshot => snapshot.size);
}

function getMonthlyRevenue() {
  const now = new Date();
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
  return db.collection("orders")
    .where("createdAt", ">=", startOfMonth)
    .get()
    .then(snapshot => {
      const totalCents = snapshot.docs.reduce((sum, doc) => {
        const data = doc.data() || {};
        return sum + (data.total || 0);
      }, 0);
      return totalCents / 100; // convert from cents to display units
    });
}

// For now show ALL users count in "New Users" card (same as total users)
function getNewUsers() {
  return db.collection("users").get().then(snapshot => snapshot.size);
}

function getTopProduct() {
  return db.collection("orders").get()
    .then(snapshot => {
      const productCounts = {};
      snapshot.docs.forEach(doc => {
        const items = (doc.data().items || []);
        items.forEach(item => {
          const productId = item.id || item.productId;
          if (!productId) return;
          productCounts[productId] = (productCounts[productId] || 0) + (item.qty || item.quantity || 1);
        });
      });
      const keys = Object.keys(productCounts);
      if (!keys.length) return "None";
      const topProductId = keys.reduce((a, b) => productCounts[a] > productCounts[b] ? a : b, keys[0]);
      return db.collection("products").doc(topProductId).get()
        .then(doc => (doc.exists && doc.data().name) ? doc.data().name : "N/A");
    });
}

// --------------------------------------
// 👥 User Management CRUD Operations
// --------------------------------------
function getAllUsers() {
  return db.collection("users").orderBy("createdAt", "desc").get();
}

function updateUser(userId, updatedData) {
  return db.collection("users").doc(userId).update(updatedData);
}

function deleteUser(userId) {
  return db.collection("users").doc(userId).delete();
}

// --------------------------------------
// 🧾 Display Functions (Products + Orders)
// --------------------------------------
function displayAdminProducts(products) {
  const tableBody = document.querySelector("#products-table tbody");
  if (!tableBody) return;
  tableBody.innerHTML = "";

  products.forEach(doc => {
    const product = doc.data();
    tableBody.innerHTML += `
      <tr>
        <td><img src="${product.imageUrl || 'images/placeholder.png'}" alt="${product.name}" style="width: 50px; height: 50px; object-fit: cover;"></td>
        <td>${product.name}</td>
        <td>$${product.price}</td>
        <td>${product.category}</td>
        <td>
          <button class="btn edit-btn" data-id="${doc.id}">Edit</button>
          <button class="btn delete-btn" data-id="${doc.id}">Delete</button>
        </td>
      </tr>
    `;
  });

  document.querySelectorAll("#products-table .edit-btn").forEach(btn => {
    btn.addEventListener("click", (e) => {
      const productId = e.target.dataset.id;
      const product = products.find(doc => doc.id === productId).data();
      document.getElementById("edit-product-name").value = product.name || "";
      document.getElementById("edit-product-price").value = product.price || "";
      document.getElementById("edit-product-category").value = product.category || "";
      document.getElementById("edit-product-description").value = product.description || "";
      document.getElementById("edit-product-form").dataset.productId = productId;
      document.getElementById("edit-product-modal").classList.remove("hidden");
    });
  });

  document.querySelectorAll(".delete-btn").forEach(btn => {
    btn.addEventListener("click", (e) => {
      const productId = e.target.dataset.id;
      if (confirm("Are you sure you want to delete this product?")) {
        deleteProduct(productId)
          .then(() => {
            loadAdminProducts();
            loadDashboardData();
          })
          .catch(console.error);
      }
    });
  });
}

function displayAdminOrders(orders) {
  const tableBody = document.querySelector("#orders-table tbody");
  if (!tableBody) return;
  tableBody.innerHTML = "";

  orders.forEach(doc => {
    const order = doc.data();
    const date = order.createdAt ? order.createdAt.toDate().toLocaleDateString() : "N/A";
    tableBody.innerHTML += `
      <tr>
        <td>${doc.id}</td>
        <td>${order.shipping?.email || "N/A"}</td>
        <td>$${((order.total || 0) / 100).toFixed(2)}</td>
        <td>
          <select class="status-select" data-id="${doc.id}">
            ${["pending", "processing", "shipped", "completed", "cancelled"].map(
              s => `<option value="${s}" ${order.status === s ? "selected" : ""}>${s}</option>`
            ).join("")}
          </select>
        </td>
        <td>${date}</td>
      </tr>
    `;
  });

  document.querySelectorAll(".status-select").forEach(select => {
    select.addEventListener("change", (e) => {
      const orderId = e.target.dataset.id;
      const newStatus = e.target.value;
      updateOrderStatus(orderId, newStatus)
        .then(loadDashboardData)
        .catch(console.error);
    });
  });
}

function displayAdminUsers(users) {
  const tableBody = document.querySelector("#users-table tbody");
  if (!tableBody) return;
  tableBody.innerHTML = "";

  users.forEach(doc => {
    const user = doc.data();
    tableBody.innerHTML += `
      <tr>
        <td>${user.name || "N/A"}</td>
        <td>${user.email || "N/A"}</td>
        <td>${user.role || "user"}</td>
        <td>
          <button class="btn edit-btn" data-id="${doc.id}">Edit</button>
          <button class="btn delete-btn" data-id="${doc.id}">Delete</button>
        </td>
      </tr>
    `;
  });

  document.querySelectorAll("#users-table .edit-btn").forEach(btn => {
    btn.addEventListener("click", (e) => {
      const userId = e.target.dataset.id;
      const user = users.find(doc => doc.id === userId).data();
      document.getElementById("edit-user-name").value = user.name || "";
      document.getElementById("edit-user-email").value = user.email || "";
      document.getElementById("edit-user-role").value = user.role || "user";
      document.getElementById("edit-user-form").dataset.userId = userId;
      document.getElementById("edit-user-modal").classList.remove("hidden");
    });
  });

  document.querySelectorAll("#users-table .delete-btn").forEach(btn => {
    btn.addEventListener("click", (e) => {
      const userId = e.target.dataset.id;
      if (confirm("Are you sure you want to delete this user?")) {
        deleteUser(userId).catch(console.error);
      }
    });
  });
}

// --------------------------------------
// 📈 Load Dashboard Data
// --------------------------------------
function loadDashboardData() {
  Promise.all([
    getTotalSales(),
    getTotalUsers(),
    getTotalProducts(),
    getTotalOrders(),
    getMonthlyRevenue(),
    getNewUsers(),
    getTopProduct(),
  ]).then(([totalSales, totalUsers, totalProducts, totalOrders, monthlyRevenue, newUsers, topProduct]) => {
    document.getElementById("total-sales").textContent = `$${totalSales.toFixed(2)}`;
    document.getElementById("total-users").textContent = totalUsers;
    document.getElementById("total-products").textContent = totalProducts;
    document.getElementById("total-orders").textContent = totalOrders;
    document.getElementById("monthly-revenue").textContent = `$${monthlyRevenue.toFixed(2)}`;
    document.getElementById("new-users").textContent = newUsers;
    document.getElementById("avg-order-value").textContent =
      totalOrders > 0 ? `$${(totalSales / totalOrders).toFixed(2)}` : "$0";
    document.getElementById("top-product").textContent = topProduct;
  }).catch(console.error);
}

// --------------------------------------
// 📦 Load Data for Dashboard Tables with Real-time Updates
// --------------------------------------
function loadAdminProducts() {
  db.collection("products").orderBy("createdAt", "desc").onSnapshot(snapshot => {
    displayAdminProducts(snapshot.docs);
    loadDashboardData(); // Update analytics on changes
  }, console.error);
}

function loadAdminOrders() {
  db.collection("orders").orderBy("createdAt", "desc").onSnapshot(snapshot => {
    displayAdminOrders(snapshot.docs);
    loadDashboardData(); // Update analytics on changes
  }, console.error);
}

function loadAdminUsers() {
  db.collection("users").orderBy("createdAt", "desc").onSnapshot(snapshot => {
    displayAdminUsers(snapshot.docs);
    loadDashboardData(); // Update analytics on changes
  }, console.error);
}

// --------------------------------------
// 🧭 Navigation Logic
// --------------------------------------
function showSection(sectionId) {
  // Hide all sections
  const sections = document.querySelectorAll("main section");
  sections.forEach(section => section.classList.add("hidden"));

  // Show selected section
  document.getElementById(sectionId).classList.remove("hidden");

  // Update active link
  const links = document.querySelectorAll(".sidebar ul li a");
  links.forEach(link => link.classList.remove("active"));
  document.getElementById(sectionId.replace("-section", "-link")).classList.add("active");
}

// --------------------------------------
// 🚪 Logout and Navigation
// --------------------------------------
document.addEventListener("DOMContentLoaded", () => {
  const logoutBtn = document.getElementById("logout-link");
  if (logoutBtn) {
    logoutBtn.addEventListener("click", () => {
      auth.signOut().then(() => {
        window.location.href = "admin_login.html";
      });
    });
  }

  // Navigation event listeners
  document.getElementById("dashboard-link").addEventListener("click", () => showSection("dashboard-section"));
  document.getElementById("manage-products-link").addEventListener("click", () => showSection("manage-products-section"));
  document.getElementById("manage-users-link").addEventListener("click", () => showSection("manage-users-section"));
  document.getElementById("view-orders-link").addEventListener("click", () => showSection("view-orders-section"));
  document.getElementById("analytics-link").addEventListener("click", () => showSection("analytics-section"));

  // Handle login form submission
  const loginForm = document.getElementById("admin-login-form");
  if (loginForm) {
    loginForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const email = document.getElementById("admin-email").value;
      const password = document.getElementById("admin-password").value;

      auth.signInWithEmailAndPassword(email, password)
        .then((userCred) => {
          const user = userCred.user;
          if (user.email === adminEmail) {
            // Login successful, auth state change will handle UI
          } else {
            document.getElementById("errorMsg").textContent = "Access denied: not an admin.";
            auth.signOut();
          }
        })
        .catch((error) => {
          document.getElementById("errorMsg").textContent = error.message;
        });
    });
  }

  // Add product modal
  const addProductBtn = document.getElementById("add-product-btn");
  const seedProductsBtn = document.getElementById("seed-products-btn");
  const addProductModal = document.getElementById("add-product-modal");
  const closeModal = addProductModal.querySelector(".close");

  addProductBtn.addEventListener("click", () => addProductModal.classList.remove("hidden"));
  closeModal.addEventListener("click", () => addProductModal.classList.add("hidden"));

  // Seed initial storefront products into Firestore
  if (seedProductsBtn) {
    seedProductsBtn.addEventListener("click", () => {
      seedProductsBtn.disabled = true;
      seedProductsBtn.textContent = "Seeding...";
      seedIndexProducts()
        .then(() => {
          alert("Index products have been seeded/updated in Firestore.");
        })
        .catch((err) => {
          console.error("Error seeding products:", err);
          alert("Failed to seed products: " + (err.message || err));
        })
        .finally(() => {
          seedProductsBtn.disabled = false;
          seedProductsBtn.textContent = "Seed Index Products";
        });
    });
  }

  // Add product form
  document.getElementById("add-product-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const submitBtn = e.target.querySelector('button[type="submit"]');
    const originalText = submitBtn.textContent;
    
    try {
      submitBtn.disabled = true;
      submitBtn.textContent = 'Adding Product...';
      
      const formData = new FormData(e.target);
      const productData = {
        name: formData.get("name"),
        price: parseFloat(formData.get("price")),
        category: formData.get("category"),
        description: formData.get("description"),
      };
      const imageFile = formData.get("image");

      if (!productData.name || !productData.price || !productData.category) {
        alert('Please fill in all required fields (name, price, category)');
        submitBtn.disabled = false;
        submitBtn.textContent = originalText;
        return;
      }

      await addProduct(productData, imageFile);
      
      e.target.reset();
      addProductModal.classList.add("hidden");
      alert('Product added successfully!');
      loadAdminProducts(); // Refresh the products list
      loadDashboardData(); // Update dashboard stats
    } catch (error) {
      console.error('Error adding product:', error);
      alert('Error adding product: ' + (error.message || error));
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = originalText;
    }
  });

  // Edit user modal
  const editUserModal = document.getElementById("edit-user-modal");
  const closeEditModal = editUserModal.querySelector(".close");

  closeEditModal.addEventListener("click", () => editUserModal.classList.add("hidden"));

  // Edit user form
  document.getElementById("edit-user-form").addEventListener("submit", (e) => {
    e.preventDefault();
    const formData = new FormData(e.target);
    const userId = e.target.dataset.userId;
    const updatedData = {
      name: formData.get("name"),
      email: formData.get("email"),
      role: formData.get("role"),
    };

    updateUser(userId, updatedData)
      .then(() => {
        editUserModal.classList.add("hidden");
      })
      .catch(console.error);
  });

  // Edit product modal
  const editProductModal = document.getElementById("edit-product-modal");
  const closeEditProductModal = editProductModal.querySelector(".close");

  closeEditProductModal.addEventListener("click", () => editProductModal.classList.add("hidden"));

  // Edit product form
  document.getElementById("edit-product-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const submitBtn = e.target.querySelector('button[type="submit"]');
    const originalText = submitBtn.textContent;

    try {
      submitBtn.disabled = true;
      submitBtn.textContent = 'Updating Product...';

      const formData = new FormData(e.target);
      const productId = e.target.dataset.productId;
      const updatedData = {
        name: formData.get("name"),
        price: parseFloat(formData.get("price")),
        category: formData.get("category"),
        description: formData.get("description"),
        updatedAt: firebase.firestore.FieldValue.serverTimestamp(),
      };

      const imageFile = formData.get("image");
      if (imageFile && imageFile.size > 0) {
        try {
          if (!imageFile.type.startsWith('image/')) {
            throw new Error('Please select an image file');
          }
          if (imageFile.size > 5 * 1024 * 1024) {
            throw new Error('Image size must be less than 5MB');
          }
          updatedData.imageUrl = await fileToBase64(imageFile);
          updatedData.image = updatedData.imageUrl;
        } catch (error) {
          console.error('Error processing image:', error);
          alert('Error processing image: ' + (error.message || error));
          submitBtn.disabled = false;
          submitBtn.textContent = originalText;
          return;
        }
      }

      if (!updatedData.name || !updatedData.price || !updatedData.category) {
        alert('Please fill in all required fields (name, price, category)');
        submitBtn.disabled = false;
        submitBtn.textContent = originalText;
        return;
      }

      await updateProduct(productId, updatedData);

      editProductModal.classList.add("hidden");
      alert('Product updated successfully!');
      loadAdminProducts(); // Refresh the products list
      loadDashboardData(); // Update dashboard stats
    } catch (error) {
      console.error('Error updating product:', error);
      alert('Error updating product: ' + (error.message || error));
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = originalText;
    }
  });
});
