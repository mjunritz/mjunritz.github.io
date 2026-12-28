// Assuming this file is at: Home/HRIS/Sidebar/sidebar.js
// "../" resolves to: Home/HRIS/
const HRIS_ROOT = new URL("../", import.meta.url);
const STYLE_ID = "eval-sidebar-layout-style";
const FIXED_SIDEBAR_WIDTH = 260;

const OVERVIEW_ITEM = {
  id: "overview",
  label: "Overview",
  title: "Dashboard Overview",
  href: "Dashboard/dashboard.html",
};

export const ROLE_MENUS = {
  hr: [
    OVERVIEW_ITEM,
    { id: "evaluation_form", label: "Evaluation Form", title: "Staff Evaluation Form", href: "Evaluation Page/evaluation.html" },
    { id: "notices_of_decision", label: "Notices of Decision", title: "Notices of Decision", href: "Notice of Decision/NoticeOfDecision.html" },
    { id: "purchase_request", label: "Purchase Request", title: "Purchase Requests", href: "Purchase Request/PurchaseRequest.html" },
    { id: "activity_proposals", label: "Activity Proposals", title: "Activity Proposals", href: "Activity Proposals/ActivityProposals.html" },
    { id: "reports", label: "Reports", title: "HR & Branch Reports", href: "Reports/Reports.html" },
  ],
  upper_management: [
    OVERVIEW_ITEM,
    { id: "reviews", label: "Organization Reviews", title: "Finalized Evaluation PDFs", href: "Evaluation PDFs/OrganizationReviews.html" },
    { id: "evaluation_form", label: "Evaluation Form", title: "Staff Evaluation Form", href: "Evaluation Page/evaluation.html" },
    { id: "notices_of_decision", label: "Notices of Decision", title: "Notices of Decision", href: "Notice of Decision/NoticeOfDecision.html" },
    { id: "purchase_request", label: "Purchase Request", title: "Purchase Requests", href: "Purchase Request/PurchaseRequest.html" },
    { id: "activity_proposals", label: "Activity Proposals", title: "Activity Proposals", href: "Activity Proposals/ActivityProposals.html" },
    { id: "reports", label: "Reports", title: "Executive & Branch Reports", href: "Reports/Reports.html" },
    { id: "summary", label: "Department Ratings", title: "Department Rating Overview", href: "Department Ratings/DepartmentRatings.html" },
  ],
  supervisor: [
    OVERVIEW_ITEM,
    { id: "reviews", label: "Team Evaluation PDFs", title: "Direct Report Evaluation PDFs", href: "Evaluation PDFs/TeamEvaluationPDFs.html" },
    { id: "drafts", label: "Pending Drafts", title: "Reviews Awaiting Submission", href: "Pending Drafts/PendingDrafts.html" },
  ],
  staff: [
    OVERVIEW_ITEM,
    { id: "reviews", label: "My Evaluation PDFs", title: "My Past & Current Reviews", href: "Evaluation PDFs/MyEvaluationPDFs.html" },
  ],
};

function readStoredUser() {
  for (const store of [sessionStorage, localStorage]) {
    try {
      const raw = store?.getItem("eval_user");
      if (!raw) continue;
      const user = JSON.parse(raw);
      if (user && typeof user === "object" && (user.id || user.email || user.role)) {
        return user;
      }
    } catch {
      // Ignore malformed storage entries
    }
  }
  return null;
}

export function getConnectedUser() {
  return readStoredUser() || { name: "Guest", role: "staff" };
}

export function getMenuForRole(role) {
  return ROLE_MENUS[role] || ROLE_MENUS.staff;
}

export function canAccessTab(role, tabId) {
  return getMenuForRole(role).some((item) => item.id === tabId);
}

export function resolveHref(href) {
  if (!href) return "#";
  if (/^(https?:|file:|data:|blob:)/i.test(href)) return href;
  const cleaned = String(href).replace(/^\/+/, "").replace(/^home\/hris\//i, "");
  return new URL(cleaned, HRIS_ROOT).href;
}

function normalizeLoginHref(targetLoginUrl) {
  const cleaned = String(targetLoginUrl || "Login Page/login.html")
    .replace(/^(\.\/|\.\.\/|\/)+/g, "")
    .replace(/^home\/hris\//i, "");
  return resolveHref(cleaned || "Login Page/login.html");
}

function ensureSidebarStyles(widthPx = FIXED_SIDEBAR_WIDTH) {
  if (typeof document === "undefined") return;

  let style = document.getElementById(STYLE_ID);
  if (!style) {
    style = document.createElement("style");
    style.id = STYLE_ID;
    document.head.appendChild(style);
  }

  style.textContent = `
    html, body {
      margin: 0 !important;
      padding: 0 !important;
      overflow-x: hidden !important;
    }
    .app-shell {
      display: block !important;
      min-height: 100vh !important;
      width: 100% !important;
      margin: 0 !important;
      padding: 0 0 0 ${widthPx}px !important;
      box-sizing: border-box !important;
    }
    [data-eval-sidebar-mount="true"] {
      position: fixed !important;
      top: 0 !important;
      left: 0 !important;
      right: auto !important;
      bottom: 0 !important;
      width: ${widthPx}px !important;
      min-width: ${widthPx}px !important;
      max-width: ${widthPx}px !important;
      height: 100vh !important;
      margin: 0 !important;
      padding: 0 !important;
      float: none !important;
      transform: none !important;
      z-index: 999 !important;
    }
    [data-eval-sidebar="true"],
    [data-eval-sidebar="true"][data-eval-open="false"] {
      box-sizing: border-box !important;
      position: fixed !important;
      top: 0 !important;
      left: 0 !important;
      right: auto !important;
      bottom: 0 !important;
      width: ${widthPx}px !important;
      min-width: ${widthPx}px !important;
      max-width: ${widthPx}px !important;
      height: 100vh !important;
      margin: 0 !important;
      padding: 20px 14px !important;
      float: none !important;
      transform: none !important;
      transition: none !important;
      pointer-events: auto !important;
      overflow-y: auto !important;
      overflow-x: hidden !important;
      display: flex !important;
      flex-direction: column !important;
      justify-content: space-between !important;
      background: #0f172a !important;
      color: #f8fafc !important;
      border: none !important;
      border-radius: 0 !important;
      font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif !important;
      font-size: 16px !important;
      line-height: 1.4 !important;
      z-index: 999 !important;
    }
    [data-eval-sidebar="true"] *,
    [data-eval-sidebar="true"] *::before,
    [data-eval-sidebar="true"] *::after {
      box-sizing: border-box !important;
      transform: none !important;
      transition: none !important;
    }
    [data-eval-sidebar="true"] .eval-sidebar-header {
      display: flex !important;
      align-items: center !important;
      justify-content: space-between !important;
      gap: 8px !important;
      width: 100% !important;
      margin: 0 !important;
      padding: 0 8px 14px 8px !important;
      border: none !important;
      border-bottom: 1px solid rgba(255, 255, 255, 0.12) !important;
    }
    [data-eval-sidebar="true"] .eval-brand-title {
      margin: 0 !important;
      padding: 0 !important;
      font-weight: 700 !important;
      font-size: 16px !important;
      line-height: 1.25 !important;
      letter-spacing: 0.32px !important;
      color: #f8fafc !important;
      white-space: nowrap !important;
    }
    [data-eval-sidebar="true"] .eval-role-badge {
      margin: 0 !important;
      padding: 3px 8px !important;
      font-size: 11.5px !important;
      line-height: 1.2 !important;
      font-weight: 600 !important;
      letter-spacing: 0.3px !important;
      text-transform: uppercase !important;
      background: rgba(59, 130, 246, 0.25) !important;
      color: #bfdbfe !important;
      border: none !important;
      border-radius: 999px !important;
      white-space: nowrap !important;
      flex-shrink: 0 !important;
    }
    [data-eval-sidebar="true"] .nav-list {
      list-style: none !important;
      margin: 16px 0 0 0 !important;
      padding: 0 !important;
      width: 100% !important;
      display: flex !important;
      flex-direction: column !important;
      gap: 4px !important;
    }
    [data-eval-sidebar="true"] .nav-item {
      list-style: none !important;
      margin: 0 !important;
      padding: 0 !important;
      width: 100% !important;
    }
    [data-eval-sidebar="true"] .nav-btn {
      display: block !important;
      width: 100% !important;
      margin: 0 !important;
      padding: 10px 12px !important;
      text-align: left !important;
      background: transparent !important;
      color: #cbd5e1 !important;
      border: none !important;
      border-radius: 8px !important;
      font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif !important;
      font-size: 14.4px !important;
      line-height: 1.35 !important;
      font-weight: 400 !important;
      cursor: pointer !important;
    }
    [data-eval-sidebar="true"] .nav-btn:hover {
      background: rgba(255, 255, 255, 0.08) !important;
      color: #ffffff !important;
    }
    [data-eval-sidebar="true"] .nav-btn.active {
      background: #1d4ed8 !important;
      color: #ffffff !important;
      font-weight: 600 !important;
    }
    [data-eval-sidebar="true"] .sidebar-footer {
      width: 100% !important;
      margin: 16px 0 0 0 !important;
      padding: 14px 0 0 0 !important;
      border: none !important;
      border-top: 1px solid rgba(255, 255, 255, 0.12) !important;
      display: flex !important;
      flex-direction: column !important;
      gap: 10px !important;
    }
    [data-eval-sidebar="true"] .sidebar-user {
      margin: 0 !important;
      padding: 0 6px !important;
      font-size: 12.8px !important;
      line-height: 1.35 !important;
      color: #94a3b8 !important;
      word-break: break-word !important;
    }
    [data-eval-sidebar="true"] .logout-btn {
      display: block !important;
      width: 100% !important;
      margin: 0 !important;
      padding: 9px 12px !important;
      text-align: center !important;
      background: transparent !important;
      color: #f8fafc !important;
      border: 1px solid rgba(255, 255, 255, 0.2) !important;
      border-radius: 8px !important;
      font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif !important;
      font-size: 14px !important;
      line-height: 1.3 !important;
      font-weight: 400 !important;
      cursor: pointer !important;
    }
    [data-eval-sidebar="true"] .logout-btn:hover {
      background: rgba(239, 68, 68, 0.2) !important;
      border-color: #f87171 !important;
    }
  `;
}

function buildSidebarMarkup(mountEl) {
  const aside = document.createElement("aside");
  aside.className = "sidebar";
  aside.setAttribute("aria-label", "Role Navigation");
  aside.innerHTML = `
    <div>
      <div class="eval-sidebar-header">
        <span class="eval-brand-title">HRIS Portal</span>
        <span class="eval-role-badge">Loading...</span>
      </div>
      <ul class="nav-list"></ul>
    </div>
    <div class="sidebar-footer">
      <div class="sidebar-user">Signed in user</div>
      <button class="logout-btn" type="button">Sign Out</button>
    </div>
  `;
  mountEl.innerHTML = "";
  mountEl.appendChild(aside);

  return {
    sidebarEl: aside,
    roleBadgeEl: aside.querySelector(".eval-role-badge"),
    navListEl: aside.querySelector(".nav-list"),
    sidebarUserEl: aside.querySelector(".sidebar-user"),
    logoutBtnEl: aside.querySelector(".logout-btn"),
  };
}

export function createSidebarController({
  mountEl,
  loginUrl = "Login Page/login.html",
  activeNavId: initialActiveNavId = "overview",
  requireAuth = true,
  onSelect,
} = {}) {
  const mounted = mountEl && typeof document !== "undefined" ? buildSidebarMarkup(mountEl) : null;
  const sidebarEl = mounted?.sidebarEl || null;
  const roleBadgeEl = mounted?.roleBadgeEl || null;
  const navListEl = mounted?.navListEl || null;
  const sidebarUserEl = mounted?.sidebarUserEl || null;
  const logoutBtnEl = mounted?.logoutBtnEl || null;

  let currentUser = getConnectedUser();
  let currentRole = currentUser?.role || "staff";
  let activeNavId = initialActiveNavId;

  function enforceSession() {
    if (!requireAuth || typeof window === "undefined") return true;
    if (!readStoredUser()) {
      window.location.replace(normalizeLoginHref(loginUrl));
      return false;
    }
    return true;
  }

  function syncLayout() {
    ensureSidebarStyles(FIXED_SIDEBAR_WIDTH);
    if (mountEl) {
      mountEl.setAttribute("data-eval-sidebar-mount", "true");
    }
    if (sidebarEl) {
      sidebarEl.setAttribute("data-eval-sidebar", "true");
      sidebarEl.setAttribute("data-eval-open", "true");
    }
  }

  function render() {
    syncLayout();
    const menuItems = getMenuForRole(currentRole);
    if (!canAccessTab(currentRole, activeNavId)) {
      activeNavId = menuItems[0]?.id || "overview";
    }

    if (roleBadgeEl) {
      roleBadgeEl.textContent = currentRole.replaceAll("_", " ");
      roleBadgeEl.dataset.role = currentRole;
    }

    if (sidebarUserEl) {
      const name = currentUser?.name || "Signed in user";
      sidebarUserEl.textContent = currentUser?.email ? `${name} (${currentUser.email})` : name;
    }

    if (!navListEl) return;
    navListEl.innerHTML = "";

    menuItems.forEach((item) => {
      const li = document.createElement("li");
      li.className = "nav-item";

      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `nav-btn${item.id === activeNavId ? " active" : ""}`;
      btn.textContent = item.label;
      btn.title = item.title;
      btn.addEventListener("click", () => {
        activeNavId = item.id;
        render();
        onSelect?.(item.id, item);
        if (item.href) window.location.assign(resolveHref(item.href));
      });

      li.appendChild(btn);
      navListEl.appendChild(li);
    });
  }

  function setUser(user) {
    currentUser = user || getConnectedUser();
    currentRole = currentUser?.role || "staff";
    render();
  }

  function navigateTo(navId, { navigate = true } = {}) {
    if (!canAccessTab(currentRole, navId)) return false;
    const item = getMenuForRole(currentRole).find((entry) => entry.id === navId);
    if (!item) return false;
    activeNavId = item.id;
    render();
    onSelect?.(item.id, item);
    if (navigate && item.href) window.location.assign(resolveHref(item.href));
    return true;
  }

  logoutBtnEl?.addEventListener("click", () => {
    sessionStorage.removeItem("eval_user");
    localStorage.removeItem("eval_user");
    window.location.replace(normalizeLoginHref(loginUrl));
  });

  if (typeof window !== "undefined") {
    window.addEventListener("pageshow", (event) => {
      if (event.persisted) {
        if (!enforceSession()) return;
        currentUser = getConnectedUser();
        currentRole = currentUser?.role || "staff";
        render();
      }
    });
  }

  if (enforceSession()) {
    render();
  }

  return {
    setUser,
    navigateTo,
    render,
    canAccess: (tabId) => canAccessTab(currentRole, tabId),
    getUser: () => currentUser,
    getRole: () => currentRole,
    getActiveNavId: () => activeNavId,
  };
}