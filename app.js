// Initialize EmailJS
(function() {
  emailjs.init("YOUR_PUBLIC_KEY"); // بعداً جایگزین کن
})();

const BACKUP_INTERVAL = 7 * 24 * 60 * 60 * 1000; // هفتگی (ms)
const BACKUP_KEY = "lastBackupTime";
const BACKUP_EMAIL_KEY = "backupEmail";

// Utility Functions
function getCurrentDate() {
  const today = new Date();
  return today.toLocaleDateString("fa-IR");
}

function getDaysUntilDue(dueDate) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const due = new Date(dueDate);
  due.setHours(0, 0, 0, 0);
  return Math.ceil((due - today) / (1000 * 60 * 60 * 24));
}

function formatDate(dateStr) {
  if (!dateStr) return "";
  const date = new Date(dateStr);
  return date.toLocaleDateString("fa-IR");
}

function getUrgencyClass(daysLeft) {
  if (daysLeft < 0) return "overdue";
  if (daysLeft < 7) return "urgent";
  if (daysLeft < 30) return "warning";
  return "normal";
}

// Encryption/Decryption (Simple XOR for client-side backup)
function encryptData(data, key = "installment2024") {
  const json = JSON.stringify(data);
  let encrypted = "";
  for (let i = 0; i < json.length; i++) {
    encrypted += String.fromCharCode(json.charCodeAt(i) ^ key.charCodeAt(i % key.length));
  }
  return btoa(encrypted);
}

function decryptData(encrypted, key = "installment2024") {
  try {
    const decoded = atob(encrypted);
    let decrypted = "";
    for (let i = 0; i < decoded.length; i++) {
      decrypted += String.fromCharCode(decoded.charCodeAt(i) ^ key.charCodeAt(i % key.length));
    }
    return JSON.parse(decrypted);
  } catch (e) {
    alert("خطا در بازگشت بکاپ. فایل آسیب دیده است.");
    return null;
  }
}

// Storage Management
function getAllData() {
  return {
    installments: JSON.parse(localStorage.getItem("installments") || "[]"),
    debts: JSON.parse(localStorage.getItem("debts") || "[]"),
    checks: JSON.parse(localStorage.getItem("checks") || "[]"),
    subscriptions: JSON.parse(localStorage.getItem("subscriptions") || "[]"),
    backupEmail: localStorage.getItem(BACKUP_EMAIL_KEY) || ""
  };
}

function saveData(data) {
  localStorage.setItem("installments", JSON.stringify(data.installments || []));
  localStorage.setItem("debts", JSON.stringify(data.debts || []));
  localStorage.setItem("checks", JSON.stringify(data.checks || []));
  localStorage.setItem("subscriptions", JSON.stringify(data.subscriptions || []));
}

// Backup Functions
function createBackup() {
  const data = getAllData();
  const backup = {
    timestamp: new Date().toISOString(),
    version: "1.0",
    data: data
  };
  return encryptData(backup);
}

async function sendBackupEmail(email) {
  if (!email || !email.includes("@")) {
    alert("لطفاً ایمیل معتبر وارد کنید");
    return;
  }

  try {
    const encryptedBackup = createBackup();
    const data = getAllData();
    
    // آماریمون از backup
    const stats = {
      installments: data.installments.length,
      debts: data.debts.length,
      checks: data.checks.length,
      subscriptions: data.subscriptions.length
    };

    // ارسال از طریق EmailJS
    await emailjs.send("YOUR_SERVICE_ID", "YOUR_TEMPLATE_ID", {
      to_email: email,
      backup_date: new Date().toLocaleDateString("fa-IR"),
      backup_time: new Date().toLocaleTimeString("fa-IR"),
      stats: JSON.stringify(stats),
      backup_data: encryptedBackup,
      total_items: Object.values(stats).reduce((a, b) => a + b, 0)
    });

    localStorage.setItem(BACKUP_KEY, Date.now().toString());
    alert(`✅ بکاپ با موفقیت برای ${email} ارسال شد`);
  } catch (error) {
    console.error("Backup error:", error);
    alert("❌ خطا در ارسال بکاپ. دوباره تلاش کنید.");
  }
}

function downloadBackup() {
  const encryptedBackup = createBackup();
  const element = document.createElement("a");
  element.setAttribute("href", "data:text/plain;charset=utf-8," + encodeURIComponent(encryptedBackup));
  element.setAttribute("download", `backup-${Date.now()}.bkp`);
  element.style.display = "none";
  document.body.appendChild(element);
  element.click();
  document.body.removeChild(element);
  alert("✅ بکاپ دانلود شد");
}

function restoreBackup(file) {
  const reader = new FileReader();
  reader.onload = function(e) {
    const decrypted = decryptData(e.target.result);
    if (decrypted && decrypted.data) {
      saveData(decrypted.data);
      alert("✅ بکاپ با موفقیت بازگشت داده شد!");
      location.reload();
    }
  };
  reader.readAsText(file);
}

// Settings Tab
function setupSettingsTab() {
  const savedEmail = localStorage.getItem(BACKUP_EMAIL_KEY) || "";
  const backupForm = document.getElementById("backupForm");
  const backupEmailInput = document.getElementById("backupEmail");
  
  if (backupEmailInput) {
    backupEmailInput.value = savedEmail;
  }

  if (backupForm) {
    backupForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      const email = backupEmailInput.value.trim();
      localStorage.setItem(BACKUP_EMAIL_KEY, email);
      await sendBackupEmail(email);
    });
  }
}

// CRUD Operations
function addInstallment(name, amount, dueDate, description = "") {
  const installments = JSON.parse(localStorage.getItem("installments") || "[]");
  const id = Date.now().toString();
  installments.push({
    id,
    name,
    amount,
    dueDate,
    description,
    paid: false,
    createdAt: new Date().toISOString()
  });
  localStorage.setItem("installments", JSON.stringify(installments));
  return id;
}

function updateInstallment(id, updates) {
  const installments = JSON.parse(localStorage.getItem("installments") || "[]");
  const index = installments.findIndex(item => item.id === id);
  if (index !== -1) {
    installments[index] = { ...installments[index], ...updates };
    localStorage.setItem("installments", JSON.stringify(installments));
  }
}

function deleteInstallment(id) {
  const installments = JSON.parse(localStorage.getItem("installments") || "[]");
  const filtered = installments.filter(item => item.id !== id);
  localStorage.setItem("installments", JSON.stringify(filtered));
}

// Similar functions for debts, checks, subscriptions
function addDebt(name, amount, dueDate, description = "") {
  const debts = JSON.parse(localStorage.getItem("debts") || "[]");
  const id = Date.now().toString();
  debts.push({
    id,
    name,
    amount,
    dueDate,
    description,
    paid: false,
    createdAt: new Date().toISOString()
  });
  localStorage.setItem("debts", JSON.stringify(debts));
  return id;
}

function updateDebt(id, updates) {
  const debts = JSON.parse(localStorage.getItem("debts") || "[]");
  const index = debts.findIndex(item => item.id === id);
  if (index !== -1) {
    debts[index] = { ...debts[index], ...updates };
    localStorage.setItem("debts", JSON.stringify(debts));
  }
}

function deleteDebt(id) {
  const debts = JSON.parse(localStorage.getItem("debts") || "[]");
  const filtered = debts.filter(item => item.id !== id);
  localStorage.setItem("debts", JSON.stringify(filtered));
}

function addCheck(number, amount, dueDate, payer = "") {
  const checks = JSON.parse(localStorage.getItem("checks") || "[]");
  const id = Date.now().toString();
  checks.push({
    id,
    number,
    amount,
    dueDate,
    payer,
    paid: false,
    createdAt: new Date().toISOString()
  });
  localStorage.setItem("checks", JSON.stringify(checks));
  return id;
}

function updateCheck(id, updates) {
  const checks = JSON.parse(localStorage.getItem("checks") || "[]");
  const index = checks.findIndex(item => item.id === id);
  if (index !== -1) {
    checks[index] = { ...checks[index], ...updates };
    localStorage.setItem("checks", JSON.stringify(checks));
  }
}

function deleteCheck(id) {
  const checks = JSON.parse(localStorage.getItem("checks") || "[]");
  const filtered = checks.filter(item => item.id !== id);
  localStorage.setItem("checks", JSON.stringify(filtered));
}

function addSubscription(name, amount, renewalDate, description = "") {
  const subscriptions = JSON.parse(localStorage.getItem("subscriptions") || "[]");
  const id = Date.now().toString();
  subscriptions.push({
    id,
    name,
    amount,
    renewalDate,
    description,
    active: true,
    createdAt: new Date().toISOString()
  });
  localStorage.setItem("subscriptions", JSON.stringify(subscriptions));
  return id;
}

function updateSubscription(id, updates) {
  const subscriptions = JSON.parse(localStorage.getItem("subscriptions") || "[]");
  const index = subscriptions.findIndex(item => item.id === id);
  if (index !== -1) {
    subscriptions[index] = { ...subscriptions[index], ...updates };
    localStorage.setItem("subscriptions", JSON.stringify(subscriptions));
  }
}

function deleteSubscription(id) {
  const subscriptions = JSON.parse(localStorage.getItem("subscriptions") || "[]");
  const filtered = subscriptions.filter(item => item.id !== id);
  localStorage.setItem("subscriptions", JSON.stringify(filtered));
}

// Render Functions
function renderInstallments() {
  const installments = JSON.parse(localStorage.getItem("installments") || "[]");
  const container = document.getElementById("installmentsContainer");
  if (!container) return;

  container.innerHTML = "";
  installments.forEach(item => {
    const daysLeft = getDaysUntilDue(item.dueDate);
    const urgency = getUrgencyClass(daysLeft);
    
    const element = document.createElement("div");
    element.className = `item-card ${urgency} ${item.paid ? "paid" : ""}`;
    element.innerHTML = `
      <div class="item-header">
        <h3>${item.name}</h3>
        <span class="urgency-badge ${urgency}">${item.paid ? "پرداخت شده" : `${daysLeft} روز باقی`}</span>
      </div>
      <div class="item-body">
        <p><strong>مبلغ:</strong> ${item.amount.toLocaleString("fa-IR")} تومان</p>
        <p><strong>تاریخ سررسید:</strong> ${formatDate(item.dueDate)}</p>
        ${item.description ? `<p><strong>توضیحات:</strong> ${item.description}</p>` : ""}
      </div>
      <div class="item-actions">
        <button onclick="togglePaid('installment', '${item.id}')" class="btn-toggle">
          ${item.paid ? "برگردان" : "پرداخت شده"}
        </button>
        <button onclick="editInstallment('${item.id}')" class="btn-edit">ویرایش</button>
        <button onclick="deleteInstallment('${item.id}'); renderInstallments();" class="btn-delete">حذف</button>
      </div>
    `;
    container.appendChild(element);
  });
}

function renderDebts() {
  const debts = JSON.parse(localStorage.getItem("debts") || "[]");
  const container = document.getElementById("debtsContainer");
  if (!container) return;

  container.innerHTML = "";
  debts.forEach(item => {
    const daysLeft = getDaysUntilDue(item.dueDate);
    const urgency = getUrgencyClass(daysLeft);
    
    const element = document.createElement("div");
    element.className = `item-card ${urgency} ${item.paid ? "paid" : ""}`;
    element.innerHTML = `
      <div class="item-header">
        <h3>${item.name}</h3>
        <span class="urgency-badge ${urgency}">${item.paid ? "پرداخت شده" : `${daysLeft} روز باقی`}</span>
      </div>
      <div class="item-body">
        <p><strong>مبلغ:</strong> ${item.amount.toLocaleString("fa-IR")} تومان</p>
        <p><strong>تاریخ سررسید:</strong> ${formatDate(item.dueDate)}</p>
        ${item.description ? `<p><strong>توضیحات:</strong> ${item.description}</p>` : ""}
      </div>
      <div class="item-actions">
        <button onclick="togglePaid('debt', '${item.id}')" class="btn-toggle">
          ${item.paid ? "برگردان" : "پرداخت شده"}
        </button>
        <button onclick="editDebt('${item.id}')" class="btn-edit">ویرایش</button>
        <button onclick="deleteDebt('${item.id}'); renderDebts();" class="btn-delete">حذف</button>
      </div>
    `;
    container.appendChild(element);
  });
}

function renderChecks() {
  const checks = JSON.parse(localStorage.getItem("checks") || "[]");
  const container = document.getElementById("checksContainer");
  if (!container) return;

  container.innerHTML = "";
  checks.forEach(item => {
    const daysLeft = getDaysUntilDue(item.dueDate);
    const urgency = getUrgencyClass(daysLeft);
    
    const element = document.createElement("div");
    element.className = `item-card ${urgency} ${item.paid ? "paid" : ""}`;
    element.innerHTML = `
      <div class="item-header">
        <h3>چک شماره ${item.number}</h3>
        <span class="urgency-badge ${urgency}">${item.paid ? "واگذاری شده" : `${daysLeft} روز باقی`}</span>
      </div>
      <div class="item-body">
        <p><strong>مبلغ:</strong> ${item.amount.toLocaleString("fa-IR")} تومان</p>
        <p><strong>تاریخ سررسید:</strong> ${formatDate(item.dueDate)}</p>
        ${item.payer ? `<p><strong>صادرکننده:</strong> ${item.payer}</p>` : ""}
      </div>
      <div class="item-actions">
        <button onclick="togglePaid('check', '${item.id}')" class="btn-toggle">
          ${item.paid ? "برگردان" : "واگذاری شده"}
        </button>
        <button onclick="editCheck('${item.id}')" class="btn-edit">ویرایش</button>
        <button onclick="deleteCheck('${item.id}'); renderChecks();" class="btn-delete">حذف</button>
      </div>
    `;
    container.appendChild(element);
  });
}

function renderSubscriptions() {
  const subscriptions = JSON.parse(localStorage.getItem("subscriptions") || "[]");
  const container = document.getElementById("subscriptionsContainer");
  if (!container) return;

  container.innerHTML = "";
  subscriptions.forEach(item => {
    const daysLeft = getDaysUntilDue(item.renewalDate);
    const urgency = getUrgencyClass(daysLeft);
    
    const element = document.createElement("div");
    element.className = `item-card ${urgency} ${!item.active ? "inactive" : ""}`;
    element.innerHTML = `
      <div class="item-header">
        <h3>${item.name}</h3>
        <span class="urgency-badge ${urgency}">${item.active ? `${daysLeft} روز باقی` : "غیرفعال"}</span>
      </div>
      <div class="item-body">
        <p><strong>مبلغ ماهانه:</strong> ${item.amount.toLocaleString("fa-IR")} تومان</p>
        <p><strong>تاریخ تجدید:</strong> ${formatDate(item.renewalDate)}</p>
        ${item.description ? `<p><strong>توضیحات:</strong> ${item.description}</p>` : ""}
      </div>
      <div class="item-actions">
        <button onclick="toggleActive('subscription', '${item.id}')" class="btn-toggle">
          ${item.active ? "غیرفعال کن" : "فعال کن"}
        </button>
        <button onclick="editSubscription('${item.id}')" class="btn-edit">ویرایش</button>
        <button onclick="deleteSubscription('${item.id}'); renderSubscriptions();" class="btn-delete">حذف</button>
      </div>
    `;
    container.appendChild(element);
  });
}

function updateDashboard() {
  const installments = JSON.parse(localStorage.getItem("installments") || "[]");
  const debts = JSON.parse(localStorage.getItem("debts") || "[]");
  const checks = JSON.parse(localStorage.getItem("checks") || "[]");
  const subscriptions = JSON.parse(localStorage.getItem("subscriptions") || "[]");

  const totalDebt = [
    ...installments.filter(i => !i.paid),
    ...debts.filter(i => !i.paid),
    ...checks.filter(i => !i.paid),
    ...subscriptions.filter(s => s.active)
  ].reduce((sum, item) => sum + (item.amount || 0), 0);

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const dueToday = [
    ...installments,
    ...debts,
    ...checks,
    ...subscriptions
  ].filter(item => {
    const due = new Date(item.dueDate || item.renewalDate);
    due.setHours(0, 0, 0, 0);
    return due.getTime() === today.getTime() && !item.paid && item.active !== false;
  }).length;

  document.getElementById("totalDebt").textContent = totalDebt.toLocaleString("fa-IR");
  document.getElementById("dueToday").textContent = dueToday;
  document.getElementById("currentDate").textContent = getCurrentDate();
}

function togglePaid(type, id) {
  if (type === "installment") {
    const item = JSON.parse(localStorage.getItem("installments") || "[]").find(i => i.id === id);
    updateInstallment(id, { paid: !item.paid });
    renderInstallments();
  } else if (type === "debt") {
    const item = JSON.parse(localStorage.getItem("debts") || "[]").find(i => i.id === id);
    updateDebt(id, { paid: !item.paid });
    renderDebts();
  } else if (type === "check") {
    const item = JSON.parse(localStorage.getItem("checks") || "[]").find(i => i.id === id);
    updateCheck(id, { paid: !item.paid });
    renderChecks();
  }
  updateDashboard();
}

function toggleActive(type, id) {
  if (type === "subscription") {
    const item = JSON.parse(localStorage.getItem("subscriptions") || "[]").find(i => i.id === id);
    updateSubscription(id, { active: !item.active });
    renderSubscriptions();
  }
  updateDashboard();
}

// Initialize
document.addEventListener("DOMContentLoaded", () => {
  setupSettingsTab();
  updateDashboard();
  renderInstallments();
  renderDebts();
  renderChecks();
  renderSubscriptions();

  // Tab switching
  document.querySelectorAll(".tab-btn").forEach(btn => {
    btn.addEventListener("click", (e) => {
      document.querySelectorAll(".tab-content").forEach(tab => tab.classList.remove("active"));
      document.querySelectorAll(".tab-btn").forEach(b => b.classList.remove("active"));
      e.target.classList.add("active");
      const tabName = e.target.dataset.tab;
      document.getElementById(`${tabName}Tab`).classList.add("active");
    });
  });

  // Add item forms
  document.getElementById("addInstallmentForm")?.addEventListener("submit", (e) => {
    e.preventDefault();
    const name = document.getElementById("installmentName").value;
    const amount = parseFloat(document.getElementById("installmentAmount").value);
    const dueDate = document.getElementById("installmentDueDate").value;
    addInstallment(name, amount, dueDate);
    e.target.reset();
    renderInstallments();
    updateDashboard();
  });

  document.getElementById("addDebtForm")?.addEventListener("submit", (e) => {
    e.preventDefault();
    const name = document.getElementById("debtName").value;
    const amount = parseFloat(document.getElementById("debtAmount").value);
    const dueDate = document.getElementById("debtDueDate").value;
    addDebt(name, amount, dueDate);
    e.target.reset();
    renderDebts();
    updateDashboard();
  });

  document.getElementById("addCheckForm")?.addEventListener("submit", (e) => {
    e.preventDefault();
    const number = document.getElementById("checkNumber").value;
    const amount = parseFloat(document.getElementById("checkAmount").value);
    const dueDate = document.getElementById("checkDueDate").value;
    addCheck(number, amount, dueDate);
    e.target.reset();
    renderChecks();
    updateDashboard();
  });

  document.getElementById("addSubscriptionForm")?.addEventListener("submit", (e) => {
    e.preventDefault();
    const name = document.getElementById("subscriptionName").value;
    const amount = parseFloat(document.getElementById("subscriptionAmount").value);
    const renewalDate = document.getElementById("subscriptionRenewalDate").value;
    addSubscription(name, amount, renewalDate);
    e.target.reset();
    renderSubscriptions();
    updateDashboard();
  });

  // Backup handlers
  document.getElementById("downloadBackupBtn")?.addEventListener("click", downloadBackup);
  document.getElementById("restoreBackupInput")?.addEventListener("change", (e) => {
    if (e.target.files[0]) {
      restoreBackup(e.target.files[0]);
    }
  });
});
