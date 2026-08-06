/**
 * AUDIT ACTIVITY LOG SYSTEM
 * Mobile Phone Inventory Management System
 */

const ActivityEngine = {
  activeRoleFilter: "all", // 'all', 'staff', 'admin'
  activeCategoryFilter: "all", // 'all', 'device_sales', 'finance_emi'
  activeSearchQuery: "",

  loadLogs: async function() {
    return await window.DB_Adapter.getLogs();
  },

  filterLogs: function(logs) {
    let result = [...logs];

    // Filter by Role
    if (this.activeRoleFilter === "staff") {
      result = result.filter(l => (l.role || "").toLowerCase() === "staff" || (l.role || "").toLowerCase() === "viewer");
    } else if (this.activeRoleFilter === "admin") {
      result = result.filter(l => (l.role || "").toLowerCase() === "admin");
    }

    // Filter by Category
    if (this.activeCategoryFilter === "device_sales") {
      result = result.filter(l => {
        const act = (l.action || "").toLowerCase();
        const det = (l.details || "").toLowerCase();
        return act.includes("device") || act.includes("stock") || act.includes("sale") || act.includes("added") || act.includes("inventory") || det.includes("device") || det.includes("sale") || det.includes("stock") || det.includes("sold");
      });
    } else if (this.activeCategoryFilter === "finance_emi") {
      result = result.filter(l => {
        const act = (l.action || "").toLowerCase();
        const det = (l.details || "").toLowerCase();
        return act.includes("finance") || act.includes("installment") || act.includes("emi") || act.includes("penalty") || det.includes("finance") || det.includes("loan") || det.includes("installment") || det.includes("emi");
      });
    }

    // Filter by Search Query
    if (this.activeSearchQuery.trim()) {
      const q = this.activeSearchQuery.toLowerCase().trim();
      result = result.filter(l => {
        return (
          (l.user && l.user.toLowerCase().includes(q)) ||
          (l.username && l.username.toLowerCase().includes(q)) ||
          (l.action && l.action.toLowerCase().includes(q)) ||
          (l.details && l.details.toLowerCase().includes(q)) ||
          (l.timestamp && l.timestamp.includes(q))
        );
      });
    }

    return result;
  },

  renderTimeline: async function() {
    const rawLogs = await this.loadLogs();
    const filtered = this.filterLogs(rawLogs);

    const timelineContainer = document.getElementById("activity-timeline");
    const countBadge = document.getElementById("log-count-badge");
    if (!timelineContainer) return;

    if (countBadge) {
      countBadge.textContent = `${filtered.length} Log Entries`;
    }

    if (filtered.length === 0) {
      timelineContainer.innerHTML = `
        <div class="empty-state" style="padding:40px 20px;">
          <i class="ri-history-line empty-icon"></i>
          <p>No activity logs match your filter criteria.</p>
        </div>`;
      return;
    }

    timelineContainer.innerHTML = filtered.map(log => {
      const isStaff = (log.role || "").toLowerCase() === "staff" || (log.role || "").toLowerCase() === "viewer";
      const formattedTime = log.timestamp ? new Date(log.timestamp).toLocaleString() : 'N/A';

      let actionIcon = "ri-information-line";
      let iconColor = "var(--primary)";

      if (log.action?.includes("Added")) { actionIcon = "ri-add-circle-line"; iconColor = "#10b981"; }
      else if (log.action?.includes("Stock") || log.action?.includes("Sale")) { actionIcon = "ri-shopping-cart-2-line"; iconColor = "#f59e0b"; }
      else if (log.action?.includes("Deleted")) { actionIcon = "ri-delete-bin-line"; iconColor = "#ef4444"; }
      else if (log.action?.includes("Login")) { actionIcon = "ri-login-circle-line"; iconColor = "#3b82f6"; }

      return `
        <div class="timeline-item">
          <div class="timeline-marker" style="background:${iconColor}; color:white;">
            <i class="${actionIcon}"></i>
          </div>
          <div class="timeline-content">
            <div style="display:flex; justify-content:space-between; align-items:flex-start; margin-bottom:4px; flex-wrap:wrap; gap:8px;">
              <div>
                <strong style="font-size:14px; color:var(--text-main);">${log.user || log.username || 'User'}</strong>
                ${log.username ? `<span style="font-size:12px; color:var(--text-muted); margin-left:4px;">(@${log.username})</span>` : ''}
                <span class="badge ${isStaff ? 'badge-sold' : 'badge-available'}" style="margin-left:6px; font-size:10px;">
                  ${(log.role || 'STAFF').toUpperCase()}
                </span>
              </div>
              <span class="timeline-date"><i class="ri-time-line"></i> ${formattedTime}</span>
            </div>
            
            <div style="font-weight:700; font-size:13px; color:${iconColor}; margin-bottom:2px;">
              ${log.action || 'System Event'}
            </div>

            <div style="font-size:13px; color:var(--text-main); line-height:1.4; background:var(--bg-secondary); padding:8px 12px; border-radius:var(--radius-sm); margin-top:6px; border:1px solid var(--border-color);">
              ${log.details || 'No additional details.'}
            </div>
          </div>
        </div>
      `;
    }).join("");
  }
};

window.ActivityEngine = ActivityEngine;
