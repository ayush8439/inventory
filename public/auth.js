/**
 * AUTHENTICATION & ROLE-BASED ACCESS CONTROL (RBAC) MODULE
 * Mobile Phone Inventory Management System
 */

const AuthManager = {
  currentUser: null,

  init: function() {
    const savedUser = sessionStorage.getItem("inv_user") || localStorage.getItem("inv_user");
    if (savedUser) {
      try {
        this.currentUser = JSON.parse(savedUser);
      } catch (e) {
        this.currentUser = null;
      }
    }
    this.applyRoleUI();
    return this.currentUser;
  },

  // Login handler using Firebase Realtime Database (/users node)
  login: async function(usernameOrEmailInput, password, remember = true) {
    const rawInput = usernameOrEmailInput.trim();

    // Ensure Firebase is initialized
    if (window.initFirebaseSystem) {
      await window.initFirebaseSystem();
    }

    // Fetch users directly from Firebase Realtime Database (/users node)
    const dbUsers = (window.DB_Adapter && typeof window.DB_Adapter.getUsers === 'function') ? await window.DB_Adapter.getUsers() : [];

    if (!dbUsers || dbUsers.length === 0) {
      throw new Error("No user accounts found in Firebase Realtime Database.");
    }

    // Match user by exact case username or email
    let foundUser = dbUsers.find(u => {
      const uName = (u.username || "").trim();
      const uEmail = (u.email || "").trim();
      return uName === rawInput || uEmail === rawInput;
    });

    // If exact match not found, check case-insensitive match for helpful feedback
    if (!foundUser) {
      const caseInsensitiveMatch = dbUsers.find(u => {
        const uName = (u.username || "").trim().toLowerCase();
        const uEmail = (u.email || "").trim().toLowerCase();
        return uName === rawInput.toLowerCase() || uEmail === rawInput.toLowerCase();
      });
      if (caseInsensitiveMatch) {
        throw new Error("Invalid username/email or password (login is case-sensitive).");
      }
      throw new Error("User account not found in database.");
    }

    // Verify Password
    if (foundUser.password && foundUser.password !== password) {
      throw new Error("Invalid password.");
    }

    // Verify User Status
    const userStatusUpper = (foundUser.status || "").toUpperCase();
    if (userStatusUpper === "BLOCKED" || userStatusUpper === "DISABLED") {
      throw new Error("Access Denied: Your account has been disabled by the Admin.");
    }

    const rawRole = (foundUser.role || "Staff").trim();
    const normalizedRole = rawRole.toUpperCase() === "ADMIN" || rawRole.toUpperCase() === "ADMINISTRATOR" ? "Admin" : rawRole;

    const userData = {
      id: foundUser.id || foundUser.uid || ("usr_" + Date.now()),
      username: foundUser.username || rawInput,
      email: foundUser.email || (rawInput.includes("@") ? rawInput : `${rawInput}@mobilehub.com`),
      name: foundUser.name || foundUser.username || "User",
      role: normalizedRole,
      status: foundUser.status || "Active",
      loginTime: new Date().toISOString()
    };

    this.currentUser = userData;
    const storage = remember ? localStorage : sessionStorage;
    storage.setItem("inv_user", JSON.stringify(userData));

    if (window.DB_Adapter) {
      await window.DB_Adapter.addLog({
        user: userData.name,
        username: userData.username,
        role: userData.role,
        action: "Login",
        details: `${userData.role} user (${userData.username}) logged in via Realtime Database`
      });
    }

    this.applyRoleUI();
    return userData;
  },

  logout: async function() {
    if (this.currentUser && window.DB_Adapter) {
      await window.DB_Adapter.addLog({
        user: this.currentUser.name,
        username: this.currentUser.username,
        role: this.currentUser.role,
        action: "Logout",
        details: `${this.currentUser.role} user logged out`
      });
    }

    this.currentUser = null;
    sessionStorage.removeItem("inv_user");
    localStorage.removeItem("inv_user");
    window.location.href = "login.html";
  },

  isAdmin: function() {
    if (!this.currentUser || !this.currentUser.role) return false;
    const r = String(this.currentUser.role).trim().toUpperCase();
    return r === "ADMIN" || r === "ADMINISTRATOR";
  },

  requireAuth: function(adminOnly = false) {
    if (!this.currentUser) {
      const user = this.init();
      if (!user) {
        window.location.href = "login.html";
        return false;
      }
    }
    if (adminOnly && !this.isAdmin()) {
      alert("Access Denied: Admin privileges required for this page.");
      window.location.href = "dashboard.html";
      return false;
    }
    return true;
  },

  applyRoleUI: function() {
    const adminElements = document.querySelectorAll(".admin-only");
    const staffOnlyElements = document.querySelectorAll(".staff-only");
    const isAdmin = this.isAdmin();

    adminElements.forEach(el => {
      if (isAdmin) {
        el.style.display = "";
      } else {
        el.style.display = "none";
      }
    });

    staffOnlyElements.forEach(el => {
      if (isAdmin) {
        el.style.display = "none";
      } else {
        el.style.display = "";
      }
    });

    const userNameEls = document.querySelectorAll(".user-name");
    const userRoleEls = document.querySelectorAll(".user-role");

    if (this.currentUser) {
      userNameEls.forEach(el => el.textContent = this.currentUser.name || this.currentUser.username);
      userRoleEls.forEach(el => el.textContent = (this.currentUser.role || 'Staff').toUpperCase());
    }

    // Hide GPS Attendance and My Attendance section links for Admin role
    if (isAdmin) {
      document.querySelectorAll("a[href='gps-attendance.html'], a[href='staff-attendance.html']").forEach(el => {
        el.style.display = "none";
      });
    } else {
      document.querySelectorAll("a[href='gps-attendance.html'], a[href='staff-attendance.html']").forEach(el => {
        el.style.display = "";
      });
    }
  },

  // ADMIN USER MANAGEMENT UTILITIES
  createUserCredentials: async function(name, username, password, role = "Staff") {
    if (!this.isAdmin()) throw new Error("Unauthorized: Admin privileges required.");

    const users = await window.DB_Adapter.getUsers();
    const cleanUsername = username.trim().toLowerCase();

    if (users.some(u => (u.username || "").trim().toLowerCase() === cleanUsername)) {
      throw new Error("A user with this username already exists.");
    }

    const newUser = {
      name: name.trim(),
      username: cleanUsername,
      password: password,
      role: role,
      status: "Active"
    };

    const saved = await window.DB_Adapter.saveUser(newUser);

    await window.DB_Adapter.addLog({
      user: this.currentUser.name,
      username: this.currentUser.username,
      role: "Admin",
      action: "Created User",
      details: `Created new ${role} user credentials for username @${saved.username}`
    });

    return saved;
  },

  updateUserCredentials: async function(userId, newUsername, newPassword, newName) {
    if (!this.isAdmin()) throw new Error("Unauthorized: Admin privileges required.");

    const users = await window.DB_Adapter.getUsers();
    const user = users.find(u => u.id === userId);
    if (!user) throw new Error("User not found.");

    if (newUsername && newUsername.trim()) {
      const cleanUsername = newUsername.trim().toLowerCase();
      const duplicate = users.find(u => (u.username || "").trim().toLowerCase() === cleanUsername && u.id !== userId);
      if (duplicate) throw new Error("This username is already in use by another user.");
      user.username = cleanUsername;
    }

    if (newPassword && newPassword.trim()) {
      user.password = newPassword.trim();
    }

    if (newName && newName.trim()) {
      user.name = newName.trim();
    }

    const updated = await window.DB_Adapter.saveUser(user);

    await window.DB_Adapter.addLog({
      user: this.currentUser.name,
      username: this.currentUser.username,
      role: "Admin",
      action: "Updated User",
      details: `Updated credentials for user @${user.username}`
    });

    return updated;
  },

  setUserStatus: async function(userId, newStatus) {
    if (!this.isAdmin()) throw new Error("Unauthorized: Admin privileges required.");

    const users = await window.DB_Adapter.getUsers();
    const user = users.find(u => u.id === userId);
    if (!user) throw new Error("User not found.");

    user.status = newStatus;
    await window.DB_Adapter.saveUser(user);

    await window.DB_Adapter.addLog({
      user: this.currentUser.name,
      username: this.currentUser.username,
      role: "Admin",
      action: "Stock Changes",
      details: `${newStatus === 'Blocked' ? 'Blocked/Disabled' : 'Activated'} user account @${user.username}`
    });

    return user;
  }
};

window.AuthManager = AuthManager;
