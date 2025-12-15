import { auth } from '../firebase.js';
import { getUserOrders, updateOrderStatus, createOrder } from '../db-utils.js';

class OrdersManager {
    constructor() {
        this.orders = [];
        this.currentFilter = 'all';
        this.init();
    }

    async init() {
        // Check authentication
        if (!auth.currentUser) {
            this.showToast('Please login to view your orders', 'error');
            window.location.href = 'login_signup.html';
            return;
        }

        this.setupEventListeners();
        await this.loadOrders();
        this.renderOrders();
        this.updateOrdersStats();
    }

    setupEventListeners() {
        // Filter tabs
        document.querySelectorAll('.filter-tab').forEach(tab => {
            tab.addEventListener('click', (e) => {
                this.setFilter(e.target.dataset.status);
            });
        });

        // Close modal
        const closeModal = document.getElementById('close-order-modal');
        if (closeModal) {
            closeModal.addEventListener('click', () => this.closeOrderModal());
        }

        // Close modal when clicking outside
        const modal = document.getElementById('order-modal');
        if (modal) {
            modal.addEventListener('click', (e) => {
                if (e.target === modal) {
                    this.closeOrderModal();
                }
            });
        }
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
                <div class="order-items">
                    ${order.items.slice(0, 3).map(item => `
                        <div class="order-item-preview">
                            <img src="${item.img || 'images/placeholder.jpg'}" alt="${item.name}" onerror="this.src='images/placeholder.jpg'">
                            <div class="item-info">
                                <span class="item-name">${item.name}</span>
                                <span class="item-qty">Qty: ${item.qty}</span>
                            </div>
                        </div>
                    `).join('')}
                    ${order.items.length > 3 ? `<span class="more-items">+${order.items.length - 3} more</span>` : ''}
                </div>
                <div class="order-footer">
                    <div class="order-total">
                        <span>Total: Rs. ${(order.total / 100).toFixed(2)}</span>
                    </div>
                    <div class="order-actions">
                        <button class="btn-secondary view-details-btn" data-order-id="${order.id}">
                            <i class="fas fa-eye"></i> View Details
                        </button>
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
        // View details buttons
        document.querySelectorAll('.view-details-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const orderId = e.target.closest('.view-details-btn').dataset.orderId;
                this.showOrderDetails(orderId);
            });
        });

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

    showOrderDetails(orderId) {
        const order = this.orders.find(o => o.id === orderId);
        if (!order) return;

        const modal = document.getElementById('order-modal');
        const content = document.getElementById('order-details-content');

        content.innerHTML = `
            <div class="order-details">
                <div class="order-summary">
                    <h4>Order Summary</h4>
                    <div class="summary-row">
                        <span>Order ID:</span>
                        <span>${order.id}</span>
                    </div>
                    <div class="summary-row">
                        <span>Date:</span>
                        <span>${this.formatDate(order.createdAt)}</span>
                    </div>
                    <div class="summary-row">
                        <span>Status:</span>
                        <span class="status-badge status-${order.status.toLowerCase()}">${order.status}</span>
                    </div>
                    <div class="summary-row">
                        <span>Total Items:</span>
                        <span>${order.items.reduce((sum, item) => sum + item.qty, 0)}</span>
                    </div>
                    <div class="summary-row total-row">
                        <span>Total Amount:</span>
                        <span>Rs. ${(order.total / 100).toFixed(2)}</span>
                    </div>
                </div>

                <div class="order-items-details">
                    <h4>Items Ordered</h4>
                    ${order.items.map(item => `
                        <div class="detailed-order-item">
                            <div class="item-image">
                                <img src="${item.img || 'images/placeholder.jpg'}" alt="${item.name}" onerror="this.src='images/placeholder.jpg'">
                            </div>
                            <div class="item-details">
                                <h5>${item.name}</h5>
                                <div class="item-meta">
                                    <span>Quantity: ${item.qty}</span>
                                    <span>Price: Rs. ${(item.price / 100).toFixed(2)}</span>
                                    <span>Subtotal: Rs. ${((item.price / 100) * item.qty).toFixed(2)}</span>
                                </div>
                            </div>
                        </div>
                    `).join('')}
                </div>

                ${order.shippingAddress ? `
                    <div class="shipping-info">
                        <h4>Shipping Address</h4>
                        <p>${order.shippingAddress.name}<br>
                        ${order.shippingAddress.address}<br>
                        ${order.shippingAddress.city}, ${order.shippingAddress.postalCode}<br>
                        Phone: ${order.shippingAddress.phone}</p>
                    </div>
                ` : ''}

                ${order.trackingNumber ? `
                    <div class="tracking-info">
                        <h4>Tracking Information</h4>
                        <p>Tracking Number: ${order.trackingNumber}</p>
                        ${order.carrier ? `<p>Carrier: ${order.carrier}</p>` : ''}
                    </div>
                ` : ''}
            </div>
        `;

        modal.classList.add('show');
    }

    closeOrderModal() {
        const modal = document.getElementById('order-modal');
        modal.classList.remove('show');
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
    new OrdersManager();
});
