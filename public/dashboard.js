/**
 * DASHBOARD ANALYTICS & METRICS GENERATOR
 * Mobile Phone Inventory Management System
 */

const DashboardEngine = {
  // Compute Low Stock Alerts: Total available stock < 2 for a specific variant (ignoring colors)
  getLowStockAlerts: function(items) {
    const variantMap = new Map();

    items.forEach(item => {
      const status = (item.status || "").toLowerCase();
      if (status === "available") {
        const brand = (item.brand || "").trim();
        const model = (item.model || "").trim();
        const variant = (item.variant || "").trim();
        const key = `${brand}___${model}___${variant}`.toLowerCase();

        const qty = parseInt(item.stockQuantity || 0, 10);

        if (!variantMap.has(key)) {
          variantMap.set(key, {
            brand: item.brand,
            model: item.model,
            variant: item.variant,
            totalStock: qty
          });
        } else {
          variantMap.get(key).totalStock += qty;
        }
      }
    });

    const alerts = [];
    variantMap.forEach(v => {
      if (v.totalStock < 2) {
        alerts.push(v);
      }
    });

    return alerts;
  },

  // Compute analytics metrics
  computeMetrics: function(items) {
    let availableStock = 0;
    let soldDevices = 0;

    const brandSet = new Set();
    const modelSet = new Set();

    items.forEach(item => {
      const qty = parseInt(item.stockQuantity || 0, 10);
      if (item.brand) brandSet.add(item.brand.trim());
      if (item.model) modelSet.add(item.model.trim());

      switch ((item.status || "").toLowerCase()) {
        case "available":
          availableStock += qty;
          break;
        case "sold":
          soldDevices += (qty > 0 ? qty : 1);
          break;
        default:
          break;
      }
    });

    const lowStockAlerts = this.getLowStockAlerts(items);

    return {
      availableStock,
      soldDevices,
      lowStockCount: lowStockAlerts.length,
      lowStockAlerts,
      brandsCount: brandSet.size,
      modelsCount: modelSet.size
    };
  },

  // Render Dashboard Cards
  renderDashboard: async function() {
    const items = await window.InventoryEngine.loadItems();
    const metrics = this.computeMetrics(items);

    const setVal = (id, val) => {
      const el = document.getElementById(id);
      if (el) el.textContent = val.toLocaleString();
    };

    setVal("metric-available-stock", metrics.availableStock);
    setVal("metric-low-stock", metrics.lowStockCount);
    setVal("metric-brands-count", metrics.brandsCount);
    setVal("metric-models-count", metrics.modelsCount);

    // Render Recent Entries List
    const recentContainer = document.getElementById("recent-entries-list");
    if (recentContainer) {
      const sorted = [...items].sort((a, b) => new Date(b.createdDate || 0) - new Date(a.createdDate || 0)).slice(0, 5);
      
      if (sorted.length === 0) {
        recentContainer.innerHTML = `<div class="empty-state">No recent inventory items found.</div>`;
      } else {
        recentContainer.innerHTML = sorted.map(item => `
          <div class="inventory-card">
            <div class="card-top">
              <div>
                <div class="card-title">${item.brand} ${item.model}</div>
                <div class="card-subtitle">${item.variant} • ${item.color}</div>
              </div>
              <span class="badge badge-${(item.status || 'available').toLowerCase()}">${item.status}</span>
            </div>
            <div class="card-footer">
              <span style="font-size:13px; color:var(--text-main);">Stock: <strong>${item.stockQuantity} Units</strong></span>
            </div>
          </div>
        `).join("");
      }
    }

    // Render Low Stock Alert List (< 2 pieces per variant ignoring colors)
    const lowStockContainer = document.getElementById("low-stock-list");
    if (lowStockContainer) {
      const alerts = metrics.lowStockAlerts;
      if (alerts.length === 0) {
        lowStockContainer.innerHTML = `<div class="empty-state" style="padding:16px; font-size:13px;">✓ All variant stock levels are optimal (≥ 2 units).</div>`;
      } else {
        lowStockContainer.innerHTML = alerts.map(alertItem => `
          <div style="display:flex; justify-content:space-between; align-items:center; padding:10px; border-bottom:1px solid var(--border-color);">
            <div>
              <div style="font-weight:600; font-size:13px;">${alertItem.brand} ${alertItem.model}</div>
              <div style="font-size:11px; color:var(--text-muted);">Variant: ${alertItem.variant}</div>
            </div>
            <span class="badge badge-damaged" style="font-size:11px;">Low Stock: ${alertItem.totalStock} Unit${alertItem.totalStock === 1 ? '' : 's'}</span>
          </div>
        `).join("");
      }
    }
  }
};

window.DashboardEngine = DashboardEngine;
