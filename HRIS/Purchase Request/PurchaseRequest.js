import { createSidebarController } from "../Sidebar/sidebar.js";

const STORAGE_KEY = "hris_pr_records_v1";

const PR_TYPES = [
  {
    value: "Operational",
    label: "Operational & Office Supplies",
    defaultUrgency: "Normal",
    requiresAssetTagNote: false,
  },
  {
    value: "IT & Equipment",
    label: "IT Hardware, Software & Equipment",
    defaultUrgency: "Normal",
    requiresAssetTagNote: true,
  },
  {
    value: "Maintenance",
    label: "Facility Maintenance & Repairs",
    defaultUrgency: "High",
    requiresAssetTagNote: false,
  },
  {
    value: "Event / Activity",
    label: "Company Event, Training & Activity",
    defaultUrgency: "Normal",
    requiresAssetTagNote: false,
  },
  {
    value: "Urgent",
    label: "Urgent / Rush Operational Need",
    defaultUrgency: "Urgent",
    requiresAssetTagNote: false,
  },
  {
    value: "Others",
    label: "Others (Custom PR Type)",
    defaultUrgency: "Normal",
    requiresAssetTagNote: false,
  },
];

function escapeAttr(value = "") {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function formatMoney(amount) {
  const num = Number(amount) || 0;
  return num.toLocaleString("en-PH", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

function getCurrentSessionUser() {
  try {
    const rawSession = sessionStorage.getItem("eval_user");
    if (rawSession) {
      const parsed = JSON.parse(rawSession);
      if (parsed && typeof parsed === "object") return parsed;
    }

    const rawLocal = localStorage.getItem("eval_user");
    if (rawLocal) {
      const parsed = JSON.parse(rawLocal);
      if (parsed && typeof parsed === "object") return parsed;
    }
  } catch (err) {
    console.warn("Could not read session user:", err);
  }

  return {
    id: "demo-hr",
    name: "HR Administrator",
    email: "hr@company.local",
    role: "hr",
  };
}

function getRolePermissions(role) {
  switch (role) {
    case "hr":
    case "upper_management":
      return {
        canEdit: true,
        canSaveDraft: true,
        canSubmit: true,
        canApprove: role === "upper_management" || role === "hr",
        bannerText:
          role === "upper_management"
            ? "Upper Management Access: Create, review, and approve Purchase Requests."
            : "HR Access: Prepare, save drafts, and submit Purchase Requests.",
      };
    case "supervisor":
      return {
        canEdit: true,
        canSaveDraft: true,
        canSubmit: true,
        canApprove: false,
        bannerText:
          "Supervisor Access: Draft and submit Purchase Requests for your team or department.",
      };
    case "staff":
    default:
      return {
        canEdit: false,
        canSaveDraft: false,
        canSubmit: false,
        canApprove: false,
        bannerText:
          "Staff Access: View Purchase Requests and track approval status.",
      };
  }
}

function getPrTypeMeta(typeValue) {
  return PR_TYPES.find((t) => t.value === typeValue) || PR_TYPES[0];
}

function getDefaultPrData(user) {
  const isStaff = user?.role === "staff";
  const today = new Date().toISOString().slice(0, 10);
  const meta = getPrTypeMeta("Operational");

  return {
    id: "",
    status: "draft",
    prType: meta.value,
    otherPrType: "",
    urgency: meta.defaultUrgency,
    requestDate: today,
    neededByDate: "",
    requestedBy: user?.name || "HR Administrator",
    department: isStaff && user?.department ? user.department : "FAD",
    preferredVendor: "",
    purpose: "",
    assetOrTechNotes: "",
    notedBy: "Venus T. Alli",
    approvedBy: "Johnny U. Lu, DMD",
    items: [
      {
        id: "pr-item-1",
        description: "Office supplies / requested item",
        unit: "pcs",
        qty: 1,
        unitCost: 0,
      },
    ],
  };
}

function loadPrRecords() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch (err) {
    console.warn("Could not load PR records:", err);
    return [];
  }
}

function persistPrRecord(record) {
  const existing = loadPrRecords();
  const entry = {
    ...record,
    id: record.id || `PR-${Date.now()}`,
    updatedAt: new Date().toLocaleString(),
  };
  const idx = existing.findIndex((r) => r.id === entry.id);
  if (idx >= 0) {
    existing[idx] = entry;
  } else {
    existing.unshift(entry);
  }
  localStorage.setItem(STORAGE_KEY, JSON.stringify(existing));
  return entry;
}

function computePrTotal(items = []) {
  return items.reduce((sum, item) => {
    const qty = Number(item.qty) || 0;
    const unitCost = Number(item.unitCost) || 0;
    return sum + qty * unitCost;
  }, 0);
}

export function initPurchaseRequestPage({
  containerEl = document.getElementById("mainContent"),
  user = getCurrentSessionUser(),
} = {}) {
  if (!containerEl) {
    console.error("initPurchaseRequestPage: containerEl (#mainContent) not found.");
    return;
  }

  const perms = getRolePermissions(user?.role);
  let state = getDefaultPrData(user);

  containerEl.innerHTML = `
    <div class="pr-layout">
      <header class="pr-top-header">
        <div>
          <p class="pr-kicker">Procurement &amp; Requisition</p>
          <h1 class="pr-title">Purchase Request (PR)</h1>
          <p class="pr-subtitle">
            Choose a Purchase Request type, list requested items, and submit or approve requisitions.
          </p>
          <div class="pr-mode-banner">${escapeAttr(perms.bannerText)}</div>
        </div>
        <div class="pr-actions">
          <button type="button" class="btn-secondary" id="prPrintBtn">Print PR</button>
          ${perms.canSaveDraft ? `<button type="button" class="btn-secondary" id="prSaveDraftBtn">Save Draft</button>` : ""}
          ${perms.canSubmit ? `<button type="button" class="btn-primary" id="prSubmitBtn">Submit PR</button>` : ""}
          ${perms.canApprove ? `<button type="button" class="btn-primary" id="prApproveBtn">Approve PR</button>` : ""}
        </div>
      </header>

      <section class="pr-main-col">
        <form id="prForm" class="pr-card">
          <h2 class="pr-section-title">Type of Purchase Request</h2>

          <div class="pr-type-grid">
            ${PR_TYPES.map(
              (type) => `
              <label class="pr-type-option">
                <input type="radio" name="prType" value="${escapeAttr(type.value)}" />
                <span class="pr-type-content">
                  <strong>${escapeAttr(type.value)}</strong>
                  <small>${escapeAttr(type.label)}</small>
                </span>
              </label>
            `
            ).join("")}
          </div>

          <div class="pr-grid-2 pr-mt pr-hidden" id="prOtherTypeWrap">
            <div class="pr-field">
              <label for="prOtherType">Specify Other PR Type</label>
              <input id="prOtherType" name="otherPrType" type="text" placeholder="Enter custom request type" />
            </div>
          </div>

          <div class="pr-grid-2 pr-mt">
            <div class="pr-field">
              <label for="prRequestedBy">Requested By</label>
              <input id="prRequestedBy" name="requestedBy" type="text" required />
            </div>
            <div class="pr-field">
              <label for="prDepartment">Department</label>
              <input id="prDepartment" name="department" type="text" required />
            </div>
            <div class="pr-field">
              <label for="prRequestDate">Request Date</label>
              <input id="prRequestDate" name="requestDate" type="date" required />
            </div>
            <div class="pr-field">
              <label for="prNeededByDate">Date Needed</label>
              <input id="prNeededByDate" name="neededByDate" type="date" />
            </div>
            <div class="pr-field">
              <label for="prUrgency">Priority / Urgency</label>
              <select id="prUrgency" name="urgency">
                <option value="Normal">Normal</option>
                <option value="High">High</option>
                <option value="Urgent">Urgent</option>
              </select>
            </div>
            <div class="pr-field">
              <label for="prPreferredVendor">Preferred Supplier / Vendor (Optional)</label>
              <input id="prPreferredVendor" name="preferredVendor" type="text" placeholder="Supplier name" />
            </div>
          </div>

          <div class="pr-field pr-mt">
            <label for="prPurpose">Purpose / Justification</label>
            <textarea id="prPurpose" name="purpose" rows="3" placeholder="State why this purchase is needed..."></textarea>
          </div>

          <div class="pr-field pr-mt pr-hidden" id="prAssetNotesWrap">
            <label for="prAssetNotes">IT / Hardware Specs &amp; Asset Tagging Notes</label>
            <textarea id="prAssetNotes" name="assetOrTechNotes" rows="2" placeholder="Model specs, OS/license details, or existing asset replacement info..."></textarea>
          </div>

          <div class="pr-items-section pr-mt">
            <div class="pr-items-header">
              <h2 class="pr-section-title">Requested Items</h2>
              ${perms.canEdit ? `<button type="button" class="btn-secondary btn-sm" id="prAddItemBtn">+ Add Item</button>` : ""}
            </div>

            <div id="prItemsList" class="pr-items-list"></div>

            <div class="pr-total-bar">
              <span>Estimated Total</span>
              <strong id="prTotalOut">0.00</strong>
            </div>
          </div>

          <div class="pr-grid-2 pr-mt">
            <div class="pr-field">
              <label for="prNotedBy">Noted By (Dept. Head / Superior)</label>
              <input id="prNotedBy" name="notedBy" type="text" />
            </div>
            <div class="pr-field">
              <label for="prApprovedBy">Approved By (Authorized Approver)</label>
              <input id="prApprovedBy" name="approvedBy" type="text" />
            </div>
          </div>

          <div id="prStatusMessage" class="pr-status-toast pr-hidden" role="status"></div>
        </form>
      </section>

      <aside class="pr-side-col">
        <div class="pr-card" id="prSummaryCard">
          <div class="pr-summary-top">
            <span class="pr-badge" id="prPreviewStatus">DRAFT</span>
            <span class="pr-muted" id="prPreviewType">—</span>
          </div>
          <h2 class="pr-section-title">Requisition Summary</h2>
          <p class="pr-summary-line" id="prPreviewMeta"></p>
          <p class="pr-summary-line" id="prPreviewPurpose"></p>
          <div class="pr-summary-total" id="prPreviewTotal">Total: 0.00</div>
        </div>

        <div class="pr-card">
          <h2 class="pr-section-title">Saved Purchase Requests</h2>
          <div id="prSavedList" class="pr-saved-list"></div>
        </div>
      </aside>
    </div>
  `;

  const formEl = containerEl.querySelector("#prForm");
  const itemsListEl = containerEl.querySelector("#prItemsList");
  const statusToast = containerEl.querySelector("#prStatusMessage");
  const savedListEl = containerEl.querySelector("#prSavedList");

  function showToast(text) {
    if (!statusToast) return;
    statusToast.textContent = text;
    statusToast.classList.remove("pr-hidden");
  }

  function getActiveTypeLabel() {
    if (state.prType === "Others") {
      return state.otherPrType.trim() || "Others (Custom PR Type)";
    }
    return getPrTypeMeta(state.prType).label;
  }

  function syncTypeVisibility() {
    const meta = getPrTypeMeta(state.prType);
    formEl
      .querySelector("#prOtherTypeWrap")
      ?.classList.toggle("pr-hidden", state.prType !== "Others");
    formEl
      .querySelector("#prAssetNotesWrap")
      ?.classList.toggle("pr-hidden", !meta.requiresAssetTagNote);

    containerEl.querySelectorAll(".pr-type-option").forEach((opt) => {
      const val = opt.querySelector('input[type="radio"]')?.value;
      opt.classList.toggle("is-selected", val === state.prType);
    });
  }

  function renderItems() {
    itemsListEl.innerHTML = "";
    state.items.forEach((item, idx) => {
      const qty = Number(item.qty) || 0;
      const unitCost = Number(item.unitCost) || 0;
      const lineTotal = qty * unitCost;

      const row = document.createElement("div");
      row.className = "pr-item-row";
      row.innerHTML = `
        <input type="text" class="pr-item-desc" value="${escapeAttr(item.description || "")}" placeholder="Item description" ${perms.canEdit ? "" : "disabled"} />
        <input type="text" class="pr-item-unit" value="${escapeAttr(item.unit || "pcs")}" placeholder="Unit" title="Unit (e.g. pcs, box)" ${perms.canEdit ? "" : "disabled"} />
        <input type="number" class="pr-item-qty" min="0" step="1" value="${escapeAttr(qty)}" title="Quantity" ${perms.canEdit ? "" : "disabled"} />
        <input type="number" class="pr-item-cost" min="0" step="0.01" value="${escapeAttr(unitCost)}" title="Unit Cost" ${perms.canEdit ? "" : "disabled"} />
        <span class="pr-line-subtotal">${formatMoney(lineTotal)}</span>
        ${
          perms.canEdit && state.items.length > 1
            ? `<button type="button" class="btn-danger" data-remove-item="${idx}">Remove</button>`
            : `<span></span>`
        }
      `;
      itemsListEl.appendChild(row);
    });
  }

  function syncStateFromDom() {
    const prevType = state.prType;
    const selectedType =
      formEl.querySelector('input[name="prType"]:checked')?.value ||
      state.prType ||
      "Operational";

    state.prType = selectedType;
    state.otherPrType = formEl.querySelector("#prOtherType")?.value ?? "";
    state.requestedBy = formEl.querySelector("#prRequestedBy")?.value ?? "";
    state.department = formEl.querySelector("#prDepartment")?.value ?? "";
    state.requestDate = formEl.querySelector("#prRequestDate")?.value ?? "";
    state.neededByDate = formEl.querySelector("#prNeededByDate")?.value ?? "";

    const urgencySelect = formEl.querySelector("#prUrgency");
    if (prevType !== selectedType && urgencySelect) {
      const nextMeta = getPrTypeMeta(selectedType);
      state.urgency = nextMeta.defaultUrgency;
      urgencySelect.value = state.urgency;
    } else {
      state.urgency = urgencySelect?.value || state.urgency || "Normal";
    }

    state.preferredVendor = formEl.querySelector("#prPreferredVendor")?.value ?? "";
    state.purpose = formEl.querySelector("#prPurpose")?.value ?? "";
    state.assetOrTechNotes = formEl.querySelector("#prAssetNotes")?.value ?? "";
    state.notedBy = formEl.querySelector("#prNotedBy")?.value ?? "";
    state.approvedBy = formEl.querySelector("#prApprovedBy")?.value ?? "";

    state.items = Array.from(itemsListEl.querySelectorAll(".pr-item-row")).map((row, idx) => ({
      id: state.items[idx]?.id || `pr-item-${idx + 1}`,
      description: row.querySelector(".pr-item-desc")?.value ?? "",
      unit: row.querySelector(".pr-item-unit")?.value ?? "pcs",
      qty: Number(row.querySelector(".pr-item-qty")?.value) || 0,
      unitCost: Number(row.querySelector(".pr-item-cost")?.value) || 0,
    }));
  }

  function updateTotalsAndPreview() {
    const total = computePrTotal(state.items);
    const formattedTotal = formatMoney(total);

    containerEl.querySelector("#prTotalOut").textContent = formattedTotal;
    containerEl.querySelector("#prPreviewStatus").textContent = (state.status || "draft").toUpperCase();
    containerEl.querySelector("#prPreviewType").textContent = getActiveTypeLabel();
    containerEl.querySelector("#prPreviewMeta").textContent =
      `${state.requestedBy || "Requester"} (${state.department || "—"}) · Priority: ${state.urgency || "Normal"}${state.neededByDate ? ` · Needed: ${state.neededByDate}` : ""}`;
    containerEl.querySelector("#prPreviewPurpose").textContent =
      state.purpose || "No purpose/justification entered yet.";
    containerEl.querySelector("#prPreviewTotal").textContent = `Total: ${formattedTotal}`;

    itemsListEl.querySelectorAll(".pr-item-row").forEach((row, idx) => {
      const item = state.items[idx];
      const subEl = row.querySelector(".pr-line-subtotal");
      if (subEl && item) {
        subEl.textContent = formatMoney((Number(item.qty) || 0) * (Number(item.unitCost) || 0));
      }
    });
  }

  function applyRoleLocks() {
    const selectors = [
      'input[name="prType"]',
      "#prOtherType",
      "#prRequestedBy",
      "#prDepartment",
      "#prRequestDate",
      "#prNeededByDate",
      "#prUrgency",
      "#prPreferredVendor",
      "#prPurpose",
      "#prAssetNotes",
      "#prNotedBy",
      "#prApprovedBy",
    ];
    selectors.forEach((sel) => {
      formEl.querySelectorAll(sel).forEach((el) => {
        el.disabled = !perms.canEdit;
      });
    });
  }

  function applyStateToDom() {
    const radio = formEl.querySelector(`input[name="prType"][value="${state.prType}"]`);
    if (radio) radio.checked = true;

    formEl.querySelector("#prOtherType").value = state.otherPrType || "";
    formEl.querySelector("#prRequestedBy").value = state.requestedBy || "";
    formEl.querySelector("#prDepartment").value = state.department || "";
    formEl.querySelector("#prRequestDate").value = state.requestDate || "";
    formEl.querySelector("#prNeededByDate").value = state.neededByDate || "";
    formEl.querySelector("#prUrgency").value = state.urgency || "Normal";
    formEl.querySelector("#prPreferredVendor").value = state.preferredVendor || "";
    formEl.querySelector("#prPurpose").value = state.purpose || "";
    formEl.querySelector("#prAssetNotes").value = state.assetOrTechNotes || "";
    formEl.querySelector("#prNotedBy").value = state.notedBy || "";
    formEl.querySelector("#prApprovedBy").value = state.approvedBy || "";

    syncTypeVisibility();
    renderItems();
    updateTotalsAndPreview();
    applyRoleLocks();
  }

  function renderSavedPrs() {
    const records = loadPrRecords();
    if (!records.length) {
      savedListEl.innerHTML = `<p class="pr-muted">No purchase requests saved yet.</p>`;
      return;
    }

    savedListEl.innerHTML = "";
    records.slice(0, 8).forEach((rec) => {
      const item = document.createElement("div");
      item.className = "pr-saved-item";
      const typeLabel =
        rec.prType === "Others" && rec.otherPrType ? rec.otherPrType : rec.prType || "PR";
      item.innerHTML = `
        <div>
          <strong>${escapeAttr(typeLabel)}</strong>
          <div class="pr-muted">${escapeAttr((rec.status || "draft").toUpperCase())} · ${escapeAttr(rec.department || "—")} · Total: ${escapeAttr(formatMoney(rec.totalAmount))}</div>
        </div>
        <button type="button" class="btn-secondary btn-sm" data-load-pr="${escapeAttr(rec.id)}">Load</button>
      `;
      savedListEl.appendChild(item);
    });
  }

  function savePr(status) {
    syncStateFromDom();
    const totalAmount = computePrTotal(state.items);
    const saved = persistPrRecord({
      ...state,
      status,
      totalAmount,
      actorId: user?.id || null,
      actorRole: user?.role || "staff",
    });
    state.id = saved.id;
    state.status = saved.status;
    updateTotalsAndPreview();
    renderSavedPrs();
    showToast(`Saved ${saved.id} as ${status.toUpperCase()} (Total: ${formatMoney(totalAmount)}).`);
  }

  formEl.addEventListener("input", () => {
    syncStateFromDom();
    updateTotalsAndPreview();
  });

  formEl.addEventListener("change", () => {
    syncStateFromDom();
    syncTypeVisibility();
    updateTotalsAndPreview();
  });

  containerEl.querySelector("#prAddItemBtn")?.addEventListener("click", () => {
    syncStateFromDom();
    state.items.push({
      id: `pr-item-${state.items.length + 1}`,
      description: "",
      unit: "pcs",
      qty: 1,
      unitCost: 0,
    });
    renderItems();
    updateTotalsAndPreview();
  });

  itemsListEl.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-remove-item]");
    if (!btn) return;
    const idx = Number(btn.dataset.removeItem);
    if (Number.isNaN(idx)) return;
    syncStateFromDom();
    state.items.splice(idx, 1);
    renderItems();
    updateTotalsAndPreview();
  });

  containerEl.querySelector("#prSaveDraftBtn")?.addEventListener("click", () => savePr("draft"));
  containerEl.querySelector("#prSubmitBtn")?.addEventListener("click", () => savePr("submitted"));
  containerEl.querySelector("#prApproveBtn")?.addEventListener("click", () => savePr("approved"));
  containerEl.querySelector("#prPrintBtn")?.addEventListener("click", () => window.print());

  savedListEl.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-load-pr]");
    if (!btn) return;
    const found = loadPrRecords().find((r) => r.id === btn.dataset.loadPr);
    if (!found) return;
    state = { ...getDefaultPrData(user), ...found };
    applyStateToDom();
    showToast(`Loaded ${found.id}.`);
  });

  applyStateToDom();
  renderSavedPrs();
}

function resolveSidebarMount() {
  const explicitMount = document.getElementById("sidebarMount");
  if (explicitMount) return explicitMount;

  const mainEl = document.getElementById("mainContent");
  const fallbackMount = document.createElement("div");
  fallbackMount.id = "sidebarMount";
  if (mainEl?.parentElement) {
    mainEl.parentElement.insertBefore(fallbackMount, mainEl);
  } else {
    document.body.prepend(fallbackMount);
  }
  return fallbackMount;
}

function bootPage() {
  const currentUser = getCurrentSessionUser();

  const sidebar = createSidebarController({
    mountEl: resolveSidebarMount(),
    loginUrl: "../../login.html",
    activeNavId: "purchase_request",
  });

  sidebar.setUser(currentUser);

  initPurchaseRequestPage({
    containerEl: document.getElementById("mainContent"),
    user: currentUser,
  });
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", bootPage);
} else {
  bootPage();
}
