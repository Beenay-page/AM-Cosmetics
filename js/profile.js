// Profile Page JavaScript - Fully Dynamic User Account Dashboard
import { onAuthStateChanged, updatePassword, deleteUser, signOut, reauthenticateWithCredential, EmailAuthProvider } from 'https://www.gstatic.com/firebasejs/12.4.0/firebase-auth.js';
import { doc, getDoc, updateDoc, deleteDoc, collection, query, where, orderBy, getDocs } from 'https://www.gstatic.com/firebasejs/12.4.0/firebase-firestore.js';
import { auth, db } from '../firebase.js';
import { updateUserProfile, uploadProfilePicture, deleteProfilePicture, onUserDataChange } from '../db-utils.js';

// ==================== DOM ELEMENTS ====================
const profileName = document.getElementById('profile-name');
const profileEmail = document.getElementById('profile-email');
const profileRole = document.getElementById('profile-role');
const profileAvatar = document.getElementById('profile-avatar');
const avatarLetter = document.getElementById('avatar-letter');
const avatarImage = document.getElementById('avatar-image');
const uploadAvatarBtn = document.getElementById('upload-avatar-btn');
const avatarInput = document.getElementById('avatar-input');

const totalOrders = document.getElementById('total-orders');
const totalSpent = document.getElementById('total-spent');
const memberSince = document.getElementById('member-since');

const editBtn = document.getElementById('edit-btn');
const saveBtn = document.getElementById('save-btn');
const cancelBtn = document.getElementById('cancel-btn');
const profileForm = document.getElementById('profile-form');
const formActions = document.getElementById('form-actions');

const changePasswordBtn = document.getElementById('change-password-btn');
const logoutBtn = document.getElementById('logout-btn');
const deleteAccountBtn = document.getElementById('delete-account-btn');

const passwordModal = document.getElementById('password-modal');
const deleteModal = document.getElementById('delete-modal');
const closePasswordModal = document.getElementById('close-password-modal');
const closeDeleteModal = document.getElementById('close-delete-modal');

const passwordForm = document.getElementById('password-form');
const confirmDeleteBtn = document.getElementById('confirm-delete');
const cancelDeleteBtn = document.getElementById('cancel-delete');

// State management
let currentUser = null;
let isEditMode = false;
let originalFormData = {};

// ==================== SESSION VALIDATION ====================
async function checkSession() {
    try {
        const response = await fetch('/.netlify/functions/validate-session');
        if (response.status === 401) {
            // Don't redirect immediately - wait for auth state to check if user is logged in via Firebase
            // Firebase Auth persistence should handle this
            console.warn('Session cookie expired, but checking Firebase Auth state...');
            return false;
        }
        return true;
    } catch (error) {
        console.error('Session validation failed:', error);
        // Don't redirect on network errors - let Firebase Auth handle it
        return false;
    }
}

// ==================== INITIALIZATION ====================
document.addEventListener('DOMContentLoaded', function() {
    setupEventListeners();
    // Check auth first, then session - Firebase Auth persistence will keep user logged in
    checkAuth();
});

function setupEventListeners() {
    // Avatar upload
    uploadAvatarBtn.addEventListener('click', () => avatarInput.click());
    avatarInput.addEventListener('change', handleAvatarUpload);

    // Edit profile
    editBtn.addEventListener('click', toggleEditMode);
    saveBtn.addEventListener('click', saveProfile);
    cancelBtn.addEventListener('click', cancelEdit);

    // Password modal
    changePasswordBtn.addEventListener('click', () => {
        passwordModal.style.display = 'block';
    });
    closePasswordModal.addEventListener('click', () => {
        passwordModal.style.display = 'none';
        passwordForm.reset();
    });
    passwordForm.addEventListener('submit', handlePasswordChange);

    // Delete account
    deleteAccountBtn.addEventListener('click', () => {
        deleteModal.style.display = 'block';
    });
    closeDeleteModal.addEventListener('click', () => {
        deleteModal.style.display = 'none';
    });
    cancelDeleteBtn.addEventListener('click', () => {
        deleteModal.style.display = 'none';
    });
    confirmDeleteBtn.addEventListener('click', handleDeleteAccount);

    // Logout
    logoutBtn.addEventListener('click', handleLogout);

    // Close modals on outside click
    window.addEventListener('click', (e) => {
        if (e.target === passwordModal) {
            passwordModal.style.display = 'none';
            passwordForm.reset();
        }
        if (e.target === deleteModal) {
            deleteModal.style.display = 'none';
        }
    });
}

// ==================== AUTHENTICATION ====================
function checkAuth() {
    // Wait for auth state to be determined (Firebase persists auth state automatically)
    onAuthStateChanged(auth, async (user) => {
        if (user) {
            currentUser = user;
            
            // Re-establish session cookie if needed (Firebase Auth is valid, but session cookie might be expired)
            try {
                const idToken = await user.getIdToken();
                await fetch('/.netlify/functions/session', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ idToken }),
                });
                console.log('✅ Session cookie re-established');
            } catch (error) {
                console.warn('⚠️ Could not re-establish session cookie, but user is authenticated:', error);
            }
            
            loadUserProfile(user);
            loadUserOrders(user.uid);

            // Listen for real-time user data changes
            onUserDataChange((userData) => {
                if (userData) {
                    displayUserData(user, userData);
                }
            });
        } else {
            // Only redirect if we're sure there's no user (after auth state is determined)
            // Give Firebase a moment to restore the session
            setTimeout(() => {
                if (!auth.currentUser) {
                    window.location.href = 'login_signup.html';
                }
            }, 1000);
        }
    }, (error) => {
        console.error('Auth state error:', error);
        // Only redirect on actual auth errors, not on initial load
        if (error.code !== 'auth/network-request-failed') {
            window.location.href = 'login_signup.html';
        }
    });
}

// ==================== PROFILE LOADING ====================
async function loadUserProfile(user) {
    try {
        console.log('Loading user profile for:', user.uid, user.email);
        const userRef = doc(db, 'users', user.uid);
        const docSnap = await getDoc(userRef);

        if (docSnap.exists()) {
            console.log('User document exists:', docSnap.data());
            const userData = docSnap.data();
            displayUserData(user, userData);
        } else {
            console.log('User document does not exist, creating initial data');
            // Create initial user document
            const initialData = {
                firstName: user.displayName ? user.displayName.split(' ')[0] : '',
                lastName: user.displayName ? user.displayName.split(' ').slice(1).join(' ') : '',
                email: user.email,
                role: 'Customer',
                phone: '',
                city: '',
                address: '',
                createdAt: new Date()
            };
            await updateUserProfile(initialData);
            displayUserData(user, initialData);
        }
    } catch (error) {
        console.error('Error loading user profile:', error);
        console.error('Error details:', error.code, error.message);
        showToast(`Error loading profile data: ${error.message}`, 'error');
    }
}

function displayUserData(user, userData) {
    // Display basic info
    const firstName = userData.firstName || '';
    const lastName = userData.lastName || '';
    const fullName = `${firstName} ${lastName}`.trim() || 'User';

    profileName.textContent = fullName;
    profileEmail.textContent = user.email;
    profileRole.textContent = userData.role || 'Customer';

    // Set avatar - check both Firestore data and localStorage
    const profilePicture = userData.profilePicture || localStorage.getItem(`profilePicture_${user.uid}`);

    if (profilePicture) {
        // Check if it's a base64 data URL
        if (profilePicture.startsWith('data:image/')) {
            avatarImage.src = profilePicture;
            avatarImage.onload = () => {
                avatarImage.style.display = 'block';
                avatarLetter.style.display = 'none';
            };
            avatarImage.onerror = () => {
                console.error('Failed to load profile picture:', profilePicture);
                avatarLetter.textContent = fullName.charAt(0).toUpperCase();
                avatarImage.style.display = 'none';
                avatarLetter.style.display = 'block';
            };
        } else {
            // Fallback for any other format
            avatarLetter.textContent = fullName.charAt(0).toUpperCase();
            avatarImage.style.display = 'none';
            avatarLetter.style.display = 'block';
        }
    } else {
        avatarLetter.textContent = fullName.charAt(0).toUpperCase();
        avatarImage.style.display = 'none';
        avatarLetter.style.display = 'block';
    }

    // Calculate member since
    const createdAt = userData.createdAt;
    if (createdAt) {
        const date = createdAt.toDate ? createdAt.toDate() : new Date(createdAt);
        memberSince.textContent = date.getFullYear();
    }

    // Populate form fields
    document.getElementById('first-name').value = firstName;
    document.getElementById('last-name').value = lastName;
    document.getElementById('email').value = user.email;
    document.getElementById('phone').value = userData.phone || '';
    document.getElementById('city').value = userData.city || '';
    document.getElementById('address').value = userData.address || '';

    // Store original data for cancel operation
    originalFormData = {
        firstName,
        lastName,
        phone: userData.phone || '',
        city: userData.city || '',
        address: userData.address || ''
    };
}

// ==================== AVATAR UPLOAD ====================
async function handleAvatarUpload(event) {
    const file = event.target.files[0];
    if (!file) return;

    // Validate file
    if (!file.type.startsWith('image/')) {
        showToast('Please select an image file', 'error');
        return;
    }

    if (file.size > 5 * 1024 * 1024) { // 5MB limit
        showToast('Image size must be less than 5MB', 'error');
        return;
    }

    try {
        uploadAvatarBtn.disabled = true;
        showToast('Uploading profile picture...', 'info');

        const url = await uploadProfilePicture(file);
        console.log('Profile picture uploaded successfully, URL:', url);

        // Directly update the avatar display
        avatarImage.src = url;
        avatarImage.onload = () => {
            avatarImage.style.display = 'block';
            avatarLetter.style.display = 'none';
            console.log('Avatar image displayed successfully');
        };
        avatarImage.onerror = () => {
            console.error('Failed to load uploaded profile picture:', url);
            showToast('Error displaying profile picture', 'error');
        };

        // Also reload user profile data for consistency
        await loadUserProfile(currentUser);

        showToast('Profile picture updated successfully!', 'success');
    } catch (error) {
        console.error('Error uploading avatar:', error);
        showToast('Error uploading profile picture', 'error');
    } finally {
        uploadAvatarBtn.disabled = false;
        avatarInput.value = ''; // Reset input
    }
}

// ==================== EDIT MODE ====================
function toggleEditMode() {
    const inputs = profileForm.querySelectorAll('input, textarea');

    if (isEditMode) {
        cancelEdit();
    } else {
        // Enter edit mode
        inputs.forEach(input => {
            if (input.name !== 'email') { // Email is always readonly
                input.removeAttribute('readonly');
            }
        });
        formActions.style.display = 'flex';
        editBtn.textContent = 'Cancel';
        editBtn.classList.add('cancel-mode');
        isEditMode = true;
    }
}

// ==================== PROFILE VALIDATION ====================
function validateProfileForm() {
    const errors = {};
    const firstName = document.getElementById('first-name').value.trim();
    const lastName = document.getElementById('last-name').value.trim();
    const phone = document.getElementById('phone').value.trim();
    const city = document.getElementById('city').value.trim();

    // Clear previous errors
    document.querySelectorAll('.form-group').forEach(group => {
        group.classList.remove('error');
    });
    document.querySelectorAll('.error-message').forEach(msg => {
        msg.textContent = '';
    });

    // Validation
    if (!firstName) {
        errors.firstName = 'First name is required';
    }
    if (!lastName) {
        errors.lastName = 'Last name is required';
    }
    if (phone && !/^[+]?[\d\s-()]+$/.test(phone)) {
        errors.phone = 'Invalid phone number format';
    }
    if (city && city.length < 2) {
        errors.city = 'City name must be at least 2 characters';
    }

    // Display errors
    if (Object.keys(errors).length > 0) {
        Object.entries(errors).forEach(([field, message]) => {
            const input = document.getElementById(field.replace(/([A-Z])/g, '-$1').toLowerCase());
            const errorEl = document.getElementById(`${field}-error`);
            if (input) {
                input.parentElement.classList.add('error');
                if (errorEl) errorEl.textContent = message;
            }
        });
        return false;
    }

    return true;
}

// ==================== SAVE PROFILE ====================
async function saveProfile() {
    if (!validateProfileForm()) {
        showToast('Please fix the errors in your form', 'error');
        return;
    }

    try {
        saveBtn.disabled = true;
        showToast('Saving changes...', 'info');

        const updatedData = {
            firstName: document.getElementById('first-name').value.trim(),
            lastName: document.getElementById('last-name').value.trim(),
            phone: document.getElementById('phone').value.trim(),
            city: document.getElementById('city').value.trim(),
            address: document.getElementById('address').value.trim()
        };

        await updateUserProfile(updatedData);
        
        // Update display
        const fullName = `${updatedData.firstName} ${updatedData.lastName}`;
        profileName.textContent = fullName;
        avatarLetter.textContent = fullName.charAt(0).toUpperCase();

        // Update original data
        originalFormData = updatedData;

        showToast('Profile updated successfully!', 'success');
        cancelEdit();
    } catch (error) {
        console.error('Error saving profile:', error);
        showToast('Error saving profile', 'error');
    } finally {
        saveBtn.disabled = false;
    }
}

// ==================== CANCEL EDIT ====================
function cancelEdit() {
    const inputs = profileForm.querySelectorAll('input, textarea');
    inputs.forEach(input => {
        input.setAttribute('readonly', '');
    });
    
    // Restore original values
    document.getElementById('first-name').value = originalFormData.firstName;
    document.getElementById('last-name').value = originalFormData.lastName;
    document.getElementById('phone').value = originalFormData.phone;
    document.getElementById('city').value = originalFormData.city;
    document.getElementById('address').value = originalFormData.address;

    formActions.style.display = 'none';
    editBtn.textContent = 'Edit';
    editBtn.classList.remove('cancel-mode');
    isEditMode = false;

    // Clear errors
    document.querySelectorAll('.form-group').forEach(group => {
        group.classList.remove('error');
    });
    document.querySelectorAll('.error-message').forEach(msg => {
        msg.textContent = '';
    });
}

// ==================== ORDERS LOADING ====================
async function loadUserOrders(userId) {
    try {
        const q = query(
            collection(db, 'orders'),
            where('userId', '==', userId),
            orderBy('createdAt', 'desc')
        );
        
        const querySnapshot = await getDocs(q);
        const userOrders = querySnapshot.docs.map(doc => ({
            id: doc.id,
            ...doc.data()
        }));

        // Update stats
        totalOrders.textContent = userOrders.length;
        
        const totalAmount = userOrders.reduce((sum, order) => {
            return sum + (order.total || 0);
        }, 0);
        totalSpent.textContent = formatCurrency(totalAmount);

        // Display recent orders (first 3)
        displayRecentOrders(userOrders.slice(0, 3));
    } catch (error) {
        console.error('Error loading orders:', error);
        showToast('Error loading order history', 'error');
    }
}

function displayRecentOrders(orders) {
    const recentOrdersDiv = document.getElementById('recent-orders');

    if (orders.length === 0) {
        recentOrdersDiv.innerHTML = `
            <div class="empty-state">
                <i class="fas fa-shopping-cart"></i>
                <p>No orders yet</p>
                <a href="products.html" class="btn">Start Shopping</a>
            </div>
        `;
        return;
    }

    const ordersHTML = orders.map(order => `
        <div class="order-item">
            <div class="order-header">
                <span class="order-id">Order #${order.id.slice(-8).toUpperCase()}</span>
                <span class="order-status status-${order.status || 'pending'}">${formatStatus(order.status || 'pending')}</span>
            </div>
            <div class="order-details">
                <span class="order-date">${formatDate(order.createdAt)}</span>
                <span class="order-total">${formatCurrency(order.total || 0)}</span>
            </div>
        </div>
    `).join('');

    recentOrdersDiv.innerHTML = ordersHTML;
}

// ==================== PASSWORD CHANGE ====================
async function handlePasswordChange(e) {
    e.preventDefault();

    const newPassword = document.getElementById('new-password').value;
    const confirmPassword = document.getElementById('confirm-password').value;

    // Validation
    if (newPassword !== confirmPassword) {
        showToast('New passwords do not match', 'error');
        return;
    }

    if (newPassword.length < 6) {
        showToast('Password must be at least 6 characters', 'error');
        return;
    }

    if (newPassword.length < 8) {
        showToast('Password should be at least 8 characters for better security', 'warning');
    }

    try {
        const user = auth.currentUser;
        if (!user) return;

        // Update password
        await updatePassword(user, newPassword);
        
        showToast('Password updated successfully! Please log in again.', 'success');
        passwordModal.style.display = 'none';
        passwordForm.reset();
        
        // Log out user after password change
        setTimeout(() => {
            handleLogout();
        }, 1500);
    } catch (error) {
        console.error('Error updating password:', error);
        let errorMessage = 'Error updating password';
        
        if (error.code === 'auth/requires-recent-login') {
            errorMessage = 'Please log out and log in again before changing your password for security reasons';
        } else if (error.code === 'auth/weak-password') {
            errorMessage = 'Password is too weak. Use a stronger password';
        }
        
        showToast(errorMessage, 'error');
    }
}

// ==================== ACCOUNT DELETION ====================
async function handleDeleteAccount() {
    const user = auth.currentUser;
    if (!user) return;

    try {
        confirmDeleteBtn.disabled = true;
        deleteModal.style.display = 'none';
        showToast('Deleting account...', 'info');

        // Delete user data from database
        const userRef = doc(db, 'users', user.uid);
        await deleteDoc(userRef);

        // Delete profile picture if exists
        try {
            await deleteProfilePicture();
        } catch (e) {
            console.log('No profile picture to delete');
        }

        // Delete authentication account
        await deleteUser(user);
        
        showToast('Account deleted successfully', 'success');
        
        // Redirect after a short delay
        setTimeout(() => {
            window.location.href = 'index.html';
        }, 1500);
    } catch (error) {
        console.error('Error deleting account:', error);
        let errorMessage = 'Error deleting account';
        
        if (error.code === 'auth/requires-recent-login') {
            errorMessage = 'Please log out and log in again before deleting your account';
        }
        
        showToast(errorMessage, 'error');
        confirmDeleteBtn.disabled = false;
    }
}

// ==================== LOGOUT ====================
async function handleLogout() {
    try {
        logoutBtn.disabled = true;
        showToast('Logging out...', 'info');
        
        await signOut(auth);
        
        showToast('Logged out successfully', 'success');
        
        // Redirect after a short delay
        setTimeout(() => {
            window.location.href = 'index.html';
        }, 1000);
    } catch (error) {
        console.error('Error logging out:', error);
        showToast('Error logging out', 'error');
        logoutBtn.disabled = false;
    }
}

// ==================== UTILITY FUNCTIONS ====================
function formatDate(timestamp) {
    if (!timestamp) return 'N/A';
    
    try {
        const date = timestamp.toDate ? timestamp.toDate() : new Date(timestamp);
        return date.toLocaleDateString('en-US', {
            year: 'numeric',
            month: 'short',
            day: 'numeric'
        });
    } catch (e) {
        return 'N/A';
    }
}

function formatCurrency(amount) {
    return `Rs. ${amount.toLocaleString('en-PK', {
        minimumFractionDigits: 0,
        maximumFractionDigits: 0
    })}`;
}

function formatStatus(status) {
    const statusMap = {
        'pending': 'Pending',
        'processing': 'Processing',
        'shipped': 'Shipped',
        'delivered': 'Delivered',
        'cancelled': 'Cancelled'
    };
    return statusMap[status] || 'Unknown';
}

function showToast(message, type = 'info') {
    const toast = document.getElementById('toast');
    const toastMessage = document.getElementById('toast-message');
    const toastIcon = toast.querySelector('i');

    toastMessage.textContent = message;

    // Update icon and style based on type
    toastIcon.className = '';
    switch(type) {
        case 'success':
            toastIcon.className = 'fas fa-check-circle';
            toast.style.background = '#4CAF50';
            break;
        case 'error':
            toastIcon.className = 'fas fa-exclamation-circle';
            toast.style.background = '#f44336';
            break;
        case 'warning':
            toastIcon.className = 'fas fa-exclamation-triangle';
            toast.style.background = '#ff9800';
            break;
        default:
            toastIcon.className = 'fas fa-info-circle';
            toast.style.background = '#2196F3';
    }

    toast.classList.add('show');

    setTimeout(() => {
        toast.classList.remove('show');
    }, 3000);
}
