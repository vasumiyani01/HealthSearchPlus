tailwind.config = {
    darkMode: 'class',
    theme: {
        extend: {
            colors: {
                primary: '#135bec',
                secondary: '#4f46e5',
            }
        }
    }
};

function toggleSidebar() {
    const sidebar = document.getElementById('sidebar');
    const main = document.getElementById('main-content');
    const logoText = document.getElementById('logo-text');
    const texts = document.querySelectorAll('.sidebar-text');
    const isMobile = window.innerWidth < 768;

    if (isMobile) {
        if (sidebar.classList.contains('-translate-x-full')) {
            sidebar.classList.remove('-translate-x-full');
            if (logoText) logoText.classList.remove('hidden');
            texts.forEach(t => t.classList.remove('hidden'));
        } else {
            sidebar.classList.add('-translate-x-full');
            if (logoText) logoText.classList.add('hidden');
            texts.forEach(t => t.classList.add('hidden'));
        }
    } else {
        if (sidebar.classList.contains('md:w-20')) {
            sidebar.classList.remove('md:w-20');
            sidebar.classList.add('md:w-64');
            if (main) {
                main.classList.remove('md:ml-20');
                main.classList.add('md:ml-64');
            }
            if (logoText) logoText.classList.remove('hidden');
            texts.forEach(t => t.classList.remove('hidden'));
        } else {
            sidebar.classList.add('md:w-20');
            sidebar.classList.remove('md:w-64');
            if (main) {
                main.classList.add('md:ml-20');
                main.classList.remove('md:ml-64');
            }
            if (logoText) logoText.classList.add('hidden');
            texts.forEach(t => t.classList.add('hidden'));
        }
    }
}

function toggleDropdown() {
    const dropdown = document.getElementById('profile-dropdown');
    if (dropdown) dropdown.classList.toggle('hidden');
}

window.addEventListener('click', function (e) {
    const dropdown = document.getElementById('profile-dropdown');
    const profileButton = document.getElementById('profile-button');
    if (profileButton && dropdown && !profileButton.contains(e.target) && !dropdown.contains(e.target)) {
        dropdown.classList.add('hidden');
    }

    const modal = document.getElementById('profile-modal');
    if (e.target === modal) {
        closeProfileModal();
    }
});

function openProfileModal() {
    const modal = document.getElementById('profile-modal');
    if (modal) {
        modal.classList.remove('hidden');
        modal.classList.add('flex');
    }
    const dropdown = document.getElementById('profile-dropdown');
    if (dropdown) dropdown.classList.add('hidden');
}

function closeProfileModal() {
    const modal = document.getElementById('profile-modal');
    if (modal) {
        modal.classList.add('hidden');
        modal.classList.remove('flex');
    }
}

async function saveProfile() {
    const data = {
        name: document.getElementById('profile-name').value,
        mobile: document.getElementById('profile-mobile').value,
        address: document.getElementById('profile-address').value,
        state: document.getElementById('profile-state').value,
        city: document.getElementById('profile-city').value,
        pincode: document.getElementById('profile-pincode').value
    };

    try {
        const response = await fetch('/update_profile', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data)
        });

        const result = await response.json();
        if (result.success) {
            alert('Profile updated successfully!');
            closeProfileModal();
            window.location.reload();
        } else {
            alert('Error: ' + result.message);
        }
    } catch (error) {
        console.error('Error:', error);
        alert('An error occurred while saving profile.');
    }
}

function showView(viewId) {
    // Persist the view
    localStorage.setItem('activeCitizenView', viewId);

    // Toggle Views
    document.querySelectorAll('.view-section').forEach(el => {
        if (el.dataset.view === viewId) {
            el.classList.remove('hidden');
        } else {
            el.classList.add('hidden');
        }
    });

    // Toggle Sidebar Active State
    const links = ['dashboard', 'search', 'pharmacies', 'cart', 'orders'];
    links.forEach(id => {
        const el = document.getElementById('nav-' + id);
        if (el) {
            if (id === viewId) {
                el.classList.add('sidebar-item-active');
                el.classList.remove('text-slate-500', 'hover:text-primary');
            } else {
                el.classList.remove('sidebar-item-active');
                el.classList.add('text-slate-500', 'hover:text-primary');
            }
        }
    });

    if (viewId === 'search') {
        searchMedicines('');
    }
    if (viewId === 'pharmacies') {
        searchPharmacies('');
    }
    if (viewId === 'cart') {
        renderCart();
    }
    if (viewId === 'orders') {
        fetchOrders();
    }
}

// Restore active view on page load
document.addEventListener('DOMContentLoaded', () => {
    const savedView = localStorage.getItem('activeCitizenView') || 'dashboard';
    showView(savedView);
    fetchRecentOrders();
});

let searchTimeout;
function debounceSearch(query) {
    clearTimeout(searchTimeout);
    searchTimeout = setTimeout(() => searchMedicines(query), 300);
}

async function searchMedicines(query) {
    const resultsContainer = document.getElementById('medicine-search-results');
    if (!resultsContainer) return;

    resultsContainer.innerHTML = `
        <div class="col-span-full flex justify-center p-8">
            <div class="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
        </div>
    `;

    try {
        const response = await fetch(`/search_medicines?q=${encodeURIComponent(query)}`);
        const data = await response.json();

        if (data.success === false) {
            resultsContainer.innerHTML = `<div class="col-span-full text-red-500 text-center p-4">Error: ${data.message}</div>`;
            return;
        }

        if (!Array.isArray(data) || data.length === 0) {
            resultsContainer.innerHTML = `
                <div class="col-span-full text-center p-8 text-slate-500">
                    <span class="material-symbols-outlined text-4xl mb-2">search_off</span>
                    <p>No medicines found matching "${query}"</p>
                </div>
            `;
            return;
        }

        resultsContainer.innerHTML = data.map(med => `
            <div class="glass-card p-5 rounded-2xl flex gap-4 hover:shadow-md transition-all group">
                <div class="w-20 h-20 bg-slate-50 dark:bg-slate-800 rounded-xl flex items-center justify-center shrink-0 overflow-hidden border border-slate-100 dark:border-slate-700">
                    ${med.image ? `<img src="/${med.image}" class="w-full h-full object-cover" onerror="this.parentElement.innerHTML='<span class=\'material-symbols-outlined text-3xl text-slate-400\'>medication</span>'">` : '<span class="material-symbols-outlined text-3xl text-slate-400 group-hover:text-primary transition-colors">medication</span>'}
                </div>
                <div class="flex-1 min-w-0">
                    <div class="flex items-start justify-between gap-2">
                        <div>
                            <h4 class="font-bold text-lg text-slate-800 dark:text-slate-100 truncate" title="${med.name}">${med.name}</h4>
                            <p class="text-sm text-slate-500 truncate">${med.manufacturer || 'Generic'}</p>
                        </div>
                        ${med.prescription_required === 'Yes' ?
                '<span class="px-2 py-1 bg-red-50 text-red-600 text-xs font-bold rounded-lg border border-red-100 shrink-0">Rx Required</span>' : ''
            }
                    </div>
                    <div class="flex items-center gap-2 mt-3">
                        <span class="text-xs bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 px-2.5 py-1 rounded-lg font-medium">${med.category || 'Medicine'}</span>
                        <button onclick="openPharmacyOptions(${med.id}, '${med.name.replace(/'/g, "\\'")}')"
                            class="ml-auto bg-primary text-white px-4 py-2 rounded-lg hover:bg-blue-600 active:scale-95 transition-all shadow-sm shadow-primary/30 flex items-center gap-2" title="Show Options">
                            <span class="text-sm font-bold">Show Options</span>
                            <span class="material-symbols-outlined text-lg">storefront</span>
                        </button>
                    </div>
                </div>
            </div>
        `).join('');

    } catch (e) {
        console.error(e);
        resultsContainer.innerHTML = '<div class="col-span-full text-center p-4 text-red-500">Failed to load results. Please try again.</div>';
    }
}

let pharmacySearchTimeout;
function debounceSearchPharmacies(query) {
    clearTimeout(pharmacySearchTimeout);
    pharmacySearchTimeout = setTimeout(() => searchPharmacies(query), 300);
}

async function searchPharmacies(query) {
    const resultsContainer = document.getElementById('pharmacy-search-results');
    if (!resultsContainer) return;

    resultsContainer.innerHTML = `
        <div class="col-span-full flex justify-center p-8">
            <div class="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
        </div>
    `;

    try {
        const response = await fetch(`/search_pharmacies?q=${encodeURIComponent(query)}`);
        const data = await response.json();

        if (data.success === false) {
            resultsContainer.innerHTML = `<div class="col-span-full text-red-500 text-center p-4">Error: ${data.message}</div>`;
            return;
        }

        if (!Array.isArray(data) || data.length === 0) {
            resultsContainer.innerHTML = `
                <div class="col-span-full text-center p-8 text-slate-500">
                    <span class="material-symbols-outlined text-4xl mb-2">search_off</span>
                    <p>No pharmacies found matching "${query}"</p>
                </div>
            `;
            return;
        }

        resultsContainer.innerHTML = data.map(pharmacy => `
            <div class="glass-card p-6 rounded-2xl hover:shadow-md transition-all group">
                <div class="flex items-start justify-between mb-4">
                    <div class="w-12 h-12 bg-primary/10 rounded-xl flex items-center justify-center text-primary">
                        <span class="material-symbols-outlined text-2xl">local_pharmacy</span>
                    </div>
                    <div class="flex flex-col items-end">
                        <span class="text-xs font-bold text-slate-400">Pincode</span>
                        <span class="text-sm font-bold text-slate-800 dark:text-slate-100">${pharmacy.pincode}</span>
                    </div>
                </div>
                <h4 class="font-bold text-lg mb-2 text-slate-800 dark:text-slate-100">${pharmacy.name}</h4>
                <div class="space-y-2 mb-4 text-sm text-slate-600 dark:text-slate-400">
                    <div class="flex items-center gap-2">
                        <span class="material-symbols-outlined text-sm">location_on</span>
                        <span class="truncate" title="${pharmacy.address}">${pharmacy.address}</span>
                    </div>
                    <div class="flex items-center gap-2">
                        <span class="material-symbols-outlined text-sm">call</span>
                        <span>${pharmacy.mobile}</span>
                    </div>
                    <div class="flex items-center gap-2">
                        <span class="material-symbols-outlined text-sm">mail</span>
                        <span class="truncate">${pharmacy.email}</span>
                    </div>
                </div>
                <div class="pt-4 border-t border-slate-100 dark:border-slate-700">
                    <span class="text-xs font-bold px-2 py-1 bg-green-50 text-green-600 rounded-lg">${pharmacy.city}, ${pharmacy.state}</span>
                </div>
            </div>
        `).join('');

    } catch (e) {
        console.error(e);
        resultsContainer.innerHTML = '<div class="col-span-full text-center p-4 text-red-500">Failed to load results. Please try again.</div>';
    }
}

function getCart() {
    const key = window.CART_KEY;
    if (!key) return [];
    return JSON.parse(localStorage.getItem(key) || '[]');
}

function saveCart(cart) {
    const key = window.CART_KEY;
    if (key) localStorage.setItem(key, JSON.stringify(cart));
}

function addToCart(medId, medName, pharmacyId, pharmacyName, price, qty) {
    const cart = getCart();
    const key = `${medId}_${pharmacyId}`;
    const existing = cart.find(i => i.key === key);
    if (existing) {
        existing.qty += qty;
    } else {
        cart.push({ key, medId, medName, pharmacyId, pharmacyName, price: parseFloat(price), qty });
    }
    saveCart(cart);
    closePharmacyOptions();
    showView('cart');
}

function removeFromCart(key) {
    let cart = getCart().filter(i => i.key !== key);
    saveCart(cart);
    renderCart();
}

function updateCartQty(key, delta) {
    let cart = getCart();
    const item = cart.find(i => i.key === key);
    if (item) {
        item.qty = Math.max(1, item.qty + delta);
    }
    saveCart(cart);
    renderCart();
}

function clearCart() {
    saveCart([]);
    renderCart();
}

function renderCart() {
    const cart = getCart();
    const container = document.getElementById('cart-items-container');
    const totalBar = document.getElementById('cart-total-bar');
    const clearBtn = document.getElementById('clear-cart-btn');
    const totalEl = document.getElementById('cart-total-amount');
    if (!container) return;

    if (cart.length === 0) {
        container.innerHTML = `
            <div class="p-10 text-center text-slate-400">
                <span class="material-symbols-outlined text-5xl mb-3 block">remove_shopping_cart</span>
                <p class="font-semibold">Your cart is empty.</p>
                <button onclick="showView('search')" class="mt-4 text-primary font-bold hover:underline text-sm">Browse Medicines</button>
            </div>`;
        totalBar && totalBar.classList.add('hidden');
        clearBtn && clearBtn.classList.add('hidden');
        return;
    }

    let total = 0;
    container.innerHTML = cart.map(item => {
        const subtotal = item.price * item.qty;
        total += subtotal;
        return `
        <div class="flex items-center gap-4 p-4 bg-slate-50 dark:bg-slate-900 rounded-2xl border border-slate-100 dark:border-slate-700">
            <div class="w-10 h-10 bg-primary/10 rounded-xl flex items-center justify-center text-primary shrink-0">
                <span class="material-symbols-outlined">medication</span>
            </div>
            <div class="flex-1 min-w-0">
                <p class="font-bold text-slate-800 dark:text-slate-100 truncate">${item.medName}</p>
                <p class="text-xs text-slate-500 truncate">${item.pharmacyName} &bull; ₹${item.price.toFixed(2)} each</p>
            </div>
            <div class="flex items-center gap-2 shrink-0">
                <button onclick="updateCartQty('${item.key}', -1)" class="w-7 h-7 rounded-full bg-slate-200 dark:bg-slate-700 flex items-center justify-center hover:bg-primary hover:text-white transition-colors font-bold text-lg leading-none">−</button>
                <span class="w-6 text-center font-bold text-slate-800 dark:text-white">${item.qty}</span>
                <button onclick="updateCartQty('${item.key}', 1)" class="w-7 h-7 rounded-full bg-slate-200 dark:bg-slate-700 flex items-center justify-center hover:bg-primary hover:text-white transition-colors font-bold text-lg leading-none">+</button>
            </div>
            <div class="text-right shrink-0 w-20">
                <p class="font-extrabold text-primary">₹${subtotal.toFixed(2)}</p>
            </div>
        </div>`;
    }).join('');

    totalEl && (totalEl.textContent = `₹${total.toFixed(2)}`);
    totalBar && totalBar.classList.remove('hidden');
    clearBtn && clearBtn.classList.remove('hidden');
    const buyBtn = document.getElementById('buy-now-btn');
    if (buyBtn) { buyBtn.classList.remove('hidden'); buyBtn.classList.add('flex'); }
}

let _currentMedId = null;
let _currentMedName = '';

async function openPharmacyOptions(medId, medName) {
    _currentMedId = medId;
    _currentMedName = medName;
    const modal = document.getElementById('pharmacy-options-modal');
    const list = document.getElementById('pharmacy-options-list');
    const nameEl = document.getElementById('pharmacy-options-med-name');
    if (nameEl) nameEl.textContent = medName;
    if (list) list.innerHTML = `<div class="flex justify-center py-8"><div class="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div></div>`;
    if (modal) {
        modal.classList.remove('hidden');
        modal.classList.add('flex');
    }

    try {
        const url = `/get_medicine_pharmacies?medicine_id=${medId}&pincode=${encodeURIComponent(window.USER_PINCODE || '')}`;
        const resp = await fetch(url);
        const pharmacies = await resp.json();

        if (!Array.isArray(pharmacies) || pharmacies.length === 0) {
            if (list) list.innerHTML = `
                <div class="text-center py-10 text-slate-400">
                    <span class="material-symbols-outlined text-4xl mb-2 block">store_mall_directory</span>
                    <p class="font-semibold">No pharmacies in your area have this medicine in stock.</p>
                    ${window.USER_PINCODE ? '' : '<p class="text-xs mt-1">Set your pincode in your profile to see nearby results.</p>'}
                </div>`;
            return;
        }

        if (list) list.innerHTML = pharmacies.map((p, idx) => `
            <div class="p-4 bg-slate-50 dark:bg-slate-900 rounded-2xl border border-slate-100 dark:border-slate-700 space-y-3">
                <div class="flex items-start justify-between gap-2">
                    <div>
                        <p class="font-bold text-slate-800 dark:text-white">${p.name}</p>
                        <p class="text-xs text-slate-500">${p.city}, ${p.state} - ${p.pincode}</p>
                    </div>
                    <div class="text-right shrink-0">
                        <p class="text-lg font-extrabold text-primary">₹${parseFloat(p.price || 0).toFixed(2)}</p>
                        <p class="text-xs text-slate-500">${p.stock} in stock</p>
                    </div>
                </div>
                <div class="flex items-center gap-3">
                    <div class="flex items-center gap-2 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2">
                        <button onclick="changeQty('qty-${idx}', -1)" class="w-6 h-6 flex items-center justify-center rounded-full hover:bg-slate-100 dark:hover:bg-slate-700 font-bold text-lg leading-none">−</button>
                        <input type="number" id="qty-${idx}" value="1" min="1" max="${p.stock}"
                            class="w-10 text-center font-bold bg-transparent outline-none text-slate-800 dark:text-white">
                        <button onclick="changeQty('qty-${idx}', 1, ${p.stock})" class="w-6 h-6 flex items-center justify-center rounded-full hover:bg-slate-100 dark:hover:bg-slate-700 font-bold text-lg leading-none">+</button>
                    </div>
                    <button onclick="addToCart(${medId}, '${medName.replace(/'/g, "\\'").replace(/"/g, '&quot;')}', ${p.pharmacy_id}, '${p.name.replace(/'/g, "\\'").replace(/"/g, '&quot;')}', ${p.price || 0}, parseInt(document.getElementById('qty-${idx}').value))"
                        class="flex-1 bg-primary hover:bg-blue-600 text-white font-bold py-2.5 rounded-xl transition-all active:scale-95 flex items-center justify-center gap-2 shadow-sm shadow-primary/30">
                        <span class="material-symbols-outlined text-lg">add_shopping_cart</span>
                        Add to Cart
                    </button>
                </div>
            </div>`).join('');
    } catch (e) {
        if (list) list.innerHTML = `<div class="text-center py-8 text-red-400">Failed to load pharmacies. Please try again.</div>`;
    }
}

function closePharmacyOptions() {
    const modal = document.getElementById('pharmacy-options-modal');
    if (modal) {
        modal.classList.add('hidden');
        modal.classList.remove('flex');
    }
}

function changeQty(inputId, delta, max) {
    const input = document.getElementById(inputId);
    if (!input) return;
    let val = parseInt(input.value) + delta;
    val = Math.max(1, val);
    if (max) val = Math.min(max, val);
    input.value = val;
}

function openPaymentModal() {
    if (getCart().length === 0) return;
    const payCash = document.getElementById('pay-cash');
    if (payCash) payCash.checked = true;
    const modal = document.getElementById('payment-modal');
    if (modal) {
        modal.classList.remove('hidden');
        modal.classList.add('flex');
    }
}

function closePaymentModal() {
    const modal = document.getElementById('payment-modal');
    if (modal) {
        modal.classList.add('hidden');
        modal.classList.remove('flex');
    }
}

async function completeOrder() {
    const method = document.querySelector('input[name="payment-method"]:checked');
    if (!method) { alert('Please select a payment method.'); return; }

    const cart = getCart();
    if (cart.length === 0) return;

    try {
        const response = await fetch('/place_order', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                items: cart,
                paymentMethod: method.value
            })
        });

        const result = await response.json();
        if (result.success) {
            closePaymentModal();
            clearCart();

            const toast = document.getElementById('order-success-toast');
            const toastMethod = document.getElementById('toast-method');
            const toastTotal = document.getElementById('toast-total');
            if (toastMethod) toastMethod.textContent = method.value === 'cash' ? 'Cash on Delivery' : 'UPI';
            const total = cart.reduce((s, i) => s + i.price * i.qty, 0);
            if (toastTotal) toastTotal.textContent = `₹${total.toFixed(2)}`;

            if (toast) {
                toast.classList.remove('hidden', 'translate-y-10', 'opacity-0');
                toast.classList.add('translate-y-0', 'opacity-100');
                setTimeout(() => {
                    toast.classList.remove('translate-y-0', 'opacity-100');
                    toast.classList.add('translate-y-10', 'opacity-0');
                    setTimeout(() => toast.classList.add('hidden'), 400);
                }, 3500);
            }
        } else {
            alert('Order failed: ' + result.message);
        }
    } catch (e) {
        console.error(e);
        alert('An error occurred while placing the order.');
    }
}

async function fetchOrders() {
    const container = document.getElementById('orders-list');
    if (!container) return;
    container.innerHTML = '<div class="text-center p-8"><div class="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto"></div></div>';

    try {
        const res = await fetch('/get_citizen_orders');
        const orders = await res.json();

        if (orders.length === 0) {
            container.innerHTML = `
                <div class="p-10 text-center text-slate-400">
                    <span class="material-symbols-outlined text-5xl mb-3 block">history_toggle_off</span>
                    <p class="font-semibold">No order history found.</p>
                    <button onclick="showView('search')" class="mt-4 text-primary font-bold hover:underline text-sm">Start Ordering</button>
                </div>`;
            return;
        }

        function getStatusColor(status) {
            if (status === 'Pending') return 'orange';
            if (status === 'Paid' || status === 'Completed') return 'green';
            if (status === 'Cancelled') return 'red';
            return 'slate';
        }

        function formatDate(dateStr) {
            if (!dateStr) return '';
            const date = new Date(dateStr);
            const d = String(date.getDate()).padStart(2, '0');
            const m = String(date.getMonth() + 1).padStart(2, '0');
            const y = date.getFullYear();
            return `${d}-${m}-${y}`;
        }

        container.innerHTML = orders.map(o => `
            <div class="glass-card p-6 rounded-3xl shadow-sm hover:shadow-md transition-all flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div class="flex items-start gap-4">
                    <div class="w-12 h-12 bg-slate-100 dark:bg-slate-700 rounded-2xl flex items-center justify-center text-slate-500 dark:text-slate-400 shrink-0">
                        <span class="material-symbols-outlined">receipt_long</span>
                    </div>
                    <div>
                        <h3 class="font-bold text-lg text-slate-800 dark:text-white">Order #${o.invoice_no}</h3>
                        <p class="text-sm font-semibold text-slate-600 dark:text-slate-300">${o.pharmacy_name}</p>
                        <p class="text-xs text-slate-400 mt-1">${formatDate(o.bill_date)} &bull; ${o.item_count} Items</p>
                    </div>
                </div>
                <div class="flex items-center gap-6 justify-between md:justify-end w-full md:w-auto">
                    <div class="text-right">
                        <p class="font-extrabold text-lg text-primary">₹${parseFloat(o.total_amount).toFixed(2)}</p>
                        <span class="px-3 py-1 bg-${getStatusColor(o.status)}-50 dark:bg-${getStatusColor(o.status)}-900/30 text-${getStatusColor(o.status)}-600 dark:text-${getStatusColor(o.status)}-400 text-xs font-bold rounded-lg uppercase">${o.status}</span>
                    </div>
                    <div class="flex gap-2">
                        <button onclick="viewOrderDetails(${o.invoice_no})" class="p-2 bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 rounded-xl hover:bg-blue-100 dark:hover:bg-blue-900/50 active:scale-95 transition-all" title="View Details">
                            <span class="material-symbols-outlined">visibility</span>
                        </button>
                        <button onclick="cancelOrder(${o.invoice_no})" 
                            class="p-2 bg-red-50 dark:bg-red-900/30 text-red-600 dark:text-red-400 rounded-xl hover:bg-red-100 dark:hover:bg-red-900/50 active:scale-95 transition-all disabled:opacity-50 disabled:cursor-not-allowed disabled:grayscale" 
                            title="${o.status.toLowerCase() === 'pending' ? 'Cancel Order' : 'Cannot Cancel (' + o.status + ')'}"
                            ${o.status.toLowerCase() !== 'pending' ? 'disabled' : ''}>
                            <span class="material-symbols-outlined">cancel</span>
                        </button>
                    </div>
                </div>
            </div>
        `).join('');
    } catch (e) {
        console.error(e);
        container.innerHTML = '<div class="text-center p-4 text-red-500">Failed to load orders.</div>';
    }
}

async function viewOrderDetails(orderId) {
    const modal = document.getElementById('order-details-modal');
    const content = document.getElementById('order-details-content');
    if (modal) {
        modal.classList.remove('hidden');
        modal.classList.add('flex');
    }
    if (content) content.innerHTML = '<div class="flex justify-center py-8"><div class="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div></div>';

    try {
        const res = await fetch(`/get_order_details/${orderId}`);
        const items = await res.json();

        if (content) content.innerHTML = `
            <div class="space-y-3">
                <div class="flex justify-between items-center pb-2 border-b border-slate-100 dark:border-slate-700">
                    <span class="font-bold text-slate-500">Order ID</span>
                    <span class="font-bold">#${orderId}</span>
                </div>
                <h4 class="font-bold text-sm text-slate-500 uppercase mt-4 mb-2">Items</h4>
                <div class="space-y-3">
                ${items.map(item => `
                    <div class="flex justify-between items-center">
                        <div>
                            <p class="font-bold text-slate-800 dark:text-white">${item.medicine_name}</p>
                            <p class="text-xs text-slate-500">Qty: ${item.quantity} x ₹${parseFloat(item.price).toFixed(2)}</p>
                        </div>
                        <p class="font-bold text-slate-800 dark:text-white">₹${(item.quantity * item.price).toFixed(2)}</p>
                    </div>
                `).join('')}
                </div>
            </div>
        `;
    } catch (e) {
        if (content) content.innerHTML = '<div class="text-center text-red-500">Failed to load details.</div>';
    }
}

async function cancelOrder(orderId) {
    if (!confirm('Are you sure you want to cancel this order?')) return;

    try {
        const res = await fetch(`/cancel_citizen_order/${orderId}`, { method: 'POST' });
        const data = await res.json();

        if (data.success) {
            const toast = document.getElementById('order-success-toast');
            const toastMethod = document.getElementById('toast-method');
            const toastTotal = document.getElementById('toast-total');
            if (toastMethod) toastMethod.textContent = 'Order Cancelled';
            if (toastTotal) toastTotal.textContent = '';

            if (toast) {
                toast.classList.remove('hidden', 'translate-y-10', 'opacity-0');
                toast.classList.add('translate-y-0', 'opacity-100');
                setTimeout(() => {
                    toast.classList.remove('translate-y-0', 'opacity-100');
                    toast.classList.add('translate-y-10', 'opacity-0');
                    setTimeout(() => toast.classList.add('hidden'), 400);
                }, 2000);
            }

            fetchOrders();
            fetchRecentOrders();
        } else {
            alert(data.message);
        }
    } catch (e) {
        alert('An error occurred.');
    }
}

async function fetchRecentOrders() {
    const container = document.getElementById('dashboard-recent-orders');
    if (!container) return;

    try {
        const res = await fetch('/get_citizen_orders');
        const orders = await res.json();

        if (orders.length === 0) {
            container.innerHTML = `
                <div class="p-8 text-center text-slate-400 bg-slate-50 dark:bg-slate-900 rounded-3xl border border-slate-100 dark:border-slate-700">
                    <p class="font-semibold">No orders yet.</p>
                    <button onclick="showView('search')" class="mt-2 text-primary font-bold hover:underline text-sm">Order Medicines</button>
                </div>`;
            return;
        }

        const recent = orders.slice(0, 3);

        function getStatusColor(status) {
            if (status === 'Pending') return 'orange';
            if (status === 'Paid' || status === 'Completed') return 'green';
            if (status === 'Cancelled') return 'red';
            return 'slate';
        }

        function formatDate(dateStr) {
            if (!dateStr) return '';
            const date = new Date(dateStr);
            const d = String(date.getDate()).padStart(2, '0');
            const m = String(date.getMonth() + 1).padStart(2, '0');
            const y = date.getFullYear();
            return `${d}-${m}-${y}`;
        }

        container.innerHTML = recent.map(o => `
            <div class="bg-slate-50 dark:bg-slate-900/50 p-4 rounded-xl border border-slate-100 dark:border-slate-700 flex flex-col md:flex-row md:items-center justify-between gap-4 hover:bg-slate-100 dark:hover:bg-slate-800/50 transition-colors">
                <div class="flex items-start gap-4">
                    <div class="w-10 h-10 bg-white dark:bg-slate-800 rounded-xl flex items-center justify-center text-slate-500 dark:text-slate-400 shrink-0 border border-slate-100 dark:border-slate-700 shadow-sm">
                        <span class="material-symbols-outlined">receipt_long</span>
                    </div>
                    <div>
                        <h4 class="font-bold text-slate-800 dark:text-white">Order #${o.invoice_no}</h4>
                        <p class="text-xs text-slate-500">${o.pharmacy_name} &bull; ${formatDate(o.bill_date)}</p>
                    </div>
                </div>
                <div class="flex items-center gap-4 justify-between md:justify-end w-full md:w-auto">
                    <span class="px-2 py-1 bg-${getStatusColor(o.status)}-50 dark:bg-${getStatusColor(o.status)}-900/30 text-${getStatusColor(o.status)}-600 dark:text-${getStatusColor(o.status)}-400 text-[10px] font-bold rounded-md uppercase border border-${getStatusColor(o.status)}-100 dark:border-${getStatusColor(o.status)}-800">${o.status}</span>
                    <div class="flex items-center gap-2">
                        <p class="font-bold text-slate-800 dark:text-white text-sm">₹${parseFloat(o.total_amount).toFixed(2)}</p>
                        <button onclick="viewOrderDetails(${o.invoice_no})" class="p-1.5 hover:bg-white dark:hover:bg-slate-700 rounded-lg text-slate-400 hover:text-primary transition-all border border-transparent hover:border-slate-200 dark:hover:border-slate-600 shadow-sm" title="View">
                            <span class="material-symbols-outlined text-lg">visibility</span>
                        </button>
                        <button onclick="cancelOrder(${o.invoice_no})" 
                            class="p-1.5 hover:bg-white dark:hover:bg-slate-700 rounded-lg text-slate-400 hover:text-red-500 transition-all border border-transparent hover:border-red-100 dark:hover:border-red-900 shadow-sm disabled:opacity-30 disabled:cursor-not-allowed disabled:hover:text-slate-400" 
                            title="${o.status.toLowerCase() === 'pending' ? 'Cancel' : 'Cannot Cancel (' + o.status + ')'}"
                            ${o.status.toLowerCase() !== 'pending' ? 'disabled' : ''}>
                            <span class="material-symbols-outlined text-lg">cancel</span>
                        </button>
                    </div>
                </div>
            </div>
        `).join('');
    } catch (e) {
        console.error(e);
    }
}
