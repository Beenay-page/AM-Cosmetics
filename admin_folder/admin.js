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
// 🧠 Admin Access Control
// --------------------------------------
auth.onAuthStateChanged((user) => {
  if (user && user.email === adminEmail) {
    console.log("✅ Admin verified:", user.email);
    // Hide login and show dashboard
    document.getElementById("admin-login-container").classList.add("hidden");
    document.getElementById("admin-dashboard-container").classList.remove("hidden");
    // Load all dashboard data
    loadDashboardData();
    loadAdminProducts();
    loadAdminOrders();
  } else {
    console.warn("⛔ Unauthorized access - showing login form");
    // Show login form
    document.getElementById("admin-login-container").classList.remove("hidden");
    document.getElementById("admin-dashboard-container").classList.add("hidden");
  }
});

// --------------------------------------
// 🛍️ Product CRUD Operations
// --------------------------------------
function addProduct(productData, imageFile) {
  return new Promise((resolve, reject) => {
    const imageRef = storage.ref().child(`products/${Date.now()}_${imageFile.name}`);
    imageRef.put(imageFile)
      .then(snapshot => snapshot.ref.getDownloadURL())
      .then(imageUrl => {
        return db.collection("products").add({
          ...productData,
          imageUrl,
          createdAt: firebase.firestore.FieldValue.serverTimestamp(),
        });
      })
      .then(resolve)
      .catch(reject);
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
function getTotalSales() {
  return db.collection("orders").where("status", "==", "completed").get()
    .then(snapshot => snapshot.docs.reduce((sum, doc) => sum + (doc.data().total || 0), 0));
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
    .where("status", "==", "completed")
    .where("createdAt", ">=", startOfMonth)
    .get()
    .then(snapshot => snapshot.docs.reduce((sum, doc) => sum + (doc.data().total || 0), 0));
}

function getNewUsers() {
  const now = new Date();
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
  return db.collection("users")
    .where("createdAt", ">=", startOfMonth)
    .get()
    .then(snapshot => snapshot.size);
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
        <td>${order.customerEmail || "N/A"}</td>
        <td>$${order.total || 0}</td>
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
  ]).then(([totalSales, totalUsers, totalProducts, totalOrders, monthlyRevenue, newUsers]) => {
    document.getElementById("total-sales").textContent = `$${totalSales.toFixed(2)}`;
    document.getElementById("total-users").textContent = totalUsers;
    document.getElementById("total-products").textContent = totalProducts;
    document.getElementById("total-orders").textContent = totalOrders;
    document.getElementById("monthly-revenue").textContent = `$${monthlyRevenue.toFixed(2)}`;
    document.getElementById("new-users").textContent = newUsers;
    document.getElementById("avg-order-value").textContent =
      totalOrders > 0 ? `$${(totalSales / totalOrders).toFixed(2)}` : "$0";
  }).catch(console.error);
}

// --------------------------------------
// 📦 Load Data for Dashboard Tables
// --------------------------------------
function loadAdminProducts() {
  getAllProducts()
    .then(snapshot => displayAdminProducts(snapshot.docs))
    .catch(console.error);
}

function loadAdminOrders() {
  getAllOrders()
    .then(snapshot => displayAdminOrders(snapshot.docs))
    .catch(console.error);
}

// --------------------------------------
// 🚪 Logout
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
});
