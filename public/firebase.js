/**
 * FIREBASE INITIALIZATION & DB ADAPTER
 * Mobile Phone Inventory Management System
 */

// Replace these configuration values with your actual Firebase Project config keys
const firebaseConfig = {
  apiKey: "AIzaSyCWWcZ-S9DZSOJ8drlge5x9PYxPRL91Z5k",
  authDomain: "mobilehuberp.firebaseapp.com",
  databaseURL: "https://mobilehuberp-default-rtdb.firebaseio.com",
  projectId: "mobilehuberp",
  storageBucket: "mobilehuberp.firebasestorage.app",
  messagingSenderId: "640530875057",
  appId: "1:640530875057:web:8423d74ca452e7d79d9890",
  measurementId: "G-58NV4135XW"
};

// Check if Firebase keys have been configured by the user
const isFirebaseConfigured = () => {
  return Boolean(firebaseConfig.apiKey && firebaseConfig.apiKey !== "YOUR_API_KEY_HERE");
};

// Cleanup Portal LocalStorage Caches
window.cleanupPortalLocalStorage = () => {
  const keysToClean = [
    "inv_items", "inv_logs", "inv_users", "inv_sales", "inv_payments",
    "inv_attendance", "inv_salary_records", "inv_leave_requests",
    "inv_finance_records", "inv_customers", "inv_customer_credits",
    "inv_gps_attendance"
  ];
  keysToClean.forEach(k => {
    localStorage.removeItem(k);
    sessionStorage.removeItem(k);
  });
};

// Dynamic Firebase SDK Loading and Initialization
let firebaseLoadingPromise = null;

window.initFirebaseSystem = async () => {
  if (!isFirebaseConfigured()) return;

  const performInit = () => {
    if (window.firebase) {
      if (!window.firebase.apps.length) {
        window.firebaseApp = window.firebase.initializeApp(firebaseConfig);
      } else {
        window.firebaseApp = window.firebase.app();
      }
      if (window.firebase.database) {
        window.firebaseDB = window.firebase.database();
      }

      window.cleanupPortalLocalStorage();
    }
  };

  if (window.firebase && window.firebase.database && window.firebaseDB) {
    return;
  }

  if (firebaseLoadingPromise) {
    return firebaseLoadingPromise;
  }

  firebaseLoadingPromise = new Promise((resolve) => {
    if (window.firebase && window.firebase.database) {
      performInit();
      resolve();
      return;
    }

    const scripts = [
      "https://www.gstatic.com/firebasejs/9.23.0/firebase-app-compat.js",
      "https://www.gstatic.com/firebasejs/9.23.0/firebase-database-compat.js"
    ];
    let loadedCount = 0;

    scripts.forEach(src => {
      let script = document.querySelector(`script[src="${src}"]`);
      if (!script) {
        script = document.createElement("script");
        script.src = src;
        document.head.appendChild(script);
      }

      const onScriptLoad = () => {
        loadedCount++;
        if (loadedCount === scripts.length) {
          performInit();
          resolve();
        }
      };

      const onScriptError = () => {
        loadedCount++;
        if (loadedCount === scripts.length) {
          performInit();
          resolve();
        }
      };

      script.addEventListener('load', onScriptLoad);
      script.addEventListener('error', onScriptError);
    });
  });

  return firebaseLoadingPromise;
};

// Immediately trigger Firebase initialization
window.initFirebaseSystem();

// --- TEXT STANDARDIZATION & SANITIZATION HELPERS ---
window.cleanTextValue = (val) => {
  if (val === null || val === undefined) return val;
  if (typeof val === 'string') {
    const trimmed = val.trim();
    if (
      trimmed.startsWith("http://") ||
      trimmed.startsWith("https://") ||
      trimmed.includes("@") ||
      /^\d{4}-\d{2}-\d{2}/.test(trimmed) ||
      /^(inv_|cust_|cred_|sale_|fin_|log_|usr_|att_|leave_|sal_|pay_)/.test(trimmed)
    ) {
      return trimmed;
    }
    return trimmed.replace(/\s+/g, ' ').toUpperCase();
  }
  return val;
};

window.sanitizeRecord = (item) => {
  if (!item || typeof item !== 'object') return item;
  const cleaned = Array.isArray(item) ? [] : {};
  for (let key in item) {
    if (Object.prototype.hasOwnProperty.call(item, key)) {
      const val = item[key];
      if (
        key === 'id' || key === 'password' || key === 'mapsLink' ||
        key === 'createdDate' || key === 'updatedDate' || key === 'timestamp' ||
        key === 'createdAt' || key === 'updatedAt' || key === 'date' || key === 'clockInTime' || key === 'clockOutTime'
      ) {
        cleaned[key] = typeof val === 'string' ? val.trim() : val;
      } else if (typeof val === 'string') {
        cleaned[key] = window.cleanTextValue(val);
      } else if (typeof val === 'object' && val !== null) {
        cleaned[key] = window.sanitizeRecord(val);
      } else {
        cleaned[key] = val;
      }
    }
  }
  return cleaned;
};

// --- GLOBAL REALTIME CACHE & STATE ENGINE ---
window._DB_CACHE = window._DB_CACHE || {};
window._DB_SUBSCRIBERS = window._DB_SUBSCRIBERS || {};
window._DB_LISTENERS_ACTIVE = window._DB_LISTENERS_ACTIVE || {};

window._ensureRealtimeSync = async function (nodePath) {
  if (!window.DB_Adapter || !window.DB_Adapter.isConfigured) return;
  await window.DB_Adapter.ensureDBReady();
  if (!window.firebaseDB) return;

  if (window._DB_LISTENERS_ACTIVE[nodePath]) return;
  window._DB_LISTENERS_ACTIVE[nodePath] = true;

  try {
    const ref = window.firebaseDB.ref(nodePath);
    ref.on('value', (snapshot) => {
      const val = snapshot.val();
      let data = [];
      if (val) {
        data = Object.keys(val).map(key => ({ id: key, ...val[key] }));
        if (nodePath === 'activity_logs') {
          data.sort((a, b) => new Date(b.timestamp || 0) - new Date(a.timestamp || 0));
        } else if (nodePath === 'leave_requests') {
          data.sort((a, b) => new Date(b.appliedAt || 0) - new Date(a.appliedAt || 0));
        } else if (nodePath === 'finance_records') {
          data.sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));
        } else if (nodePath === 'users') {
          data.sort((a, b) => (a.name || '').localeCompare(b.name || ''));
        } else {
          data.reverse();
        }
      }
      window._DB_CACHE[nodePath] = data;

      if (window._DB_SUBSCRIBERS[nodePath]) {
        window._DB_SUBSCRIBERS[nodePath].forEach(cb => {
          try { cb(data); } catch (e) { console.error("Realtime subscriber callback error:", e); }
        });
      }
    }, (err) => {
      console.warn(`Firebase realtime stream error on node '${nodePath}':`, err);
    });
  } catch (err) {
    console.warn(`Failed to attach realtime sync for '${nodePath}':`, err);
  }
};

// DB Adapter Engine
window.DB_Adapter = {
  isConfigured: isFirebaseConfigured(),

  ensureDBReady: async function () {
    if (this.isConfigured && !window.firebaseDB && window.initFirebaseSystem) {
      await window.initFirebaseSystem();
    }
    return window.firebaseDB;
  },

  // Realtime Event Subscription (Triggers callback instantly if cache exists, then streams live updates)
  subscribe: function (nodePath, callback) {
    if (!window._DB_SUBSCRIBERS[nodePath]) {
      window._DB_SUBSCRIBERS[nodePath] = new Set();
    }
    window._DB_SUBSCRIBERS[nodePath].add(callback);

    if (window._DB_CACHE[nodePath] !== undefined) {
      setTimeout(() => {
        try { callback(window._DB_CACHE[nodePath]); } catch (e) { console.error(e); }
      }, 0);
    }

    window._ensureRealtimeSync(nodePath);

    return () => {
      if (window._DB_SUBSCRIBERS[nodePath]) {
        window._DB_SUBSCRIBERS[nodePath].delete(callback);
      }
    };
  },

  // Core Generic Fast Cache Getter
  _getNodeData: async function (nodePath, sortFn = null) {
    window._ensureRealtimeSync(nodePath);
    if (window._DB_CACHE[nodePath] !== undefined) {
      return window._DB_CACHE[nodePath];
    }
    if (this.isConfigured) {
      await this.ensureDBReady();
      if (window.firebaseDB) {
        try {
          const snapshot = await window.firebaseDB.ref(nodePath).once('value');
          const val = snapshot.val();
          let data = [];
          if (val) {
            data = Object.keys(val).map(key => ({ id: key, ...val[key] }));
            if (sortFn) {
              data.sort(sortFn);
            } else {
              data.reverse();
            }
          }
          window._DB_CACHE[nodePath] = data;
          return data;
        } catch (err) {
          console.warn(`Firebase fetch failed for '${nodePath}':`, err);
        }
      }
    }
    return window._DB_CACHE[nodePath] || [];
  },

  // --- INVENTORY ---
  getItems: function () {
    return this._getNodeData('inventory');
  },

  saveItem: async function (item) {
    item = window.sanitizeRecord(item);
    let items = await this.getItems();
    if (item.id) {
      const idx = items.findIndex(i => i.id === item.id);
      if (idx !== -1) {
        items[idx] = { ...items[idx], ...item, updatedDate: new Date().toISOString() };
        item = items[idx];
      }
    } else {
      const existingIdx = items.findIndex(i =>
        (i.brand || "").toUpperCase() === (item.brand || "").toUpperCase() &&
        (i.model || "").toUpperCase() === (item.model || "").toUpperCase() &&
        (i.variant || "").toUpperCase() === (item.variant || "").toUpperCase() &&
        (i.color || "").toUpperCase() === (item.color || "").toUpperCase()
      );

      if (existingIdx !== -1) {
        const existing = items[existingIdx];
        const newQty = (parseInt(existing.stockQuantity, 10) || 0) + (parseInt(item.stockQuantity, 10) || 0);
        existing.stockQuantity = newQty;
        existing.purchaseDate = item.purchaseDate || existing.purchaseDate;
        existing.imei = item.imei || existing.imei;
        existing.remarks = item.remarks ? `${existing.remarks || ''} | ${item.remarks}` : existing.remarks;
        existing.updatedDate = new Date().toISOString();
        item = existing;
      } else {
        item.id = "inv_" + Date.now();
        item.createdDate = new Date().toISOString();
        item.updatedDate = new Date().toISOString();
        items.unshift(item);
      }
    }

    if (this.isConfigured && window.firebaseDB) {
      try {
        await window.firebaseDB.ref('inventory/' + item.id).set(item);
      } catch (err) {
        console.warn("Firebase inventory write failed:", err);
      }
    }
    return item;
  },

  deleteItem: async function (id) {
    if (this.isConfigured && window.firebaseDB) {
      try {
        await window.firebaseDB.ref('inventory/' + id).remove();
      } catch (err) {
        console.warn("Firebase inventory remove failed:", err);
      }
    }
    return true;
  },

  // --- SALES ENTRIES ---
  getSalesEntries: function () {
    return this._getNodeData('sales_entries');
  },

  saveSaleEntry: async function (saleObj) {
    saleObj = window.sanitizeRecord(saleObj);
    if (!saleObj.id) {
      saleObj.id = "sale_" + Date.now();
      saleObj.timestamp = new Date().toISOString();
    }

    if (this.isConfigured && window.firebaseDB) {
      try {
        await window.firebaseDB.ref('sales_entries/' + saleObj.id).set(saleObj);
      } catch (err) {
        console.warn("Firebase sale write failed:", err);
      }
    }
    return saleObj;
  },

  deleteSaleEntry: async function (id) {
    if (this.isConfigured && window.firebaseDB) {
      try {
        await window.firebaseDB.ref('sales_entries/' + id).remove();
      } catch (err) {
        console.warn("Firebase sale remove failed:", err);
      }
    }
    return true;
  },

  // --- PARTY PAYMENTS ---
  getPartyPayments: function () {
    return this._getNodeData('party_payments');
  },

  savePartyPayment: async function (paymentObj) {
    paymentObj = window.sanitizeRecord(paymentObj);
    if (!paymentObj.id) {
      paymentObj.id = "pay_" + Date.now();
      paymentObj.timestamp = new Date().toISOString();
    }

    if (this.isConfigured && window.firebaseDB) {
      try {
        await window.firebaseDB.ref('party_payments/' + paymentObj.id).set(paymentObj);
      } catch (err) {
        console.warn("Firebase payment write failed:", err);
      }
    }
    return paymentObj;
  },

  deletePartyPayment: async function (id) {
    if (this.isConfigured && window.firebaseDB) {
      try {
        await window.firebaseDB.ref('party_payments/' + id).remove();
      } catch (err) {
        console.warn("Firebase payment remove failed:", err);
      }
    }
    return true;
  },

  // --- STAFF ATTENDANCE ---
  getAttendance: function () {
    return this._getNodeData('staff_attendance');
  },

  saveAttendanceRecord: async function (attObj) {
    attObj = window.sanitizeRecord(attObj);
    let attendance = await this.getAttendance();

    const targetStaffId = attObj.staffId || attObj.username;
    const idx = attendance.findIndex(a => 
      (a.staffId === targetStaffId || a.username === targetStaffId || (attObj.username && a.username === attObj.username) || (attObj.staffId && a.staffId === attObj.staffId)) && 
      a.date === attObj.date
    );

    if (idx !== -1) {
      attendance[idx] = { ...attendance[idx], ...attObj, updatedDate: new Date().toISOString() };
      attObj = attendance[idx];
    } else {
      if (!attObj.id) {
        const cleanStaff = String(targetStaffId || 'staff').replace(/[^a-zA-Z0-9]/g, '');
        attObj.id = `att_${cleanStaff}_${attObj.date || Date.now()}`;
      }
      attObj.timestamp = new Date().toISOString();
    }

    if (this.isConfigured && window.firebaseDB) {
      try {
        await window.firebaseDB.ref('staff_attendance/' + attObj.id).set(attObj);
      } catch (err) {
        console.warn("Firebase attendance write failed:", err);
      }
    }
    return attObj;
  },

  // --- GPS ATTENDANCE ---
  getGpsAttendance: function () {
    return this._getNodeData('gps_attendance');
  },

  saveGpsClockIn: async function (clockInObj) {
    clockInObj = window.sanitizeRecord(clockInObj);
    const todayStr = new Date().toISOString().split("T")[0];

    clockInObj.id = "gps_" + Date.now() + "_" + Math.floor(Math.random() * 1000);
    clockInObj.date = todayStr;
    clockInObj.createdAt = new Date().toISOString();
    clockInObj.clockInTimestamp = Date.now();

    if (this.isConfigured && window.firebaseDB) {
      try {
        await window.firebaseDB.ref('gps_attendance/' + clockInObj.id).set(clockInObj);
      } catch (err) {
        console.warn("Firebase GPS clock-in write failed:", err);
      }
    }

    const mainAtt = {
      staffId: clockInObj.userId || clockInObj.username,
      staffName: clockInObj.userName || clockInObj.username,
      username: clockInObj.username,
      date: todayStr,
      status: "Present",
      notes: `GPS Clocked In at ${clockInObj.clockInTime} (${clockInObj.locationStatus || 'GPS Verified'})`
    };
    await this.saveAttendanceRecord(mainAtt);

    return clockInObj;
  },

  saveGpsClockOut: async function (userId, clockOutObj) {
    clockOutObj = window.sanitizeRecord(clockOutObj);
    let records = await this.getGpsAttendance();

    const idx = records.findIndex(r => (r.userId === userId || r.username === userId) && !r.clockOutTime);

    if (idx !== -1) {
      const clockOutTs = Date.now();
      const clockInTs = records[idx].clockInTimestamp || new Date(records[idx].createdAt).getTime();
      const diffMs = Math.max(60000, clockOutTs - clockInTs);
      const totalMins = Math.round(diffMs / (1000 * 60));
      const hrs = Math.floor(totalMins / 60);
      const mins = totalMins % 60;
      const durationText = hrs > 0 ? `${hrs}h ${mins}m` : `${mins} mins`;

      records[idx] = {
        ...records[idx],
        ...clockOutObj,
        clockOutTimestamp: clockOutTs,
        durationMinutes: totalMins,
        durationText: durationText,
        updatedAt: new Date().toISOString()
      };
      const updatedObj = records[idx];

      if (this.isConfigured && window.firebaseDB) {
        try {
          await window.firebaseDB.ref('gps_attendance/' + updatedObj.id).set(updatedObj);
        } catch (err) {
          console.warn("Firebase GPS clock-out write failed:", err);
        }
      }
      return updatedObj;
    }
    return null;
  },

  updateGpsLog: async function (logObj) {
    logObj = window.sanitizeRecord(logObj);
    logObj.updatedAt = new Date().toISOString();

    if (this.isConfigured && window.firebaseDB) {
      try {
        await window.firebaseDB.ref('gps_attendance/' + logObj.id).set(logObj);
      } catch (err) {
        console.warn("Firebase GPS attendance update failed:", err);
      }
    }
    return logObj;
  },

  deleteGpsLog: async function (id) {
    if (this.isConfigured && window.firebaseDB) {
      try {
        await window.firebaseDB.ref('gps_attendance/' + id).remove();
      } catch (err) {
        console.warn("Firebase GPS attendance remove failed:", err);
      }
    }
    return true;
  },

  // --- CUSTOMER DATABASE & CREDIT MANAGEMENT ---
  getCustomers: function () {
    return this._getNodeData('customers');
  },

  saveCustomer: async function (custObj) {
    custObj = window.sanitizeRecord(custObj);
    let customers = await this.getCustomers();

    const existingIdx = customers.findIndex(c => {
      if (custObj.id && c.id === custObj.id) return true;
      if (c.mobileNumber && custObj.mobileNumber &&
        c.mobileNumber.trim() === custObj.mobileNumber.trim() &&
        custObj.mobileNumber.trim() !== 'N/A') return true;
      return false;
    });

    if (existingIdx !== -1) {
      customers[existingIdx] = { ...customers[existingIdx], ...custObj, updatedAt: new Date().toISOString() };
      custObj = customers[existingIdx];
    } else {
      if (!custObj.id) custObj.id = "cust_" + Date.now();
      custObj.createdAt = custObj.createdAt || new Date().toISOString();
    }

    if (this.isConfigured && window.firebaseDB) {
      try {
        await window.firebaseDB.ref('customers/' + custObj.id).set(custObj);
      } catch (err) {
        console.warn("Firebase customer write failed:", err);
      }
    }
    return custObj;
  },

  getInvoices: function () {
    return this._getNodeData('invoices');
  },

  saveInvoice: async function (invObj) {
    invObj = window.sanitizeRecord(invObj);
    let invoices = await this.getInvoices();

    if (!invObj.id) {
      invObj.id = "inv_" + Date.now();
    }
    invObj.createdAt = invObj.createdAt || new Date().toISOString();

    const idx = invoices.findIndex(i => i.id === invObj.id);
    if (idx !== -1) {
      invoices[idx] = { ...invoices[idx], ...invObj, updatedAt: new Date().toISOString() };
      invObj = invoices[idx];
    } else {
      invoices.unshift(invObj);
    }

    if (this.isConfigured && window.firebaseDB) {
      try {
        await window.firebaseDB.ref('invoices/' + invObj.id).set(invObj);
      } catch (err) {
        console.warn("Firebase invoice write failed:", err);
      }
    }
    return invObj;
  },

  deleteInvoice: async function (id) {
    if (this.isConfigured && window.firebaseDB) {
      try {
        await window.firebaseDB.ref('invoices/' + id).remove();
      } catch (err) {
        console.warn("Firebase invoice delete failed:", err);
      }
    }
  },

  getCustomerCredits: function () {
    return this._getNodeData('customer_credits');
  },

  saveCustomerCredit: async function (creditObj) {
    creditObj = window.sanitizeRecord(creditObj);
    if (!creditObj.id) {
      creditObj.id = "cred_" + Date.now();
      creditObj.createdAt = new Date().toISOString();
    }
    creditObj.payments = creditObj.payments || [];

    if (this.isConfigured && window.firebaseDB) {
      try {
        await window.firebaseDB.ref('customer_credits/' + creditObj.id).set(creditObj);
      } catch (err) {
        console.warn("Firebase customer credit write failed:", err);
      }
    }
    return creditObj;
  },

  recordCustomerPayment: async function (creditId, paymentObj) {
    let credits = await this.getCustomerCredits();
    const idx = credits.findIndex(c => c.id === creditId);
    if (idx !== -1) {
      const rec = credits[idx];
      rec.payments = rec.payments || [];
      paymentObj.id = "pay_" + Date.now();
      paymentObj.date = paymentObj.date || new Date().toISOString().split("T")[0];
      rec.payments.push(paymentObj);

      const totalPaid = rec.payments.reduce((s, p) => s + parseFloat(p.amount || 0), 0);
      rec.paidAmount = totalPaid;
      rec.balanceAmount = Math.max(0, parseFloat(rec.totalCreditAmount || 0) - totalPaid);
      rec.status = rec.balanceAmount === 0 ? "Settled" : "Partial";

      if (this.isConfigured && window.firebaseDB) {
        try {
          await window.firebaseDB.ref('customer_credits/' + rec.id).set(rec);
        } catch (err) {
          console.warn("Firebase customer payment write failed:", err);
        }
      }
      return rec;
    }
    return null;
  },

  deleteCustomerCredit: async function (creditId) {
    if (this.isConfigured && window.firebaseDB) {
      try {
        await window.firebaseDB.ref('customer_credits/' + creditId).remove();
      } catch (err) {
        console.warn("Firebase customer credit remove failed:", err);
      }
    }
    return true;
  },

  deleteCustomer: async function (id) {
    if (this.isConfigured && window.firebaseDB) {
      try {
        await window.firebaseDB.ref('customers/' + id).remove();
      } catch (err) {
        console.warn("Firebase customer remove failed:", err);
      }
    }
    return true;
  },

  // --- STAFF SALARY & ADVANCE SALARY ---
  getSalaryRecords: function () {
    return this._getNodeData('staff_salary_records');
  },

  saveSalaryRecord: async function (salObj) {
    salObj = window.sanitizeRecord(salObj);
    if (!salObj.id) {
      salObj.id = "sal_" + Date.now();
      salObj.timestamp = new Date().toISOString();
    }

    if (this.isConfigured && window.firebaseDB) {
      try {
        await window.firebaseDB.ref('staff_salary_records/' + salObj.id).set(salObj);
      } catch (err) {
        console.warn("Firebase salary record write failed:", err);
      }
    }
    return salObj;
  },

  deleteSalaryRecord: async function (id) {
    if (this.isConfigured && window.firebaseDB) {
      try {
        await window.firebaseDB.ref('staff_salary_records/' + id).remove();
      } catch (err) {
        console.warn("Firebase salary record remove failed:", err);
      }
    }
    return true;
  },

  // --- USER MANAGEMENT ---
  getUsers: function () {
    return this._getNodeData('users', (a, b) => (a.name || '').localeCompare(b.name || ''));
  },

  saveUser: async function (userObj) {
    userObj = window.sanitizeRecord(userObj);
    let users = await this.getUsers();
    if (!userObj.id) {
      userObj.id = "usr_" + Date.now();
      userObj.createdAt = new Date().toISOString();
    }
    userObj.email = userObj.email || (userObj.username ? `${userObj.username.toLowerCase()}@mobilehub.com` : `user_${Date.now()}@mobilehub.com`);

    const idx = users.findIndex(u => u.id === userObj.id || (u.username && userObj.username && u.username.toLowerCase() === userObj.username.toLowerCase()));
    if (idx !== -1) {
      users[idx] = { ...users[idx], ...userObj, updatedAt: new Date().toISOString() };
      userObj = users[idx];
    } else {
      users.unshift(userObj);
    }

    if (this.isConfigured && window.firebaseDB) {
      try {
        await window.firebaseDB.ref('users/' + userObj.id).set(userObj);
      } catch (err) {
        console.warn("Firebase user write failed:", err);
      }
    }
    return userObj;
  },

  deleteUser: async function (id) {
    if (this.isConfigured && window.firebaseDB) {
      try {
        await window.firebaseDB.ref('users/' + id).remove();
      } catch (err) {
        console.warn("Firebase user remove failed:", err);
      }
    }
    return true;
  },

  getLogs: function () {
    return this._getNodeData('activity_logs', (a, b) => new Date(b.timestamp || 0) - new Date(a.timestamp || 0));
  },

  addLog: async function (logEntry) {
    logEntry = window.sanitizeRecord(logEntry);
    logEntry.id = "log_" + Date.now();
    logEntry.timestamp = logEntry.timestamp || new Date().toISOString();

    if (this.isConfigured && window.firebaseDB) {
      try {
        await window.firebaseDB.ref('activity_logs/' + logEntry.id).set(logEntry);
      } catch (err) {
        console.warn("Firebase log write failed:", err);
      }
    }
    return logEntry;
  },

  // --- LEAVE REQUESTS ---
  getLeaveRequests: function () {
    return this._getNodeData('leave_requests', (a, b) => new Date(b.appliedAt || 0) - new Date(a.appliedAt || 0));
  },

  saveLeaveRequest: async function (leaveObj) {
    leaveObj = window.sanitizeRecord(leaveObj);
    if (!leaveObj.id) {
      leaveObj.id = "leave_" + Date.now();
      leaveObj.appliedAt = new Date().toISOString();
    }

    if (this.isConfigured && window.firebaseDB) {
      try {
        await window.firebaseDB.ref('leave_requests/' + leaveObj.id).set(leaveObj);
      } catch (err) {
        console.warn("Firebase leave request write failed:", err);
      }
    }
    return leaveObj;
  },

  deleteLeaveRequest: async function (id) {
    if (this.isConfigured && window.firebaseDB) {
      try {
        await window.firebaseDB.ref('leave_requests/' + id).remove();
      } catch (err) {
        console.warn("Firebase leave request remove failed:", err);
      }
    }
    return true;
  },

  // --- FINANCE / EMI RECORDS ---
  getFinanceRecords: function () {
    return this._getNodeData('finance_records', (a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));
  },

  saveFinanceRecord: async function (finObj) {
    finObj = window.sanitizeRecord(finObj);
    if (!finObj.id) {
      finObj.id = "fin_" + Date.now();
      finObj.createdAt = new Date().toISOString();
    }

    if (this.isConfigured && window.firebaseDB) {
      try {
        await window.firebaseDB.ref('finance_records/' + finObj.id).set(finObj);
      } catch (err) {
        console.warn("Firebase finance record write failed:", err);
      }
    }
    return finObj;
  },

  deleteFinanceRecord: async function (id) {
    if (window.AuthManager && !window.AuthManager.isAdmin()) {
      throw new Error("Unauthorized: Only Admin can delete finance records.");
    }
    if (this.isConfigured && window.firebaseDB) {
      try {
        await window.firebaseDB.ref('finance_records/' + id).remove();
      } catch (err) {
        console.warn("Firebase finance record remove failed:", err);
      }
    }
    return true;
  }
};
