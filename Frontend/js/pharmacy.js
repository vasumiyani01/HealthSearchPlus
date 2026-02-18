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
    // Persist
    localStorage.setItem('activePharmacySection', sectionId);

    // Hide/Show logic
    const viewBills = document.getElementById('view-bills-section');
    const sections = ['dashboard-view', 'inventory-view', 'orders-view', 'billing-view'];

    if (sectionId === 'view_bills') {
        // Specialized view for transaction history
        sections.forEach(id => {
            const el = document.getElementById(id);
            if (el) el.classList.add('hidden');
        });
        if (viewBills) {
            viewBills.classList.remove('hidden');
            renderBillsList();
        }
    } else {
        if (viewBills) viewBills.classList.add('hidden');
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
    }

    // Update Sidebar Active State
    const sidebarLinks = {
        'dashboard': 'nav-dashboard',
        'inventory': 'nav-inventory',
        'orders': 'nav-orders',
        'billing': 'nav-billing'
    };

    Object.keys(sidebarLinks).forEach(key => {
        const el = document.getElementById(sidebarLinks[key]);
        if (el) {
            if (key === sectionId || (sectionId === 'view_bills' && key === 'billing')) {
                el.classList.add('sidebar-item-active');
                el.classList.remove('text-slate-500', 'hover:text-primary');
            } else {
                el.classList.remove('sidebar-item-active');
                el.classList.add('text-slate-500', 'hover:text-primary');
            }
        }
    });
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

// Initialize last active section on load
window.addEventListener('DOMContentLoaded', () => {
    const activeSection = localStorage.getItem('activePharmacySection') || 'dashboard';
    showSection(activeSection);
});

function openProfileModal() {
    const modal = document.getElementById('profile-modal');
    if (modal) {
        modal.classList.remove('hidden');
        modal.classList.add('flex');
    }
    // Close dropdown if open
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

// Global data from injected tag
let pharmacyMedicines = [];
let generatedBills = [];
let currentInvoiceId = null;

function initPharmacyData() {
    const dataEl = document.getElementById('pharmacy-data');
    if (dataEl) {
        const pharmacyData = JSON.parse(dataEl.textContent);
        pharmacyMedicines = pharmacyData.medicines || [];
        generatedBills = pharmacyData.recentBills || [];
        currentInvoiceId = pharmacyData.nextInvoiceId;
    }
}

window.addEventListener('load', () => {
    initPharmacyData();
    updateInvoiceDisplay();
    updateBillDate();

    // Init Billing Table
    const tbody = document.getElementById('billing-items-body');
    if (tbody && tbody.children.length === 0) {
        addBillingRow();
    }
});

function showViewBills() {
    showSection('view_bills');
}

function updateBillDate() {
    const el = document.getElementById('display-bill-date');
    if (el) {
        const now = new Date();
        const day = String(now.getDate()).padStart(2, '0');
        const month = String(now.getMonth() + 1).padStart(2, '0');
        const year = now.getFullYear();
        el.innerText = `${day}-${month}-${year}`;
    }
}

function updateInvoiceDisplay() {
    const el = document.getElementById('display-invoice-no');
    if (el && currentInvoiceId !== null) el.innerText = currentInvoiceId;
}

function generateBill() {
    const name = document.getElementById('bill-customer-name').value;
    const contactInput = document.getElementById('bill-customer-contact');
    const contact = contactInput.value.trim();
    const address = document.getElementById('bill-customer-address').value;

    // Collect Medicine Items
    const items = [];
    const rows = document.querySelectorAll('#billing-items-body tr');
    rows.forEach(row => {
        const descInput = row.querySelector('.bill-desc');
        const qtyInput = row.querySelector('.bill-qty');
        const rateInput = row.querySelector('.bill-rate');
        const amountSpan = row.querySelector('.bill-amount');

        if (descInput && qtyInput && rateInput && amountSpan) {
            const desc = descInput.value;
            const qty = qtyInput.value;
            const rate = rateInput.value;
            const amount = amountSpan.innerText;
            const med_id = row.dataset.medId;
            if (desc && qty && rate) {
                items.push({ med_id, desc, qty, rate, amount });
            }
        }
    });

    if (!name || contact.length !== 10 || !address) {
        alert('Please fill in all customer details accurately (Contact must be 10 digits).');
        return;
    }

    if (items.length === 0) {
        alert('Please add at least one medicine item.');
        return;
    }

    const paymentMode = document.querySelector('input[name="payment-method"]:checked')?.value;
    if (!paymentMode) {
        alert('Please select a payment method.');
        return;
    }

    const totalAmount = document.getElementById('billing-total-amount').innerText;
    const formattedId = currentInvoiceId;
    const date = new Date().toLocaleDateString('en-GB');

    const billData = {
        id: currentInvoiceId,
        invoiceNo: formattedId,
        customerName: name,
        contact: contact,
        address: address,
        items: items,
        totalAmount: totalAmount,
        paymentMode: paymentMode,
        date: date
    };

    // Send to Backend
    fetch('/generate_offline_bill', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(billData)
    })
        .then(response => response.json())
        .then(data => {
            if (data.success) {
                generatedBills.push({ ...billData, order_id: data.order_id });
                renderBillsList();

                let billSummary = `Bill generated successfully!\n\nInvoice No: ${formattedId}\nCustomer: ${name}\n\nItems:\n`;
                items.forEach((item, index) => {
                    billSummary += `${index + 1}. ${item.desc} - ${item.qty} x ${item.rate} = ${item.amount}\n`;
                });
                billSummary += `\nTotal Amount: ₹${totalAmount}\nPayment: ${paymentMode}`;

                alert(billSummary);

                const form = document.getElementById('bill-form');
                if (form) form.reset();
                const tbody = document.getElementById('billing-items-body');
                if (tbody) tbody.innerHTML = '';
                addBillingRow();
                updateBillingTotal();

                location.reload();
            } else {
                alert('Error generating bill: ' + data.message);
            }
        })
        .catch(error => {
            console.error('Error:', error);
            alert('Failed to generate bill. Please check console.');
        });
}

function renderBillsList() {
    const tbody = document.getElementById('bills-list-body');
    const noMsg = document.getElementById('no-bills-message');
    if (!tbody) return;
    tbody.innerHTML = '';

    if (generatedBills.length === 0) {
        if (noMsg) noMsg.classList.remove('hidden');
        return;
    }
    if (noMsg) noMsg.classList.add('hidden');

    generatedBills.forEach((bill, index) => {
        const tr = document.createElement('tr');
        tr.className = "hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors";
        tr.innerHTML = `
            <td class="p-6 text-slate-500 font-bold">${index + 1}</td>
            <td class="p-6 font-bold text-slate-800 dark:text-slate-200">#${bill.invoiceNo}</td>
            <td class="p-6 font-bold text-slate-700 dark:text-slate-300">${bill.customerName}</td>
            <td class="p-6 text-slate-500">${bill.contact}</td>
            <td class="p-6 text-right font-black text-primary">₹${bill.totalAmount}</td>
            <td class="p-6 text-slate-500 text-sm">${bill.date}</td>
            <td class="p-6 text-center">
                <div class="flex items-center justify-center gap-2">
                    <button onclick="viewBillDetails(${bill.order_id})" class="p-2 text-blue-500 hover:bg-blue-50 dark:hover:bg-blue-900/20 rounded-lg transition-colors" title="View Bill">
                        <span class="material-symbols-outlined">visibility</span>
                    </button>
                    <button onclick="openEditBillModal(${bill.order_id})" class="p-2 text-amber-500 hover:bg-amber-50 dark:hover:bg-amber-900/20 rounded-lg transition-colors" title="Edit Bill">
                        <span class="material-symbols-outlined">edit</span>
                    </button>
                    <button onclick="deleteBill(${bill.order_id})" class="p-2 text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-colors" title="Delete Bill">
                        <span class="material-symbols-outlined">delete</span>
                    </button>
                </div>
            </td>
         `;
        tbody.appendChild(tr);
    });
}

function deleteBill(id) {
    if (confirm('Are you sure you want to delete this bill? This will restore the stock.')) {
        fetch(`/delete_offline_bill/${id}`, {
            method: 'DELETE'
        })
            .then(response => response.json())
            .then(data => {
                if (data.success) {
                    alert(data.message);
                    generatedBills = generatedBills.filter(b => b.order_id !== id);
                    renderBillsList();
                    location.reload();
                } else {
                    alert('Error deleting bill: ' + data.message);
                }
            })
            .catch(error => {
                console.error('Error:', error);
                alert('Failed to delete bill.');
            });
    }
}

function viewBillDetails(id) {
    const bill = generatedBills.find(b => b.order_id === id);
    if (!bill) return;

    const content = document.getElementById('view-bill-content');
    if (!content) return;

    let itemsHtml = '';
    bill.items.forEach((item, idx) => {
        itemsHtml += `
            <tr>
                <td class="py-2 text-center text-slate-500">${idx + 1}</td>
                <td class="py-2 font-medium">${item.desc}</td>
                <td class="py-2 text-center text-slate-500 text-xs">${item.expiry || 'N/A'}</td>
                <td class="py-2 text-center">${item.qty}</td>
                <td class="py-2 text-center">₹${item.rate}</td>
                <td class="py-2 text-right font-bold">₹${item.amount}</td>
            </tr>
        `;
    });

    content.innerHTML = `
        <div class="space-y-6">
            <div class="flex justify-between items-start border-b border-slate-100 dark:border-slate-800 pb-6 mb-6">
                <div>
                     <h2 class="text-3xl font-black text-primary">INVOICE</h2>
                     <p class="text-slate-500 font-bold mt-1">#${bill.invoiceNo}</p>
                </div>
                <div class="text-right">
                     <p class="text-sm font-bold text-slate-400 uppercase tracking-widest">Date</p>
                     <p class="font-bold text-slate-800 dark:text-white">${bill.date}</p>
                </div>
            </div>

            <div class="grid grid-cols-2 gap-8 mb-8">
                <div>
                    <p class="text-xs font-bold text-slate-400 uppercase tracking-widest mb-1">Billed To</p>
                    <h4 class="text-lg font-bold text-slate-800 dark:text-white">${bill.customerName}</h4>
                    <p class="text-slate-500 text-sm mt-1">${bill.address}</p>
                    <p class="text-slate-500 text-sm mt-1 font-mono">${bill.contact}</p>
                </div>
                <div class="text-right">
                    <p class="text-xs font-bold text-slate-400 uppercase tracking-widest mb-1">Issued By</p>
                    <h4 class="text-lg font-bold text-slate-800 dark:text-white">${window.PHARMACY_NAME || ''}</h4>
                    <p class="text-slate-500 text-sm mt-1 mb-1">${window.PHARMACY_ADDRESS || ''}</p>
                    <p class="text-slate-500 text-sm">${window.PHARMACY_CITY || ''} - ${window.PHARMACY_PINCODE || ''}</p>
                </div>
            </div>

            <div class="border rounded-2xl border-slate-200 dark:border-slate-700 overflow-hidden">
                <table class="w-full text-left">
                    <thead class="bg-slate-50 dark:bg-slate-800 text-xs uppercase font-bold text-slate-500 dark:text-slate-400">
                        <tr>
                            <th class="p-3 text-center w-12">#</th>
                            <th class="p-3">Description</th>
                            <th class="p-3 text-center">Expiry</th>
                            <th class="p-3 text-center w-16">Qty</th>
                            <th class="p-3 text-center w-20">Rate</th>
                            <th class="p-3 text-right w-24">Amount</th>
                        </tr>
                    </thead>
                    <tbody class="divide-y divide-slate-100 dark:divide-slate-800 text-sm text-slate-700 dark:text-slate-300 p-3">
                        ${itemsHtml}
                    </tbody>
                     <tfoot class="bg-slate-50 dark:bg-slate-800">
                        <tr>
                            <td colspan="5" class="p-4 text-right font-bold text-slate-600 dark:text-slate-400 uppercase text-xs tracking-wider">Total Amount</td>
                            <td class="p-4 text-right font-black text-xl text-primary">₹${bill.totalAmount}</td>
                        </tr>
                    </tfoot>
                </table>
            </div>
        </div>
    `;

    const modal = document.getElementById('view-bill-modal');
    if (modal) {
        modal.classList.remove('hidden');
        modal.classList.add('flex');
    }
}

// Edit Bill Logic
function openEditBillModal(id) {
    const bill = generatedBills.find(b => b.order_id === id);
    if (!bill) return;

    const invoiceNoEl = document.getElementById('edit-bill-invoice-no');
    const invoiceDisplayEl = document.getElementById('edit-bill-invoice-no-display');
    const nameEl = document.getElementById('edit-bill-customer-name');
    const contactEl = document.getElementById('edit-bill-customer-contact');
    const addressEl = document.getElementById('edit-bill-customer-address');

    if (invoiceNoEl) invoiceNoEl.value = bill.invoiceNo;
    if (invoiceDisplayEl) invoiceDisplayEl.innerText = bill.invoiceNo;
    if (nameEl) nameEl.value = bill.customerName;
    if (contactEl) contactEl.value = bill.contact;
    if (addressEl) addressEl.value = bill.address;

    const radios = document.getElementsByName('edit-payment-method');
    radios.forEach(r => {
        if (r.value === bill.paymentMode) r.checked = true;
    });

    const tbody = document.getElementById('edit-bill-items-body');
    if (tbody) {
        tbody.innerHTML = '';
        bill.items.forEach(item => {
            addEditBillRow(item);
        });
    }

    updateEditTotals();

    const modal = document.getElementById('edit-bill-modal');
    if (modal) {
        modal.classList.remove('hidden');
        modal.classList.add('flex');
    }
}

function closeEditBillModal() {
    const modal = document.getElementById('edit-bill-modal');
    if (modal) {
        modal.classList.add('hidden');
        modal.classList.remove('flex');
    }
}

function addEditBillRow(existingItem = null) {
    const tbody = document.getElementById('edit-bill-items-body');
    if (!tbody) return;
    const tr = document.createElement('tr');

    let options = '<option value="">Select Medicine</option>';
    pharmacyMedicines.forEach(m => {
        const selected = existingItem && existingItem.medicine_id == m.id ? 'selected' : '';
        options += `<option value="${m.id}" data-price="${m.pharmacy_price}" data-stock="${m.stock}" ${selected}>${m.name}</option>`;
    });

    tr.innerHTML = `
        <td class="p-3">
            <select class="w-full bg-transparent outline-none edit-item-med" onchange="updateEditRow(this)">
                ${options}
            </select>
        </td>
        <td class="p-3 text-center">
             <span class="edit-item-expiry text-xs text-slate-500">${existingItem ? (existingItem.expiry || 'N/A') : '-'}</span>
        </td>
        <td class="p-3">
            <input type="number" class="w-full bg-transparent text-center outline-none edit-item-qty" 
                value="${existingItem ? existingItem.qty : 1}" min="1" oninput="updateEditRow(this)">
        </td>
        <td class="p-3 text-center">
            ₹<span class="edit-item-rate">${existingItem ? existingItem.rate : '0.00'}</span>
        </td>
        <td class="p-3 text-right font-bold">
            ₹<span class="edit-item-amount">${existingItem ? existingItem.amount : '0.00'}</span>
        </td>
        <td class="p-3 text-center">
            <button type="button" onclick="this.closest('tr').remove(); updateEditTotals()" class="text-red-400 hover:text-red-600">
                <span class="material-symbols-outlined text-sm">delete</span>
            </button>
        </td>
    `;
    tbody.appendChild(tr);
}

function updateEditRow(el) {
    const tr = el.closest('tr');
    const select = tr.querySelector('.edit-item-med');
    const qtyInput = tr.querySelector('.edit-item-qty');
    const rateSpan = tr.querySelector('.edit-item-rate');
    const amountSpan = tr.querySelector('.edit-item-amount');
    const expirySpan = tr.querySelector('.edit-item-expiry');

    const selectedOption = select.options[select.selectedIndex];
    const price = parseFloat(selectedOption.dataset.price || 0);
    const stock = parseInt(selectedOption.dataset.stock || 0);
    let qty = parseInt(qtyInput.value || 0);

    if (qty > stock) {
        alert(`Insufficient Stock! Only ${stock} units available.`);
        qtyInput.value = stock;
        qty = stock;
    }

    // Find medicine object for additional data like expiry
    const medId = select.value;
    const med = pharmacyMedicines.find(m => m.id == medId);
    if (med && expirySpan) {
        let exp = (med.exp_date || '').replace(/\//g, '-');
        if (exp && exp.length === 7 && exp.includes('-')) exp = '01-' + exp;
        expirySpan.textContent = exp || 'N/A';
    }

    if (rateSpan) rateSpan.innerText = price.toFixed(2);
    if (amountSpan) amountSpan.innerText = (price * qty).toFixed(2);

    updateEditTotals();
}

function updateEditTotals() {
    let total = 0;
    document.querySelectorAll('.edit-item-amount').forEach(span => {
        total += parseFloat(span.innerText || 0);
    });
    const totalEl = document.getElementById('edit-bill-total-amount');
    if (totalEl) totalEl.innerText = '₹' + total.toFixed(2);
}

async function saveEditedBill() {
    const invoiceNo = document.getElementById('edit-bill-invoice-no').value;
    const name = document.getElementById('edit-bill-customer-name').value;
    const contact = document.getElementById('edit-bill-customer-contact').value;
    const address = document.getElementById('edit-bill-customer-address').value;
    const paymentMode = document.querySelector('input[name="edit-payment-method"]:checked')?.value;

    const items = [];
    document.querySelectorAll('#edit-bill-items-body tr').forEach(tr => {
        const medId = tr.querySelector('.edit-item-med').value;
        const qty = tr.querySelector('.edit-item-qty').value;
        const rate = tr.querySelector('.edit-item-rate').innerText;
        const amount = tr.querySelector('.edit-item-amount').innerText;
        if (medId && qty > 0) {
            items.push({ med_id: medId, qty: qty, rate: rate, amount: amount });
        }
    });

    if (!name || contact.length !== 10 || !address || !paymentMode || items.length === 0) {
        alert('Please fill all fields correctly.');
        return;
    }

    const data = {
        invoiceNo: invoiceNo,
        customerName: name,
        contact: contact,
        address: address,
        paymentMode: paymentMode,
        totalAmount: document.getElementById('edit-bill-total-amount').innerText.replace('₹', ''),
        items: items
    };

    try {
        const response = await fetch('/update_offline_bill', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data)
        });
        const result = await response.json();
        if (result.success) {
            alert('Bill updated successfully!');
            location.reload();
        } else {
            alert('Error: ' + result.message);
        }
    } catch (e) {
        console.error(e);
        alert('Failed to update bill.');
    }
}

// Dynamic Billing Table Logic
function addBillingRow() {
    const tbody = document.getElementById('billing-items-body');
    if (!tbody) return;
    const rowCount = tbody.rows.length + 1;
    const tr = document.createElement('tr');
    tr.innerHTML = `
        <td class="p-4 text-center text-slate-500 font-bold billing-sr-no">${rowCount}</td>
        <td class="p-4">
            <div class="med-dropdown-container">
                <input type="text" class="bill-desc w-full bg-transparent outline-none border-b border-slate-200 dark:border-slate-700 focus:border-primary transition-colors text-slate-800 dark:text-slate-200" 
                    placeholder="Type Medicine Name..." 
                    onfocus="toggleBillingDropdown(this, true)"
                    oninput="filterBillingMedicines(this)"
                    onclick="event.stopPropagation()">
                <div class="med-dropdown-menu">
                    <div class="med-dropdown-list">
                        ${pharmacyMedicines.map(med => `
                            <div class="med-dropdown-item" onclick="selectBillingMedicine(this, ${JSON.stringify(med).replace(/"/g, '&quot;')})">
                                <div>
                                    <div class="med-name">${med.name}</div>
                                    <div class="text-[10px] text-slate-400 font-medium flex gap-2">
                                        <span>${med.manufacturer || ''}</span>
                                        ${med.category ? `<span class="text-blue-400">· ${med.category}</span>` : ''}
                                    </div>
                                </div>
                                <div class="text-right">
                                    <div class="text-xs font-bold text-emerald-600">₹${med.price}</div>
                                    <div class="med-stock ${med.stock > 10 ? 'stock-high' : med.stock > 0 ? 'stock-low' : 'stock-out'}">
                                        ${med.stock} left
                                    </div>
                                </div>
                            </div>
                        `).join('')}
                    </div>
                </div>
            </div>
        </td>
        <td class="p-4 text-left text-xs text-slate-500" style="padding-left:28px;"><span class="bill-expiry">-</span></td>
        <td class="p-4 text-center"><input type="number" oninput="calculateRowAmount(this)" class="bill-qty w-full text-center bg-transparent outline-none border-b border-slate-200 dark:border-slate-700 focus:border-primary transition-colors text-slate-800 dark:text-slate-200 no-spinner" placeholder="0"></td>
        <td class="p-4 text-center"><input type="number" oninput="calculateRowAmount(this)" class="bill-rate w-full text-center bg-transparent outline-none border-b border-slate-200 dark:border-slate-700 focus:border-primary transition-colors text-slate-800 dark:text-slate-200 no-spinner cursor-not-allowed" placeholder="0.00" readonly></td>
        <td class="p-4 text-right font-bold text-slate-700 dark:text-slate-300 bill-amount">0.00</td>
        <td class="p-4 text-center">
            <button type="button" onclick="removeBillingRow(this)" class="text-slate-400 hover:text-red-500 transition-colors">
                <span class="material-symbols-outlined text-lg">delete</span>
            </button>
        </td>
    `;
    tbody.appendChild(tr);
    updateSrNos();
}

function toggleBillingDropdown(input, show) {
    document.querySelectorAll('.med-dropdown-menu').forEach(menu => {
        if (menu !== input.nextElementSibling) menu.style.display = 'none';
    });
    const menu = input.nextElementSibling;
    if (menu) menu.style.display = show ? 'flex' : 'none';
}

function filterBillingMedicines(searchInput) {
    const query = searchInput.value.toLowerCase();
    const menu = searchInput.nextElementSibling;
    if (!menu) return;
    const items = menu.querySelectorAll('.med-dropdown-item');
    let hasResults = false;

    items.forEach(item => {
        const name = item.querySelector('.med-name').innerText.toLowerCase();
        if (name.includes(query)) {
            item.style.display = 'flex';
            hasResults = true;
        } else {
            item.style.display = 'none';
        }
    });

    menu.style.display = (query.length > 0 && hasResults) ? 'flex' : (query.length === 0 ? 'flex' : 'none');
}

function selectBillingMedicine(item, med) {
    const row = item.closest('tr');
    const descInput = row.querySelector('.bill-desc');
    const rateInput = row.querySelector('.bill-rate');
    const expirySpan = row.querySelector('.bill-expiry');

    if (descInput) descInput.value = med.name;
    row.dataset.stock = med.stock || 0;
    row.dataset.medId = med.id;
    if (rateInput) rateInput.value = med.price || 0;

    let exp = (med.exp_date || '').replace(/\//g, '-');
    if (exp && exp.length === 7 && exp.includes('-')) exp = '01-' + exp;
    if (expirySpan) expirySpan.textContent = exp || 'N/A';

    toggleBillingDropdown(descInput, false);
    calculateRowAmount(rateInput);
}

window.addEventListener('click', () => {
    document.querySelectorAll('.med-dropdown-menu').forEach(menu => {
        menu.style.display = 'none';
    });
});

function removeBillingRow(btn) {
    const row = btn.closest('tr');
    if (row) row.remove();
    updateSrNos();
    updateBillingTotal();
}

function updateSrNos() {
    const rows = document.querySelectorAll('#billing-items-body tr');
    rows.forEach((row, index) => {
        const srNoEl = row.querySelector('.billing-sr-no');
        if (srNoEl) srNoEl.innerText = index + 1;
    });
}

function calculateRowAmount(input) {
    const row = input.closest('tr');
    const qtyInput = row.querySelector('.bill-qty');
    const amountSpan = row.querySelector('.bill-amount');
    const rateInput = row.querySelector('.bill-rate');

    if (!qtyInput || !amountSpan || !rateInput) return;

    const qty = parseFloat(qtyInput.value) || 0;
    const availableStock = parseFloat(row.dataset.stock) || 0;

    if (qty > availableStock) {
        alert(`Insufficient Stock! Only ${availableStock} units available.`);
        qtyInput.value = '';
        amountSpan.innerText = '0.00';
        updateBillingTotal();
        return;
    }

    const rate = parseFloat(rateInput.value) || 0;
    const amount = qty * rate;
    amountSpan.innerText = amount.toFixed(2);
    updateBillingTotal();
}

function updateBillingTotal() {
    const quantities = document.querySelectorAll('.bill-qty');
    const amounts = document.querySelectorAll('.bill-amount');

    let totalQty = 0;
    quantities.forEach(el => totalQty += parseFloat(el.value) || 0);

    let totalAmount = 0;
    amounts.forEach(el => totalAmount += parseFloat(el.innerText) || 0);

    const totalQtyEl = document.getElementById('billing-total-qty');
    const totalAmountEl = document.getElementById('billing-total-amount');

    if (totalQtyEl) totalQtyEl.innerText = totalQty;
    if (totalAmountEl) totalAmountEl.innerText = totalAmount.toFixed(2);
}

function clearBillForm() {
    if (confirm('Are you sure you want to clear all billing data?')) {
        const form = document.getElementById('bill-form');
        if (form) form.reset();
        const tbody = document.getElementById('billing-items-body');
        if (tbody) tbody.innerHTML = '';
        addBillingRow();
        updateBillingTotal();
    }
}

// Inventory Logic
function searchInventory() {
    const queryEl = document.getElementById('inventory-search');
    const query = queryEl ? queryEl.value.toLowerCase() : '';
    const rxFilterEl = document.getElementById('rx-filter');
    const rxFilter = rxFilterEl ? rxFilterEl.value : 'all';
    const stockFilterEl = document.getElementById('stock-filter');
    const stockFilter = stockFilterEl ? stockFilterEl.value : 'all';
    const sortEl = document.getElementById('inventory-sort');
    const sortValue = sortEl ? sortEl.value : 'az';
    const grid = document.getElementById('inventory-grid');
    if (!grid) return;
    const items = Array.from(document.querySelectorAll('.inventory-item'));

    items.forEach(item => {
        const nameNode = item.querySelector('.inventory-name');
        const name = nameNode ? nameNode.innerText.toLowerCase() : '';
        const rx = item.dataset.rx;
        const stock = parseInt(item.dataset.stock);

        let show = true;
        if (query && !name.includes(query)) show = false;
        if (show && rxFilter !== 'all' && rx !== rxFilter) show = false;
        if (show && stockFilter !== 'all') {
            if (stockFilter === 'instock' && stock <= 0) show = false;
            else if (stockFilter === 'outofstock' && stock > 0) show = false;
        }

        if (show) {
            item.classList.remove('hidden');
            item.classList.add('flex');
        } else {
            item.classList.add('hidden');
            item.classList.remove('flex');
        }
    });

    items.sort((a, b) => {
        const nameA = a.querySelector('.inventory-name')?.innerText.toLowerCase() || '';
        const nameB = b.querySelector('.inventory-name')?.innerText.toLowerCase() || '';
        const stockA = parseInt(a.dataset.stock) || 0;
        const stockB = parseInt(b.dataset.stock) || 0;

        if (sortValue === 'az') return nameA.localeCompare(nameB);
        if (sortValue === 'za') return nameB.localeCompare(nameA);
        if (sortValue === 'stock-asc') return stockA - stockB;
        if (sortValue === 'stock-desc') return stockB - stockA;
        return 0;
    });

    items.forEach(item => grid.appendChild(item));

    const noResults = document.getElementById('inventory-no-results');
    if (noResults) {
        const visibleItems = items.filter(i => !i.classList.contains('hidden'));
        if (visibleItems.length === 0 && items.length > 0) noResults.classList.remove('hidden');
        else noResults.classList.add('hidden');
    }
}

function openEditMedicineModal(btn) {
    const id = btn.dataset.id;
    const name = btn.dataset.name;
    const mfg = btn.dataset.mfg;
    const exp = btn.dataset.exp;
    const stock = btn.dataset.stock;
    const price = btn.dataset.price;

    const medIdEl = document.getElementById('edit-med-id');
    const medNameEl = document.getElementById('edit-modal-med-name');
    const mfgDateEl = document.getElementById('edit-mfg-date');
    const expDateEl = document.getElementById('edit-exp-date');
    const stockEl = document.getElementById('edit-stock');
    const priceEl = document.getElementById('edit-price');

    if (medIdEl) medIdEl.value = id;
    if (medNameEl) medNameEl.innerText = name;
    if (mfgDateEl) mfgDateEl.value = mfg === 'N/A' || mfg === 'None' ? '' : mfg;
    if (expDateEl) expDateEl.value = exp === 'N/A' || exp === 'None' ? '' : exp;
    if (stockEl) stockEl.value = stock;
    if (priceEl) priceEl.value = price;

    const modal = document.getElementById('edit-medicine-modal');
    if (modal) {
        modal.classList.remove('hidden');
        modal.classList.add('flex');
    }
}

function closeEditMedicineModal() {
    const modal = document.getElementById('edit-medicine-modal');
    if (modal) {
        modal.classList.add('hidden');
        modal.classList.remove('flex');
    }
}

async function saveMedicineDetails() {
    const id = document.getElementById('edit-med-id').value;
    const mfg = document.getElementById('edit-mfg-date').value;
    const exp = document.getElementById('edit-exp-date').value;
    const stock = document.getElementById('edit-stock').value;
    const price = document.getElementById('edit-price').value;

    if (!id) return;

    const fullDateRegex = /^(0[1-9]|[12][0-9]|3[01])-(0[1-9]|1[0-2])-\d{4}$/;
    const monthYearRegex = /^(0[1-9]|1[0-2])-\d{4}$/;
    const slashMonthYearRegex = /^(0[1-9]|1[0-2])\/\d{4}$/;

    function validateAndFormatDate(dateStr) {
        if (!dateStr) return true;
        if (fullDateRegex.test(dateStr)) return true;
        if (monthYearRegex.test(dateStr)) return true;
        if (slashMonthYearRegex.test(dateStr)) return true;
        return false;
    }

    if (!validateAndFormatDate(mfg)) {
        alert("Invalid MFG Date format. Please use DD-MM-YYYY or MM-YYYY.");
        return;
    }
    if (!validateAndFormatDate(exp)) {
        alert("Invalid EXP Date format. Please use DD-MM-YYYY or MM-YYYY.");
        return;
    }

    const data = {
        medicine_id: id,
        mfg_date: mfg,
        exp_date: exp,
        stock: stock,
        price: price
    };

    try {
        const response = await fetch('/update_medicine_stock', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data)
        });

        const result = await response.json();
        if (result.success) {
            alert('Medicine details updated successfully!');
            closeEditMedicineModal();
            localStorage.setItem('activePharmacySection', 'inventory');
            window.location.reload();
        } else {
            alert('Error updating: ' + result.message);
        }
    } catch (e) {
        console.error(e);
        alert('Failed to update. Please try again.');
    }
}

async function clearMedicineDetails(id, name) {
    if (!confirm(`Are you sure you want to clear the details for ${name} ?`)) {
        return;
    }

    try {
        const response = await fetch('/clear_medicine_details', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ medicine_id: id })
        });

        const result = await response.json();
        if (result.success) {
            alert('Medicine details cleared successfully!');
            localStorage.setItem('activePharmacySection', 'inventory');
            window.location.reload();
        } else {
            alert('Error clearing details: ' + result.message);
        }
    } catch (e) {
        console.error(e);
        alert('Failed to clear details. Please try again.');
    }
}

// Orders Logic
async function markOrderDelivered(btn, orderId) {
    if (!confirm('Mark Order #' + orderId + ' as Delivered?')) return;

    const originalContent = btn.innerHTML;
    btn.innerHTML = '<span class="material-symbols-outlined animate-spin text-lg">refresh</span>';
    btn.disabled = true;

    try {
        const response = await fetch(`/update_order_status/${orderId}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ status: 'Delivered' })
        });

        const result = await response.json();
        if (result.success) {
            const card = btn.closest('.glass-card');
            if (card) {
                const statusBadge = card.querySelector('span.uppercase');
                if (statusBadge) {
                    statusBadge.textContent = 'Delivered';
                    statusBadge.className = 'px-3 py-1 rounded-lg text-xs font-bold uppercase bg-green-50 text-green-600';
                }
            }
            btn.disabled = true;
            btn.classList.add('opacity-50', 'cursor-not-allowed', 'grayscale');
            btn.classList.remove('hover:bg-emerald-600', 'shadow-emerald-500/20', 'active:scale-95', 'shadow-lg');
            alert('Order marked as Delivered!');
        } else {
            alert('Error: ' + result.message);
            btn.innerHTML = originalContent;
            btn.disabled = false;
        }
    } catch (e) {
        console.error(e);
        alert('Failed to update status.');
        btn.innerHTML = originalContent;
        btn.disabled = false;
    }
}

function viewPharmacyOrderDetails(orderId, customerName, itemsJson) {
    const modal = document.getElementById('order-details-modal');
    const content = document.getElementById('order-details-content');
    if (!modal || !content) return;

    let items = [];
    try {
        // Handle escaped JSON string if it comes from data attribute
        items = typeof itemsJson === 'string' ? JSON.parse(itemsJson) : itemsJson;
    } catch (e) {
        console.error("Error parsing items", e);
    }

    modal.classList.remove('hidden');
    modal.classList.add('flex');

    content.innerHTML = `
        <div class="space-y-4">
            <div class="flex justify-between items-center pb-3 border-b border-slate-100 dark:border-slate-700">
                <span class="font-bold text-slate-500">Order ID</span>
                <span class="font-bold text-lg">#${orderId}</span>
            </div>
            <div class="pb-3 border-b border-slate-100 dark:border-slate-700">
                 <span class="block font-bold text-slate-500 text-xs uppercase mb-1">Customer</span>
                 <span class="text-lg font-bold text-slate-800 dark:text-white">${customerName}</span>
            </div>
            
            <div>
                <h4 class="font-bold text-xs text-slate-400 uppercase mb-3">Order Items</h4>
                <div class="space-y-3">
                    ${items.map(item => `
                        <div class="flex justify-between items-start text-sm">
                            <div>
                                <p class="font-bold text-slate-800 dark:text-white">${item.medicine_name}</p>
                                <p class="text-xs text-slate-500">Qty: ${item.quantity} x ₹${parseFloat(item.price).toFixed(2)}</p>
                            </div>
                            <p class="font-bold text-slate-800 dark:text-white">₹${(item.quantity * item.price).toFixed(2)}</p>
                        </div>
                    `).join('')}
                </div>
            </div>
            
            <div class="pt-4 border-t border-slate-100 dark:border-slate-700 flex justify-between items-center">
                <span class="font-bold text-slate-600 dark:text-slate-300">Total Amount</span>
                <span class="font-black text-xl text-primary">₹${items.reduce((s, i) => s + (i.price * i.quantity), 0).toFixed(2)}</span>
            </div>
        </div>
    `;
}
