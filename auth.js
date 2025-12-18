// auth.js - Firebase Authentication Flow
import { auth, db } from './firebase.js';
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  getIdToken
} from "https://www.gstatic.com/firebasejs/12.4.0/firebase-auth.js";
import { doc, setDoc } from "https://www.gstatic.com/firebasejs/12.4.0/firebase-firestore.js";

// --------------------------------------
// 🔐 Authentication + Session Helpers
// --------------------------------------

async function establishSession(user) {
  try {
    if (!user) return;
    const idToken = await getIdToken(user);
    await fetch('/.netlify/functions/session', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ idToken }),
    });
    console.log('✅ Server session cookie established');
  } catch (error) {
    console.error('❌ Failed to establish server session:', error);
  }
}

// Signup function
export async function signup(email, password) {
  try {
    const userCredential = await createUserWithEmailAndPassword(auth, email, password);
    const user = userCredential.user;

    // Create user document in Firestore
    await setDoc(doc(db, "users", user.uid), {
      email: user.email,
      name: user.email.split('@')[0], // Default name from email
      role: "user",
      createdAt: new Date(),
    });

    // Create Netlify session cookie for this new user
    await establishSession(user);

    console.log("✅ User signed up:", user.email);
    return { success: true, user };
  } catch (error) {
    console.error("❌ Signup error:", error.message);
    return { success: false, error: error.message };
  }
}

// Login function
export async function login(email, password) {
  try {
    const userCredential = await signInWithEmailAndPassword(auth, email, password);
    const user = userCredential.user;

    // Ensure Netlify session cookie is set for this login
    await establishSession(user);

    console.log("✅ User logged in:", user.email);
    return { success: true, user };
  } catch (error) {
    console.error("❌ Login error:", error.message);
    return { success: false, error: error.message };
  }
}

// Logout function
export async function logout() {
  try {
    await signOut(auth);
    console.log("✅ User logged out");
    return { success: true };
  } catch (error) {
    console.error("❌ Logout error:", error.message);
    return { success: false, error: error.message };
  }
}

// --------------------------------------
// 👤 Auth State Listener
// --------------------------------------
onAuthStateChanged(auth, async (user) => {
  if (user) {
    // User is signed in (either fresh login or restored from persistence)
    console.log("🔐 User is signed in:", user.email);
    sessionStorage.setItem('userUID', user.uid);
    sessionStorage.setItem('userEmail', user.email);

    // Automatically re-establish session cookie when user is restored from persistence
    // This ensures the user stays logged in across page refreshes and browser sessions
    try {
      await establishSession(user);
    } catch (error) {
      console.warn('⚠️ Could not re-establish session cookie, but user is authenticated:', error);
      // Don't block UI update if session cookie fails - Firebase Auth is still valid
    }

    // Update UI for logged-in user
    updateUIForLoggedInUser(user);
  } else {
    // User is signed out
    console.log("🔓 User is signed out");
    sessionStorage.removeItem('userUID');
    sessionStorage.removeItem('userEmail');

    // Update UI for logged-out user
    updateUIForLoggedOutUser();
  }
});

// --------------------------------------
// 🎨 UI Update Functions
// --------------------------------------
function updateUIForLoggedInUser(user) {
  // Hide login/signup buttons, show logout/profile
  const loginBtns = document.querySelectorAll('.login-btn, .signup-btn');
  const logoutBtns = document.querySelectorAll('.logout-btn');
  const profileLinks = document.querySelectorAll('.profile-link');

  loginBtns.forEach(btn => btn.style.display = 'none');
  logoutBtns.forEach(btn => btn.style.display = 'inline-block');
  profileLinks.forEach(link => link.style.display = 'inline-block');

  // Update user info if available
  const userEmailElements = document.querySelectorAll('.user-email');
  userEmailElements.forEach(el => el.textContent = user.email);
}

function updateUIForLoggedOutUser() {
  // Show login/signup buttons, hide logout/profile
  const loginBtns = document.querySelectorAll('.login-btn, .signup-btn');
  const logoutBtns = document.querySelectorAll('.logout-btn');
  const profileLinks = document.querySelectorAll('.profile-link');

  loginBtns.forEach(btn => btn.style.display = 'inline-block');
  logoutBtns.forEach(btn => btn.style.display = 'none');
  profileLinks.forEach(btn => btn.style.display = 'none');
}

// --------------------------------------
// 🔒 Authentication Guards
// --------------------------------------
export function requireAuth(callback) {
  const user = auth.currentUser;
  if (user) {
    callback(user);
  } else {
    showLoginModal();
  }
}

// Show login modal
function showLoginModal() {
  const modal = document.getElementById('auth-modal');
  if (modal) {
    modal.style.display = 'block';
  } else {
    //alert('Please log in to continue.');
  }
}

// Close login modal
export function closeAuthModal() {
  const modal = document.getElementById('auth-modal');
  if (modal) {
    modal.style.display = 'none';
  }
}

// --------------------------------------
// 📝 Helper Validation Functions (Modal)
// --------------------------------------

function validateModalEmail(input) {
  if (!input) return false;
  const raw = input.value || '';
  const email = raw.trim();
  input.setCustomValidity('');

  if (!email) {
    input.setCustomValidity('Email is required.');
    input.reportValidity();
    return false;
  }

  // Require a valid Gmail address (consistent with main login/signup)
  const gmailPattern = /^[^\s@]+@gmail\.com$/i;
  if (!gmailPattern.test(email)) {
    input.setCustomValidity('Email must be a valid Gmail address (e.g., example@gmail.com).');
    input.reportValidity();
    return false;
  }

  // Reserve "admin" for admin-only login page
  if (email.toLowerCase().includes('admin')) {
    input.setCustomValidity("You cannot use the word 'admin' in email here. Use the admin login page instead.");
    input.reportValidity();
    return false;
  }

  return true;
}

function validateModalPassword(input) {
  if (!input) return false;
  const password = (input.value || '').trim();
  input.setCustomValidity('');

  if (!password) {
    input.setCustomValidity('Password is required.');
    input.reportValidity();
    return false;
  }

  if (password.length < 6) {
    input.setCustomValidity('Password must be at least 6 characters.');
    input.reportValidity();
    return false;
  }

  return true;
}

// --------------------------------------
// 📝 Form Handlers
// --------------------------------------
document.addEventListener('DOMContentLoaded', () => {
  // Login form (modal on index.html)
  const loginForm = document.getElementById('login-form');
  if (loginForm) {
    loginForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const emailInput = document.getElementById('login-email');
      const passwordInput = document.getElementById('login-password');

      const emailValid = validateModalEmail(emailInput);
      const passwordValid = validateModalPassword(passwordInput);

      if (!emailValid || !passwordValid) {
        return;
      }

      const email = emailInput.value.trim();
      const password = passwordInput.value.trim();

      const result = await login(email, password);
      if (result.success) {
        closeAuthModal();
        //alert('Logged in successfully!');
      } else {
        //alert('Login failed: ' + result.error);
      }
    });
  }

  // Signup form (modal on index.html)
  const signupForm = document.getElementById('signup-form');
  if (signupForm) {
    signupForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const emailInput = document.getElementById('signup-email');
      const passwordInput = document.getElementById('signup-password');

      const emailValid = validateModalEmail(emailInput);
      const passwordValid = validateModalPassword(passwordInput);

      if (!emailValid || !passwordValid) {
        return;
      }

      const email = emailInput.value.trim();
      const password = passwordInput.value.trim();

      const result = await signup(email, password);
      if (result.success) {
        closeAuthModal();
        //alert('Signed up successfully!');
      } else {
        //alert('Signup failed: ' + result.error);
      }
    });
  }

  // Logout buttons
  const logoutBtns = document.querySelectorAll('.logout-btn');
  logoutBtns.forEach(btn => {
    btn.addEventListener('click', async () => {
      const result = await logout();
      if (result.success) {
        //alert('Logged out successfully!');
      } else {
        //  alert('Logout failed: ' + result.error);
      }
    });
  });

  // Modal close buttons
  const closeBtns = document.querySelectorAll('.auth-modal-close');
  closeBtns.forEach(btn => {
    btn.addEventListener('click', closeAuthModal);
  });

  // Switch between login and signup
  const showSignupLink = document.getElementById('show-signup');
  const showLoginLink = document.getElementById('show-login');

  if (showSignupLink) {
    showSignupLink.addEventListener('click', (e) => {
      e.preventDefault();
      document.getElementById('login-section').style.display = 'none';
      document.getElementById('signup-section').style.display = 'block';
    });
  }

  if (showLoginLink) {
    showLoginLink.addEventListener('click', (e) => {
      e.preventDefault();
      document.getElementById('signup-section').style.display = 'none';
      document.getElementById('login-section').style.display = 'block';
    });
  }
});
