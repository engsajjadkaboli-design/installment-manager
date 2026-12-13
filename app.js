// Data Management
const DATA_KEYS = {
    installments: 'installments_data',
    debts: 'debts_data',
    checks: 'checks_data',
    yearly: 'yearly_data'
};

// Initialize
document.addEventListener('DOMContentLoaded', () => {
    loadAllData();
    setupTabListeners();
    updateStats();
});

// Tab Navigation
function setupTabListeners() {
    const tabBtns = document.querySelectorAll('.tab-btn');
    tabBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            const tabName = btn.getAttribute('data-tab');
            switchTab(tabName);
        });
    });
}

function switchTab(tabName) {
    // Hide all tabs
    document.querySelectorAll('.tab-content').forEach(tab => {
        tab.classList.remove('active');
    });
    document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.classList.remove('active');
    });

    // Show selected tab
    document.getElementById(tabName).classList.add('active');
    document.querySelector(`[data-tab="${tabName}"]`).classList.add('active');
}

// Modal
function showAddModal(type) {
    const modal = document.getElementById('addModal');
    const modalTitle = document.getElementById('modalTitle');
    const itemType = document.getElementById('itemType');
    const editId = document.getElementById('editId');

    // Reset form
    document.getElementById('addForm').reset();
    editId.value = '';

    // Set title and type
    const titles = {
        installment: 'افزودن قسط',
        debt: 'افزودن بدهی',
        check: 'افزودن چک',
        yearly: 'افزودن هزینه سالانه'
    };

    modalTitle.textContent = titles[type] || 'افزودن';
    itemType.value = type;

    // Show/hide specific fields
    document.getElementById('periodGroup').style.display = type === 'yearly' ? 'block' : 'none';
    document.getElementById('checkNumberGroup').style.display = type === 'check' ? 'block' : 'none';
    document.getElementById('bankGroup').style.display = type === 'check' ? 'block' : 'none';
    document.getElementById('dateGroup').style.display = 'block';

    modal.classList.add('active');
}

function closeModal() {
    document.getElementById('addModal').classList.remove('active');
}

function handleSubmit(event) {
    event.preventDefault();

    const type = document.getElementById('itemType').value;
    const editId = document.getElementById('editId').value;

    const item = {
        id: editId || Date.now().toString(),
        title: document.getElementById('itemTitle').value,
        amount: parseFloat(document.getElementById('itemAmount').value),
        date: document.getElementById('itemDate').value,
        notes: document.getElementById('itemNotes').value,
        paid: false,
        createdAt: editId ? JSON.parse(localStorage.getItem(DATA_KEYS[type])).find(i => i.id === editId).createdAt : new Date().toISOString()
    };

    if (type === 'check') {
        item.checkNumber = document.getElementById('checkNumber').value;
        item.bank = document.getElementById('bankName').value;
    }

    if (type === 'yearly') {
        item.period = document.getElementById('itemPeriod').value;
    }

    // Save or update
    saveItem(type, item, !!editId);
    closeModal();
    loadAllData();
    updateStats();
    showToast(`${item.title} با موفقیت ${editId ? 'ویرایش' : 'افزوده'} شد`, 'success');
}

function saveItem(type, item, isUpdate) {
    let data = JSON.parse(localStorage.getItem(DATA_KEYS[type])) || [];

    if (isUpdate) {
        data = data.map(i => i.id === item.id ? item : i);
    } else {
        data.push(item);
    }

    localStorage.setItem(DATA_KEYS[type], JSON.stringify(data));
}

function loadAllData() {
    loadItems('installments');
    loadItems('debts');
    loadItems('checks');
    loadItems('yearly');
}

function loadItems(type) {
    const data = JSON.parse(localStorage.getItem(DATA_KEYS[type])) || [];
    const listElement = document.getElementById(
        type === 'installments' ? 'installmentsList' :
        type === 'debts' ? 'debtsList' :
        type === 'checks' ? 'checksList' : 'yearlyList'
    );

    if (data.length === 0) {
        listElement.innerHTML = '<div class="empty-state"><p>هنوز موردی اضافه نشده است</p></div>';
        return;
    }

    listElement.innerHTML = data.map(item => {
        const daysUntilDue = Math.ceil((new Date(item.date) - new Date()) / (1000 * 60 * 60 * 24));
        const isUrgent = daysUntilDue <= 7 && daysUntilDue > 0 && !item.paid;
        const isPast = daysUntilDue < 0 && !item.paid;

        let extraInfo = '';
        if (type === 'checks') {
            extraInfo = `<div class="item-date">چک: ${item.checkNumber} - ${item.bank}</div>`;
        }

        const dueStatus = item.paid ? '✓ پرداخت شده' : isPast ? '⚠️ تأخیر' : isUrgent ? `⏰ ${daysUntilDue} روز` : item.date;

        return `
            <div class="item ${item.paid ? 'paid' : ''} ${isUrgent || isPast ? 'urgent' : ''}">
                <div class="item-actions">
                    <button class="btn-small btn-delete" onclick="deleteItem('${type}', '${item.id}')">🗑️</button>
                    <button class="btn-small btn-edit" onclick="editItem('${type}', '${item.id}')">✏️</button>
                    ${!item.paid ? `<button class="btn-small btn-pay" onclick="markAsPaid('${type}', '${item.id}')">✓</button>` : ''}
                </div>
                <div class="item-content">
                    <div class="item-title">${item.title}</div>
                    <div class="item-amount">${item.amount.toLocaleString('fa-IR')} تومان</div>
                    <div class="item-date ${isUrgent || isPast ? 'urgent' : ''}">${dueStatus}</div>
                    ${extraInfo}
                    ${item.notes ? `<div class="item-date">${item.notes}</div>` : ''}
                </div>
            </div>
        `;
    }).join('');
}

function editItem(type, id) {
    const data = JSON.parse(localStorage.getItem(DATA_KEYS[type])) || [];
    const item = data.find(i => i.id === id);

    if (!item) return;

    document.getElementById('itemType').value = type;
    document.getElementById('editId').value = id;
    document.getElementById('itemTitle').value = item.title;
    document.getElementById('itemAmount').value = item.amount;
    document.getElementById('itemDate').value = item.date;
    document.getElementById('itemNotes').value = item.notes || '';

    if (type === 'check') {
        document.getElementById('checkNumber').value = item.checkNumber || '';
        document.getElementById('bankName').value = item.bank || '';
    }

    if (type === 'yearly') {
        document.getElementById('itemPeriod').value = item.period || 'monthly';
    }

    showAddModal(type);
}

function deleteItem(type, id) {
    if (!confirm('آیا می‌خواهید این مورد را حذف کنید؟')) return;

    let data = JSON.parse(localStorage.getItem(DATA_KEYS[type])) || [];
    data = data.filter(i => i.id !== id);
    localStorage.setItem(DATA_KEYS[type], JSON.stringify(data));

    loadAllData();
    updateStats();
    showToast('مورد با موفقیت حذف شد', 'success');
}

function markAsPaid(type, id) {
    let data = JSON.parse(localStorage.getItem(DATA_KEYS[type])) || [];
    const item = data.find(i => i.id === id);

    if (item) {
        item.paid = true;
        localStorage.setItem(DATA_KEYS[type], JSON.stringify(data));
        loadAllData();
        updateStats();
        showToast(`${item.title} به عنوان پرداخت شده علامت گذاری شد`, 'success');
    }
}

function updateStats() {
    let totalDebt = 0;
    let todayDue = 0;
    const today = new Date().toISOString().split('T')[0];

    ['installments', 'debts', 'checks', 'yearly'].forEach(type => {
        const data = JSON.parse(localStorage.getItem(DATA_KEYS[type])) || [];
        data.forEach(item => {
            if (!item.paid) {
                totalDebt += item.amount;
                if (item.date === today) {
                    todayDue += item.amount;
                }
            }
        });
    });

    document.getElementById('totalDebt').textContent = totalDebt.toLocaleString('fa-IR');
    document.getElementById('todayDue').textContent = todayDue.toLocaleString('fa-IR');
}

function showToast(message, type = 'success') {
    const toast = document.getElementById('toast');
    toast.textContent = message;
    toast.className = `toast show ${type}`;

    setTimeout(() => {
        toast.classList.remove('show');
    }, 3000);
}
