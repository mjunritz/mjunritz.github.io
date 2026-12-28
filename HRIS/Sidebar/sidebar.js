const OVERVIEW_ITEM = {
  id: "overview",
  label: "Overview",
  title: "Dashboard Overview",
  href: "/Dashboard/dashboard.html",
};

export const ROLE_MENUS = {
  hr: [
    OVERVIEW_ITEM,
    {
      id: "evaluation_form",
      label: "Evaluation Form",
      title: "Staff Evaluation Form",
      href: "../Evaluation Page/evaluation.html",
    },
    {
      id: "notices_of_decision",
      label: "Notices of Decision",
      title: "Notices of Decision",
      href: "../Notice of Decision/NoticeOfDecision.html",
    },
    {
      id: "purchase_request",
      label: "Purchase Request",
      title: "Purchase Requests",
      href: "../Purchase Request/PurchaseRequest.html",
    },
    {
      id: "activity_proposals",
      label: "Activity Proposals",
      title: "Activity Proposals",
      href: "../Activity Proposals/ActivityProposals.html",
    },
    {
      id: "reports",
      label: "Reports",
      title: "HR & Branch Reports",
      href: "../Reports/Reports.html",
    },

  ,
  ],
  upper_management: [
    OVERVIEW_ITEM,
    {
      id: "reviews",
      label: "Organization Reviews",
      title: "Finalized Evaluation PDFs",
      href: "../Evaluation PDFs/OrganizationReviews.html",
    },
    {
      id: "evaluation_form",
      label: "Evaluation Form",
      title: "Staff Evaluation Form",
      href: "../Evaluation Page/evaluation.html",
    },
    {
      id: "notices_of_decision",
      label: "Notices of Decision",
      title: "Notices of Decision",
      href: "../Notice of Decision/NoticeOfDecision.html",
    },
    {
      id: "purchase_request",
      label: "Purchase Request",
      title: "Purchase Requests",
      href: "../Purchase Request/PurchaseRequest.html",
    },
    {
      id: "activity_proposals",
      label: "Activity Proposals",
      title: "Activity Proposals",
      href: "../Activity Proposals/ActivityProposals.html",
    },
    {
      id: "reports",
      label: "Reports",
      title: "Executive & Branch Reports",
      href: "../Reports/Reports.html",
    },
    {
      id: "summary",
      label: "Department Ratings",
      title: "Department Rating Overview",
      href: "../Department Ratings/DepartmentRatings.html",
    },
  ],
  supervisor: [
    OVERVIEW_ITEM,
    {
      id: "reviews",
      label: "Team Evaluation PDFs",
      title: "Direct Report Evaluation PDFs",
      href: "../Evaluation PDFs/TeamEvaluationPDFs.html",
    },
    {
      id: "drafts",
      label: "Pending Drafts",
      title: "Reviews Awaiting Submission",
      href: "../Pending Drafts/PendingDrafts.html",
    },
  ],
  staff: [
    OVERVIEW_ITEM,
    {
      id: "reviews",
      label: "My Evaluation PDFs",
      title: "My Past & Current Reviews",
      href: "../Evaluation PDFs/MyEvaluationPDFs.html",
    },
  ],
};

const NAV_KEY = "eval_active_nav";
const STYLE_ID = "eval-sidebar-layout-style";
const FIXED_SIDEBAR_WIDTH = 260;

function ensureSidebarStyles(widthPx = FIXED_SIDEBAR_WIDTH) {
  if (typeof document === "undefined" || document.getElementById(STYLE_ID)) return;

  const style = document.createElement("style");
  style.id = STYLE_ID;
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
      bottom: 0 !important;
      width: ${widthPx}px !important;
      min-width: ${widthPx}px !important;
      max-width: ${widthPx}px !important;
      margin: 0 !important;
      padding: 0 !important;
      z-index: 50 !important;
    }
    [data-eval-sidebar="true"],
    [data-eval-sidebar="true"][data-eval-open="false"] {
      box-sizing: border-box !important;
      font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif !important;
      font-size: 16px !important;
      line-height: 1.4 !important;
      background: #0f172a !important;
      color: #f8fafc !important;
      width: ${widthPx}px !important;
      min-width: ${widthPx}px !important;
      max-width: ${widthPx}px !important;
      height: 100vh !important;
      position: fixed !important;
      top: 0 !important;
      left: 0 !important;
      right: auto !important;
      bottom: 0 !important;
      float: none !important;
      display: flex !important;
      flex-direction: column !important;
      justify-content: space-between !important;
      padding: 20px 14px !important;
      margin: 0 !important;
      border: none !important;
      border-radius: 0 !important;
      overflow-y: auto !important;
      overflow-x: hidden !important;
      transform: none !important;
      pointer-events: auto !important;
      z-index: 50 !important;
      transition: none !important;
    }
    [data-eval-sidebar="true"] .eval-sidebar-header,
    [data-eval-sidebar="true"] .sidebar-brand {
      display: flex !important;
      align-items: center !important;
      justify-content: space-between !important;
      gap: 8px !important;
      margin: 0 !important;
      padding: 0 8px 14px 8px !important;
      border: none !important;
      border-bottom: 1px solid rgba(255, 255, 255, 0.12) !important;
    }
    [data-eval-sidebar="true"] .eval-brand-title,
    [data-eval-sidebar="true"] .sidebar-brand-title {
      font-weight: 700 !important;
      font-size: 16px !important;
      line-height: 1.25 !important;
      letter-spacing: 0.32px !important;
      color: #f8fafc !important;
      margin: 0 !important;
      padding: 0 !important;
    }
    [data-eval-sidebar="true"] .eval-role-badge,
    [data-eval-sidebar="true"] .role-badge,
    [data-eval-sidebar="true"] .eval-role-badge[data-role],
    [data-eval-sidebar="true"] .role-badge[data-role] {
      font-size: 11.5px !important;
      line-height: 1.2 !important;
      text-transform: uppercase !important;
      background: rgba(59, 130, 246, 0.25) !important;
      color: #bfdbfe !important;
      padding: 3px 8px !important;
      margin: 0 !important;
      border: none !important;
      border-radius: 999px !important;
      font-weight: 600 !important;
      letter-spacing: 0.3px !important;
      white-space: nowrap !important;
    }
    [data-eval-sidebar="true"] .nav-list {
      list-style: none !important;
      margin: 16px 0 0 0 !important;
      padding: 0 !important;
      display: flex !important;
      flex-direction: column !important;
      gap: 4px !important;
    }
    [data-eval-sidebar="true"] .nav-item {
      margin: 0 !important;
      padding: 0 !important;
      list-style: none !important;
    }
    [data-eval-sidebar="true"] .nav-btn {
      box-sizing: border-box !important;
      width: 100% !important;
      text-align: left !important;
      background: transparent !important;
      color: #cbd5e1 !important;
      border: none !important;
      border-radius: 8px !important;
      padding: 10px 12px !important;
      margin: 0 !important;
      font-size: 14.4px !important;
      line-height: 1.35 !important;
      font-weight: 400 !important;
      font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif !important;
      cursor: pointer !important;
      display: block !important;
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
      border: none !important;
      border-top: 1px solid rgba(255, 255, 255, 0.12) !important;
      padding: 14px 0 0 0 !important;
      margin: 16px 0 0 0 !important;
      display: flex !important;
      flex-direction: column !important;
      gap: 10px !important;
    }
    [data-eval-sidebar="true"] .sidebar-user {
      font-size: 12.8px !important;
      line-height: 1.35 !important;
      color: #94a3b8 !important;
      padding: 0 6px !important;
      margin: 0 !important;
      word-break: break-word !important;
    }
    [data-eval-sidebar="true"] .logout-btn {
      box-sizing: border-box !important;
      width: 100% !important;
      padding: 9px 12px !important;
      margin: 0 !important;
      border-radius: 8px !important;
      border: 1px solid rgba(255, 255, 255, 0.2) !important;
      background: transparent !important;
      color: #f8fafc !important;
      font-size: 14px !important;
      line-height: 1.3 !important;
      font-weight: 400 !important;
      font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif !important;
      cursor: pointer !important;
      display: block !important;
      text-align: center !important;
    }
    [data-eval-sidebar="true"] .logout-btn:hover {
      background: rgba(239, 68, 68, 0.2) !important;
      border-color: #f87171 !important;
    }
  `;
  document.head.appendChild(style);
}

function buildSidebarMarkup(mountEl) {
  const aside = document.createElement("aside");
  aside.className = "sidebar";
  aside.setAttribute("aria-label", "Role Navigation");

  aside.innerHTML = `
    <div>
      <div class="eval-sidebar-header sidebar-brand">
        <span class="eval-brand-title sidebar-brand-title">HRIS Portal</span>
        <span class="eval-role-badge role-badge role-pill">Loading...</span>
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

export function getMenuForRole(role) {
  return ROLE_MENUS[role] || ROLE_MENUS.staff;
}

export function canAccessTab(role, tabId) {
  return getMenuForRole(role).some((item) => item.id === tabId);
}

export function resolveHref(href, basePath = "") {
  if (!href) return "#";
  if (/^https?:\/\//i.test(href)) return href;

  const cleanBase = basePath ? `/${basePath.replace(/^\/+|\/+$/g, "")}` : "";
  const cleanHref = `/${href.replace(/^\/+/, "")}`;
  const fullPath = `${cleanBase}${cleanHref}`;

  return typeof window !== "undefined" && window.location?.origin
    ? new URL(fullPath, window.location.origin).href
    : fullPath;
}

export function createSidebarController({
  mountEl,
  roleBadgeEl: passedRoleBadgeEl,
  navListEl: passedNavListEl,
  sidebarEl: passedSidebarEl,
  sidebarUserEl: passedSidebarUserEl,
  logoutBtnEl: passedLogoutBtnEl,
  loginUrl = "../Login Page/login.html",
  basePath = "",
  activeNavId: initialActiveNavId,
  onSelect,
  onUnauthorized,
}) {
  const mounted =
    mountEl && typeof document !== "undefined" ? buildSidebarMarkup(mountEl) : null;

  const sidebarEl = passedSidebarEl || mounted?.sidebarEl || null;
  const roleBadgeEl = passedRoleBadgeEl || mounted?.roleBadgeEl || null;
  const navListEl = passedNavListEl || mounted?.navListEl || null;
  const sidebarUserEl = passedSidebarUserEl || mounted?.sidebarUserEl || null;
  const logoutBtnEl = passedLogoutBtnEl || mounted?.logoutBtnEl || null;

  let activeNavId = initialActiveNavId || "overview";
  let currentRole = "staff";
  let currentUser = null;
  const isOpen = true;

  const key = (prefix, user = currentUser) => (user?.id ? `${prefix}_${user.id}` : prefix);

  function syncFixedLayout() {
    ensureSidebarStyles(FIXED_SIDEBAR_WIDTH);
    if (mountEl) {
      mountEl.setAttribute("data-eval-sidebar-mount", "true");
    }
    if (sidebarEl) {
      sidebarEl.setAttribute("data-eval-sidebar", "true");
      sidebarEl.setAttribute("data-eval-open", "true");
      sidebarEl.classList.add("is-open");
      sidebarEl.classList.remove("is-closed");
    }
  }

  function detectNavFromPathname(menuItems) {
    if (typeof window === "undefined") return null;
    const currentPath = decodeURIComponent(window.location.pathname).replace(/\/+$/, "").toLowerCase();

    return (
      menuItems.find((item) => {
        if (!item.href) return false;
        const resolvedPath = decodeURIComponent(new URL(resolveHref(item.href, basePath)).pathname)
          .replace(/\/+$/, "")
          .toLowerCase();
        return currentPath === resolvedPath;
      })?.id || null
    );
  }

  function enforceCurrentPageAccess() {
    if (typeof window === "undefined") return true;
    const currentPath = decodeURIComponent(window.location.pathname).replace(/\/+$/, "").toLowerCase();

    const allItems = Object.values(ROLE_MENUS).flat();
    const matchedAnyTab = allItems.find((item) => {
      if (!item.href) return false;
      const resolvedPath = decodeURIComponent(new URL(resolveHref(item.href, basePath)).pathname)
        .replace(/\/+$/, "")
        .toLowerCase();
      return currentPath === resolvedPath;
    });

    if (!matchedAnyTab) return true;

    const allowed = canAccessTab(currentRole, matchedAnyTab.id);
    if (!allowed) {
      if (typeof onUnauthorized === "function") {
        onUnauthorized(matchedAnyTab, currentRole);
      } else {
        window.location.replace(resolveHref(OVERVIEW_ITEM.href, basePath));
      }
      return false;
    }
    return true;
  }

  function goToItem(item, { navigate = true } = {}) {
    if (!item || !canAccessTab(currentRole, item.id)) return false;

    activeNavId = item.id;
    if (typeof sessionStorage !== "undefined") {
      sessionStorage.setItem(key(NAV_KEY), activeNavId);
    }
    render();

    if (typeof onSelect === "function") onSelect(activeNavId, item);
    if (navigate && item.href) {
      window.location.assign(resolveHref(item.href, basePath));
    }
    return true;
  }

  function navigateTo(navId, { navigate = true } = {}) {
    const item = getMenuForRole(currentRole).find((entry) => entry.id === navId);
    return goToItem(item, { navigate });
  }

  function setUser(user, { forceOverview = false } = {}) {
    currentUser = user || null;
    currentRole = user?.role || "staff";
    const menuItems = getMenuForRole(currentRole);

    if (!enforceCurrentPageAccess()) return;

    const pathMatchedId = detectNavFromPathname(menuItems);
    const savedNavId =
      typeof sessionStorage !== "undefined"
        ? sessionStorage.getItem(key(NAV_KEY, currentUser))
        : null;

    const candidate = forceOverview
      ? "overview"
      : pathMatchedId ||
        (canAccessTab(currentRole, initialActiveNavId) ? initialActiveNavId : null) ||
        (canAccessTab(currentRole, savedNavId) ? savedNavId : null) ||
        "overview";

    activeNavId = candidate;
    if (typeof sessionStorage !== "undefined") {
      sessionStorage.setItem(key(NAV_KEY, currentUser), activeNavId);
    }

    if (sidebarUserEl && user) {
      sidebarUserEl.textContent = `${user.name} (${user.email})`;
    }

    render();
  }

  function render() {
    syncFixedLayout();

    const menuItems = getMenuForRole(currentRole);
    if (!canAccessTab(currentRole, activeNavId)) {
      activeNavId = menuItems[0]?.id || "overview";
    }

    if (roleBadgeEl) {
      roleBadgeEl.textContent = currentRole.replaceAll("_", " ");
      roleBadgeEl.dataset.role = currentRole;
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
      btn.dataset.navId = item.id;
      btn.dataset.href = resolveHref(item.href, basePath);
      btn.title = item.title;
      btn.addEventListener("click", () => goToItem(item, { navigate: true }));

      li.appendChild(btn);
      navListEl.appendChild(li);
    });
  }

  if (logoutBtnEl) {
    logoutBtnEl.addEventListener("click", () => {
      if (typeof sessionStorage !== "undefined") {
        sessionStorage.removeItem(key(NAV_KEY));
        sessionStorage.removeItem("eval_user");
      }
      window.location.assign(resolveHref(loginUrl, basePath));
    });
  }

  syncFixedLayout();

  return {
    setUser,
    navigateTo,
    render,
    toggleSidebar: () => isOpen,
    setOpen: () => isOpen,
    isOpen: () => isOpen,
    getActiveNavId: () => activeNavId,
    getActiveItem: () =>
      getMenuForRole(currentRole).find((item) => item.id === activeNavId) || null,
  };
}
