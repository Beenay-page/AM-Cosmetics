import { auth } from '../firebase.js';
import { getUserOrders, updateOrderStatus, createOrder } from '../db-utils.js';
import { onAuthStateChanged } from 'https://www.gstatic.com/firebasejs/12.4.0/firebase-auth.js';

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
        console.error('Session validation failed:', error);
        // Don't redirect on network errors - let Firebase Auth handle it
        return false;
    }
}

class OrdersManager {
    constructor() {
        this.orders = [];
        this.currentFilter = 'all';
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
                await this.loadOrders();
                this.renderOrders();
                this.updateOrdersStats();
            } else {
                // Only redirect if we're sure there's no user (after auth state is determined)
                setTimeout(() => {
                    if (!auth.currentUser) {
                        this.showToast('Please login to view your orders', 'error');
                        window.location.href = 'login_signup.html';
                    }
                }, 1000);
            }
        });
    }

    setupEventListeners() {
        // Filter tabs
        document.querySelectorAll('.filter-tab').forEach(tab => {
            tab.addEventListener('click', (e) => {
                this.setFilter(e.target.dataset.status);
            });
        });
    }

    async loadOrders() {
        try {
            this.orders = await getUserOrders();
            // Sort orders by date (newest first)
            this.orders.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
        } catch (error) {
            console.error('Error loading orders:', error);
            this.showToast('Failed to load orders', 'error');
            this.orders = [];
        }
    }

    setFilter(status) {
        this.currentFilter = status;

        // Update active tab
        document.querySelectorAll('.filter-tab').forEach(tab => {
            tab.classList.toggle('active', tab.dataset.status === status);
        });

        this.renderOrders();
    }

    renderOrders() {
        const ordersList = document.getElementById('orders-list');
        if (!ordersList) return;

        const filteredOrders = this.currentFilter === 'all'
            ? this.orders
            : this.orders.filter(order => order.status.toLowerCase() === this.currentFilter);

        if (filteredOrders.length === 0) {
            ordersList.innerHTML = `
                <div class="empty-orders">
                    <i class="fas fa-shopping-bag"></i>
                    <h3>No ${this.currentFilter === 'all' ? '' : this.currentFilter} orders</h3>
                    <p>${this.currentFilter === 'all' ? 'Your order history will appear here' : `No ${this.currentFilter} orders found`}</p>
                    ${this.currentFilter === 'all' ? '<a href="products.html" class="btn">Start Shopping</a>' : ''}
                </div>
            `;
            return;
        }

        ordersList.innerHTML = filteredOrders.map(order => `
            <div class="order-card" data-order-id="${order.id}">
                <div class="order-header">
                    <div class="order-info">
                        <h4>Order #${order.id.slice(-8)}</h4>
                        <span class="order-date">${this.formatDate(order.createdAt)}</span>
                    </div>
                    <div class="order-status">
                        <span class="status-badge status-${order.status.toLowerCase()}">${order.status}</span>
                    </div>
                </div>
                
                <!-- Order Summary -->
                <div class="order-summary-inline">
                    <div class="summary-info">
                        <span><strong>Order ID:</strong> ${order.id}</span>
                        <span><strong>Total Items:</strong> ${order.items.reduce((sum, item) => sum + (item.qty || 1), 0)}</span>
                    </div>
                </div>

                <!-- All Order Items -->
                <div class="order-items-full">
                    <h5 class="order-items-title">Items Ordered</h5>
                    ${order.items.map(item => `
                        <div class="order-item-full">
                            <img src="${item.img || 'images/placeholder.jpg'}" alt="${item.name}" onerror="this.src='images/placeholder.jpg'">
                            <div class="item-details-full">
                                <h6>${item.name}</h6>
                                <div class="item-meta-full">
                                    <span>Quantity: ${item.qty || 1}</span>
                                    <span>Price: Rs. ${((item.price || 0) / 100).toFixed(2)}</span>
                                    <span>Subtotal: Rs. ${(((item.price || 0) / 100) * (item.qty || 1)).toFixed(2)}</span>
                                </div>
                            </div>
                        </div>
                    `).join('')}
                </div>

                ${order.shippingAddress ? `
                    <div class="shipping-info-inline">
                        <h5><i class="fas fa-map-marker-alt"></i> Shipping Address</h5>
                        <p>${order.shippingAddress.name}<br>
                        ${order.shippingAddress.address}<br>
                        ${order.shippingAddress.city}, ${order.shippingAddress.postalCode}<br>
                        Phone: ${order.shippingAddress.phone}</p>
                    </div>
                ` : ''}

                ${order.trackingNumber ? `
                    <div class="tracking-info-inline">
                        <h5><i class="fas fa-truck"></i> Tracking Information</h5>
                        <p><strong>Tracking Number:</strong> ${order.trackingNumber}</p>
                        ${order.carrier ? `<p><strong>Carrier:</strong> ${order.carrier}</p>` : ''}
                    </div>
                ` : ''}

                <div class="order-footer">
                    <div class="order-total">
                        <span>Total: Rs. ${(order.total / 100).toFixed(2)}</span>
                    </div>
                    <div class="order-actions">
                        ${this.getOrderActions(order)}
                    </div>
                </div>
            </div>
        `).join('');

        // Add event listeners for order actions
        this.setupOrderListeners();
    }

    getOrderActions(order) {
        const actions = [];

        if (order.status === 'Pending') {
            actions.push(`<button class="btn-danger cancel-order-btn" data-order-id="${order.id}"><i class="fas fa-times"></i> Cancel</button>`);
        }

        if (order.status === 'Delivered') {
            actions.push(`<button class="btn reorder-btn" data-order-id="${order.id}"><i class="fas fa-redo"></i> Reorder</button>`);
        }

        return actions.join('');
    }

    setupOrderListeners() {
        // Cancel order buttons
        document.querySelectorAll('.cancel-order-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const orderId = e.target.closest('.cancel-order-btn').dataset.orderId;
                this.cancelOrder(orderId);
            });
        });

        // Reorder buttons
        document.querySelectorAll('.reorder-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const orderId = e.target.closest('.reorder-btn').dataset.orderId;
                this.reorder(orderId);
            });
        });
    }

    async cancelOrder(orderId) {
        if (!confirm('Are you sure you want to cancel this order?')) return;

        try {
            await updateOrderStatus(orderId, 'Cancelled');
            await this.loadOrders(); // Reload orders
            this.renderOrders();
            this.showToast('Order cancelled successfully');
        } catch (error) {
            console.error('Error cancelling order:', error);
            this.showToast('Failed to cancel order', 'error');
        }
    }

    async reorder(orderId) {
        const order = this.orders.find(o => o.id === orderId);
        if (!order) return;

        try {
            // Add items back to cart
            const cartItems = order.items.map(item => ({
                ...item,
                qty: item.qty || 1
            }));

            // Store in sessionStorage for cart page
            sessionStorage.setItem('reorder-items', JSON.stringify(cartItems));

            // Redirect to cart
            window.location.href = 'cart.html?reorder=true';
        } catch (error) {
            console.error('Error reordering:', error);
            this.showToast('Failed to reorder items', 'error');
        }
    }

    updateOrdersStats() {
        const totalOrdersEl = document.getElementById('total-orders');
        if (totalOrdersEl) {
            totalOrdersEl.textContent = `${this.orders.length} order${this.orders.length !== 1 ? 's' : ''}`;
        }
    }

    formatDate(dateString) {
        const date = new Date(dateString);
        return date.toLocaleDateString('en-US', {
            year: 'numeric',
            month: 'short',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        });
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

// Initialize orders manager when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    checkSession();
    new OrdersManager();
});
