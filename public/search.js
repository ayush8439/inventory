/**
 * REAL-TIME SEARCH ENGINE, ADVANCED FILTERS, SORTING & MODEL CONSOLIDATION WITH SEPARATE DROPDOWNS
 * Mobile Phone Inventory Management System
 */

const SearchEngine = {
  activeSearchQuery: "",
  activeFilters: {
    brand: "",
    color: "",
    status: "",
    stockAvailability: ""
  },
  sortBy: "newest", // 'newest', 'oldest', 'brand_asc'
  currentPage: 1,
  itemsPerPage: 8,

  // Group items by Brand + Model with separate Variants and Colors lists
  consolidateByModel: function(items) {
    const modelMap = new Map();

    items.forEach(item => {
      const b = (item.brand || "").trim().replace(/\s+/g, ' ').toUpperCase();
      const m = (item.model || "").trim().replace(/\s+/g, ' ').toUpperCase();
      const key = `${b}___${m}`;

      const itemStock = parseInt(item.stockQuantity || 0, 10);
      const vStr = (item.variant || "Standard").trim();
      const cStr = (item.color || "Standard").trim();

      if (!modelMap.has(key)) {
        modelMap.set(key, {
          key: key,
          id: item.id,
          brand: b,
          model: m,
          totalStockQuantity: itemStock,
          status: item.status || "Available",
          createdDate: item.createdDate || "",
          variantsList: [vStr],
          colorsList: [cStr],
          options: [
            {
              id: item.id,
              variant: vStr,
              color: cStr,
              stockQuantity: itemStock,
              status: item.status || "Available",
              imei: item.imei || "",
              purchaseDate: item.purchaseDate || "",
              remarks: item.remarks || ""
            }
          ]
        });
      } else {
        const group = modelMap.get(key);
        group.totalStockQuantity += itemStock;

        if (item.status === "Available") group.status = "Available";

        if (!group.variantsList.includes(vStr)) group.variantsList.push(vStr);
        if (!group.colorsList.includes(cStr)) group.colorsList.push(cStr);

        group.options.push({
          id: item.id,
          variant: vStr,
          color: cStr,
          stockQuantity: itemStock,
          status: item.status || "Available",
          imei: item.imei || "",
          purchaseDate: item.purchaseDate || "",
          remarks: item.remarks || ""
        });
      }
    });

    return Array.from(modelMap.values());
  },

  filterItems: function(rawItems) {
    let result = [...rawItems];

    if (this.activeSearchQuery.trim()) {
      const q = this.activeSearchQuery.toLowerCase().trim();
      result = result.filter(item => {
        return (
          (item.brand && item.brand.toLowerCase().includes(q)) ||
          (item.model && item.model.toLowerCase().includes(q)) ||
          (item.variant && item.variant.toLowerCase().includes(q)) ||
          (item.color && item.color.toLowerCase().includes(q)) ||
          (item.imei && item.imei.toLowerCase().includes(q)) ||
          (item.remarks && item.remarks.toLowerCase().includes(q)) ||
          (item.status && item.status.toLowerCase().includes(q))
        );
      });
    }

    const f = this.activeFilters;
    if (f.brand) result = result.filter(i => (i.brand || "").toUpperCase() === f.brand.toUpperCase());
    if (f.color) result = result.filter(i => (i.color || "").toUpperCase() === f.color.toUpperCase());
    if (f.status) result = result.filter(i => (i.status || "").toUpperCase() === f.status.toUpperCase());
    
    if (f.stockAvailability === "in_stock") {
      result = result.filter(i => i.stockQuantity > 0);
    } else if (f.stockAvailability === "out_of_stock") {
      result = result.filter(i => i.stockQuantity === 0);
    }

    let consolidated = this.consolidateByModel(result);

    switch (this.sortBy) {
      case "newest":
        consolidated.sort((a, b) => new Date(b.createdDate || 0) - new Date(a.createdDate || 0));
        break;
      case "oldest":
        consolidated.sort((a, b) => new Date(a.createdDate || 0) - new Date(b.createdDate || 0));
        break;
      case "brand_asc":
        consolidated.sort((a, b) => (a.brand || "").localeCompare(b.brand || ""));
        break;
      default:
        break;
    }

    return consolidated;
  },

  getPaginatedItems: function(filteredItems) {
    const totalItems = filteredItems.length;
    const totalPages = Math.ceil(totalItems / this.itemsPerPage) || 1;
    
    if (this.currentPage > totalPages) this.currentPage = totalPages;
    if (this.currentPage < 1) this.currentPage = 1;

    const start = (this.currentPage - 1) * this.itemsPerPage;
    const end = start + this.itemsPerPage;
    const items = filteredItems.slice(start, end);

    return {
      items,
      totalItems,
      totalPages,
      currentPage: this.currentPage
    };
  },

  populateFilterOptions: function(items) {
    const populateSelect = (selectId, fieldName, defaultLabel) => {
      const el = document.getElementById(selectId);
      if (!el) return;

      const currentVal = el.value;
      const values = Array.from(new Set(items.map(i => i[fieldName]).filter(Boolean))).sort();

      el.innerHTML = `<option value="">${defaultLabel}</option>` +
        values.map(v => `<option value="${v}">${v}</option>`).join("");
      
      el.value = currentVal;
    };

    populateSelect("filter-brand", "brand", "All Brands");
    populateSelect("filter-color", "color", "All Colors");
    populateSelect("filter-status", "status", "All Statuses");
  },

  exportCSV: function(items) {
    if (!items || items.length === 0) {
      alert("No data available to export.");
      return;
    }

    const headers = [
      "ID", "Brand", "Model", "Variant", "Color", 
      "IMEI", "Purchase Date", "Stock Quantity", "Status", "Remarks"
    ];

    const rows = items.map(i => [
      `"${i.id || ''}"`,
      `"${i.brand || ''}"`,
      `"${i.model || ''}"`,
      `"${i.variant || ''}"`,
      `"${i.color || ''}"`,
      `"${i.imei || ''}"`,
      `"${i.purchaseDate || ''}"`,
      i.stockQuantity || 0,
      `"${i.status || ''}"`,
      `"${(i.remarks || '').replace(/"/g, '""')}"`
    ]);

    const csvContent = "data:text/csv;charset=utf-8," + 
      [headers.join(","), ...rows.map(r => r.join(","))].join("\n");

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `Mobile_Inventory_${new Date().toISOString().slice(0,10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }
};

window.SearchEngine = SearchEngine;
