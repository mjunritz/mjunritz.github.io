import { createSidebarController, getMenuForRole } from "../Sidebar/sidebar.js";

const XML_DB_URL = "./database.xml";
const LOGIN_URL = "../Login Page/login.html";

const sidebarMount =
  document.getElementById("sidebarMount") || document.getElementById("sidebar-mount");
const userSummary = document.getElementById("user-summary");
const roleSubtitle = document.getElementById("role-subtitle");
const pageTitle = document.getElementById("page-title");
const sectionTitle = document.getElementById("section-title");
const statPending = document.getElementById("stat-pending");
const statCompletedMonth = document.getElementById("stat-completed-month");
const statCurrentCycle = document.getElementById("stat-current-cycle");
const statTotalRecords = document.getElementById("stat-total-records");
const notificationsPanel = document.getElementById("notifications-panel");
const notificationsTitle = document.getElementById("notifications-title");
const notificationsSubtitle = document.getElementById("notifications-subtitle");
const notificationsList = document.getElementById("notifications-list");
const searchInput = document.getElementById("search-input");
const cycleFilter = document.getElementById("cycle-filter");
const contentArea = document.getElementById("content-area");

let currentUser = null;
let allReviews = [];

const sidebar = createSidebarController({
  mountEl: sidebarMount,
  loginUrl: LOGIN_URL,
  activeNavId: "overview",
  onSelect: () => {
    renderSection();
  },
});

function getSessionUser() {
  const raw = sessionStorage.getItem("eval_user");
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch (_) {
    return null;
  }
}

function escapeHtml(value = "") {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function isCompletedThisMonth(dateStr) {
  if (!dateStr) return false;
  const parsed = new Date(dateStr);
  if (Number.isNaN(parsed.getTime())) return false;
  const now = new Date();
  return (
    parsed.getFullYear() === now.getFullYear() &&
    parsed.getMonth() === now.getMonth()
  );
}

async function fetchEvaluationsFromXml() {
  const response = await fetch(XML_DB_URL, { cache: "no-store" });
  if (!response.ok) {
    throw new Error("Could not load database.xml");
  }
  const xmlText = await response.text();
  const xmlDoc = new DOMParser().parseFromString(xmlText, "application/xml");

  if (xmlDoc.querySelector("parsererror")) {
    throw new Error("Invalid XML syntax in database.xml");
  }

  return Array.from(xmlDoc.querySelectorAll("evaluations > evaluation")).map((node) => ({
    id: node.getAttribute("id") || "",
    timing: (node.getAttribute("timing") || "past").trim(),
    status: (node.getAttribute("status") || "finalized").trim(),
    staffId: node.querySelector("staffId")?.textContent.trim() || "",
    staffName: node.querySelector("staffName")?.textContent.trim() || "",
    department: node.querySelector("department")?.textContent.trim() || "",
    supervisor: node.querySelector("supervisor")?.textContent.trim() || "",
    cycle: node.querySelector("cycle")?.textContent.trim() || "",
    updatedAt: node.querySelector("updatedAt")?.textContent.trim() || "",
    overallScore: node.querySelector("overallScore")?.textContent.trim() || "",
    summary: node.querySelector("summary")?.textContent.trim() || "",
  }));
}

function filterReviewsByRole(reviews, user) {
  if (!user) return [];
  if (user.role === "hr") {
    return reviews;
  }
  if (user.role === "upper_management") {
    return reviews.filter((r) => r.status === "finalized");
  }
  if (user.role === "supervisor") {
    return reviews.filter(
      (r) => r.supervisor.toLowerCase() === (user.name || "").toLowerCase()
    );
  }
  return reviews.filter(
    (r) => r.staffId.toLowerCase() === (user.staffId || "").toLowerCase()
  );
}

function buildNotifications(roleScopedReviews) {
  const role = currentUser?.role || "staff";
  const drafts = roleScopedReviews.filter((r) => r.status === "draft");
  const finalized = roleScopedReviews.filter((r) => r.status !== "draft");
  const completedMonth = finalized.filter((r) => isCompletedThisMonth(r.updatedAt));
  const currentCycle = roleScopedReviews.filter((r) => r.timing === "current");

  if (role === "hr") {
    return [
      {
        tag: "Evaluations",
        text: `${drafts.length} evaluation record(s) still in draft and ${completedMonth.length} finalized this month.`,
      },
      {
        tag: "Decisions & Requests",
        text: "Alert HR when new Notices of Decision, Purchase Requests, or Activity Proposals are submitted for record or policy review.",
      },
      {
        tag: "Cycles & Staff",
        text: `${currentCycle.length} review(s) belong to the current cycle; confirm employee records and deadlines before close.`,
      },
    ];
  }

  if (role === "upper_management") {
    return [
      {
        tag: "Finalized Reviews",
        text: `${completedMonth.length} finalized evaluation PDF(s) completed this month across ${finalized.length} total visible records.`,
      },
      {
        tag: "Oversight",
        text: "Review executive reports, department ratings, and pending notices or proposals from the sidebar.",
      },
    ];
  }

  if (role === "supervisor") {
    return [
      {
        tag: "Team Drafts",
        text:
          drafts.length > 0
            ? `You have ${drafts.length} draft review(s) awaiting submission.`
            : "All direct report evaluations in your queue are submitted.",
      },
      {
        tag: "Monthly Progress",
        text: `${completedMonth.length} review(s) completed this month for your direct reports.`,
      },
    ];
  }

  return [
    {
      tag: "My Reviews",
      text: `${roleScopedReviews.length} evaluation record(s) available (${currentCycle.length} in current cycle).`,
    },
    {
      tag: "Monthly Activity",
      text: `${completedMonth.length} evaluation update(s) recorded this month.`,
    },
  ];
}

function renderOverviewSnapshot() {
  const isOverview = sidebar.getActiveNavId() === "overview";
  const roleScoped = filterReviewsByRole(allReviews, currentUser);
  const drafts = roleScoped.filter((r) => r.status === "draft");
  const finalized = roleScoped.filter((r) => r.status !== "draft");
  const completedMonth = finalized.filter((r) => isCompletedThisMonth(r.updatedAt));
  const currentCycle = roleScoped.filter((r) => r.timing === "current");

  if (statPending) statPending.textContent = String(drafts.length);
  if (statCompletedMonth) statCompletedMonth.textContent = String(completedMonth.length);
  if (statCurrentCycle) statCurrentCycle.textContent = String(currentCycle.length);
  if (statTotalRecords) statTotalRecords.textContent = String(roleScoped.length);

  if (!notificationsPanel || !notificationsList) return;
  notificationsPanel.hidden = !isOverview;
  if (!isOverview) return;

  const isHr = currentUser?.role === "hr";
  if (notificationsTitle) {
    notificationsTitle.textContent = isHr
      ? "What HR Should Be Notified About"
      : "Notifications & Current Priorities";
  }
  if (notificationsSubtitle) {
    notificationsSubtitle.textContent = isHr
      ? "Core alerts across evaluations, notices, requests, and active review cycles."
      : "Summary of open items and recent activity for your role.";
  }

  const items = buildNotifications(roleScoped);
  notificationsList.innerHTML = items
    .map(
      (item) => `
        <li class="notice-item">
          <span class="notice-tag">${escapeHtml(item.tag)}</span>
          <span class="notice-text">${escapeHtml(item.text)}</span>
        </li>
      `
    )
    .join("");
}

function openPrintableEvaluation(review) {
  const printWindow = window.open("", "_blank");
  if (!printWindow) {
    alert("Pop-up blocked. Allow pop-ups for localhost to open the printable PDF sheet.");
    return;
  }

  const html = `
    <!DOCTYPE html>
    <html lang="en">
    <head>
      <meta charset="UTF-8" />
      <title>${escapeHtml(review.id)} - ${escapeHtml(review.staffName)}</title>
      <style>
        @page { size: A4 portrait; margin: 18mm; }
        body { font-family: Arial, Helvetica, sans-serif; color: #111827; margin: 0; font-size: 11pt; }
        .bar { background: #f3f4f6; padding: 10px 14px; border-bottom: 1px solid #d1d5db; margin-bottom: 18px; display: flex; justify-content: space-between; align-items: center; }
        .print-btn { padding: 7px 14px; background: #111827; color: #fff; border: none; border-radius: 4px; cursor: pointer; font-weight: bold; }
        h1 { margin: 0 0 4px 0; font-size: 17pt; }
        .meta { color: #4b5563; font-size: 9.5pt; margin-bottom: 16px; }
        table { width: 100%; border-collapse: collapse; margin-bottom: 16px; }
        th, td { border: 1px solid #d1d5db; padding: 8px; text-align: left; font-size: 10pt; }
        th { background: #f9fafb; width: 28%; }
        .box { border: 1px solid #d1d5db; padding: 10px 12px; background: #f9fafb; }
        @media print { .bar { display: none; } }
      </style>
    </head>
    <body>
      <div class="bar">
        <span>Evaluation PDF Preview &mdash; <strong>${escapeHtml(review.id)}</strong></span>
        <button class="print-btn" type="button" onclick="window.print()">Save as PDF / Print</button>
      </div>
      <h1>Staff Performance Evaluation</h1>
      <div class="meta">Cycle: ${escapeHtml(review.cycle)} &bull; Period: ${escapeHtml(review.timing.toUpperCase())} &bull; Status: ${escapeHtml(review.status.toUpperCase())}</div>
      <table>
        <tr><th>Staff Member</th><td>${escapeHtml(review.staffName)} (${escapeHtml(review.staffId)})</td></tr>
        <tr><th>Department</th><td>${escapeHtml(review.department)}</td></tr>
        <tr><th>Direct Supervisor</th><td>${escapeHtml(review.supervisor)}</td></tr>
        <tr><th>Review Date</th><td>${escapeHtml(review.updatedAt)}</td></tr>
        <tr><th>Overall Rating</th><td><strong>${escapeHtml(review.overallScore)}</strong></td></tr>
      </table>
      <div class="box">
        <strong>Supervisor Summary &amp; Notes</strong>
        <p style="margin:6px 0 0 0;">${escapeHtml(review.summary)}</p>
      </div>
    </body>
    </html>
  `;

  printWindow.document.open();
  printWindow.document.write(html);
  printWindow.document.close();
}

function getFilteredReviews() {
  const activeNavId = sidebar.getActiveNavId();
  const roleScoped = filterReviewsByRole(allReviews, currentUser);
  const query = (searchInput?.value || "").trim().toLowerCase();
  const timing = cycleFilter?.value || "all";

  return roleScoped.filter((item) => {
    if (activeNavId === "drafts" && item.status !== "draft") {
      return false;
    }
    if (timing !== "all" && item.timing !== timing) {
      return false;
    }
    if (!query) return true;

    const haystack = `${item.staffName} ${item.staffId} ${item.cycle} ${item.department} ${item.id}`.toLowerCase();
    return haystack.includes(query);
  });
}

function renderReviewsTable(items) {
  if (!contentArea) return;

  if (!items.length) {
    contentArea.innerHTML = `<div class="empty-state">No evaluation PDFs available for your role or filter.</div>`;
    return;
  }

  const tbody = document.createElement("tbody");

  items.forEach((item) => {
    const tr = document.createElement("tr");
    const badgeClass =
      item.status === "draft"
        ? "status-draft"
        : item.timing === "current"
        ? "status-current"
        : "status-past";

    const badgeText =
      item.status === "draft"
        ? "Draft"
        : item.timing === "current"
        ? "Current"
        : "Past";

    tr.innerHTML = `
      <td><strong>${escapeHtml(item.staffName)}</strong><br><span style="color:#6b7280;font-size:12px;">${escapeHtml(item.staffId)} &bull; ${escapeHtml(item.department)}</span></td>
      <td>${escapeHtml(item.cycle)}</td>
      <td>${escapeHtml(item.supervisor)}</td>
      <td><span class="status-badge ${badgeClass}">${escapeHtml(badgeText)}</span></td>
      <td>${escapeHtml(item.updatedAt)}</td>
      <td></td>
    `;

    const actionCell = tr.lastElementChild;
    const link = document.createElement("button");
    link.type = "button";
    link.className = "pdf-link";
    link.style.background = "none";
    link.style.border = "none";
    link.style.padding = "0";
    link.style.cursor = "pointer";
    link.textContent = "Open PDF";
    link.addEventListener("click", () => openPrintableEvaluation(item));

    actionCell.appendChild(link);
    tbody.appendChild(tr);
  });

  const table = document.createElement("table");
  table.innerHTML = `
    <thead>
      <tr>
        <th>Staff Member</th>
        <th>Review Cycle</th>
        <th>Supervisor</th>
        <th>Period / Status</th>
        <th>Date</th>
        <th>Evaluation PDF</th>
      </tr>
    </thead>
  `;
  table.appendChild(tbody);

  contentArea.innerHTML = "";
  contentArea.appendChild(table);
}

function renderSection() {
  if (!currentUser || !contentArea) return;

  renderOverviewSnapshot();

  const activeNavId = sidebar.getActiveNavId();
  const menuItems = getMenuForRole(currentUser.role);
  const currentMenu = menuItems.find((m) => m.id === activeNavId) || menuItems[0];

  if (pageTitle) {
    pageTitle.textContent = activeNavId === "overview" ? "Overview" : currentMenu.title;
  }
  if (sectionTitle) {
    sectionTitle.textContent =
      activeNavId === "overview" ? "Past & Current Reviews" : currentMenu.label;
  }

  const roleScoped = filterReviewsByRole(allReviews, currentUser);

  if (activeNavId === "staff") {
    const uniqueStaff = Array.from(
      new Map(roleScoped.map((r) => [r.staffId, r])).values()
    );
    contentArea.innerHTML = `
      <table>
        <thead>
          <tr>
            <th>Staff ID</th>
            <th>Name</th>
            <th>Department</th>
            <th>Supervisor</th>
          </tr>
        </thead>
        <tbody>
          ${uniqueStaff
            .map(
              (s) => `
                <tr>
                  <td>${escapeHtml(s.staffId)}</td>
                  <td>${escapeHtml(s.staffName)}</td>
                  <td>${escapeHtml(s.department)}</td>
                  <td>${escapeHtml(s.supervisor)}</td>
                </tr>
              `
            )
            .join("")}
        </tbody>
      </table>
    `;
    return;
  }

  if (activeNavId === "cycles") {
    contentArea.innerHTML = `
      <table>
        <thead>
          <tr>
            <th>Cycle</th>
            <th>Type</th>
            <th>PDF Visibility</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>2026 Annual Review</td>
            <td>Current Cycle</td>
            <td>HR, Upper Management (Finalized), Direct Supervisor, Staff Owner</td>
          </tr>
          <tr>
            <td>2025 Annual Review</td>
            <td>Archived Past Cycle</td>
            <td>HR, Upper Management (Finalized), Direct Supervisor, Staff Owner</td>
          </tr>
        </tbody>
      </table>
    `;
    return;
  }

  if (activeNavId === "summary") {
    const byDept = roleScoped.reduce((acc, item) => {
      acc[item.department] = (acc[item.department] || 0) + 1;
      return acc;
    }, {});
    contentArea.innerHTML = `
      <table>
        <thead>
          <tr>
            <th>Department</th>
            <th>Visible Review PDFs</th>
          </tr>
        </thead>
        <tbody>
          ${Object.entries(byDept)
            .map(
              ([dept, count]) => `
                <tr>
                  <td>${escapeHtml(dept)}</td>
                  <td>${escapeHtml(count)}</td>
                </tr>
              `
            )
            .join("")}
        </tbody>
      </table>
    `;
    return;
  }

  renderReviewsTable(getFilteredReviews());
}

searchInput?.addEventListener("input", renderSection);
cycleFilter?.addEventListener("change", renderSection);

(async function init() {
  currentUser = getSessionUser();
  if (!currentUser) {
    window.location.assign(LOGIN_URL);
    return;
  }

  const formattedRole = (currentUser.role || "staff").replaceAll("_", " ");
  if (roleSubtitle) {
    roleSubtitle.textContent = `${formattedRole.toUpperCase()} Workspace`;
  }
  if (userSummary) {
    userSummary.textContent = `${currentUser.department || "General"} • Role: ${currentUser.role}`;
  }
  sidebar.setUser(currentUser, { forceOverview: true });

  renderOverviewSnapshot();

  try {
    allReviews = await fetchEvaluationsFromXml();
  } catch (err) {
    if (contentArea) {
      contentArea.innerHTML = `<div class="empty-state">Unable to load database.xml over Live Server.</div>`;
    }
    return;
  }

  renderSection();
})();
