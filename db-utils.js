// db-utils.js - Database utility functions for Firebase Firestore
import { db, auth } from './firebase.js';
import { collection, doc, getDoc, getDocs, addDoc, updateDoc, deleteDoc, setDoc, query, where, orderBy, limit, onSnapshot } from "https://www.gstatic.com/firebasejs/12.4.0/firebase-firestore.js";

// ==================== ADMIN CHECK ====================

// Check if current user is admin
export async function isUserAdmin() {
  try {
    const user = auth.currentUser;
    if (!user) return false;

    const idTokenResult = await user.getIdTokenResult();
    return idTokenResult.claims.admin === true;
  } catch (error) {
    console.error('Error checking admin status:', error);
    return false;
  }
}

// ==================== PRODUCTS ====================

// Get all products
export async function getProducts(category = null, limitCount = null) {
  try {
    let q = collection(db, 'products');
    if (category) {
      q = query(q, where('category', '==', category));
    }
    // Order by creation date (newest first) if no category filter
    if (!category) {
      q = query(q, orderBy('createdAt', 'desc'));
    }
    if (limitCount) {
      q = query(q, limit(limitCount));
    }
    const querySnapshot = await getDocs(q);
    return querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
  } catch (error) {
    console.error('Error getting products:', error);
    // If orderBy fails (no index), try without it
    try {
      let q = collection(db, 'products');
      if (category) {
        q = query(q, where('category', '==', category));
      }
      if (limitCount) {
        q = query(q, limit(limitCount));
      }
      const querySnapshot = await getDocs(q);
      return querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    } catch (fallbackError) {
      console.error('Error getting products (fallback):', fallbackError);
      return [];
    }
  }
}

// Get single product
export async function getProduct(productId) {
  try {
    const docRef = doc(db, 'products', productId);
    const docSnap = await getDoc(docRef);
    if (docSnap.exists()) {
      return { id: docSnap.id, ...docSnap.data() };
    }
    return null;
  } catch (error) {
    console.error('Error getting product:', error);
    return null;
  }
}

// Add new product (admin only)
export async function addProduct(productData) {
  try {
    const docRef = await addDoc(collection(db, 'products'), {
      ...productData,
      createdAt: new Date(),
      updatedAt: new Date()
    });
    return docRef.id;
  } catch (error) {
    console.error('Error adding product:', error);
    throw error;
  }
}

// Update product (admin only)
export async function updateProduct(productId, updateData) {
  try {
    // Check if user is admin
    const isAdmin = await isUserAdmin();
    if (!isAdmin) {
      throw new Error('Admin access required to update products');
    }

    const docRef = doc(db, 'products', productId);
    await updateDoc(docRef, {
      ...updateData,
      updatedAt: new Date()
    });
    return true;
  } catch (error) {
    console.error('Error updating product:', error);
    throw error;
  }
}

// Delete product (admin only)
export async function deleteProduct(productId) {
  try {
    // Check if user is admin
    const isAdmin = await isUserAdmin();
    if (!isAdmin) {
      throw new Error('Admin access required to delete products');
    }

    await deleteDoc(doc(db, 'products', productId));
    return true;
  } catch (error) {
    console.error('Error deleting product:', error);
    throw error;
  }
}

// ==================== CATEGORIES ====================

// Get all categories
export async function getCategories() {
  try {
    const querySnapshot = await getDocs(collection(db, 'categories'));
    return querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
  } catch (error) {
    console.error('Error getting categories:', error);
    return [];
  }
}

// Add category (admin only)
export async function addCategory(name) {
  try {
    // Check if user is admin
    const isAdmin = await isUserAdmin();
    if (!isAdmin) {
      throw new Error('Admin access required to add categories');
    }

    const docRef = await addDoc(collection(db, 'categories'), {
      name,
      createdAt: new Date()
    });
    return docRef.id;
  } catch (error) {
    console.error('Error adding category:', error);
    throw error;
  }
}

// ==================== USERS ====================

// Get current user data
export async function getCurrentUserData() {
  try {
    const user = auth.currentUser;
    if (!user) return null;

    const docRef = doc(db, 'users', user.uid);
    const docSnap = await getDoc(docRef);
    if (docSnap.exists()) {
      return { id: docSnap.id, ...docSnap.data() };
    }
    // Create user document if it doesn't exist
    const userData = {
      name: user.displayName || '',
      email: user.email,
      address: '',
      cart: [],
      orders: [],
      createdAt: new Date()
    };
    await setDoc(docRef, userData);
    return { id: user.uid, ...userData };
  } catch (error) {
    console.error('Error getting user data:', error);
    return null;
  }
}

// Update user profile
export async function updateUserProfile(updateData) {
  try {
    const user = auth.currentUser;
    if (!user) throw new Error('No authenticated user');

    const docRef = doc(db, 'users', user.uid);
    await setDoc(docRef, {
      ...updateData,
      updatedAt: new Date()
    }, { merge: true });
    return true;
  } catch (error) {
    console.error('Error updating user profile:', error);
    throw error;
  }
}

// Upload profile picture (using base64 encoding for local storage)
export async function uploadProfilePicture(file) {
  try {
    const user = auth.currentUser;
    if (!user) throw new Error('No authenticated user');

    // Convert file to base64
    const base64String = await fileToBase64(file);

    // Store in localStorage for immediate access
    localStorage.setItem(`profilePicture_${user.uid}`, base64String);

    // Update user profile with base64 data
    await updateUserProfile({ profilePicture: base64String });

    return base64String;
  } catch (error) {
    console.error('Error uploading profile picture:', error);
    throw error;
  }
}

// Helper function to convert file to base64
function fileToBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => resolve(reader.result);
    reader.onerror = error => reject(error);
  });
}

// Delete profile picture
export async function deleteProfilePicture() {
  try {
    const user = auth.currentUser;
    if (!user) throw new Error('No authenticated user');

    // Remove from localStorage
    localStorage.removeItem(`profilePicture_${user.uid}`);

    // Remove picture data from user profile
    await updateUserProfile({ profilePicture: null });

    return true;
  } catch (error) {
    console.error('Error deleting profile picture:', error);
    throw error;
  }
}

// ==================== CART ====================

// Save cart to Firestore
export async function saveCart(cartItems) {
  try {
    const user = auth.currentUser;
    if (!user) throw new Error('No authenticated user');

    const docRef = doc(db, 'users', user.uid);
    await updateDoc(docRef, {
      cart: cartItems,
      updatedAt: new Date()
    });
    return true;
  } catch (error) {
    console.error('Error saving cart:', error);
    throw error;
  }
}

// Load cart from Firestore
export async function loadCart() {
  try {
    const userData = await getCurrentUserData();
    return userData ? userData.cart || [] : [];
  } catch (error) {
    console.error('Error loading cart:', error);
    return [];
  }
}

// ==================== ORDERS ====================

// Create new order
export async function createOrder(orderData) {
  try {
    const user = auth.currentUser;
    if (!user) throw new Error('No authenticated user');

    const order = {
      userId: user.uid,
      ...orderData,
      status: 'pending',
      createdAt: new Date()
    };

    const docRef = await addDoc(collection(db, 'orders'), order);

    // Update user's orders array
    const userData = await getCurrentUserData();
    const updatedOrders = [...(userData.orders || []), docRef.id];
    await updateDoc(doc(db, 'users', user.uid), { orders: updatedOrders });

    return docRef.id;
  } catch (error) {
    console.error('Error creating order:', error);
    throw error;
  }
}

// Get user's orders
export async function getUserOrders() {
  try {
    const user = auth.currentUser;
    if (!user) return [];

    const q = query(collection(db, 'orders'), where('userId', '==', user.uid), orderBy('createdAt', 'desc'));
    const querySnapshot = await getDocs(q);
    return querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
  } catch (error) {
    console.error('Error getting user orders:', error);
    return [];
  }
}

// Get all orders (admin only)
export async function getAllOrders() {
  try {
    const q = query(collection(db, 'orders'), orderBy('createdAt', 'desc'));
    const querySnapshot = await getDocs(q);
    return querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
  } catch (error) {
    console.error('Error getting all orders:', error);
    return [];
  }
}

// Update order status (admin only)
export async function updateOrderStatus(orderId, status) {
  try {
    const docRef = doc(db, 'orders', orderId);
    await updateDoc(docRef, {
      status,
      updatedAt: new Date()
    });
    return true;
  } catch (error) {
    console.error('Error updating order status:', error);
    throw error;
  }
}

// ==================== ADMIN FUNCTIONS ====================

// Get all users (admin only)
export async function getAllUsers() {
  try {
    const querySnapshot = await getDocs(collection(db, 'users'));
    return querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
  } catch (error) {
    console.error('Error getting all users:', error);
    return [];
  }
}

// Reduce product stock
export async function reduceProductStock(productId, quantity) {
  try {
    const product = await getProduct(productId);
    if (!product) throw new Error('Product not found');

    const newStock = (product.stock || 0) - quantity;
    if (newStock < 0) throw new Error('Insufficient stock');

    await updateProduct(productId, { stock: newStock });
    return true;
  } catch (error) {
    console.error('Error reducing stock:', error);
    throw error;
  }
}

// ==================== REAL-TIME LISTENERS ====================

// Listen to products changes
export function onProductsChange(callback) {
  return onSnapshot(collection(db, 'products'), (snapshot) => {
    const products = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    callback(products);
  });
}

// Listen to user data changes
export function onUserDataChange(callback) {
  const user = auth.currentUser;
  if (!user) return null;

  return onSnapshot(doc(db, 'users', user.uid), (doc) => {
    if (doc.exists()) {
      callback({ id: doc.id, ...doc.data() });
    }
  });
}

// Listen to orders changes (for user)
export function onUserOrdersChange(callback) {
  const user = auth.currentUser;
  if (!user) return null;

  const q = query(collection(db, 'orders'), where('userId', '==', user.uid), orderBy('createdAt', 'desc'));
  return onSnapshot(q, (snapshot) => {
    const orders = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    callback(orders);
  });
}
