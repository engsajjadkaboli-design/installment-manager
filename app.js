// EmailJS Initialization
emailjs.init("Snslhwe-qe0R7jEE_");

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

// Encryption Key
const ENCRYPTION_KEY = "installment2024";

// Encryption Functions
function xorEncrypt(text, key) {
    let result = '';
    for (let i = 0; i < text.length; i++) {
        result += String.fromCharCode(text.charCodeAt(i) ^ key.charCodeAt(i % key.length));
    }
    return btoa(result); // Base64 encoding
}

function xorDecrypt(encrypted, key) {
    try {
        const text = atob(encrypted); // Base64 decoding
        let result = '';
        for (let i = 0; i < text.length; i++) {
            result += String.fromCharCode(text.charCodeAt(i) ^ key.charCodeAt(i % key.length));
        }
        return result;
    } catch (e) {
        console.error('Decryption error:', e);
        return null;
    }
}

// Initialize
document.addEventListener('DOMContentLoaded', function() {
    initTabs();
    renderAll();
    updateStats();
    initBackupSettings();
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

// ============ BACKUP FUNCTIONS ============

// Initialize Backup Settings
function initBackupSettings() {
    const saveBtn = document.getElementById('saveEmailBtn');
    const testBtn = document.getElementById('testEmailBtn');
    const downloadBtn = document.getElementById('downloadBackupBtn');
    const uploadBtn = document.getElementById('uploadBackupBtn');
    const autoBackupCheckbox = document.getElementById('autoBackup');
    
    if (saveBtn) saveBtn.addEventListener('click', saveBackupEmail);
    if (testBtn) testBtn.addEventListener('click', testBackupEmail);
    if (downloadBtn) downloadBtn.addEventListener('click', downloadBackup);
    if (uploadBtn) uploadBtn.addEventListener('click', () => {
        document.getElementById('backupFileInput').click();
    });
    
    // Load saved email
    const savedEmail = localStorage.getItem('backupEmail');
    if (savedEmail && document.getElementById('backupEmail')) {
        document.getElementById('backupEmail').value = savedEmail;
    }
    
    // Load auto backup setting
    const autoBackupEnabled = localStorage.getItem('autoBackupEnabled') === 'true';
    if (autoBackupCheckbox) {
        autoBackupCheckbox.checked = autoBackupEnabled;
    }
    
    // Check if auto backup is due
    if (autoBackupEnabled) {
        checkAutoBackup();
    }
    
    // Handle file upload
    const fileInput = document.getElementById('backupFileInput');
    if (fileInput) {
        fileInput.addEventListener('change', function(e) {
            if (e.target.files[0]) {
                restoreBackup(e.target.files[0]);
            }
        });
    }
}

// Save Email Configuration
function saveBackupEmail() {
    const email = document.getElementById('backupEmail').value;
    const autoBackup = document.getElementById('autoBackup').checked;
    
    if (!email) {
        showToast('لطفاً ایمیل را وارد کنید');
        return;
    }
    
    localStorage.setItem('backupEmail', email);
    localStorage.setItem('autoBackupEnabled', autoBackup);
    showToast('تنظیمات ذخیره شد');
}

// Test Email
async function testBackupEmail() {
    const email = localStorage.getItem('backupEmail');
    
    if (!email) {
        showToast('ابتدا ایمیل را ذخیره کنید');
        return;
    }
    
    try {
        const stats = getBackupStats();
        await emailjs.send('service_r6chgzc', 'template_7p9eu1c', {
            to_email: email,
            backup_date: new Date().toLocaleDateString('fa-IR'),
            backup_time: new Date().toLocaleTimeString('fa-IR'),
            stats: stats,
            backup_data: 'تست ایمیل - بکاپ نشده',
            total_items: '0'
        });
        showToast('ایمیل تست با موفقیت ارسال شد');
    } catch (error) {
        console.error('Email error:', error);
        showToast('خطا در ارسال ایمیل. تنظیمات EmailJS را بررسی کنید');
    }
}

// Get Backup Statistics
function getBackupStats() {
    const stats = {
        installments: data.installments.length,
        debts: data.debts.length,
        checks: data.checks.length,
        yearly: data.yearly.length
    };
    
    return `اقساط: ${stats.installments}, بدهی‌ها: ${stats.debts}, چک‌ها: ${stats.checks}, هزینه‌های سالانه: ${stats.yearly}`;
}

// Create Backup
function createBackup() {
    const backup = {
        timestamp: new Date().toISOString(),
        version: '1.0',
        data: data,
        stats: {
            installments: data.installments.length,
            debts: data.debts.length,
            checks: data.checks.length,
            yearly: data.yearly.length
        }
    };
    
    return JSON.stringify(backup);
}

// Encrypt and Download Backup
function downloadBackup() {
    try {
        const backupData = createBackup();
        const encrypted = xorEncrypt(backupData, ENCRYPTION_KEY);
        
        const element = document.createElement('a');
        element.setAttribute('href', 'data:text/plain;charset=utf-8,' + encodeURIComponent(encrypted));
        element.setAttribute('download', `backup-${new Date().toISOString().slice(0, 10)}.bkp`);
        element.style.display = 'none';
        
        document.body.appendChild(element);
        element.click();
        document.body.removeChild(element);
        
        showToast('بکاپ با موفقیت دانلود شد');
    } catch (error) {
        console.error('Download error:', error);
        showToast('خطا در دانلود بکاپ');
    }
}

// Restore from File
function restoreBackup(file) {
    const reader = new FileReader();
    
    reader.onload = function(e) {
        try {
            const encrypted = e.target.result;
            const decrypted = xorDecrypt(encrypted, ENCRYPTION_KEY);
            
            if (!decrypted) {
                showToast('خطا: فایل نامعتبر یا رمز اشتباه است');
                return;
            }
            
            const backup = JSON.parse(decrypted);
            
            if (!backup.data) {
                showToast('خطا: ساختار بکاپ نامعتبر است');
                return;
            }
            
            if (!confirm('آیا می‌خواهید تمام داده‌ها را جایگزین کنید؟')) {
                return;
            }
            
            // Restore data
            data = backup.data;
            storage.set('installments', data.installments);
            storage.set('debts', data.debts);
            storage.set('checks', data.checks);
            storage.set('yearly', data.yearly);
            
            // Update UI
            renderAll();
            updateStats();
            showToast('بکاپ با موفقیت بازیابی شد');
        } catch (error) {
            console.error('Restore error:', error);
            showToast('خطا در بازیابی بکاپ');
        }
    };
    
    reader.readAsText(file);
}

// Auto Backup
function checkAutoBackup() {
    const lastBackupTime = localStorage.getItem('lastBackupTime');
    const autoBackupEnabled = localStorage.getItem('autoBackupEnabled') === 'true';
    const email = localStorage.getItem('backupEmail');
    
    if (!autoBackupEnabled || !email) return;
    
    const now = Date.now();
    const lastTime = lastBackupTime ? parseInt(lastBackupTime) : 0;
    const weekInMs = 7 * 24 * 60 * 60 * 1000;
    
    if (now - lastTime > weekInMs) {
        sendAutoBackupEmail();
    }
}

// Send Auto Backup Email
async function sendAutoBackupEmail() {
    try {
        const email = localStorage.getItem('backupEmail');
        const backupData = createBackup();
        const encrypted = xorEncrypt(backupData, ENCRYPTION_KEY);
        
        const stats = getBackupStats();
        const totalItems = data.installments.length + data.debts.length + data.checks.length + data.yearly.length;
        
        await emailjs.send('service_r6chgzc', 'template_7p9eu1c', {
            to_email: email,
            backup_date: new Date().toLocaleDateString('fa-IR'),
            backup_time: new Date().toLocaleTimeString('fa-IR'),
            stats: stats,
            backup_data: encrypted.substring(0, 500) + '...',
            total_items: totalItems.toString()
        });
        
        localStorage.setItem('lastBackupTime', Date.now().toString());
        console.log('Auto backup sent successfully');
    } catch (error) {
        console.error('Auto backup error:', error);
    }
}

// Manual Backup Now
async function sendBackupNow() {
    const email = localStorage.getItem('backupEmail');
    
    if (!email) {
        showToast('ابتدا ایمیل را تنظیم کنید');
        return;
    }
    
    try {
        const backupData = createBackup();
        const encrypted = xorEncrypt(backupData, ENCRYPTION_KEY);
        const stats = getBackupStats();
        const totalItems = data.installments.length + data.debts.length + data.checks.length + data.yearly.length;
        
        await emailjs.send('service_r6chgzc', 'template_7p9eu1c', {
            to_email: email,
            backup_date: new Date().toLocaleDateString('fa-IR'),
            backup_time: new Date().toLocaleTimeString('fa-IR'),
            stats: stats,
            backup_data: encrypted.substring(0, 1000) + '...',
            total_items: totalItems.toString()
        });
        
        localStorage.setItem('lastBackupTime', Date.now().toString());
        showToast('بکاپ با موفقیت ارسال شد');
    } catch (error) {
        console.error('Backup error:', error);
        showToast('خطا در ارسال بکاپ');
    }
}
