import { auth } from '../firebase.js';
import { saveCart, loadCart, getCurrentUserData } from '../db-utils.js';

// Session check for cart page:
// Guests are allowed to use a local cart; authenticated users get Firestore cart.
// We only log problems here instead of redirecting to the login page.
async function checkSession() {
    try {
        const response = await fetch('/.netlify/functions/validate-session');
        if (response.status === 401) {
            console.warn('Cart session not authenticated; using guest cart from localStorage.');
        }
    } catch (error) {
        console.error('Session validation failed on cart page:', error);
    }
}

class CartManager {
    constructor() {
        this.cart = [];
        this.init();
    }

    async init() {
        this.setupEventListeners();
        await this.loadCart();
        this.renderCart();
        this.updateCartStats();
    }

    async loadCart() {
        try {
            const user = auth.currentUser;
            if (user) {
                const userData = await getCurrentUserData();
                this.cart = userData.cart || [];
            } else {
                // Load from localStorage for non-authenticated users
                this.cart = JSON.parse(localStorage.getItem('cart')) || [];
            }
        } catch (error) {
            console.error('Error loading cart:', error);
            // Fallback to localStorage
            this.cart = JSON.parse(localStorage.getItem('cart')) || [];
        }
    }

    async saveCart() {
        try {
            const user = auth.currentUser;
            if (user) {
                await saveCart(this.cart);
            }
            // Always save to localStorage for immediate UI updates
            localStorage.setItem('cart', JSON.stringify(this.cart));
            this.dispatchCartUpdate();
        } catch (error) {
            console.error('Error saving cart:', error);
            // Fallback to localStorage
            localStorage.setItem('cart', JSON.stringify(this.cart));
            this.dispatchCartUpdate();
        }
    }

    dispatchCartUpdate() {
        const count = this.cart.reduce((sum, item) => sum + (item.qty || 1), 0);
        window.dispatchEvent(new CustomEvent('cartUpdated', { detail: { count } }));
    }

    setupEventListeners() {
        // Clear cart button
        const clearCartBtn = document.getElementById('clear-cart-btn');
        if (clearCartBtn) {
            clearCartBtn.addEventListener('click', () => this.clearCart());
        }

        // Checkout button
        const checkoutBtn = document.getElementById('checkout-btn');
        if (checkoutBtn) {
            checkoutBtn.addEventListener('click', () => this.proceedToCheckout());
        }
    }

    renderCart() {
        const cartItemsContainer = document.getElementById('cart-items');
        if (!cartItemsContainer) return;

        if (this.cart.length === 0) {
            cartItemsContainer.innerHTML = `
                <div class="empty-cart">
                    <i class="fas fa-shopping-cart"></i>
                    <h3>Your cart is empty</h3>
                    <p>Add some products to get started!</p>
                    <a href="products.html" class="btn">Continue Shopping</a>
                </div>
            `;
            this.updateCartSummary();
            return;
        }

        cartItemsContainer.innerHTML = this.cart.map((item, index) => `
            <div class="cart-item" data-index="${index}">
                <div class="cart-item-image">
                    <img src="${item.img || 'images/placeholder.jpg'}" alt="${item.name}" onerror="this.src='images/placeholder.jpg'">
                </div>
                <div class="cart-item-details">
                    <h4>${item.name}</h4>
                    <div class="cart-item-price">Rs. ${(item.price / 100).toFixed(2)}</div>
                    <div class="cart-item-controls">
                        <div class="quantity-controls">
                            <button class="qty-btn minus-btn" data-index="${index}">-</button>
                            <span class="quantity">${item.qty || 1}</span>
                            <button class="qty-btn plus-btn" data-index="${index}">+</button>
                        </div>
                        <button class="remove-item-btn" data-index="${index}">
                            <i class="fas fa-trash"></i> Remove
                        </button>
                    </div>
                </div>
            </div>
        `).join('');

        // Add event listeners for quantity controls and remove buttons
        this.setupCartItemListeners();

        this.updateCartSummary();
    }

    setupCartItemListeners() {
        // Quantity minus buttons
        document.querySelectorAll('.minus-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const index = parseInt(e.target.dataset.index);
                this.updateQuantity(index, -1);
            });
        });

        // Quantity plus buttons
        document.querySelectorAll('.plus-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const index = parseInt(e.target.dataset.index);
                this.updateQuantity(index, 1);
            });
        });

        // Remove item buttons
        document.querySelectorAll('.remove-item-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const index = parseInt(e.target.dataset.index);
                this.removeItem(index);
            });
        });
    }

    updateQuantity(index, change) {
        if (index < 0 || index >= this.cart.length) return;

        const newQty = (this.cart[index].qty || 1) + change;
        if (newQty <= 0) {
            this.removeItem(index);
            return;
        }

        this.cart[index].qty = newQty;
        this.saveCart();
        this.renderCart();
        this.showToast('Quantity updated');
    }

    removeItem(index) {
        if (index < 0 || index >= this.cart.length) return;

        const itemName = this.cart[index].name;
        this.cart.splice(index, 1);
        this.saveCart();
        this.renderCart();
        this.showToast(`${itemName} removed from cart`);
    }

    clearCart() {
        if (this.cart.length === 0) return;

        if (confirm('Are you sure you want to clear your cart?')) {
            this.cart = [];
            this.saveCart();
            this.renderCart();
            this.showToast('Cart cleared');
        }
    }

    updateCartSummary() {
        const subtotal = this.cart.reduce((sum, item) => sum + ((item.price / 100) * (item.qty || 1)), 0);
        const deliveryFee = subtotal > 100 ? 0 : 5.00; // Free delivery over Rs. 100
        const total = subtotal + deliveryFee;

        document.getElementById('cart-subtotal').textContent = `Rs. ${subtotal.toFixed(2)}`;
        document.getElementById('delivery-fee').textContent = deliveryFee === 0 ? 'Free' : `Rs. ${deliveryFee.toFixed(2)}`;
        document.getElementById('cart-total').textContent = `Rs. ${total.toFixed(2)}`;


    }

    updateCartStats() {
        const itemCount = this.cart.reduce((sum, item) => sum + (item.qty || 1), 0);
        const countEl = document.getElementById('cart-item-count');
        if (countEl) {
            countEl.textContent = `${itemCount} item${itemCount !== 1 ? 's' : ''}`;
        }
    }

    proceedToCheckout() {
        // Check if user is authenticated
        if (!auth.currentUser) {
            this.showToast('Please login to proceed to checkout', 'error');
            window.location.href = 'login_signup.html';
            return;
        }

        // Store cart data for checkout page
        sessionStorage.setItem('checkout-cart', JSON.stringify(this.cart));
        window.location.href = 'checkout.html';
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
}

// Initialize cart manager when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    checkSession();
    new CartManager();
});

// Legacy support for existing cart functionality
(function(){
    function getCart(){
        try{ return JSON.parse(localStorage.getItem('cart')) || []; }catch(e){ return []; }
    }
    function saveCart(cart){
        try{ localStorage.setItem('cart', JSON.stringify(cart)); dispatchUpdate(); }catch(e){}
    }
    function dispatchUpdate(){
        window.dispatchEvent(new CustomEvent('cartUpdated', {detail:{count:getCart().reduce((s,i)=>s+(i.qty||1),0)}}));
    }
    function addToCart(item){
        if(!item) return;
        const cart = getCart();
        const key = item.id || item.sku || item.name;
        const existing = cart.find(c => (c.id||c.sku||c.name) === key);
        if(existing){ existing.qty = (existing.qty||1) + (item.qty||1); }
        else { cart.push(Object.assign({qty: item.qty||1}, item)); }
        saveCart(cart);
    }
    function removeFromCart(key){
        const cart = getCart();
        const newCart = cart.filter(c => (c.id||c.sku||c.name) !== key);
        saveCart(newCart);
    }
    function clearCart(){ saveCart([]); }
    function updateBadge(){
        const count = getCart().reduce((s,i)=>s+(i.qty||1),0);
        const els = document.querySelectorAll('.cart-count, #cart-count');
        els.forEach(el=> el.textContent = count);
    }
    window.addEventListener('storage', updateBadge);
    window.addEventListener('cartUpdated', updateBadge);
    document.addEventListener('DOMContentLoaded', ()=>{ updateBadge(); });

    window.Cart = { getCart, saveCart, addToCart, removeFromCart, clearCart };
})();
