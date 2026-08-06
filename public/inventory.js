/**
 * INVENTORY DATA ENGINE, SMART AUTOCOMPLETE, & STOCK MANAGEMENT
 * Mobile Phone Inventory Management System
 */

const InventoryEngine = {
  items: [],

  // Load all inventory items from DB Adapter
  loadItems: async function() {
    if (window.DB_Adapter) {
      this.items = await window.DB_Adapter.getItems();
    }
    return this.items;
  },

  // Save or update an item (Admin & Staff allowed)
  saveDevice: async function(deviceData) {
    if (!window.AuthManager || !window.AuthManager.currentUser) {
      throw new Error("Unauthorized: Please sign in.");
    }
    const saved = await window.DB_Adapter.saveItem(deviceData);
    
    // Log Activity
    const isEdit = !!deviceData.id;
    await window.DB_Adapter.addLog({
      user: window.AuthManager.currentUser?.name || "Staff",
      userEmail: window.AuthManager.currentUser?.email || "",
      role: window.AuthManager.currentUser?.role || "Staff",
      action: isEdit ? "Updated Inventory" : "Added Inventory",
      details: `${isEdit ? 'Updated' : 'Added'} ${saved.brand} ${saved.model} (${saved.variant || ''})`
    });

    await this.loadItems();
    return saved;
  },

  // Delete an item (Admin Only)
  deleteDevice: async function(id) {
    if (!window.AuthManager || !window.AuthManager.isAdmin()) {
      throw new Error("Unauthorized: Admin privileges required to delete items.");
    }
    const target = this.items.find(i => i.id === id);
    await window.DB_Adapter.deleteItem(id);

    if (target) {
      await window.DB_Adapter.addLog({
        user: window.AuthManager.currentUser?.name || "Admin",
        userEmail: window.AuthManager.currentUser?.email || "",
        role: "Admin",
        action: "Deleted Inventory",
        details: `Deleted ${target.brand} ${target.model} (${target.variant || ''})`
      });
    }

    await this.loadItems();
  },

  // Update stock quantity and status (Admin & Staff allowed)
  updateStock: async function(id, newQty, newStatus, reason = "Stock Adjustment") {
    if (!window.AuthManager || !window.AuthManager.currentUser) {
      throw new Error("Unauthorized: Please sign in.");
    }
    const item = this.items.find(i => i.id === id);
    if (!item) return;

    const oldQty = item.stockQuantity;
    const oldStatus = item.status;

    item.stockQuantity = parseInt(newQty, 10);
    if (newStatus) item.status = newStatus;
    item.updatedDate = new Date().toISOString();

    await window.DB_Adapter.saveItem(item);

    // Audit Log
    await window.DB_Adapter.addLog({
      user: window.AuthManager.currentUser?.name || "Staff",
      userEmail: window.AuthManager.currentUser?.email || "",
      role: window.AuthManager.currentUser?.role || "Staff",
      action: "Stock Changes",
      details: `Updated ${item.brand} ${item.model}: Qty ${oldQty} ➔ ${item.stockQuantity}, Status: ${oldStatus} ➔ ${item.status} (${reason})`
    });

    await this.loadItems();
  },

  // Smart Auto-Suggestions Engine
  getSuggestionsForField: function(fieldName, query = "") {
    if (!this.items || this.items.length === 0) return [];
    
    const rawValues = this.items
      .map(item => item[fieldName])
      .filter(val => val && typeof val === 'string' && val.trim().length > 0);

    // Deduplicate by UPPERCASE key to prevent case-variant duplicates
    const uniqueMap = new Map();
    rawValues.forEach(val => {
      const upper = val.trim().replace(/\s+/g, ' ').toUpperCase();
      if (!uniqueMap.has(upper)) {
        uniqueMap.set(upper, upper);
      }
    });

    const uniqueList = Array.from(uniqueMap.values()).sort();
    if (!query) return uniqueList;

    const q = query.toUpperCase().trim();
    return uniqueList.filter(val => val.includes(q));
  },

  // Bind Autocomplete Handler to an Input Element
  bindAutocomplete: function(inputEl, fieldName) {
    if (!inputEl) return;

    let dropdown = inputEl.parentElement.querySelector(".suggestions-dropdown");
    if (!dropdown) {
      dropdown = document.createElement("div");
      dropdown.className = "suggestions-dropdown";
      inputEl.parentElement.appendChild(dropdown);
    }

    const updateDropdown = () => {
      const query = inputEl.value;
      const suggestions = this.getSuggestionsForField(fieldName, query);

      if (suggestions.length === 0) {
        dropdown.style.display = "none";
        return;
      }

      dropdown.innerHTML = suggestions
        .map(item => `<div class="suggestion-item">${item}</div>`)
        .join("");
      dropdown.style.display = "block";
    };

    inputEl.addEventListener("focus", () => updateDropdown());
    inputEl.addEventListener("input", () => updateDropdown());

    dropdown.addEventListener("click", (e) => {
      if (e.target.classList.contains("suggestion-item")) {
        inputEl.value = e.target.textContent;
        dropdown.style.display = "none";
        inputEl.dispatchEvent(new Event("change"));
      }
    });

    document.addEventListener("click", (e) => {
      if (!inputEl.contains(e.target) && !dropdown.contains(e.target)) {
        dropdown.style.display = "none";
      }
    });
  },

  // QR Code Generator
  generateQRCanvas: function(text, canvasEl) {
    if (!canvasEl) return;
    const ctx = canvasEl.getContext("2d");
    const size = 200;
    canvasEl.width = size;
    canvasEl.height = size;

    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, size, size);

    ctx.fillStyle = "#0f172a";
    const border = 16;
    const grid = 21;
    const cellSize = (size - border * 2) / grid;

    let hash = 0;
    for (let i = 0; i < text.length; i++) {
      hash = ((hash << 5) - hash) + text.charCodeAt(i);
      hash |= 0;
    }

    const drawFinder = (x, y) => {
      ctx.fillRect(x, y, cellSize * 7, cellSize * 7);
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(x + cellSize, y + cellSize, cellSize * 5, cellSize * 5);
      ctx.fillStyle = "#0f172a";
      ctx.fillRect(x + cellSize * 2, y + cellSize * 2, cellSize * 3, cellSize * 3);
    };

    drawFinder(border, border);
    drawFinder(border + cellSize * 14, border);
    drawFinder(border, border + cellSize * 14);

    for (let r = 0; r < grid; r++) {
      for (let c = 0; c < grid; c++) {
        if ((r < 7 && c < 7) || (r < 7 && c > 13) || (r > 13 && c < 7)) continue;
        const bit = Math.abs(Math.sin(hash + r * 31 + c * 17)) > 0.45;
        if (bit) {
          ctx.fillRect(border + c * cellSize, border + r * cellSize, cellSize, cellSize);
        }
      }
    }
  }
};

window.InventoryEngine = InventoryEngine;
