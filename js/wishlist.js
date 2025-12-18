import { auth } from '../firebase.js';
import { getCurrentUserData, updateUserProfile } from '../db-utils.js';
import { onAuthStateChanged } from 'https://www.gstatic.com/firebasejs/12.4.0/firebase-auth.js';

// Check session but don't redirect immediately - wait for Firebase Auth
async function checkSession() {
    try {
        const response = await fetch('/.netlify/functions/validate-session');
        if (response.status === 401) {
            // Don't redirect immediately - wait for Firebase Auth to restore session
            console.warn('Session cookie expired, checking Firebase Auth state...');
            return false;
        }
        return true;
    } catch (error) {
        console.error('Session validation failed (wishlist):', error);
        // Don't redirect on network errors - let Firebase Auth handle it
        return false;
    }
}

class WishlistManager {
    constructor() {
        this.wishlist = [];
        this.selectedItems = new Set();
        this.init();
    }

    async init() {
        // Wait for Firebase Auth to restore the session (persistence)
        onAuthStateChanged(auth, async (user) => {
            if (user) {
                // User is authenticated - re-establish session cookie if needed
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

                this.setupEventListeners();
                await this.loadWishlist();
                this.renderWishlist();
                this.updateWishlistStats();
            } else {
                // Only redirect if we're sure there's no user (after auth state is determined)
                setTimeout(() => {
                    if (!auth.currentUser) {
                        this.showToast('Please login to view your wishlist', 'error');
                        window.location.href = 'login_signup.html';
                    }
                }, 1000);
            }
        });
    }

    setupEventListeners() {
        // Select all button
        const selectAllBtn = document.getElementById('select-all-btn');
        if (selectAllBtn) {
            selectAllBtn.addEventListener('click', () => this.toggleSelectAll());
        }

        // Clear selected button
        const clearSelectedBtn = document.getElementById('clear-selected-btn');
        if (clearSelectedBtn) {
            clearSelectedBtn.addEventListener('click', () => this.removeSelectedItems());
        }

        // Add selected to cart button
        const addSelectedToCartBtn = document.getElementById('add-selected-to-cart-btn');
        if (addSelectedToCartBtn) {
            addSelectedToCartBtn.addEventListener('click', () => this.addSelectedToCart());
        }
    }

    async loadWishlist() {
        try {
            const userData = await getCurrentUserData();
            this.wishlist = userData ? userData.wishlist || [] : [];
        } catch (error) {
            console.error('Error loading wishlist:', error);
            this.showToast('Failed to load wishlist', 'error');
            this.wishlist = [];
        }
    }

    async saveWishlist() {
        try {
            await updateUserProfile({ wishlist: this.wishlist });
        } catch (error) {
            console.error('Error saving wishlist:', error);
            this.showToast('Failed to save wishlist', 'error');
        }
    }

    async addToWishlist(product) {
        if (!auth.currentUser) {
            this.showToast('Please login to add items to wishlist', 'error');
            return false;
        }

        // Check if item already exists
        const existingIndex = this.wishlist.findIndex(item => item.id === product.id);
        if (existingIndex >= 0) {
            this.showToast('Item already in wishlist');
            return false;
        }

        // Add to wishlist
        this.wishlist.push({
            ...product,
            addedAt: new Date()
        });

        await this.saveWishlist();
        this.renderWishlist();
        this.updateWishlistStats();
        this.showToast('Added to wishlist');
        return true;
    }

    async removeFromWishlist(productId) {
        const index = this.wishlist.findIndex(item => item.id === productId);
        if (index >= 0) {
            this.wishlist.splice(index, 1);
            await this.saveWishlist();
            this.renderWishlist();
            this.updateWishlistStats();
            this.showToast('Removed from wishlist');
            return true;
        }
        return false;
    }

    toggleSelectAll() {
        const checkboxes = document.querySelectorAll('.wishlist-item-checkbox');
        const allChecked = Array.from(checkboxes).every(cb => cb.checked);

        if (allChecked) {
            // Deselect all
            checkboxes.forEach(cb => {
                cb.checked = false;
                this.selectedItems.delete(cb.dataset.productId);
            });
        } else {
            // Select all
            checkboxes.forEach(cb => {
                cb.checked = true;
                this.selectedItems.add(cb.dataset.productId);
            });
        }

        this.updateActionButtons();
    }

    toggleItemSelection(productId, checked) {
        if (checked) {
            this.selectedItems.add(productId);
        } else {
            this.selectedItems.delete(productId);
        }
        this.updateActionButtons();
    }

    updateActionButtons() {
        const clearSelectedBtn = document.getElementById('clear-selected-btn');
        const addSelectedToCartBtn = document.getElementById('add-selected-to-cart-btn');

        const hasSelection = this.selectedItems.size > 0;

        if (clearSelectedBtn) {
            clearSelectedBtn.disabled = !hasSelection;
        }
        if (addSelectedToCartBtn) {
            addSelectedToCartBtn.disabled = !hasSelection;
        }
    }

    async removeSelectedItems() {
        if (this.selectedItems.size === 0) return;

        if (!confirm(`Remove ${this.selectedItems.size} item(s) from wishlist?`)) return;

        this.wishlist = this.wishlist.filter(item => !this.selectedItems.has(item.id));
        this.selectedItems.clear();

        await this.saveWishlist();
        this.renderWishlist();
        this.updateWishlistStats();
        this.updateActionButtons();
        this.showToast('Items removed from wishlist');
    }

    async addSelectedToCart() {
        if (this.selectedItems.size === 0) return;

        try {
            // Get current cart
            const userData = await getCurrentUserData();
            let cart = userData ? userData.cart || [] : [];

            // Add selected wishlist items to cart
            const selectedProducts = this.wishlist.filter(item => this.selectedItems.has(item.id));

            selectedProducts.forEach(product => {
                const existingIndex = cart.findIndex(item => item.id === product.id);
                if (existingIndex >= 0) {
                    cart[existingIndex].qty += 1;
                } else {
                    cart.push({ ...product, qty: 1 });
                }
            });

            // Save cart
            await updateUserProfile({ cart });

            // Optionally remove from wishlist
            if (confirm('Remove added items from wishlist?')) {
                this.wishlist = this.wishlist.filter(item => !this.selectedItems.has(item.id));
                await this.saveWishlist();
                this.renderWishlist();
                this.updateWishlistStats();
            }

            this.selectedItems.clear();
            this.updateActionButtons();
            this.showToast(`${selectedProducts.length} item(s) added to cart`);

            // Redirect to cart
            if (confirm('Go to cart?')) {
                window.location.href = 'cart.html';
            }
        } catch (error) {
            console.error('Error adding to cart:', error);
            this.showToast('Failed to add items to cart', 'error');
        }
    }

    renderWishlist() {
        const wishlistGrid = document.getElementById('wishlist-grid');
        const emptyWishlist = document.getElementById('empty-wishlist');

        if (!wishlistGrid || !emptyWishlist) return;

        if (this.wishlist.length === 0) {
            wishlistGrid.innerHTML = '';
            emptyWishlist.style.display = 'block';
            return;
        }

        emptyWishlist.style.display = 'none';

        wishlistGrid.innerHTML = this.wishlist.map(item => `
            <div class="product-card wishlist-item" data-product-id="${item.id}">
                <div class="product-checkbox">
                    <input type="checkbox" class="wishlist-item-checkbox" data-product-id="${item.id}">
                </div>
                <div class="product-image">
                    <img src="${item.image || 'images/placeholder.jpg'}" alt="${item.name}" onerror="this.src='images/placeholder.jpg'">
                    <div class="product-overlay">
                        <button class="remove-from-wishlist-btn" data-product-id="${item.id}" title="Remove from wishlist">
                            <i class="fas fa-trash"></i>
                        </button>
                    </div>
                </div>
                <div class="product-info">
                    <h3 class="product-name">${item.name}</h3>
                    <div class="product-price">
                        <span class="current-price">Rs. ${(item.price / 100).toFixed(2)}</span>
                    </div>
                    <div class="product-category">${item.category || 'General'}</div>
                    <div class="wishlist-added-date">
                        Added ${this.formatDate(item.addedAt)}
                    </div>
                </div>
                <div class="product-actions">
                    <button class="btn-secondary add-to-cart-btn" data-product-id="${item.id}">
                        <i class="fas fa-shopping-cart"></i> Add to Cart
                    </button>
                </div>
            </div>
        `).join('');

        // Add event listeners
        this.setupWishlistItemListeners();
    }

    setupWishlistItemListeners() {
        // Checkbox listeners
        document.querySelectorAll('.wishlist-item-checkbox').forEach(checkbox => {
            checkbox.addEventListener('change', (e) => {
                this.toggleItemSelection(e.target.dataset.productId, e.target.checked);
            });
        });

        // Remove from wishlist buttons
        document.querySelectorAll('.remove-from-wishlist-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.stopPropagation();
                const productId = e.currentTarget.dataset.productId;
                this.removeFromWishlist(productId);
            });
        });

        // Add to cart buttons
        document.querySelectorAll('.add-to-cart-btn').forEach(btn => {
            btn.addEventListener('click', async (e) => {
                const productId = e.currentTarget.dataset.productId;
                const product = this.wishlist.find(item => item.id === productId);
                if (product) {
                    try {
                        // Get current cart
                        const userData = await getCurrentUserData();
                        let cart = userData ? userData.cart || [] : [];

                        // Add to cart
                        const existingIndex = cart.findIndex(item => item.id === product.id);
                        if (existingIndex >= 0) {
                            cart[existingIndex].qty += 1;
                        } else {
                            cart.push({ ...product, qty: 1 });
                        }

                        // Save cart
                        await updateUserProfile({ cart });
                        this.showToast('Added to cart');

                        // Optionally remove from wishlist
                        if (confirm('Remove from wishlist?')) {
                            await this.removeFromWishlist(productId);
                        }
                    } catch (error) {
                        console.error('Error adding to cart:', error);
                        this.showToast('Failed to add to cart', 'error');
                    }
                }
            });
        });
    }

    updateWishlistStats() {
        const wishlistCount = document.getElementById('wishlist-count');
        if (wishlistCount) {
            wishlistCount.textContent = `${this.wishlist.length} item${this.wishlist.length !== 1 ? 's' : ''}`;
        }
    }

    formatDate(dateString) {
        if (!dateString) return 'recently';

        const date = new Date(dateString);
        const now = new Date();
        const diffTime = Math.abs(now - date);
        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

        if (diffDays === 1) return 'today';
        if (diffDays === 2) return 'yesterday';
        if (diffDays < 7) return `${diffDays} days ago`;
        if (diffDays < 30) return `${Math.ceil(diffDays / 7)} weeks ago`;

        return date.toLocaleDateString();
    }

    showToast(message, type = 'success') {
        const toast = document.getElementById('toast');
        const toastMessage = document.getElementById('toast-message');
        const toastIcon = toast.querySelector('i');

        if (toast && toastMessage) {
            toastMessage.textContent = message;

            if (type === 'error') {
                toastIcon.className = 'fas fa-exclamation-circle';
                toast.classList.add('error');
            } else {
                toastIcon.className = 'fas fa-check-circle';
                toast.classList.remove('error');
            }

            toast.classList.add('show');
            setTimeout(() => {
                toast.classList.remove('show');
            }, 3000);
        }
    }

    // Static method to check if product is in wishlist
    static async isInWishlist(productId) {
        if (!auth.currentUser) return false;

        try {
            const userData = await getCurrentUserData();
            const wishlist = userData ? userData.wishlist || [] : [];
            return wishlist.some(item => item.id === productId);
        } catch (error) {
            console.error('Error checking wishlist:', error);
            return false;
        }
    }

    // Static method to toggle wishlist (used from other pages)
    static async toggleWishlist(product) {
        const manager = new WishlistManager();
        const isInWishlist = await WishlistManager.isInWishlist(product.id);

        if (isInWishlist) {
            return await manager.removeFromWishlist(product.id);
        } else {
            return await manager.addToWishlist(product);
        }
    }
}

// Initialize wishlist manager when DOM is loaded
document.addEventListener('DOMContentLoaded', async () => {
    await checkSession();
    new WishlistManager();
});

// Export for use in other files
window.WishlistManager = WishlistManager;
