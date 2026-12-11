// Storage Manager
const storage = {
    get(key) {
        const data = localStorage.getItem(key);
        return data ? JSON.parse(data) : [];
    },
    set(key, value) {
        localStorage.setItem(key, JSON.stringify(value));
    }
};

// Data Manager
let data = {
    installments: storage.get('installments'),
    debts: storage.get('debts'),
    checks: storage.get('checks'),
    yearly: storage.get('yearly')
};

// Initialize
document.addEventListener('DOMContentLoaded', function() {
    initTabs();
    renderAll();
    updateStats();
});

// Tabs
function initTabs() {
    const tabBtns = document.querySelectorAll('.tab-btn');
    tabBtns.forEach(btn => {
        btn.addEventListener('click', function() {
            const targetTab = this.dataset.tab;
            
            // Update buttons
            tabBtns.forEach(b => b.classList.remove('active'));
            this.classList.add('active');
            
            // Update content
            document.querySelectorAll('.tab-content').forEach(content => {
                content.classList.remove('active');
            });
            document.getElementById(targetTab).classList.add('active');
        });
    });
}

// Modal
function showAddModal(type) {
    const modal = document.getElementById('addModal');
    const form = document.getElementById('addForm');
    const modalTitle = document.getElementById('modalTitle');
    const itemType = document.getElementById('itemType');
    
    // Reset form
    form.reset();
    document.getElementById('editId').value = '';
    itemType.value = type;
    
    // Configure form based on type
    const dateGroup = document.getElementById('dateGroup');
    const periodGroup = document.getElementById('periodGroup');
    const checkNumberGroup = document.getElementById('checkNumberGroup');
    const bankGroup = document.getElementById('bankGroup');
    
    // Reset visibility
    dateGroup.style.display = 'block';
    periodGroup.style.display = 'none';
    checkNumberGroup.style.display = 'none';
    bankGroup.style.display = 'none';
    
    switch(type) {
        case 'installment':
            modalTitle.textContent = 'افزودن قسط';
            periodGroup.style.display = 'block';
            break;
        case 'debt':
            modalTitle.textContent = 'افزودن بدهی';
            break;
        case 'check':
            modalTitle.textContent = 'افزودن چک';
            checkNumberGroup.style.display = 'block';
            bankGroup.style.display = 'block';
            break;
        case 'yearly':
            modalTitle.textContent = 'افزودن هزینه سالانه';
            periodGroup.style.display = 'block';
            document.getElementById('itemPeriod').value = 'yearly';
            break;
    }
    
    modal.classList.add('show');
}

function closeModal() {
    document.getElementById('addModal').classList.remove('show');
}

// Form Submit
function handleSubmit(event) {
    event.preventDefault();
    
    const type = document.getElementById('itemType').value;
    const editId = document.getElementById('editId').value;
    
    const item = {
        id: editId || Date.now().toString(),
        title: document.getElementById('itemTitle').value,
        amount: parseInt(document.getElementById('itemAmount').value),
        date: document.getElementById('itemDate').value,
        notes: document.getElementById('itemNotes').value,
        paid: false,
        createdAt: editId ? data[type + 's'].find(i => i.id === editId).createdAt : new Date().toISOString()
    };
    
    // Add type-specific fields
    if (type === 'installment' || type === 'yearly') {
        item.period = document.getElementById('itemPeriod').value;
    }
    
    if (type === 'check') {
        item.checkNumber = document.getElementById('checkNumber').value;
        item.bank = document.getElementById('bankName').value;
    }
    
    // Save
    const arrayKey = type + 's';
    if (editId) {
        const index = data[arrayKey].findIndex(i => i.id === editId);
        data[arrayKey][index] = item;
    } else {
        data[arrayKey].push(item);
    }
    
    storage.set(arrayKey, data[arrayKey]);
    
    // Update UI
    renderList(type + 's');
    updateStats();
    closeModal();
    showToast(editId ? 'با موفقیت ویرایش شد' : 'با موفقیت افزوده شد');
}

// Edit Item
function editItem(type, id) {
    const item = data[type].find(i => i.id === id);
    if (!item) return;
    
    // Open modal
    const typeStr = type.replace('s', '');
    showAddModal(typeStr);
    
    // Fill form
    document.getElementById('editId').value = id;
    document.getElementById('itemTitle').value = item.title;
    document.getElementById('itemAmount').value = item.amount;
    document.getElementById('itemDate').value = item.date;
    document.getElementById('itemNotes').value = item.notes || '';
    
    if (item.period) {
        document.getElementById('itemPeriod').value = item.period;
    }
    
    if (item.checkNumber) {
        document.getElementById('checkNumber').value = item.checkNumber;
    }
    
    if (item.bank) {
        document.getElementById('bankName').value = item.bank;
    }
    
    // Update modal title
    const modalTitle = document.getElementById('modalTitle');
    modalTitle.textContent = 'ویرایش ' + {
        installments: 'قسط',
        debts: 'بدهی',
        checks: 'چک',
        yearly: 'هزینه سالانه'
    }[type];
}

// Delete Item
function deleteItem(type, id) {
    if (!confirm('آیا از حذف این مورد اطمینان دارید؟')) return;
    
    data[type] = data[type].filter(i => i.id !== id);
    storage.set(type, data[type]);
    
    renderList(type);
    updateStats();
    showToast('با موفقیت حذف شد');
}

// Toggle Paid
function togglePaid(type, id) {
    const item = data[type].find(i => i.id === id);
    if (!item) return;
    
    item.paid = !item.paid;
    item.paidAt = item.paid ? new Date().toISOString() : null;
    
    storage.set(type, data[type]);
    renderList(type);
    updateStats();
    showToast(item.paid ? 'پرداخت شده علامت‌گذاری شد' : 'علامت پرداخت برداشته شد');
}

// Render
function renderAll() {
    renderList('installments');
    renderList('debts');
    renderList('checks');
    renderList('yearly');
}

function renderList(type) {
    const container = document.getElementById(type + 'List');
    const items = data[type];
    
    if (items.length === 0) {
        container.innerHTML = '<div class="empty-state"><p>هنوز موردی اضافه نشده است</p></div>';
        return;
    }
    
    // Sort by date
    items.sort((a, b) => new Date(a.date) - new Date(b.date));
    
    container.innerHTML = items.map(item => createItemCard(type, item)).join('');
}

function createItemCard(type, item) {
    const daysUntil = getDaysUntil(item.date);
    const isUrgent = !item.paid && daysUntil <= 7 && daysUntil >= 0;
    const isOverdue = !item.paid && daysUntil < 0;
    
    let details = `
        <div class="item-detail">📅 ${formatDate(item.date)}</div>
        <div class="item-detail">${daysUntil >= 0 ? daysUntil + ' روز مانده' : Math.abs(daysUntil) + ' روز گذشته'}</div>
    `;
    
    if (item.period) {
        details += `<div class="item-detail">🔄 ${item.period === 'monthly' ? 'ماهانه' : 'سالانه'}</div>`;
    }
    
    if (item.checkNumber) {
        details += `<div class="item-detail">📋 چک: ${item.checkNumber}</div>`;
    }
    
    if (item.bank) {
        details += `<div class="item-detail">🏦 ${item.bank}</div>`;
    }
    
    return `
        <div class="item-card ${item.paid ? 'paid' : ''} ${isUrgent || isOverdue ? 'urgent' : ''}">
            <div class="item-header">
                <div class="item-title">${item.title}</div>
                <div class="item-amount">${formatNumber(item.amount)} تومان</div>
            </div>
            <div class="item-details">
                ${details}
            </div>
            ${item.notes ? `<div class="item-notes">📝 ${item.notes}</div>` : ''}
            <div class="item-actions">
                ${!item.paid ? `<button class="btn-action btn-pay" onclick="togglePaid('${type}', '${item.id}')">✓ پرداخت شد</button>` : `<button class="btn-action btn-pay" onclick="togglePaid('${type}', '${item.id}')">↺ برگردان</button>`}
                <button class="btn-action btn-edit" onclick="editItem('${type}', '${item.id}')">✏️ ویرایش</button>
                <button class="btn-action btn-delete" onclick="deleteItem('${type}', '${item.id}')">🗑️ حذف</button>
            </div>
        </div>
    `;
}

// Stats
function updateStats() {
    const allItems = [
        ...data.installments,
        ...data.debts,
        ...data.checks,
        ...data.yearly
    ];
    
    const totalDebt = allItems
        .filter(item => !item.paid)
        .reduce((sum, item) => sum + item.amount, 0);
    
    const today = new Date().toISOString().split('T')[0];
    const todayDue = allItems.filter(item => 
        !item.paid && item.date === today
    ).length;
    
    document.getElementById('totalDebt').textContent = formatNumber(totalDebt);
    document.getElementById('todayDue').textContent = todayDue;
}

// Utilities
function formatNumber(num) {
    return num.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

function formatDate(dateStr) {
    const date = new Date(dateStr);
    const options = { year: 'numeric', month: 'long', day: 'numeric' };
    return date.toLocaleDateString('fa-IR', options);
}

function getDaysUntil(dateStr) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    const targetDate = new Date(dateStr);
    targetDate.setHours(0, 0, 0, 0);
    
    const diffTime = targetDate - today;
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    
    return diffDays;
}

function showToast(message) {
    const toast = document.getElementById('toast');
    toast.textContent = message;
    toast.classList.add('show');
    
    setTimeout(() => {
        toast.classList.remove('show');
    }, 3000);
}
