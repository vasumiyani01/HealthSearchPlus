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

function showSection(sectionId) {
    // Persist the active section
    localStorage.setItem('activeAdminSection', sectionId);

    const sections = ['dashboard-view', 'users-view', 'medicines-view', 'orders-view'];
    sections.forEach(id => {
        const el = document.getElementById(id);
        if (el) {
            if (id === sectionId + '-view') {
                el.classList.remove('hidden');
            } else {
                el.classList.add('hidden');
            }
        }
    });

    // Update Sidebar Active State
    const sidebarLinks = {
        'dashboard': 'nav-dashboard',
        'users': 'nav-users',
        'medicines': 'nav-medicines',
        'orders': 'nav-orders'
    };

    if (sectionId === 'orders') {
        fetchAdminOrders();
    }

    Object.keys(sidebarLinks).forEach(key => {
        const el = document.getElementById(sidebarLinks[key]);
        if (el) {
            if (key === sectionId) {
                el.classList.add('sidebar-item-active');
                el.classList.remove('text-slate-500', 'hover:text-primary');
            } else {
                el.classList.remove('sidebar-item-active');
                el.classList.add('text-slate-500', 'hover:text-primary');
            }
        }
    });
}

// Restore active section on page load
document.addEventListener('DOMContentLoaded', () => {
    const savedSection = localStorage.getItem('activeAdminSection') || 'dashboard';
    showSection(savedSection);
});

function filterUsers() {
    const searchInput = document.getElementById('user-search-input');
    const statusFilter = document.getElementById('status-filter');
    const typeFilter = document.getElementById('type-filter');

    if (!searchInput || !statusFilter || !typeFilter) return;

    const query = searchInput.value.toLowerCase();
    const statusVal = statusFilter.value;
    const typeVal = typeFilter.value;
    const users = document.querySelectorAll('.user-card');

    users.forEach(card => {
        const name = (card.dataset.name || '').toLowerCase();
        const email = (card.dataset.email || '').toLowerCase();
        const type = card.dataset.type || '';
        const status = card.dataset.status || '';

        const matchesSearch = name.includes(query) || email.includes(query) || type.toLowerCase().includes(query);
        const matchesStatus = statusVal === 'All' || status === statusVal;
        const matchesType = typeVal === 'All' || type === typeVal;

        if (matchesSearch && matchesStatus && matchesType) {
            card.classList.remove('hidden');
        } else {
            card.classList.add('hidden');
        }
    });

    // Sync quick requests button text
    const reqBtnText = document.getElementById('requests-btn-text');
    if (reqBtnText) {
        reqBtnText.innerText = (statusVal === 'Pending') ? 'Show All' : 'Requests';
    }

    updateNumbers();
}

function quickPendingFilter() {
    const statusFilter = document.getElementById('status-filter');
    if (!statusFilter) return;

    if (statusFilter.value === 'Pending') {
        statusFilter.value = 'All';
    } else {
        statusFilter.value = 'Pending';
    }
    filterUsers();
}

function goToPendingApprovals() {
    showSection('users');
    const statusFilter = document.getElementById('status-filter');
    if (statusFilter) {
        statusFilter.value = 'Pending';
        filterUsers();
    }
}

// Data Structure Concept: Generalized QuickSort Algorithm
function quickSort(arr, low, high, order, key) {
    if (low < high) {
        let pi = partition(arr, low, high, order, key);
        quickSort(arr, low, pi - 1, order, key);
        quickSort(arr, pi + 1, high, order, key);
    }
}

function partition(arr, low, high, order, key) {
    let pivot = arr[high].dataset[key].toLowerCase();
    let i = (low - 1);

    for (let j = low; j <= high - 1; j++) {
        let current = arr[j].dataset[key].toLowerCase();
        let shouldSwap = false;

        if (order === 'Asc') {
            if (current < pivot) shouldSwap = true;
        } else {
            if (current > pivot) shouldSwap = true;
        }

        if (shouldSwap) {
            i++;
            [arr[i], arr[j]] = [arr[j], arr[i]];
        }
    }
    [arr[i + 1], arr[high]] = [arr[high], arr[i + 1]];
    return (i + 1);
}

function sortUsers() {
    const sortOrderSelect = document.getElementById('sort-order');
    const container = document.getElementById('users-list');
    if (!sortOrderSelect || !container) return;

    const sortOrder = sortOrderSelect.value;
    const users = Array.from(container.querySelectorAll('.user-card'));

    // Applying QuickSort algorithm by name
    quickSort(users, 0, users.length - 1, sortOrder, 'name');

    // Re-append sorted elements to update DOM
    users.forEach(user => container.appendChild(user));
    updateNumbers();
}

function updateNumbers() {
    // Update User Numbers
    const visibleUsers = document.querySelectorAll('.user-card:not(.hidden)');
    visibleUsers.forEach((card, index) => {
        const badge = card.querySelector('.user-index');
        if (badge) badge.innerText = `#${index + 1}`;
    });

    // Update Medicine Numbers
    const visibleMeds = document.querySelectorAll('.med-card:not(.hidden)');
    visibleMeds.forEach((card, index) => {
        const badge = card.querySelector('.med-index');
        if (badge) badge.innerText = `#${index + 1}`;
    });
}

function filterMedicines() {
    const searchInput = document.getElementById('med-search-input');
    const prescriptionFilter = document.getElementById('med-filter-prescription');
    const categoryFilter = document.getElementById('med-filter-category');

    if (!searchInput || !prescriptionFilter || !categoryFilter) return;

    const query = searchInput.value.toLowerCase();
    const prescriptionVal = prescriptionFilter.value;
    const categoryVal = categoryFilter.value;
    const meds = document.querySelectorAll('.med-card');

    meds.forEach(card => {
        const name = (card.dataset.name || '').toLowerCase();
        const purpose = (card.dataset.purpose || '').toLowerCase();
        const prescription = card.dataset.prescription || 'No';
        const category = card.dataset.category || 'Tablet';

        const matchesSearch = name.includes(query) || purpose.includes(query);
        const matchesPrescription = prescriptionVal === 'All' || prescription === prescriptionVal;
        const matchesCategory = categoryVal === 'All' || category === categoryVal;

        if (matchesSearch && matchesPrescription && matchesCategory) {
            card.classList.remove('hidden');
        } else {
            card.classList.add('hidden');
        }
    });
    updateNumbers();
}

function sortMedicines() {
    const sortOrderSelect = document.getElementById('med-sort-order');
    const container = document.getElementById('medicines-list');
    if (!sortOrderSelect || !container) return;

    const sortOrder = sortOrderSelect.value;
    const meds = Array.from(container.querySelectorAll('.med-card'));

    // Applying QuickSort algorithm by name
    quickSort(meds, 0, meds.length - 1, sortOrder, 'name');

    // Re-append sorted elements to update DOM
    meds.forEach(med => container.appendChild(med));
    updateNumbers();
}

async function deleteMedicine(medId, name) {
    if (!confirm(`Are you sure you want to delete "${name}" from the repository?`)) return;

    try {
        const response = await fetch(`/admin/delete_medicine/${medId}`, {
            method: 'DELETE'
        });
        const result = await response.json();
        if (result.success) {
            const card = document.querySelector(`.med-card[data-id="${medId}"]`);
            if (card) {
                card.classList.add('scale-95', 'opacity-0');
                setTimeout(() => {
                    card.remove();
                    updateNumbers();
                }, 300);
            }
            alert(result.message);
        } else {
            alert(result.message);
        }
    } catch (error) {
        console.error('Error:', error);
        alert('An error occurred while deleting the medicine.');
    }
}

function openAddMedModal() {
    const modal = document.getElementById('add-med-modal');
    if (modal) {
        modal.classList.remove('hidden');
        modal.classList.add('flex');
    }
}

function closeAddMedModal() {
    const modal = document.getElementById('add-med-modal');
    if (modal) {
        modal.classList.add('hidden');
        modal.classList.remove('flex');
        const form = modal.querySelector('form');
        if (form) form.reset();
    }
}

async function submitAddMed(event) {
    event.preventDefault();
    const form = event.target;
    const formData = new FormData(form);

    try {
        const response = await fetch('/admin/add_medicine', {
            method: 'POST',
            body: formData
        });
        const result = await response.json();
        if (result.success) {
            alert('Medicine added successfully!');
            location.reload();
        } else {
            alert(result.message);
        }
    } catch (error) {
        console.error('Error:', error);
        alert('Failed to add medicine.');
    }
}

function openAddUserModal() {
    const modal = document.getElementById('add-user-modal');
    if (modal) {
        modal.classList.remove('hidden');
        modal.classList.add('flex');
    }
}

function closeAddUserModal() {
    const modal = document.getElementById('add-user-modal');
    if (modal) {
        modal.classList.add('hidden');
        modal.classList.remove('flex');
        // Reset fields
        const pharmacyFields = document.getElementById('pharmacy-fields');
        if (pharmacyFields) pharmacyFields.classList.add('hidden');
        const form = modal.querySelector('form');
        if (form) form.reset();
    }
}

function togglePharmacyFields() {
    const userTypeSelect = document.getElementById('user-type-select');
    const pharmacyFields = document.getElementById('pharmacy-fields');
    if (!userTypeSelect || !pharmacyFields) return;

    if (userTypeSelect.value === 'Pharmacy') {
        pharmacyFields.classList.remove('hidden');
    } else {
        pharmacyFields.classList.add('hidden');
    }
}

async function submitAddUser(event) {
    event.preventDefault();
    const form = event.target;
    const formData = new FormData(form);

    try {
        const response = await fetch('/admin/add_user', {
            method: 'POST',
            body: formData // Send as multipart/form-data
        });
        const result = await response.json();
        if (result.success) {
            alert('User added successfully. Refreshing list...');
            location.reload();
        } else {
            alert(result.message);
        }
    } catch (error) {
        console.error('Error:', error);
        alert('Failed to add user.');
    }
}

async function approveUser(userId, name) {
    if (!confirm(`Approve user "${name}"?`)) return;

    try {
        const response = await fetch(`/admin/approve_user/${userId}`, {
            method: 'POST'
        });
        const result = await response.json();

        if (result.success) {
            alert(result.message);
            location.reload(); // Reload to refresh both stats and the list
        } else {
            alert(result.message);
        }
    } catch (error) {
        console.error('Error:', error);
        alert('An error occurred during approval.');
    }
}

function showUserDetails(btn) {
    const card = btn.closest('.user-card');
    const data = card.dataset;

    const modal = document.getElementById('user-details-modal');
    const content = document.getElementById('user-details-content');

    if (!modal || !content) return;

    const isCitizen = data.type === 'Citizen';

    // Professional fields logic
    const license = isCitizen ? 'NA' : (data.license || '');
    let documentLink = '';
    if (isCitizen) {
        documentLink = '<p class="font-bold text-slate-700 dark:text-slate-200">NA</p>';
    } else if (data.document) {
        documentLink = `<a href="/${data.document}" target="_blank" class="text-primary hover:underline flex items-center gap-1 font-bold">View Document <span class="material-symbols-outlined text-sm">open_in_new</span></a>`;
    } else {
        documentLink = '<p class="font-bold text-slate-700 dark:text-slate-200"></p>';
    }

    content.innerHTML = `
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-4 md:gap-6">
            <div class="sm:col-span-2 flex items-center gap-4 mb-2 p-4 bg-primary/5 rounded-2xl">
                <div class="w-12 h-12 md:w-16 md:h-16 bg-primary/10 rounded-2xl flex items-center justify-center text-primary shrink-0">
                    <span class="material-symbols-outlined !text-3xl md:!text-4xl">${data.type === 'Pharmacy' ? 'local_pharmacy' : 'person'}</span>
                </div>
                <div class="min-w-0">
                    <h3 class="text-xl md:text-2xl font-black text-slate-800 dark:text-white truncate">${data.name}</h3>
                    <span class="px-2 py-1 rounded-lg bg-primary/10 text-primary text-[10px] font-bold uppercase tracking-wider">${data.type}</span>
                </div>
            </div>
            
            <div class="space-y-1">
                <p class="text-[10px] font-black uppercase text-slate-400 tracking-widest">Email Address</p>
                <p class="font-bold text-slate-700 dark:text-slate-200 break-all text-sm md:text-base">${data.email || ''}</p>
            </div>
            <div class="space-y-1">
                <p class="text-[10px] font-black uppercase text-slate-400 tracking-widest">Phone Number</p>
                <p class="font-bold text-slate-700 dark:text-slate-200 text-sm md:text-base">${data.mobile || ''}</p>
            </div>
            <div class="space-y-1">
                <p class="text-[10px] font-black uppercase text-slate-400 tracking-widest">License Number</p>
                <p class="font-bold text-slate-700 dark:text-slate-200 text-sm md:text-base">${license}</p>
            </div>
            <div class="space-y-1">
                <p class="text-[10px] font-black uppercase text-slate-400 tracking-widest">Verification Document</p>
                <div class="text-sm md:text-base">${documentLink}</div>
            </div>
            <div class="space-y-1">
                <p class="text-[10px] font-black uppercase text-slate-400 tracking-widest">Status</p>
                <div>
                    <span class="inline-block px-2 py-0.5 rounded text-[10px] font-bold ${data.status === 'Approved' ? 'bg-green-100 text-green-700' : 'bg-yellow-100 text-yellow-700'}">${data.status}</span>
                </div>
            </div>
             <div class="space-y-1">
                <p class="text-[10px] font-black uppercase text-slate-400 tracking-widest">City</p>
                <p class="font-bold text-slate-700 dark:text-slate-200 text-sm md:text-base">${data.city || ''}</p>
            </div>
            <div class="space-y-1">
                <p class="text-[10px] font-black uppercase text-slate-400 tracking-widest">State</p>
                <p class="font-bold text-slate-700 dark:text-slate-200 text-sm md:text-base">${data.state || ''}</p>
            </div>
             <div class="space-y-1">
                <p class="text-[10px] font-black uppercase text-slate-400 tracking-widest">Pincode</p>
                <p class="font-bold text-slate-700 dark:text-slate-200 text-sm md:text-base">${data.pincode || ''}</p>
            </div>
            <div class="space-y-1">
                <p class="text-[10px] font-black uppercase text-slate-400 tracking-widest">Joined On</p>
                <p class="font-bold text-slate-700 dark:text-slate-200 text-[11px] md:text-sm">${data.created || ''}</p>
            </div>
            <div class="space-y-1">
                <p class="text-[10px] font-black uppercase text-slate-400 tracking-widest">Updated On</p>
                <p class="font-bold text-slate-700 dark:text-slate-200 text-[11px] md:text-sm">${data.updated || ''}</p>
            </div>
            <div class="sm:col-span-2 space-y-1">
                <p class="text-[10px] font-black uppercase text-slate-400 tracking-widest">Address</p>
                <p class="font-bold text-slate-700 dark:text-slate-200 text-sm md:text-base">${data.address || ''}</p>
            </div>
        </div>
    `;

    modal.classList.remove('hidden');
    modal.classList.add('flex');
}

function closeUserDetails() {
    const modal = document.getElementById('user-details-modal');
    if (modal) {
        modal.classList.add('hidden');
        modal.classList.remove('flex');
    }
}

async function deleteUser(userId, name) {
    if (!confirm(`Are you sure you want to delete user "${name}"? This action cannot be undone.`)) return;

    try {
        const response = await fetch(`/delete_user/${userId}`, {
            method: 'DELETE'
        });
        const result = await response.json();

        if (result.success) {
            const card = document.querySelector(`.user-card[data-id="${userId}"]`);
            if (card) {
                card.classList.add('scale-95', 'opacity-0');
                setTimeout(() => card.remove(), 300);
            }
            alert(result.message);
        } else {
            alert(result.message);
        }
    } catch (error) {
        console.error('Error:', error);
        alert('An error occurred while deleting the user.');
    }
}

window.addEventListener('click', function (e) {
    const dropdown = document.getElementById('profile-dropdown');
    const profileButton = document.getElementById('profile-button');
    if (profileButton && dropdown && !profileButton.contains(e.target) && !dropdown.contains(e.target)) {
        dropdown.classList.add('hidden');
    }
});

async function fetchAdminOrders() {
    const container = document.getElementById('admin-orders-list');
    if (!container) return;
    container.innerHTML = '<div class="col-span-full text-center py-10"><div class="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto"></div><p class="mt-4 text-slate-500">Loading orders...</p></div>';

    try {
        const res = await fetch('/get_all_orders');
        window.allAdminOrders = await res.json();
        const orders = window.allAdminOrders;

        if (orders.length === 0) {
            container.innerHTML = `
                <div class="col-span-full flex flex-col items-center justify-center p-20 glass-card rounded-[2rem] text-center border-2 border-dashed border-slate-200 dark:border-slate-800">
                     <div class="w-20 h-20 bg-slate-100 dark:bg-slate-800 rounded-full flex items-center justify-center text-slate-300 mb-6">
                        <span class="material-symbols-outlined !text-4xl">shopping_cart_off</span>
                    </div>
                    <h3 class="text-xl font-bold text-slate-800 dark:text-white mb-2">No Online Orders</h3>
                    <p class="text-slate-500">There are no online orders in the system.</p>
                </div>
            `;
            return;
        }

        container.innerHTML = orders.map(o => `
            <div class="glass-card p-6 rounded-2xl hover:shadow-md transition-all flex flex-col md:flex-row md:items-center justify-between gap-6">
                <div class="flex items-start gap-4">
                    <div class="w-12 h-12 bg-blue-50 dark:bg-blue-900/30 rounded-xl flex items-center justify-center text-blue-600 dark:text-blue-400 shrink-0">
                        <span class="material-symbols-outlined">receipt_long</span>
                    </div>
                    <div>
                        <h4 class="font-bold text-slate-800 dark:text-white text-lg">Order #${o.invoice_no}</h4>
                        <div class="flex flex-wrap gap-x-4 gap-y-1 text-sm text-slate-500 mt-1">
                            <span class="flex items-center gap-1"><span class="material-symbols-outlined text-xs">store</span> ${o.pharmacy_name}</span>
                            <span class="flex items-center gap-1 font-bold text-slate-700 dark:text-slate-300"><span class="material-symbols-outlined text-xs">person</span> ${o.customer_name || 'N/A'}</span>
                            <span class="flex items-center gap-1"><span class="material-symbols-outlined text-xs">call</span> ${o.customer_mobile}</span>
                            <span class="flex items-center gap-1"><span class="material-symbols-outlined text-xs">calendar_today</span> ${o.bill_date}</span>
                        </div>
                    </div>
                </div>
                <div class="flex items-center gap-6 justify-between md:justify-end w-full md:w-auto">
                    <div class="text-right">
                        <p class="font-extrabold text-lg text-slate-800 dark:text-white">₹${parseFloat(o.total_amount).toFixed(2)}</p>
                        <span class="px-3 py-1 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 text-xs font-bold rounded-lg uppercase">${o.status}</span>
                    </div>
                    <button onclick="viewOrderItems(${o.invoice_no})" 
                        class="bg-primary hover:bg-blue-600 text-white px-5 py-2.5 rounded-xl text-sm font-bold shadow-lg shadow-primary/20 active:scale-95 transition-all flex items-center gap-2">
                        <span class="material-symbols-outlined text-sm">visibility</span>
                        View
                    </button>
                </div>
            </div>
        `).join('');
    } catch (e) {
        console.error(e);
        container.innerHTML = '<div class="col-span-full text-center text-red-500">Failed to fetch orders.</div>';
    }
}

function viewOrderItems(invoiceNo) {
    const order = window.allAdminOrders.find(o => o.invoice_no == invoiceNo);
    if (!order) return;

    const modal = document.getElementById('order-details-modal');
    const title = document.getElementById('order-modal-title');
    const content = document.getElementById('order-items-content');

    if (!modal || !title || !content) return;

    title.innerText = `Order Details #${order.invoice_no}`;

    let itemsHtml = `
        <div class="grid grid-cols-2 gap-4 mb-4 pb-4 border-b border-slate-100 dark:border-slate-700">
            <div>
                <p class="text-[10px] font-black uppercase text-slate-400 tracking-widest">Customer</p>
                <p class="font-bold text-slate-700 dark:text-white">${order.customer_name || 'N/A'}</p>
                <p class="text-[10px] text-slate-500">${order.customer_mobile}</p>
            </div>
            <div class="text-right">
                <p class="text-[10px] font-black uppercase text-slate-400 tracking-widest">Pharmacy</p>
                <p class="font-bold text-slate-700 dark:text-white">${order.pharmacy_name}</p>
            </div>
        </div>
        <div class="mb-6 p-4 bg-blue-50/50 dark:bg-blue-900/10 rounded-2xl border border-blue-100/50 dark:border-blue-900/30">
            <p class="text-[10px] font-black uppercase text-blue-500 dark:text-blue-400 tracking-widest mb-1 flex items-center gap-1">
                <span class="material-symbols-outlined text-xs">location_on</span> Delivery Address
            </p>
            <p class="text-sm text-slate-600 dark:text-slate-300 font-medium">${order.customer_address || 'Address not provided'}</p>
        </div>
        <div class="space-y-3">
            <div class="flex justify-between items-center mb-1">
                <p class="text-xs font-black uppercase text-slate-400 tracking-widest">Medicines</p>
                <p class="text-xs font-bold text-slate-400 tracking-widest">${order.bill_date}</p>
            </div>
    `;

    order.items.forEach(item => {
        itemsHtml += `
            <div class="flex items-center justify-between p-3 bg-slate-50 dark:bg-slate-800/50 rounded-xl">
                <div class="flex items-center gap-3">
                    <div class="w-8 h-8 bg-primary/10 rounded-lg flex items-center justify-center text-primary">
                        <span class="material-symbols-outlined text-sm">medication</span>
                    </div>
                    <div>
                        <p class="text-sm font-bold text-slate-800 dark:text-white">${item.medicine_name}</p>
                        <p class="text-[10px] text-slate-500">Qty: ${item.quantity} × ₹${item.price}</p>
                    </div>
                </div>
                <p class="text-sm font-extrabold text-primary">₹${(item.quantity * item.price).toFixed(2)}</p>
            </div>
        `;
    });

    itemsHtml += `
        </div>
        <div class="mt-6 pt-6 border-t-2 border-dashed border-slate-100 dark:border-slate-700 flex justify-between items-center">
            <p class="text-sm font-bold text-slate-500">Total Amount</p>
            <p class="text-2xl font-black text-primary">₹${parseFloat(order.total_amount).toFixed(2)}</p>
        </div>
    `;

    content.innerHTML = itemsHtml;
    modal.classList.remove('hidden');
    modal.classList.add('flex');
}

function closeOrderItems() {
    const modal = document.getElementById('order-details-modal');
    if (modal) {
        modal.classList.add('hidden');
        modal.classList.remove('flex');
    }
}
