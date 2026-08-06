/**
 * MAIN APP CONTROLLER & GLOBAL UI UTILITIES
 * Mobile Phone Inventory Management System
 */

// Override window.alert globally with a custom premium modal
window.alert = function(message) {
  let modal = document.getElementById("global-alert-modal");
  if (!modal) {
    modal = document.createElement("div");
    modal.id = "global-alert-modal";
    modal.className = "modal-overlay";
    modal.style.cssText = "display:none; position:fixed; top:0; left:0; width:100%; height:100%; background:rgba(0,0,0,0.6); backdrop-filter:blur(5px); z-index:10000; justify-content:center; align-items:center;";
    modal.innerHTML = `
      <div class="glass-card modal-alert-content" style="max-width:400px; width:90%; padding:24px; text-align:center; border:1px solid var(--border-color); border-radius:12px; background:var(--bg-primary); display:flex; flex-direction:column; gap:16px;">
        <div style="font-size:36px; color:#3b82f6;"><i class="ri-information-line"></i></div>
        <h3 style="margin:0; font-size:16px; font-weight:800; color:var(--text-main); font-family:var(--font-heading);">System Message</h3>
        <p id="global-alert-message" style="margin:0; font-size:13px; color:var(--text-muted); line-height:1.5; white-space:pre-line;"></p>
        <div style="display:flex; justify-content:center; margin-top:10px;">
          <button id="global-alert-ok" class="btn btn-primary btn-sm" style="width:100%; padding:8px 16px; font-weight:700; border-radius:6px; cursor:pointer;">OK</button>
        </div>
      </div>
    `;
    document.body.appendChild(modal);
    
    document.getElementById("global-alert-ok").addEventListener("click", () => {
      modal.style.display = "none";
      modal.classList.remove("active");
    });
  }
  
  document.getElementById("global-alert-message").textContent = message;
  modal.style.display = "flex";
  modal.classList.add("active");
};

const App = {
  // Theme Manager: Dark, Light, System
  initTheme: function() {
    const savedTheme = localStorage.getItem("inv_theme") || "system";
    this.setTheme(savedTheme, false);

    // Listen for system theme changes if set to system
    window.matchMedia("(prefers-color-scheme: dark)").addEventListener("change", e => {
      if (localStorage.getItem("inv_theme") === "system") {
        document.documentElement.setAttribute("data-theme", e.matches ? "dark" : "light");
      }
    });
  },

  setTheme: function(themeMode, save = true) {
    if (save) localStorage.setItem("inv_theme", themeMode);

    let effectiveTheme = themeMode;
    if (themeMode === "system") {
      effectiveTheme = window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
    }

    document.documentElement.setAttribute("data-theme", effectiveTheme);
    
    // Update theme toggle buttons if present
    const themeSelect = document.getElementById("theme-select");
    if (themeSelect) themeSelect.value = themeMode;
  },

  // Standard Loading State UI Feedback
  renderLoadingState: function(containerId, message = "Loading live database...") {
    const container = document.getElementById(containerId);
    if (!container) return;
    container.innerHTML = `
      <div class="loading-state-box" style="padding:40px 20px; text-align:center; color:var(--text-muted);">
        <i class="ri-loader-4-line ri-spin" style="font-size:36px; color:var(--primary); display:block; margin:0 auto 12px;"></i>
        <div style="font-weight:700; font-size:14px; color:var(--text-main);">${message}</div>
        <div style="font-size:12px; color:var(--text-muted); margin-top:4px;">Synchronizing with Realtime Database</div>
      </div>
    `;
  },

  // Standard Connection Error State UI Feedback
  renderErrorState: function(containerId, errorMsg = "Unable to load database data", retryFnName = null) {
    const container = document.getElementById(containerId);
    if (!container) return;
    container.innerHTML = `
      <div class="error-state-box" style="padding:30px 20px; text-align:center; background:rgba(239,68,68,0.08); border:1.5px dashed #ef4444; border-radius:var(--radius-lg); margin:10px 0;">
        <div style="font-size:36px; margin-bottom:8px;">⚠️</div>
        <div style="font-weight:800; font-size:15px; color:#ef4444; margin-bottom:4px;">${errorMsg}</div>
        <div style="font-size:12px; color:var(--text-muted); max-width:400px; margin:0 auto 14px;">Please check your network connection or click retry to reload live database sync.</div>
        ${retryFnName ? `<button class="btn btn-secondary btn-sm" onclick="${retryFnName}" style="font-weight:700;"><i class="ri-refresh-line"></i> Retry Sync</button>` : ''}
      </div>
    `;
  },

  // Toast Notification System
  showToast: function(message, type = "success") {
    let container = document.querySelector(".toast-container");
    if (!container) {
      container = document.createElement("div");
      container.className = "toast-container";
      document.body.appendChild(container);
    }

    const toast = document.createElement("div");
    toast.className = `toast toast-${type}`;
    
    let iconClass = "ri-checkbox-circle-fill";
    if (type === "error") iconClass = "ri-error-warning-fill";
    if (type === "warning") iconClass = "ri-alert-fill";

    toast.innerHTML = `
      <i class="${iconClass}" style="font-size:20px;"></i>
      <div style="flex:1; font-weight:500; font-size:13px;">${message}</div>
    `;

    container.appendChild(toast);

    setTimeout(() => {
      toast.style.opacity = "0";
      toast.style.transform = "translateX(100%)";
      toast.style.transition = "all 0.3s ease";
      setTimeout(() => toast.remove(), 300);
    }, 3500);
  },

  // Modal Manager
  openModal: function(modalId) {
    const overlay = document.getElementById(modalId);
    if (overlay) {
      overlay.style.display = "flex";
      overlay.classList.add("active");
    }
  },

  closeModal: function(modalId) {
    const overlay = document.getElementById(modalId);
    if (overlay) {
      overlay.classList.remove("active");
      overlay.style.display = "none";
    }
  },

  // Copy item details to clipboard
  copyItemDetails: function(item) {
    const text = `
📱 *${item.brand} ${item.model} (${item.variant})*
- Color: ${item.color || 'N/A'}
- Status: ${item.status} (Qty: ${item.stockQuantity})
- IMEI: ${item.imei || 'N/A'}
- Supplier: ${item.supplier || 'N/A'}
    `.trim();

    navigator.clipboard.writeText(text).then(() => {
      this.showToast("Inventory details copied to clipboard!");
    }).catch(() => {
      this.showToast("Failed to copy details", "error");
    });
  },

  // Share item details
  shareItemDetails: function(item) {
    if (navigator.share) {
      navigator.share({
        title: `${item.brand} ${item.model}`,
        text: `${item.brand} ${item.model} (${item.variant})`,
        url: window.location.href
      }).catch(() => {});
    } else {
      this.copyItemDetails(item);
    }
  },

  // Online / Offline Indicator Setup
  initNetworkMonitor: function() {
    const statusEl = document.getElementById("connection-status-badge");
    if (!statusEl) return;

    const updateStatus = () => {
      const online = navigator.onLine;
      const isFirebaseConfigured = window.DB_Adapter?.isConfigured;

      if (online && isFirebaseConfigured) {
        statusEl.className = "status-badge-live";
        statusEl.innerHTML = `<span class="status-dot"></span> Firebase Live`;
      } else {
        statusEl.className = "status-badge-live offline";
        statusEl.innerHTML = `<span class="status-dot"></span> ${online ? 'Demo Mode' : 'Offline'}`;
      }
    };

    window.addEventListener("online", updateStatus);
    window.addEventListener("offline", updateStatus);
    updateStatus();
  },

  // Mobile Navigation Active Tab Synchronizer
  highlightNav: function(pageName) {
    const links = document.querySelectorAll(".nav-item, .bottom-nav-item");
    links.forEach(link => {
      const href = link.getAttribute("href") || "";
      if (href.includes(pageName)) {
        link.classList.add("active");
      } else {
        link.classList.remove("active");
      }
    });
  },

  // Standardize & Sanitize Text Utility
  // Converts to UPPERCASE, trims leading/trailing spaces, replaces multiple spaces with a single space
  cleanText: function(val) {
    if (val === null || val === undefined) return "";
    return String(val)
      .trim()
      .replace(/\s+/g, ' ')
      .toUpperCase();
  },

  // Global Auto-Uppercase Input Listener Setup
  // Automatically transforms all text-based fields to UPPERCASE on the fly
  setupAutoUppercaseInputs: function() {
    document.addEventListener("input", function(e) {
      const target = e.target;
      if (
        target &&
        (target.tagName === "INPUT" || target.tagName === "TEXTAREA") &&
        target.type !== "password" &&
        target.type !== "email" &&
        target.type !== "date" &&
        target.type !== "time" &&
        target.type !== "number" &&
        target.type !== "checkbox" &&
        target.type !== "radio" &&
        target.type !== "file" &&
        target.type !== "hidden" &&
        !target.classList.contains("no-uppercase")
      ) {
        const start = target.selectionStart;
        const end = target.selectionEnd;
        const origVal = target.value;
        const upperVal = origVal.toUpperCase();
        if (origVal !== upperVal) {
          target.value = upperVal;
          if (start !== null && end !== null && target === document.activeElement) {
            try { target.setSelectionRange(start, end); } catch(err) {}
          }
        }
      }
    });
  },

  // Custom Premium Confirm Modal
  confirm: function(message) {
    return new Promise((resolve) => {
      let modal = document.getElementById("global-confirm-modal");
      if (!modal) {
        modal = document.createElement("div");
        modal.id = "global-confirm-modal";
        modal.className = "modal-overlay";
        modal.style.cssText = "display:none; position:fixed; top:0; left:0; width:100%; height:100%; background:rgba(0,0,0,0.6); backdrop-filter:blur(5px); z-index:9999; justify-content:center; align-items:center;";
        
        modal.innerHTML = `
          <div class="glass-card modal-confirm-content" style="max-width:400px; width:90%; padding:24px; text-align:center; border:1px solid var(--border-color); border-radius:12px; background:var(--bg-primary); display:flex; flex-direction:column; gap:16px;">
            <div style="font-size:36px; color:#ef4444;"><i class="ri-alert-line"></i></div>
            <h3 style="margin:0; font-size:16px; font-weight:800; color:var(--text-main); font-family:var(--font-heading);">Confirm Action</h3>
            <p id="global-confirm-message" style="margin:0; font-size:13px; color:var(--text-muted); line-height:1.5;"></p>
            <div style="display:flex; gap:10px; justify-content:center; margin-top:10px;">
              <button id="global-confirm-cancel" class="btn btn-secondary btn-sm" style="flex:1; padding:8px 16px; font-weight:700; border:1px solid var(--border-color); border-radius:6px; cursor:pointer;">Cancel</button>
              <button id="global-confirm-ok" class="btn btn-sm" style="flex:1; padding:8px 16px; font-weight:700; background:#ef4444; color:white; border:none; border-radius:6px; cursor:pointer;">Confirm</button>
            </div>
          </div>
        `;
        document.body.appendChild(modal);
      }
      
      document.getElementById("global-confirm-message").textContent = message;
      modal.style.display = "flex";
      modal.classList.add("active");
      
      const onCancel = () => {
        modal.style.display = "none";
        modal.classList.remove("active");
        resolve(false);
        cleanup();
      };
      
      const onConfirm = () => {
        modal.style.display = "none";
        modal.classList.remove("active");
        resolve(true);
        cleanup();
      };
      
      const cleanup = () => {
        document.getElementById("global-confirm-cancel").removeEventListener("click", onCancel);
        document.getElementById("global-confirm-ok").removeEventListener("click", onConfirm);
      };
      
      document.getElementById("global-confirm-cancel").addEventListener("click", onCancel);
      document.getElementById("global-confirm-ok").addEventListener("click", onConfirm);
    });
  },

  // Core App Init
  init: function() {
    this.initTheme();
    if (window.AuthManager) window.AuthManager.init();
    this.initNetworkMonitor();
    this.setupAutoUppercaseInputs();

    // Bind menu toggle for mobile drawer
    const menuToggle = document.getElementById("menu-toggle-btn");
    const sidebar = document.querySelector(".sidebar");
    if (menuToggle && sidebar) {
      menuToggle.addEventListener("click", () => {
        sidebar.classList.toggle("open");
      });
    }

    // Modal Close Buttons
    document.querySelectorAll(".modal-close-btn").forEach(btn => {
      btn.addEventListener("click", (e) => {
        const modal = e.target.closest(".modal-overlay");
        if (modal) modal.classList.remove("active");
      });
    });
  }
};

document.addEventListener("DOMContentLoaded", () => {
  App.init();
});

window.App = App;
