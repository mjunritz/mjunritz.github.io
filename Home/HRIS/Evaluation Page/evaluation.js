import { createSidebarController } from "../Sidebar/sidebar.js";

const STORAGE_KEY = "hris_pe_records_v1";
const DB_XML_CACHE_KEY = "hris_database_xml_v1";
const DB_XML_CANDIDATES = ["./database.xml", "../database.xml", "/HRIS/database.xml"];

const DEFAULT_BEHAVIORAL_CRITERIA = [
  {
    no: 1,
    value: "TEAMWORK",
    factor: "COOPERATION / TEAMWORK",
    description:
      "Considers willingness to assist and offer services to others, to take part in a group action, and to follow assignments/instructions.",
    scale3: "TM is a successful team player, tactful and amicable.",
    scale2: "TM gets along well enough, willing to cooperate and is amicable.",
    scale1: "TM tends to be a troublemaker, disagreeable, seldom volunteers and waits to be solicited.",
  },
  {
    no: 2,
    value: "SERVICE",
    factor: "CUSTOMER SATISFACTION",
    description:
      "How well you, as a product or service provider, fulfill the needs and expectations of your customers.",
    scale3:
      "TM interacts great with internal and external customers, deals well with difficult situations and provides prompt feedback.",
    scale2:
      "TM demonstrates some interest in well-being of customer and exerts effort in resolving issues on time.",
    scale1:
      "TM rarely helps when there is a need to interact with customers and fails to provide feedback to customers.",
  },
  {
    no: 3,
    value: "RESPECT",
    factor: "HUMAN RELATIONS",
    description:
      "The ability to hear and respond in a sensitive, meaningful way that enhances mutual respect with others.",
    scale3:
      "TM is well-liked, exceptionally effective in contact with people and quickly wins confidence and respect.",
    scale2: "TM is normally liked and acceptable to others.",
    scale1: "TM makes unpleasant impressions and has difficulty in contact with others.",
  },
  {
    no: 4,
    value: "EXCELLENCE",
    factor: "DILIGENCE",
    description: "Initiates necessary actions and maintains focus on assigned work.",
    scale3: "TM initiates necessary actions and is exceptionally industrious, persevering and diligent.",
    scale2: "TM is normally industrious and attentive to work.",
    scale1: "TM tends to make things easy, lazy and inattentive to work.",
  },
  {
    no: 5,
    value: "PROFESSIONALISM",
    factor: "INTEGRITY & INITIATIVE",
    description: "Honesty, adherence to company standards, attendance, punctuality, and self-direction.",
    scale3: "TM is honest, walks the talk, and takes initiative with minimal supervision.",
    scale2: "TM follows standard expectations and completes regular tasks reliably.",
    scale1: "TM requires constant supervision or falls below standards on integrity/attendance.",
  },
  {
    no: 6,
    value: "TEAM MEMBER WELFARE",
    factor: "EMPATHY TO CO-TEAM MEMBERS",
    description: "Understands colleagues' needs and supports a constructive team environment.",
    scale3: "TM takes pride in helping co-workers and brings out the best in the team.",
    scale2: "TM connects with others and asks for assistance when resolving issues.",
    scale1: "TM shows little concern for co-workers or creates friction.",
  },
];

function escapeAttr(value = "") {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function escapeHtml(value = "") {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function safeInlineScriptJson(value) {
  return JSON.stringify(value).replace(/<\/script>/gi, "<\\/script>");
}

function formatMmDdYy(input = "") {
  const raw = String(input ?? "").trim();
  if (!raw) return "";

  const shortMatch = raw.match(/^(\d{1,2})\/(\d{1,2})\/(\d{2})$/);
  if (shortMatch) {
    return `${shortMatch[1].padStart(2, "0")}/${shortMatch[2].padStart(2, "0")}/${shortMatch[3]}`;
  }

  const slashMatch = raw.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (slashMatch) {
    return `${slashMatch[1].padStart(2, "0")}/${slashMatch[2].padStart(2, "0")}/${slashMatch[3].slice(-2)}`;
  }

  const dateObj = new Date(raw.includes("T") ? raw : `${raw}T00:00:00`);
  if (!Number.isNaN(dateObj.getTime())) {
    const mm = String(dateObj.getMonth() + 1).padStart(2, "0");
    const dd = String(dateObj.getDate()).padStart(2, "0");
    const yy = String(dateObj.getFullYear()).slice(-2);
    return `${mm}/${dd}/${yy}`;
  }

  return raw;
}

function computeSixMonthPeriodMmDdYy(startInput = "") {
  const baseStr = String(startInput ?? "").trim();
  let startDate;

  if (!baseStr) {
    startDate = new Date();
  } else {
    const slashParts = baseStr.match(/^(\d{1,2})\/(\d{1,2})\/(\d{2}|\d{4})$/);
    if (slashParts) {
      const month = Number(slashParts[1]) - 1;
      const day = Number(slashParts[2]);
      const year =
        slashParts[3].length === 2 ? 2000 + Number(slashParts[3]) : Number(slashParts[3]);
      startDate = new Date(year, month, day);
    } else {
      const parsed = new Date(baseStr.includes("T") ? baseStr : `${baseStr}T00:00:00`);
      startDate = Number.isNaN(parsed.getTime()) ? new Date() : parsed;
    }
  }

  const endDate = new Date(startDate.getFullYear(), startDate.getMonth() + 6, startDate.getDate());
  return `${formatMmDdYy(startDate)}-${formatMmDdYy(endDate)}`;
}

export function getScoreMatrixRating(overallScore) {
  const num = Number(overallScore);
  if (Number.isNaN(num)) return "—";
  if (num >= 2.51) return "Outstanding";
  if (num >= 2.01) return "Very Satisfactory";
  if (num >= 1.51) return "Satisfactory";
  if (num >= 1.01) return "Fair";
  return "Needs Improvement";
}

export function computeEvaluationTotals(functionalItems = [], behavioralAvg = 0) {
  const functionalWeighted = functionalItems.reduce((sum, item) => {
    const weight = Number(item.weight) || 0;
    const rating = Number(item.rating) || 0;
    return sum + (weight / 100) * rating;
  }, 0);

  const behavioralScore = Number(behavioralAvg) || 0;
  const rawFunctionalPart = functionalWeighted * 0.7;
  const rawBehavioralPart = behavioralScore * 0.3;
  const rawOverall = rawFunctionalPart + rawBehavioralPart;

  return {
    functionalWeighted: Number(functionalWeighted.toFixed(2)),
    functionalPart: Number(rawFunctionalPart.toFixed(2)),
    behavioralPart: Number(rawBehavioralPart.toFixed(2)),
    overall: Number(rawOverall.toFixed(2)),
    band: getScoreMatrixRating(rawOverall),
  };
}

function computeBehavioralAverageFromItems(items = []) {
  const scored = items.map((item) => Number(item.score) || 0).filter((v) => v > 0);
  if (!scored.length) return 0;
  return Number((scored.reduce((a, b) => a + b, 0) / scored.length).toFixed(2));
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
    case "upper_management":
      return {
        canEditDetails: true,
        canEditRatings: true,
        canSaveDraft: true,
        canSubmit: true,
        canApprove: true,
        canDeleteRecords: true,
        canSignOff: true,
        canPrint: true,
        bannerText:
          "Upper Management Access: Review, score, return for revision, approve evaluations, and manage records.",
      };
    case "hr":
      return {
        canEditDetails: true,
        canEditRatings: true,
        canSaveDraft: true,
        canSubmit: true,
        canApprove: false,
        canDeleteRecords: true,
        canSignOff: true,
        canPrint: true,
        bannerText:
          "HR Access: Prepare, score, save drafts, resubmit items returned for revision, and manage saved records.",
      };
    case "supervisor":
      return {
        canEditDetails: false,
        canEditRatings: true,
        canSaveDraft: true,
        canSubmit: true,
        canApprove: false,
        canDeleteRecords: false,
        canSignOff: true,
        canPrint: true,
        bannerText:
          "Supervisor Access: Rate functional KPIs and behavioral goals, record competency gaps, and sign off.",
      };
    case "staff":
    default:
      return {
        canEditDetails: false,
        canEditRatings: false,
        canSaveDraft: false,
        canSubmit: false,
        canApprove: false,
        canDeleteRecords: false,
        canSignOff: true,
        canPrint: true,
        bannerText:
          "Staff Access: View your performance evaluation scores, rubric guide, and record your review discussion date.",
      };
  }
}

function getDefaultEvaluationData() {
  return {
    id: "",
    status: "draft",
    organizationName: "TCO, Inc.",
    employeeName: "",
    employeeId: "",
    position: "",
    dateHired: "",
    department: "",
    immediateSuperior: "",
    ratingPeriod: "",
    departmentHead: "",
    notedBy: "Jezemb Dale T. Arienza",
    notedByTitle: "General Manager",
    approvedBy: "Johnny U. Lu, DMD",
    approvedByTitle: "Executive Vice-President",
    approvedAt: "",
    approvedByActor: "",
    revisionNotes: "",
    revisionRequestedBy: "",
    revisionRequestedAt: "",
    evalType: "Probationary",
    probationStage: "Regularization",
    regularizationDate: "",
    otherEvalType: "",
    startDateEmployee: "",
    startDateSuperior: "",
    endDateEmployee: "",
    endDateSuperior: "",
    competencyGaps: "",
    correctiveMeasures: "",
    recommendation: "",
    functionalGoals: [
      {
        id: "fg-1",
        functionName: "",
        kpi: "",
        weight: 100,
        actualAchievement: "",
        comments: "",
        rating: 0,
      },
    ],
    behavioralAvg: 0,
    behavioralItems: DEFAULT_BEHAVIORAL_CRITERIA.map((item) => ({
      ...item,
      score: 0,
      remarks: "",
    })),
  };
}

function parseEmployeesFromXml(xmlString = "") {
  try {
    if (!String(xmlString || "").trim()) return [];
    const parser = new DOMParser();
    const doc = parser.parseFromString(xmlString, "application/xml");
    if (doc.querySelector("parsererror")) return [];

    return Array.from(doc.querySelectorAll("employee"))
      .map((node) => {
        const tagAttr =
          node.getAttribute("tag") ||
          node.getAttribute("role") ||
          node.querySelector("tag")?.textContent?.trim() ||
          node.querySelector("role")?.textContent?.trim() ||
          "";

        const superiorFlagText = (
          node.querySelector("isImmediateSuperior")?.textContent ||
          node.querySelector("immediateSuperiorFlag")?.textContent ||
          ""
        )
          .trim()
          .toLowerCase();

        const deptHeadFlagText = (
          node.querySelector("isDepartmentHead")?.textContent ||
          node.querySelector("departmentHeadFlag")?.textContent ||
          ""
        )
          .trim()
          .toLowerCase();

        return {
          employeeId:
            node.getAttribute("id") ||
            node.getAttribute("employeeId") ||
            node.querySelector("employeeId")?.textContent?.trim() ||
            node.querySelector("id")?.textContent?.trim() ||
            "",
          name:
            node.querySelector("name")?.textContent?.trim() ||
            node.querySelector("fullName")?.textContent?.trim() ||
            node.getAttribute("name") ||
            "",
          position: node.querySelector("position")?.textContent?.trim() || "",
          department: node.querySelector("department")?.textContent?.trim() || "",
          dateHired: node.querySelector("dateHired")?.textContent?.trim() || "",
          ratingPeriod: node.querySelector("ratingPeriod")?.textContent?.trim() || "",
          immediateSuperior:
            node.querySelector("immediateSuperior")?.textContent?.trim() || "",
          departmentHead: node.querySelector("departmentHead")?.textContent?.trim() || "",
          tag: tagAttr,
          isImmediateSuperior:
            superiorFlagText === "true" ||
            superiorFlagText === "1" ||
            /superior|supervisor|manager|lead/i.test(tagAttr),
          isDepartmentHead:
            deptHeadFlagText === "true" ||
            deptHeadFlagText === "1" ||
            /head|director|dept_head|department_head|manager/i.test(tagAttr),
        };
      })
      .filter((emp) => emp.name || emp.employeeId);
  } catch (err) {
    console.warn("Could not parse database.xml:", err);
    return [];
  }
}

function getCachedXmlEmployees() {
  try {
    const cachedXml = localStorage.getItem(DB_XML_CACHE_KEY) || "";
    return parseEmployeesFromXml(cachedXml);
  } catch {
    return [];
  }
}

async function loadDatabaseXmlEmployees() {
  const cached = getCachedXmlEmployees();

  for (const path of DB_XML_CANDIDATES) {
    try {
      const res = await fetch(path, { cache: "no-store" });
      if (!res.ok) continue;
      const xmlText = await res.text();
      const parsed = parseEmployeesFromXml(xmlText);
      if (parsed.length > 0) {
        try {
          localStorage.setItem(DB_XML_CACHE_KEY, xmlText);
        } catch {
          // Ignore storage quota errors
        }
        return parsed;
      }
    } catch {
      // Try next candidate path
    }
  }

  return cached;
}

function loadSavedRecords() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch (err) {
    console.warn("Could not load saved evaluation records:", err);
    return [];
  }
}

function persistRecord(record) {
  const existing = loadSavedRecords();
  const entry = {
    ...record,
    id: record.id || `PE-${Date.now()}`,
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

function deleteSavedDraftById(recordId) {
  const existing = loadSavedRecords();
  const target = existing.find((r) => r.id === recordId);
  if (!target || (target.status || "draft") !== "draft") {
    return false;
  }
  const updated = existing.filter((r) => r.id !== recordId);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  return true;
}

function deleteSavedRecordById(recordId) {
  const existing = loadSavedRecords();
  const exists = existing.some((r) => r.id === recordId);
  if (!exists) return false;
  const updated = existing.filter((r) => r.id !== recordId);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  return true;
}

function checkMark(isChecked) {
  return isChecked ? "&#10003;" : "&nbsp;";
}

function buildPrintableEvaluationHtml(record, totals, { defaultPaper = "a4" } = {}) {
  const safeBaseName = `PE_${(record.employeeName || "Evaluation").replace(/[^a-zA-Z0-9_-]/g, "_")}_${record.id || "Draft"}`;
  const selectedPaper = defaultPaper === "long_bond" ? "long_bond" : "a4";

  const isProb = record.evalType === "Probationary";
  const isAnnual = record.evalType === "Annual";
  const isOthers = record.evalType === "Others";

  const goals = Array.isArray(record.functionalGoals) ? record.functionalGoals : [];
  const totalWtScore = goals.reduce((sum, g) => {
    const w = (Number(g.weight) || 0) / 100;
    const r = Number(g.rating) || 0;
    return sum + w * r;
  }, 0);

  const functionalRowsHtml = Array.from({ length: Math.max(10, goals.length) }, (_, idx) => {
    const g = goals[idx] || {};
    const hasGoal = Boolean(g.kpi || g.functionName || Number(g.weight) || Number(g.rating));
    const weightDec = ((Number(g.weight) || 0) / 100).toFixed(2);
    const ratingNum = Number(g.rating) || 0;
    const wtScore = ((Number(g.weight) || 0) / 100) * ratingNum;
    const mark1 = hasGoal && ratingNum > 0 && ratingNum < 1.5 ? "&#10003;" : "";
    const mark2 = hasGoal && ratingNum >= 1.5 && ratingNum < 2.5 ? "&#10003;" : "";
    const mark3 = hasGoal && ratingNum >= 2.5 ? "&#10003;" : "";

    return `
      <tr>
        <td class="c">${idx + 1}</td>
        <td>${escapeHtml(g.functionName || "")}</td>
        <td>${escapeHtml(g.kpi || "")}</td>
        <td class="r">${hasGoal ? weightDec : ""}</td>
        <td class="r">${escapeHtml(g.actualAchievement || "")}</td>
        <td>${escapeHtml(g.comments || "")}</td>
        <td class="c">${mark1}</td>
        <td class="c">${mark2}</td>
        <td class="c">${mark3}</td>
        <td class="r">${hasGoal ? wtScore.toFixed(2) : ""}</td>
      </tr>`;
  }).join("");

  const behavioralItems =
    Array.isArray(record.behavioralItems) && record.behavioralItems.length
      ? record.behavioralItems
      : DEFAULT_BEHAVIORAL_CRITERIA.map((c) => ({ ...c, score: 0, remarks: "" }));

  const behavioralRowsHtml = behavioralItems
    .map((item) => {
      const scoreVal = Number(item.score) || 0;
      return `
        <tr>
          <td class="c"><strong>${escapeHtml(item.no)}</strong></td>
          <td><strong>${escapeHtml(item.value)}</strong></td>
          <td>
            <strong>${escapeHtml(item.factor)}</strong>
            <div class="sub-desc">${escapeHtml(item.description)}</div>
          </td>
          <td class="c"><strong>3</strong></td>
          <td>${escapeHtml(item.scale3)}</td>
          <td class="c" rowspan="3"><strong>${scoreVal > 0 ? scoreVal.toFixed(0) : ""}</strong></td>
          <td rowspan="3">${escapeHtml(item.remarks || "")}</td>
        </tr>
        <tr>
          <td class="c"><strong>2</strong></td>
          <td colspan="2" class="muted-cell">Standard / Meets Expectations</td>
          <td class="c"><strong>2</strong></td>
          <td>${escapeHtml(item.scale2)}</td>
        </tr>
        <tr>
          <td class="c"><strong>1</strong></td>
          <td colspan="2" class="muted-cell">Below Expectations</td>
          <td class="c"><strong>1</strong></td>
          <td>${escapeHtml(item.scale1)}</td>
        </tr>`;
    })
    .join("");

  const behavioralAvg = Number(record.behavioralAvg) || 0;
  const behavioralWeighted30 = Number((behavioralAvg * 0.3).toFixed(2));
  const statusLabel = String(record.status || "draft").toUpperCase();
  const approvalMeta =
    record.status === "approved"
      ? `Approved by ${record.approvedByActor || record.approvedBy || "Upper Management"} on ${record.approvedAt || record.updatedAt || "—"}`
      : record.status === "returned"
        ? `Returned for Revision by ${record.revisionRequestedBy || "Upper Management"} on ${record.revisionRequestedAt || record.updatedAt || "—"} — ${record.revisionNotes || ""}`
        : `Status: ${statusLabel}`;

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>${escapeHtml(safeBaseName)}</title>
  <style id="peSheetPageRule">
    @page { size: A4 portrait; margin: 10mm; }
  </style>
  <style>
    * { box-sizing: border-box; }
    body {
      margin: 0;
      padding: 18px;
      background: #e5e7eb;
      font-family: Arial, Helvetica, sans-serif;
      color: #111827;
      font-size: 10.5px;
    }
    .pe-export-toolbar {
      max-width: 920px;
      margin: 0 auto 14px;
      padding: 10px 14px;
      background: #ffffff;
      border: 1px solid #cbd5e1;
      border-radius: 6px;
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 10px;
      font-size: 12.5px;
    }
    .pe-export-toolbar label {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      font-weight: 600;
    }
    .pe-export-toolbar select,
    .pe-export-toolbar button {
      padding: 6px 12px;
      border-radius: 5px;
      border: 1px solid #cbd5e1;
      background: #ffffff;
      color: #111827;
      font-weight: 600;
      cursor: pointer;
    }
    .pe-export-toolbar button.primary {
      background: #1e3a8a;
      border-color: #1e3a8a;
      color: #ffffff;
    }
    .pe-workbook {
      max-width: 920px;
      margin: 0 auto;
    }
    .pe-page {
      background: #ffffff;
      border: 1px solid #111827;
      padding: 16px 18px;
      margin-bottom: 18px;
      page-break-after: always;
      break-after: page;
    }
    .pe-page:last-child {
      page-break-after: auto;
      break-after: auto;
      margin-bottom: 0;
    }
    table.pe-sheet {
      width: 100%;
      border-collapse: collapse;
      table-layout: fixed;
    }
    table.pe-sheet th,
    table.pe-sheet td {
      border: 1px solid #111827;
      padding: 4px 6px;
      vertical-align: top;
      word-wrap: break-word;
    }
    .hdr-fill { background: #dbeafe; font-weight: 700; text-transform: uppercase; }
    .sub-fill { background: #f3f4f6; font-weight: 700; }
    .c { text-align: center; }
    .r { text-align: right; }
    .chk {
      display: inline-block;
      width: 13px;
      height: 13px;
      line-height: 11px;
      text-align: center;
      border: 1px solid #111827;
      margin-right: 4px;
      font-size: 10px;
      font-weight: 700;
    }
    .sub-desc { font-size: 9px; color: #374151; margin-top: 2px; }
    .muted-cell { color: #6b7280; font-style: italic; font-size: 9px; }
    .gap-box { height: 14px; }
    .section-title {
      margin: 10px 0 4px;
      font-size: 11px;
      font-weight: 700;
      text-transform: uppercase;
      background: #e5e7eb;
      border: 1px solid #111827;
      padding: 4px 6px;
    }
    .narrative-panel {
      min-height: 190px;
      white-space: pre-wrap;
      line-height: 1.45;
    }
    .rec-panel {
      border: 1px solid #111827;
      min-height: 130px;
      padding: 8px 10px;
      white-space: pre-wrap;
      line-height: 1.45;
    }
    .sig-grid {
      width: 100%;
      border-collapse: collapse;
      margin-top: 38px;
    }
    .sig-grid td {
      width: 50%;
      text-align: center;
      padding: 6px 14px;
      vertical-align: bottom;
    }
    .sig-line {
      border-top: 1px solid #111827;
      padding-top: 4px;
      font-weight: 700;
    }
    .verify-stamp {
      margin-top: 14px;
      font-size: 9.5px;
      color: #374151;
      border-top: 1px dashed #6b7280;
      padding-top: 6px;
    }
    @media print {
      body { background: #ffffff; padding: 0; }
      .pe-export-toolbar { display: none !important; }
      .pe-workbook { max-width: none; width: 100%; }
      .pe-page { border: none; padding: 0; margin: 0; }
    }
  </style>
</head>
<body>
  <div class="pe-export-toolbar">
    <label for="pePaperFormatSelect">
      Paper Size:
      <select id="pePaperFormatSelect">
        <option value="a4" ${selectedPaper === "a4" ? "selected" : ""}>A4 (Default)</option>
        <option value="long_bond" ${selectedPaper === "long_bond" ? "selected" : ""}>Long Bond (8.5&quot; &times; 13&quot;)</option>
      </select>
    </label>
    <button type="button" class="primary" id="pePrintDocumentBtn">Print / Save as PDF</button>
    <button type="button" id="peExportDocBtn">Export Word (.doc)</button>
    <button type="button" id="peExportXlsBtn">Export Excel (.xls)</button>
  </div>

  <div id="peDocumentSheet" class="pe-workbook">
    <section class="pe-page">
      <table class="pe-sheet">
        <tbody>
          <tr>
            <td colspan="6" class="hdr-fill c" style="font-size:13px;padding:7px;">
              EMPLOYEE PERFORMANCE EVALUATION (PE - PAGE 1)
            </td>
            <td colspan="2" class="sub-fill c">TYPE OF EVALUATION</td>
          </tr>
          <tr>
            <td class="sub-fill" style="width:15%;">NAME OF EMPLOYEE</td>
            <td style="width:19%;"><strong>${escapeHtml(record.employeeName || "—")}</strong></td>
            <td class="sub-fill" style="width:15%;">EMPLOYER ID NO.</td>
            <td style="width:13%;">${escapeHtml(record.employeeId || "—")}</td>
            <td class="sub-fill" style="width:11%;">DEPT.</td>
            <td style="width:9%;">${escapeHtml(record.department || "—")}</td>
            <td colspan="2" rowspan="4">
              <div><span class="chk">${checkMark(isProb)}</span><strong>Probationary</strong></div>
              <div style="margin-left:14px;margin-top:3px;"><span class="chk">${checkMark(isProb && record.probationStage === "1st Month")}</span>1st Month</div>
              <div style="margin-left:14px;"><span class="chk">${checkMark(isProb && record.probationStage === "3rd Month")}</span>3rd Month</div>
              <div style="margin-left:14px;"><span class="chk">${checkMark(isProb && record.probationStage === "5th Month")}</span>5th Month</div>
              <div style="margin-left:14px;"><span class="chk">${checkMark(isProb && record.probationStage === "Regularization")}</span>Regularization: ${escapeHtml(formatMmDdYy(record.regularizationDate) || "____")}</div>
              <div style="margin-top:4px;"><span class="chk">${checkMark(isAnnual)}</span><strong>Annual</strong></div>
              <div style="margin-top:3px;"><span class="chk">${checkMark(isOthers)}</span><strong>Others:</strong> ${escapeHtml(record.otherEvalType || "____")}</div>
            </td>
          </tr>
          <tr>
            <td class="sub-fill">POSITION</td>
            <td>${escapeHtml(record.position || "—")}</td>
            <td class="sub-fill">DATE HIRED</td>
            <td>${escapeHtml(formatMmDdYy(record.dateHired) || "—")}</td>
            <td class="sub-fill">SUPERIOR</td>
            <td>${escapeHtml(record.immediateSuperior || "—")}</td>
          </tr>
          <tr>
            <td class="sub-fill">RATING PERIOD</td>
            <td>${escapeHtml(record.ratingPeriod || "—")}</td>
            <td class="sub-fill">DEPT. HEAD</td>
            <td colspan="3">${escapeHtml(record.departmentHead || "—")}</td>
          </tr>
          <tr>
            <td class="sub-fill">NOTED BY</td>
            <td colspan="2">${escapeHtml(record.notedBy || "—")} (${escapeHtml(record.notedByTitle || "General Manager")})</td>
            <td class="sub-fill">APPROVED BY</td>
            <td colspan="2">${escapeHtml(record.approvedBy || "—")} (${escapeHtml(record.approvedByTitle || "Executive Vice-President")})</td>
          </tr>
        </tbody>
      </table>

      <div class="gap-box"></div>

      <table class="pe-sheet">
        <tbody>
          <tr>
            <td class="sub-fill" style="width:22%;">PERFORMANCE EVALUATION</td>
            <td colspan="3">Is one formal and systematic tool in assessing how well a Team Member performs in his job based on Vision, Mission and Values of ${escapeHtml(record.organizationName || "TCO, Inc.")}.</td>
          </tr>
          <tr>
            <td colspan="2" class="sub-fill">PROCEDURAL GUIDELINES (1–6)</td>
            <td colspan="2" class="sub-fill">SCORE MATRIX &amp; GUIDELINES (7–15)</td>
          </tr>
          <tr>
            <td colspan="2" style="line-height:1.45;">
              <div>1. The PE shall apply to all employees of ${escapeHtml(record.organizationName || "TCO, Inc.")}.</div>
              <div>2. TM shall be rated by his Immediate Superior/s (Exec. Comm., GM, Dept. Heads, Supervisors).</div>
              <div>3. KPIs follow SMART: Specific, Measurable, Attainable, Realistic, Time-Bound.</div>
              <div>4. KPIs shall be given corresponding weight percentages.</div>
              <div>5. Rating Scale: <strong>3</strong> = Exceeds (100%+), <strong>2</strong> = Meets (85–99%), <strong>1</strong> = Does Not Meet (84% &amp; below).</div>
              <div>6. Overall Rating: <strong>70%</strong> Functional + <strong>30%</strong> Behavioral.</div>
            </td>
            <td colspan="2" style="padding:0;">
              <table class="pe-sheet" style="border:none;">
                <thead>
                  <tr>
                    <th class="sub-fill">Score Range</th>
                    <th class="sub-fill">Rating</th>
                    <th class="sub-fill">Semester</th>
                    <th class="sub-fill">Coverage</th>
                    <th class="sub-fill">HR Submission</th>
                  </tr>
                </thead>
                <tbody>
                  <tr><td class="c">2.51 - 3.0</td><td>Outstanding</td><td class="c">First</td><td class="c">Jan - Jun</td><td>2nd Wk Jul</td></tr>
                  <tr><td class="c">2.01 - 2.5</td><td>Very Satisfactory</td><td class="c">Second</td><td class="c">Jul - Dec</td><td>2nd Wk Jan</td></tr>
                  <tr><td class="c">1.51 - 2.0</td><td>Satisfactory</td><td colspan="3" style="font-size:9px;">7–15. Match score, document gaps, sign &amp; endorse to HR.</td></tr>
                  <tr><td class="c">1.01 - 1.50</td><td>Fair</td><td colspan="3" style="font-size:9px;">Annual rating = average of two semestral scores.</td></tr>
                  <tr><td class="c">1.0 Below</td><td>Needs Improvement</td><td colspan="3" style="font-size:9px;">Required document for personnel movement.</td></tr>
                </tbody>
              </table>
            </td>
          </tr>
        </tbody>
      </table>

      <div class="gap-box"></div>

      <table class="pe-sheet">
        <thead>
          <tr>
            <th colspan="2" class="sub-fill">Start of Rating Period — Discussed with:</th>
            <th colspan="2" class="sub-fill">End of Rating Period — Discussed with:</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td style="width:32%;"><strong>Employee:</strong> ${escapeHtml(record.employeeName || "—")}</td>
            <td style="width:18%;"><strong>Date:</strong> ${escapeHtml(formatMmDdYy(record.startDateEmployee) || "________")}</td>
            <td style="width:32%;"><strong>Employee:</strong> ${escapeHtml(record.employeeName || "—")}</td>
            <td style="width:18%;"><strong>Date:</strong> ${escapeHtml(formatMmDdYy(record.endDateEmployee) || "________")}</td>
          </tr>
          <tr>
            <td><strong>Immediate Superior:</strong> ${escapeHtml(record.immediateSuperior || "—")}</td>
            <td><strong>Date:</strong> ${escapeHtml(formatMmDdYy(record.startDateSuperior) || "________")}</td>
            <td><strong>Immediate Superior:</strong> ${escapeHtml(record.immediateSuperior || "—")}</td>
            <td><strong>Date:</strong> ${escapeHtml(formatMmDdYy(record.endDateSuperior) || "________")}</td>
          </tr>
        </tbody>
      </table>

      <div class="gap-box"></div>

      <table class="pe-sheet">
        <thead>
          <tr>
            <th class="hdr-fill c">FUNCTIONAL (70%)</th>
            <th class="hdr-fill c">BEHAVIORAL (30%)</th>
            <th class="hdr-fill c">OVERALL (100%)</th>
            <th class="hdr-fill c">RATING BAND</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td class="c" style="font-size:13px;"><strong>${totals.functionalPart.toFixed(2)}</strong></td>
            <td class="c" style="font-size:13px;"><strong>${totals.behavioralPart.toFixed(2)}</strong></td>
            <td class="c" style="font-size:14px;"><strong>${totals.overall.toFixed(2)}</strong></td>
            <td class="c" style="font-size:13px;"><strong>${escapeHtml(totals.band)}</strong></td>
          </tr>
        </tbody>
      </table>
    </section>

    <section class="pe-page">
      <table class="pe-sheet" style="margin-bottom:8px;">
        <tbody>
          <tr>
            <td class="sub-fill" style="width:15%;">DEPARTMENT</td>
            <td style="width:40%;">${escapeHtml(record.department || "—")}</td>
            <td class="sub-fill" style="width:15%;">POSITION</td>
            <td style="width:30%;">${escapeHtml(record.position || "—")}</td>
          </tr>
        </tbody>
      </table>

      <table class="pe-sheet">
        <thead>
          <tr>
            <th class="sub-fill c" rowspan="2" style="width:4%;">NO</th>
            <th class="sub-fill" rowspan="2" style="width:18%;">FUNCTIONS</th>
            <th class="sub-fill" rowspan="2" style="width:22%;">KPI</th>
            <th class="sub-fill r" rowspan="2" style="width:7%;">WEIGHT</th>
            <th class="sub-fill r" rowspan="2" style="width:10%;">ACTUAL ACHIEVEMENT</th>
            <th class="sub-fill" rowspan="2" style="width:17%;">COMMENTS</th>
            <th class="sub-fill c" colspan="3" style="width:12%;">RATING</th>
            <th class="sub-fill r" rowspan="2" style="width:10%;">WT. SCORE</th>
          </tr>
          <tr>
            <th class="sub-fill c">1</th>
            <th class="sub-fill c">2</th>
            <th class="sub-fill c">3</th>
          </tr>
        </thead>
        <tbody>
          ${functionalRowsHtml}
          <tr>
            <td colspan="9" class="sub-fill r">TOTAL WEIGHT SCORE</td>
            <td class="r"><strong>${totalWtScore.toFixed(2)}</strong></td>
          </tr>
        </tbody>
      </table>
    </section>

    <section class="pe-page">
      <table class="pe-sheet">
        <thead>
          <tr>
            <th class="hdr-fill c" colspan="3" style="width:43%;">CORE VALUES &amp; FACTORS</th>
            <th class="hdr-fill c" colspan="2" style="width:34%;">RATING SCALE</th>
            <th class="hdr-fill c" style="width:8%;">ACTUAL SCORE</th>
            <th class="hdr-fill" style="width:15%;">COMMENTS / REMARKS / INCIDENTS TO JUSTIFY RATING</th>
          </tr>
        </thead>
        <tbody>
          ${behavioralRowsHtml}
          <tr>
            <td colspan="5" class="sub-fill r">TOTAL (Average &times; 30%)</td>
            <td class="c"><strong>${behavioralAvg.toFixed(2)}</strong></td>
            <td><strong>${behavioralWeighted30.toFixed(2)}</strong></td>
          </tr>
        </tbody>
      </table>
    </section>

    <section class="pe-page">
      <div class="section-title">AREAS OF IMPROVEMENT</div>
      <table class="pe-sheet">
        <thead>
          <tr>
            <th class="sub-fill" style="width:50%;">FUNCTIONAL</th>
            <th class="sub-fill" style="width:50%;">BEHAVIORAL</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td><div class="narrative-panel">${escapeHtml(record.competencyGaps || "None recorded.")}</div></td>
            <td><div class="narrative-panel">${escapeHtml(record.correctiveMeasures || "None recorded.")}</div></td>
          </tr>
        </tbody>
      </table>

      <div class="section-title" style="margin-top:16px;">RECOMMENDATION</div>
      <div class="rec-panel">${escapeHtml(record.recommendation || "For regularization / endorsement.")}</div>

      <table class="sig-grid">
        <tbody>
          <tr>
            <td>
              <div class="sig-line">${escapeHtml(record.immediateSuperior || "___________________________")}</div>
              <div class="sub-desc">Rater / Immediate Superior — Name &amp; Signature / Date</div>
            </td>
            <td>
              <div class="sig-line">${escapeHtml(record.employeeName || "___________________________")}</div>
              <div class="sub-desc">Ratee / Team Member — Name &amp; Signature / Date</div>
            </td>
          </tr>
        </tbody>
      </table>

      <div class="verify-stamp">
        Record ID: <strong>${escapeHtml(record.id || "UNSAVED")}</strong> · ${escapeHtml(approvalMeta)}
      </div>
    </section>
  </div>

  <script>
    const paperSelect = document.getElementById("pePaperFormatSelect");
    const pageRuleEl = document.getElementById("peSheetPageRule");
    const sheetEl = document.getElementById("peDocumentSheet");

    function applySheetPaper(mode) {
      if (mode === "long_bond") {
        pageRuleEl.textContent = "@page { size: 8.5in 13in; margin: 10mm; }";
      } else {
        pageRuleEl.textContent = "@page { size: A4 portrait; margin: 10mm; }";
      }
    }

    function downloadSheet(filename, mimeType) {
      const sheetHtml =
        "<!DOCTYPE html><html><head><meta charset=\\"UTF-8\\"></head><body>" +
        sheetEl.outerHTML +
        "</body></html>";
      const blob = new Blob([sheetHtml], { type: mimeType });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 400);
    }

    applySheetPaper(${safeInlineScriptJson(selectedPaper)});
    paperSelect.addEventListener("change", (e) => applySheetPaper(e.target.value));
    document.getElementById("pePrintDocumentBtn").addEventListener("click", () => {
      applySheetPaper(paperSelect.value);
      window.print();
    });
    document.getElementById("peExportDocBtn").addEventListener("click", () => {
      downloadSheet(${safeInlineScriptJson(`${safeBaseName}.doc`)}, "application/msword;charset=utf-8");
    });
    document.getElementById("peExportXlsBtn").addEventListener("click", () => {
      downloadSheet(${safeInlineScriptJson(`${safeBaseName}.xls`)}, "application/vnd.ms-excel;charset=utf-8");
    });
  </script>
</body>
</html>`;
}

function openDocumentSheetPreview(record, totals, defaultPaper = "a4") {
  const html = buildPrintableEvaluationHtml(record, totals, { defaultPaper });
  const blob = new Blob([html], { type: "text/html;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const win = window.open(url, "_blank", "noopener,noreferrer");
  if (!win) {
    window.location.href = url;
  }
  setTimeout(() => URL.revokeObjectURL(url), 60000);
}

export function initEvaluationFormPage({
  containerEl = document.getElementById("mainContent"),
  user = getCurrentSessionUser(),
} = {}) {
  if (!containerEl) {
    console.error("initEvaluationFormPage: containerEl (#mainContent) not found.");
    return;
  }

  const perms = getRolePermissions(user?.role);
  let state = getDefaultEvaluationData();
  let xmlEmployees = getCachedXmlEmployees();

  containerEl.innerHTML = `
    <div class="pe-layout">
      <header class="pe-top-header">
        <div>
          <p class="pe-kicker">Performance Evaluation (PE)</p>
          <h1 class="pe-title">Employee Performance Evaluation Form</h1>
          <p class="pe-subtitle">
            Formal assessment of Team Member performance based on organizational Vision, Mission, and Values.
          </p>
          <div class="pe-mode-banner">${escapeHtml(perms.bannerText)}</div>
        </div>
      </header>

      <section class="pe-card pe-search-top-card" id="peEmployeeSearchCard">
        <div class="pe-field">
          <label for="peEmployeeSearchInput">Search Employee from database.xml (Name or ID)</label>
          <input
            id="peEmployeeSearchInput"
            type="search"
            placeholder="Start typing employee name or ID to see suggestions..."
            autocomplete="off"
          />
          <div id="peEmployeeSearchResults" class="pe-search-results"></div>
        </div>
      </section>

      <div class="pe-content-columns">
        <section class="pe-main-col">
          <form id="peForm" class="pe-card">
            <h2 class="pe-section-title">Page 1 — Employee, Signatories &amp; Evaluation Information</h2>

            <div class="pe-grid-2">
              <div class="pe-field">
                <label for="peOrganizationName">Organization Name (Page 1)</label>
                <input id="peOrganizationName" name="organizationName" type="text" placeholder="TCO, Inc." />
              </div>
              <div class="pe-field">
                <label for="peApprovedByTitle">Approver Title (Page 1)</label>
                <input id="peApprovedByTitle" name="approvedByTitle" type="text" placeholder="Executive Vice-President" />
              </div>

              <div class="pe-field">
                <label for="peEmployeeName">Name of Employee</label>
                <input id="peEmployeeName" name="employeeName" type="text" required />
              </div>
              <div class="pe-field">
                <label for="peEmployeeId">Employer / Employee ID Number</label>
                <input id="peEmployeeId" name="employeeId" type="text" required />
              </div>

              <div class="pe-field">
                <label for="pePosition">Position</label>
                <input id="pePosition" name="position" type="text" required />
              </div>
              <div class="pe-field">
                <label for="peDateHired">Date Hired</label>
                <input id="peDateHired" name="dateHired" type="date" required />
              </div>

              <div class="pe-field">
                <label for="peDepartment">Department</label>
                <input id="peDepartment" name="department" type="text" required />
              </div>
              <div class="pe-field">
                <label for="peImmediateSuperior">Immediate Superior</label>
                <input
                  id="peImmediateSuperior"
                  name="immediateSuperior"
                  type="text"
                  list="peImmediateSuperiorList"
                  placeholder="Type or select Immediate Superior..."
                  autocomplete="off"
                  required
                />
                <datalist id="peImmediateSuperiorList"></datalist>
                <div id="peImmediateSuperiorSuggestions" class="pe-field-suggestions"></div>
              </div>

              <div class="pe-field">
                <label for="peRatingPeriod">Rating Period (mm/dd/yy-mm/dd/yy)</label>
                <input
                  id="peRatingPeriod"
                  name="ratingPeriod"
                  type="text"
                  placeholder="mm/dd/yy-mm/dd/yy"
                  required
                />
              </div>
              <div class="pe-field">
                <label for="peDepartmentHead">Department Head</label>
                <input
                  id="peDepartmentHead"
                  name="departmentHead"
                  type="text"
                  list="peDepartmentHeadList"
                  placeholder="Type or select Department Head..."
                  autocomplete="off"
                  required
                />
                <datalist id="peDepartmentHeadList"></datalist>
                <div id="peDepartmentHeadSuggestions" class="pe-field-suggestions"></div>
              </div>
            </div>

            <div class="pe-eval-type-box">
              <span class="pe-group-label">Type of Evaluation</span>
              <div class="pe-radio-row">
                <label class="pe-check">
                  <input type="radio" name="evalType" value="Probationary" />
                  <span>Probationary</span>
                </label>
                <label class="pe-check">
                  <input type="radio" name="evalType" value="Annual" />
                  <span>Annual</span>
                </label>
                <label class="pe-check">
                  <input type="radio" name="evalType" value="Others" />
                  <span>Others</span>
                </label>
              </div>

              <div class="pe-sub-options" id="peProbationBox">
                <span class="pe-sub-label">Probationary Stage:</span>
                <label class="pe-check"><input type="radio" name="probationStage" value="1st Month" /> 1st Month</label>
                <label class="pe-check"><input type="radio" name="probationStage" value="3rd Month" /> 3rd Month</label>
                <label class="pe-check"><input type="radio" name="probationStage" value="5th Month" /> 5th Month</label>
                <label class="pe-check">
                  <input type="radio" name="probationStage" value="Regularization" /> Regularization
                  <input type="text" name="regularizationDate" id="peRegularizationDate" class="pe-inline-input" placeholder="mm/dd/yy" />
                </label>
              </div>

              <div class="pe-sub-options pe-hidden" id="peOthersBox">
                <label for="peOtherEvalType">Other Evaluation Type:</label>
                <input id="peOtherEvalType" name="otherEvalType" type="text" placeholder="Specify evaluation type" />
              </div>
            </div>

            <div class="pe-goals-section">
              <div class="pe-goals-header">
                <h2 class="pe-section-title">Page 2 — Functional Goals &amp; KPI Details (70%)</h2>
                ${perms.canEditRatings ? `<button type="button" class="btn-secondary btn-sm" id="peAddKpiBtn">+ Add KPI Row</button>` : ""}
              </div>
              <div id="peKpiList" class="pe-kpi-list"></div>
            </div>

            <div class="pe-goals-section">
              <div class="pe-goals-header">
                <h2 class="pe-section-title">Page 3 — Behavioral / Core Values Criteria (30%)</h2>
                <button type="button" class="btn-secondary btn-sm" id="peSyncBehavioralAvgBtn">Calc Avg from Criteria</button>
              </div>
              <div id="peBehavioralList" class="pe-behavioral-list"></div>
              <div class="pe-field pe-mt-sm">
                <label for="peBehavioralAvg">Behavioral Goals Average Score (1.00 - 3.00)</label>
                <input id="peBehavioralAvg" name="behavioralAvg" type="number" step="0.01" min="0" max="3" />
              </div>
            </div>

            <div class="pe-final-rating" aria-live="polite">
              <div class="pe-rating-col">
                <span class="pe-rating-label">FUNCTIONAL (70%)</span>
                <strong class="pe-rating-value" id="peFunctionalOut">0.00</strong>
              </div>
              <div class="pe-rating-col">
                <span class="pe-rating-label">BEHAVIORAL (30%)</span>
                <strong class="pe-rating-value" id="peBehavioralOut">0.00</strong>
              </div>
              <div class="pe-rating-col pe-rating-highlight">
                <span class="pe-rating-label">OVERALL (100%)</span>
                <strong class="pe-rating-value" id="peOverallOut">0.00</strong>
                <span class="pe-rating-band" id="peBandOut">—</span>
              </div>
            </div>

            <h2 class="pe-section-title pe-mt">Page 4 — Areas of Improvement &amp; Recommendation</h2>
            <div class="pe-grid-2">
              <div class="pe-field">
                <label for="peCompetencyGaps">Functional Areas of Improvement / Competency Gaps</label>
                <textarea id="peCompetencyGaps" name="competencyGaps" rows="3" placeholder="Document functional competency gaps..."></textarea>
              </div>
              <div class="pe-field">
                <label for="peCorrectiveMeasures">Behavioral Areas of Improvement &amp; Corrective Measures</label>
                <textarea id="peCorrectiveMeasures" name="correctiveMeasures" rows="3" placeholder="Document behavioral improvement areas..."></textarea>
              </div>
            </div>

            <div class="pe-field pe-mt-sm">
              <label for="peRecommendation">Recommendation</label>
              <textarea id="peRecommendation" name="recommendation" rows="2" placeholder="e.g., Ok for regularization."></textarea>
            </div>

            <div class="pe-signoffs">
              <div class="pe-signoff-card">
                <h3>Start of Rating Period — Discussed With</h3>
                <div class="pe-grid-2">
                  <div class="pe-field">
                    <label>Name of Employee</label>
                    <input type="text" class="pe-sync-emp" readonly />
                  </div>
                  <div class="pe-field">
                    <label for="peStartEmpDate">Date (Employee) (mm/dd/yy)</label>
                    <input id="peStartEmpDate" name="startDateEmployee" type="text" placeholder="mm/dd/yy" />
                  </div>
                  <div class="pe-field">
                    <label>Name of Immediate Superior</label>
                    <input type="text" class="pe-sync-sup" readonly />
                  </div>
                  <div class="pe-field">
                    <label for="peStartSupDate">Date (Immediate Superior) (mm/dd/yy)</label>
                    <input id="peStartSupDate" name="startDateSuperior" type="text" placeholder="mm/dd/yy" />
                  </div>
                </div>
              </div>

              <div class="pe-signoff-card">
                <h3>End of Rating Period — Discussed With</h3>
                <div class="pe-grid-2">
                  <div class="pe-field">
                    <label>Name of Employee</label>
                    <input type="text" class="pe-sync-emp" readonly />
                  </div>
                  <div class="pe-field">
                    <label for="peEndEmpDate">Date (Employee) (mm/dd/yy)</label>
                    <input id="peEndEmpDate" name="endDateEmployee" type="text" placeholder="mm/dd/yy" />
                  </div>
                  <div class="pe-field">
                    <label>Name of Immediate Superior</label>
                    <input type="text" class="pe-sync-sup" readonly />
                  </div>
                  <div class="pe-field">
                    <label for="peEndSupDate">Date (Immediate Superior) (mm/dd/yy)</label>
                    <input id="peEndSupDate" name="endDateSuperior" type="text" placeholder="mm/dd/yy" />
                  </div>
                </div>
              </div>
            </div>

            <div class="pe-approvals pe-grid-2">
              <div class="pe-approval-box">
                <span class="pe-small-label">Noted by:</span>
                <strong id="peNotedBy"></strong>
                <span class="pe-muted" id="peNotedByTitle"></span>
              </div>
              <div class="pe-approval-box">
                <span class="pe-small-label">Approved by:</span>
                <strong id="peApprovedBy"></strong>
                <span class="pe-muted" id="peApprovedBySub">Authorized Approver</span>
                <div class="pe-muted" id="peApprovalStamp"></div>
              </div>
            </div>

            <div id="peRevisionNotice" class="pe-status-toast pe-hidden" role="alert"></div>
            <div id="peStatusMessage" class="pe-status-toast pe-hidden" role="status"></div>
          </form>
        </section>

        <aside class="pe-side-col">
          <div class="pe-card">
            <h2 class="pe-section-title">Score Matrix</h2>
            <table class="pe-table">
              <thead>
                <tr><th>Score Range</th><th>Rating</th></tr>
              </thead>
              <tbody>
                <tr><td>2.51 - 3.0</td><td>Outstanding</td></tr>
                <tr><td>2.01 - 2.5</td><td>Very Satisfactory</td></tr>
                <tr><td>1.51 - 2.0</td><td>Satisfactory</td></tr>
                <tr><td>1.01 - 1.50</td><td>Fair</td></tr>
                <tr><td>1.0 Below</td><td>Needs Improvement</td></tr>
              </tbody>
            </table>
          </div>

          <div class="pe-card">
            <h2 class="pe-section-title">Rating Scale &amp; Schedule</h2>
            <ul class="pe-list">
              <li><strong>3 — Exceeds:</strong> 100% &amp; above achievement</li>
              <li><strong>2 — Meets:</strong> 85% - 99% achievement</li>
              <li><strong>1 — Does Not Meet:</strong> 84% &amp; below achievement</li>
              <li><strong>1st Sem (Jan - Jun):</strong> 4th Wk Jun - 1st Wk Jul · HR: 2nd Wk Jul</li>
              <li><strong>2nd Sem (Jul - Dec):</strong> 4th Wk Dec - 1st Wk Jan · HR: 2nd Wk Jan</li>
            </ul>
          </div>

          <div class="pe-card" id="peEndOfDayActionsCard">
            <h2 class="pe-section-title">End of Day Actions</h2>
            <div class="pe-actions pe-end-actions">
              ${perms.canPrint ? `<button type="button" class="btn-secondary" id="pePrintPdfBtn">Print / Save PDF</button>` : ""}
              ${perms.canSaveDraft ? `<button type="button" class="btn-secondary" id="peSaveDraftBtn">Save Draft</button>` : ""}
              ${perms.canSubmit ? `<button type="button" class="btn-primary" id="peSubmitBtn">Submit Evaluation</button>` : ""}
              ${perms.canApprove ? `<button type="button" class="btn-secondary" id="peRequestRevisionBtn">Return for Revision</button>` : ""}
              ${perms.canApprove ? `<button type="button" class="btn-primary" id="peApproveBtn">Approve Evaluation</button>` : ""}
              ${!perms.canSubmit && perms.canSignOff ? `<button type="button" class="btn-primary" id="peAcknowledgeBtn">Save Review Date</button>` : ""}
            </div>
          </div>

          <div class="pe-card">
            <h2 class="pe-section-title">Saved Drafts &amp; Submissions</h2>
            <div class="pe-field pe-mt-sm" style="margin-bottom:10px;">
              <input
                id="peSavedSearchInput"
                type="search"
                placeholder="Search by employee, ID, status, or score..."
                autocomplete="off"
              />
            </div>
            <div id="peSavedList" class="pe-saved-list"></div>
          </div>
        </aside>
      </div>
    </div>
  `;

  const formEl = containerEl.querySelector("#peForm");
  const kpiListEl = containerEl.querySelector("#peKpiList");
  const behavioralListEl = containerEl.querySelector("#peBehavioralList");
  const behavioralInput = containerEl.querySelector("#peBehavioralAvg");
  const statusToast = containerEl.querySelector("#peStatusMessage");
  const revisionNoticeEl = containerEl.querySelector("#peRevisionNotice");
  const savedSearchInput = containerEl.querySelector("#peSavedSearchInput");
  const savedListEl = containerEl.querySelector("#peSavedList");
  const employeeSearchInput = containerEl.querySelector("#peEmployeeSearchInput");
  const employeeSearchResultsEl = containerEl.querySelector("#peEmployeeSearchResults");
  const immediateSuperiorInput = containerEl.querySelector("#peImmediateSuperior");
  const immediateSuperiorDatalist = containerEl.querySelector("#peImmediateSuperiorList");
  const immediateSuperiorSuggestionsEl = containerEl.querySelector("#peImmediateSuperiorSuggestions");
  const departmentHeadInput = containerEl.querySelector("#peDepartmentHead");
  const departmentHeadDatalist = containerEl.querySelector("#peDepartmentHeadList");
  const departmentHeadSuggestionsEl = containerEl.querySelector("#peDepartmentHeadSuggestions");

  function showToast(text) {
    if (!statusToast) return;
    statusToast.textContent = text;
    statusToast.classList.remove("pe-hidden");
  }

  function getTaggedCandidates(roleKind) {
    const seen = new Map();
    const saved = loadSavedRecords();

    xmlEmployees.forEach((emp) => {
      const tagLower = String(emp.tag || "").toLowerCase();
      const matchesRole =
        roleKind === "superior"
          ? Boolean(emp.isImmediateSuperior) ||
            tagLower.includes("immediate_superior") ||
            tagLower.includes("superior") ||
            tagLower.includes("supervisor")
          : Boolean(emp.isDepartmentHead) ||
            tagLower.includes("department_head") ||
            tagLower.includes("dept_head") ||
            tagLower.includes("head");

      if (matchesRole && emp.name) {
        seen.set(emp.name.trim().toLowerCase(), {
          name: emp.name.trim(),
          employeeId: emp.employeeId || "",
          department: emp.department || "",
          tag: emp.tag || (roleKind === "superior" ? "Immediate Superior" : "Department Head"),
        });
      }
    });

    saved.forEach((rec) => {
      const val = roleKind === "superior" ? rec.immediateSuperior : rec.departmentHead;
      if (val && String(val).trim()) {
        const key = String(val).trim().toLowerCase();
        if (!seen.has(key)) {
          seen.set(key, {
            name: String(val).trim(),
            employeeId: "",
            department: rec.department || "",
            tag: roleKind === "superior" ? "Immediate Superior" : "Department Head",
          });
        }
      }
    });

    return Array.from(seen.values());
  }

  function renderRoleSuggestions(roleKind, queryText = "") {
    const isSuperior = roleKind === "superior";
    const listEl = isSuperior ? immediateSuperiorDatalist : departmentHeadDatalist;
    const boxEl = isSuperior ? immediateSuperiorSuggestionsEl : departmentHeadSuggestionsEl;

    const allCandidates = getTaggedCandidates(roleKind);
    if (listEl) {
      listEl.innerHTML = allCandidates
        .map((item) => `<option value="${escapeAttr(item.name)}"></option>`)
        .join("");
    }

    if (!boxEl || !perms.canEditDetails) {
      if (boxEl) boxEl.innerHTML = "";
      return;
    }

    const q = String(queryText || "").trim().toLowerCase();
    const matches = allCandidates.filter(
      (item) =>
        !q ||
        item.name.toLowerCase().includes(q) ||
        String(item.employeeId || "").toLowerCase().includes(q) ||
        String(item.tag || "").toLowerCase().includes(q)
    );

    if (!matches.length) {
      boxEl.innerHTML = "";
      return;
    }

    boxEl.innerHTML = matches
      .slice(0, 5)
      .map(
        (item) => `
        <button
          type="button"
          class="btn-secondary btn-sm"
          data-role-pick="${isSuperior ? "superior" : "head"}"
          data-role-name="${escapeAttr(item.name)}"
          style="display:inline-block;margin-top:4px;margin-right:6px;"
        >
          ${escapeAttr(item.name)}
          ${item.employeeId ? `(#${escapeAttr(item.employeeId)})` : ""}
          [${escapeAttr(item.tag)}]
        </button>`
      )
      .join("");
  }

  function closeEmployeeSearchSuggestions() {
    if (employeeSearchResultsEl) employeeSearchResultsEl.innerHTML = "";
  }

  function renderEmployeeSearchSuggestions() {
    if (!employeeSearchInput || !employeeSearchResultsEl) return;
    const query = String(employeeSearchInput.value || "").trim().toLowerCase();
    if (!query) {
      closeEmployeeSearchSuggestions();
      return;
    }

    const matches = xmlEmployees.filter(
      (emp) =>
        String(emp.name || "").toLowerCase().includes(query) ||
        String(emp.employeeId || "").toLowerCase().includes(query)
    );

    if (!matches.length) {
      employeeSearchResultsEl.innerHTML = `<div class="pe-search-empty">No matching employees in database.xml.</div>`;
      return;
    }

    employeeSearchResultsEl.innerHTML = matches
      .slice(0, 6)
      .map(
        (emp, idx) => `
        <button type="button" class="btn-secondary btn-sm" data-xml-emp-idx="${idx}">
          <strong>${escapeAttr(emp.name || "Employee")}</strong>
          · ID: <strong>${escapeAttr(emp.employeeId || "—")}</strong>
          ${emp.department ? `· ${escapeAttr(emp.department)}` : ""}
          ${emp.position ? `(${escapeAttr(emp.position)})` : ""}
        </button>`
      )
      .join("");

    employeeSearchResultsEl.querySelectorAll("[data-xml-emp-idx]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const picked = matches[Number(btn.dataset.xmlEmpIdx)];
        if (!picked) return;

        const computedPeriod =
          picked.ratingPeriod ||
          (picked.dateHired ? computeSixMonthPeriodMmDdYy(picked.dateHired) : "");

        state = {
          ...getDefaultEvaluationData(),
          employeeName: picked.name || "",
          employeeId: picked.employeeId || "",
          position: picked.position || "",
          department: picked.department || "",
          dateHired: picked.dateHired || "",
          immediateSuperior: picked.immediateSuperior || "",
          departmentHead: picked.departmentHead || "",
          ratingPeriod: formatMmDdYy(computedPeriod),
        };

        applyStateToDom();
        employeeSearchInput.value = `${picked.name} (${picked.employeeId || "—"})`;
        closeEmployeeSearchSuggestions();
        showToast(`Selected ${picked.name} (ID: ${picked.employeeId || "—"}) from database.xml.`);
      });
    });
  }

  function syncSyncedNames() {
    formEl.querySelectorAll(".pe-sync-emp").forEach((el) => {
      el.value = state.employeeName || "";
    });
    formEl.querySelectorAll(".pe-sync-sup").forEach((el) => {
      el.value = state.immediateSuperior || "";
    });
  }

  function syncEvalTypeVisibility() {
    formEl
      .querySelector("#peProbationBox")
      ?.classList.toggle("pe-hidden", state.evalType !== "Probationary");
    formEl
      .querySelector("#peOthersBox")
      ?.classList.toggle("pe-hidden", state.evalType !== "Others");
  }

  function renderKpiRows() {
    kpiListEl.innerHTML = "";
    state.functionalGoals.forEach((goal, index) => {
      const row = document.createElement("div");
      row.className = "pe-kpi-row";
      row.innerHTML = `
        <input type="text" class="pe-kpi-function" value="${escapeAttr(goal.functionName || "")}" placeholder="Function (Page 2)" ${perms.canEditRatings ? "" : "disabled"} />
        <input type="text" class="pe-kpi-title" value="${escapeAttr(goal.kpi || "")}" placeholder="SMART KPI / Functional Goal" ${perms.canEditRatings ? "" : "disabled"} />
        <input type="number" class="pe-kpi-weight" min="0" max="100" value="${escapeAttr(goal.weight ?? 0)}" title="Weight %" ${perms.canEditRatings ? "" : "disabled"} />
        <input type="text" class="pe-kpi-achievement" value="${escapeAttr(goal.actualAchievement || "")}" placeholder="Actual Achievement" ${perms.canEditRatings ? "" : "disabled"} />
        <input type="text" class="pe-kpi-comments" value="${escapeAttr(goal.comments || "")}" placeholder="Comments" ${perms.canEditRatings ? "" : "disabled"} />
        <input type="number" class="pe-kpi-rating" step="0.01" min="1" max="3" value="${escapeAttr(goal.rating ?? 0)}" title="Rating (1-3)" ${perms.canEditRatings ? "" : "disabled"} />
        ${
          perms.canEditRatings && state.functionalGoals.length > 1
            ? `<button type="button" class="btn-danger" data-remove-idx="${index}">Remove</button>`
            : `<span></span>`
        }
      `;
      kpiListEl.appendChild(row);
    });
  }

  function renderBehavioralRows() {
    const items =
      Array.isArray(state.behavioralItems) && state.behavioralItems.length
        ? state.behavioralItems
        : DEFAULT_BEHAVIORAL_CRITERIA.map((c) => ({ ...c, score: 0, remarks: "" }));

    const disabledAttr = perms.canEditRatings ? "" : "disabled";

    behavioralListEl.innerHTML = items
      .map((item, idx) => {
        const currentScore = Number(item.score) || 0;
        return `
        <div class="pe-behavioral-row pe-rubric-card" data-beh-idx="${idx}">
          <div class="pe-rubric-header">
            <div class="pe-rubric-title-block">
              <strong>${escapeAttr(item.no)}. ${escapeAttr(item.value)}</strong>
              <span class="pe-muted">(${escapeAttr(item.factor)})</span>
              <p class="pe-rubric-desc">${escapeHtml(item.description || "")}</p>
            </div>
            <div class="pe-beh-score-wrap">
              <input
                type="number"
                class="pe-beh-score"
                min="0"
                max="3"
                step="1"
                value="${escapeAttr(currentScore)}"
                aria-label="${escapeAttr(item.value)} score (1-3)"
                title="Rating (1-3)"
                ${disabledAttr}
              />
            </div>
          </div>

          <div class="pe-rubric-guide" role="group" aria-label="${escapeAttr(item.value)} rating guide">
            <button
              type="button"
              class="pe-rubric-tier ${currentScore === 3 ? "is-selected" : ""}"
              data-beh-pick-score="3"
              ${disabledAttr}
            >
              <span class="pe-rubric-badge">3</span>
              <span><strong>Exceeds / High:</strong> ${escapeHtml(item.scale3 || "")}</span>
            </button>
            <button
              type="button"
              class="pe-rubric-tier ${currentScore === 2 ? "is-selected" : ""}"
              data-beh-pick-score="2"
              ${disabledAttr}
            >
              <span class="pe-rubric-badge">2</span>
              <span><strong>Standard / Meets Expectations:</strong> ${escapeHtml(item.scale2 || "")}</span>
            </button>
            <button
              type="button"
              class="pe-rubric-tier ${currentScore === 1 ? "is-selected" : ""}"
              data-beh-pick-score="1"
              ${disabledAttr}
            >
              <span class="pe-rubric-badge">1</span>
              <span><strong>Below Expectations:</strong> ${escapeHtml(item.scale1 || "")}</span>
            </button>
          </div>

          <div class="pe-beh-remarks-wrap">
            <textarea
              class="pe-beh-remarks"
              rows="3"
              placeholder="Comments / remarks / incidents"
              ${disabledAttr}
            >${escapeHtml(item.remarks || "")}</textarea>
          </div>
        </div>`;
      })
      .join("");
  }

  function syncStateFromDom() {
    state.organizationName = formEl.querySelector("#peOrganizationName")?.value ?? "TCO, Inc.";
    state.approvedByTitle =
      formEl.querySelector("#peApprovedByTitle")?.value ?? "Executive Vice-President";
    state.employeeName = formEl.querySelector("#peEmployeeName")?.value ?? "";
    state.employeeId = formEl.querySelector("#peEmployeeId")?.value ?? "";
    state.position = formEl.querySelector("#pePosition")?.value ?? "";
    state.dateHired = formEl.querySelector("#peDateHired")?.value ?? "";
    state.department = formEl.querySelector("#peDepartment")?.value ?? "";
    state.immediateSuperior = formEl.querySelector("#peImmediateSuperior")?.value ?? "";
    state.ratingPeriod = formEl.querySelector("#peRatingPeriod")?.value ?? "";
    state.departmentHead = formEl.querySelector("#peDepartmentHead")?.value ?? "";

    state.evalType =
      formEl.querySelector('input[name="evalType"]:checked')?.value || state.evalType || "Probationary";
    state.probationStage =
      formEl.querySelector('input[name="probationStage"]:checked')?.value ||
      state.probationStage ||
      "Regularization";
    state.regularizationDate = formEl.querySelector("#peRegularizationDate")?.value ?? "";
    state.otherEvalType = formEl.querySelector("#peOtherEvalType")?.value ?? "";

    state.functionalGoals = Array.from(kpiListEl.querySelectorAll(".pe-kpi-row")).map((row, idx) => ({
      id: state.functionalGoals[idx]?.id || `fg-${idx + 1}`,
      functionName: row.querySelector(".pe-kpi-function")?.value ?? "",
      kpi: row.querySelector(".pe-kpi-title")?.value ?? "",
      weight: Number(row.querySelector(".pe-kpi-weight")?.value) || 0,
      actualAchievement: row.querySelector(".pe-kpi-achievement")?.value ?? "",
      comments: row.querySelector(".pe-kpi-comments")?.value ?? "",
      rating: Number(row.querySelector(".pe-kpi-rating")?.value) || 0,
    }));

    const baseBehavioral =
      Array.isArray(state.behavioralItems) && state.behavioralItems.length
        ? state.behavioralItems
        : DEFAULT_BEHAVIORAL_CRITERIA.map((c) => ({ ...c, score: 0, remarks: "" }));

    state.behavioralItems = Array.from(behavioralListEl.querySelectorAll(".pe-behavioral-row")).map(
      (row, idx) => ({
        ...baseBehavioral[idx],
        score: Number(row.querySelector(".pe-beh-score")?.value) || 0,
        remarks: row.querySelector(".pe-beh-remarks")?.value ?? "",
      })
    );

    state.behavioralAvg = Number(behavioralInput?.value) || 0;
    state.competencyGaps = formEl.querySelector("#peCompetencyGaps")?.value ?? "";
    state.correctiveMeasures = formEl.querySelector("#peCorrectiveMeasures")?.value ?? "";
    state.recommendation = formEl.querySelector("#peRecommendation")?.value ?? "";

    state.startDateEmployee = formEl.querySelector("#peStartEmpDate")?.value ?? "";
    state.startDateSuperior = formEl.querySelector("#peStartSupDate")?.value ?? "";
    state.endDateEmployee = formEl.querySelector("#peEndEmpDate")?.value ?? "";
    state.endDateSuperior = formEl.querySelector("#peEndSupDate")?.value ?? "";
  }

  function applyStateToDom() {
    formEl.querySelector("#peOrganizationName").value = state.organizationName || "TCO, Inc.";
    formEl.querySelector("#peApprovedByTitle").value =
      state.approvedByTitle || "Executive Vice-President";
    formEl.querySelector("#peEmployeeName").value = state.employeeName || "";
    formEl.querySelector("#peEmployeeId").value = state.employeeId || "";
    formEl.querySelector("#pePosition").value = state.position || "";
    formEl.querySelector("#peDateHired").value = state.dateHired || "";
    formEl.querySelector("#peDepartment").value = state.department || "";
    formEl.querySelector("#peImmediateSuperior").value = state.immediateSuperior || "";
    formEl.querySelector("#peRatingPeriod").value = state.ratingPeriod || "";
    formEl.querySelector("#peDepartmentHead").value = state.departmentHead || "";

    const evalRadio = formEl.querySelector(`input[name="evalType"][value="${state.evalType}"]`);
    if (evalRadio) evalRadio.checked = true;

    const probRadio = formEl.querySelector(
      `input[name="probationStage"][value="${state.probationStage}"]`
    );
    if (probRadio) probRadio.checked = true;

    formEl.querySelector("#peRegularizationDate").value = state.regularizationDate || "";
    formEl.querySelector("#peOtherEvalType").value = state.otherEvalType || "";
    behavioralInput.value = state.behavioralAvg ?? 0;

    formEl.querySelector("#peCompetencyGaps").value = state.competencyGaps || "";
    formEl.querySelector("#peCorrectiveMeasures").value = state.correctiveMeasures || "";
    formEl.querySelector("#peRecommendation").value = state.recommendation || "";

    formEl.querySelector("#peStartEmpDate").value = state.startDateEmployee || "";
    formEl.querySelector("#peStartSupDate").value = state.startDateSuperior || "";
    formEl.querySelector("#peEndEmpDate").value = state.endDateEmployee || "";
    formEl.querySelector("#peEndSupDate").value = state.endDateSuperior || "";

    formEl.querySelector("#peNotedBy").textContent = state.notedBy || "";
    formEl.querySelector("#peNotedByTitle").textContent = state.notedByTitle || "";
    formEl.querySelector("#peApprovedBy").textContent = state.approvedBy || "";
    formEl.querySelector("#peApprovedBySub").textContent =
      state.approvedByTitle || "Authorized Approver";

    const stampEl = formEl.querySelector("#peApprovalStamp");
    if (stampEl) {
      stampEl.textContent =
        state.status === "approved"
          ? `Approved by ${state.approvedByActor || user?.name || "Upper Management"} (${state.approvedAt || ""})`
          : `Status: ${String(state.status || "draft").toUpperCase()}`;
    }

    if (revisionNoticeEl) {
      if (state.status === "returned" && state.revisionNotes) {
        revisionNoticeEl.textContent = `Returned for Revision by ${state.revisionRequestedBy || "Upper Management"} (${state.revisionRequestedAt || ""}): ${state.revisionNotes}`;
        revisionNoticeEl.classList.remove("pe-hidden");
      } else {
        revisionNoticeEl.textContent = "";
        revisionNoticeEl.classList.add("pe-hidden");
      }
    }

    syncSyncedNames();
    syncEvalTypeVisibility();
    renderKpiRows();
    renderBehavioralRows();
    updateScores();
    applyRoleLocks();
    renderRoleSuggestions("superior", state.immediateSuperior);
    renderRoleSuggestions("head", state.departmentHead);
  }

  function applyRoleLocks() {
    [
      "#peOrganizationName",
      "#peApprovedByTitle",
      "#peEmployeeName",
      "#peEmployeeId",
      "#pePosition",
      "#peDateHired",
      "#peDepartment",
      "#peImmediateSuperior",
      "#peRatingPeriod",
      "#peDepartmentHead",
      "#peRegularizationDate",
      "#peOtherEvalType",
    ].forEach((sel) => {
      const el = formEl.querySelector(sel);
      if (el) el.disabled = !perms.canEditDetails;
    });

    formEl
      .querySelectorAll('input[name="evalType"], input[name="probationStage"]')
      .forEach((el) => {
        el.disabled = !perms.canEditDetails;
      });

    if (behavioralInput) behavioralInput.disabled = !perms.canEditRatings;

    ["#peCompetencyGaps", "#peCorrectiveMeasures", "#peRecommendation"].forEach((sel) => {
      const el = formEl.querySelector(sel);
      if (el) el.disabled = !perms.canEditRatings && !perms.canEditDetails;
    });

    const isStaff = user?.role === "staff";
    const startEmp = formEl.querySelector("#peStartEmpDate");
    const endEmp = formEl.querySelector("#peEndEmpDate");
    const startSup = formEl.querySelector("#peStartSupDate");
    const endSup = formEl.querySelector("#peEndSupDate");

    if (startEmp) startEmp.disabled = !perms.canSignOff;
    if (endEmp) endEmp.disabled = !perms.canSignOff;
    if (startSup) startSup.disabled = !perms.canSignOff || isStaff;
    if (endSup) endSup.disabled = !perms.canSignOff || isStaff;
  }

  function updateScores() {
    const totals = computeEvaluationTotals(state.functionalGoals, state.behavioralAvg);
    containerEl.querySelector("#peFunctionalOut").textContent = totals.functionalPart.toFixed(2);
    containerEl.querySelector("#peBehavioralOut").textContent = totals.behavioralPart.toFixed(2);
    containerEl.querySelector("#peOverallOut").textContent = totals.overall.toFixed(2);
    containerEl.querySelector("#peBandOut").textContent = totals.band;
  }

  function renderSavedRecords() {
    const records = loadSavedRecords();
    const query = String(savedSearchInput?.value || "").trim().toLowerCase();

    const filtered = query
      ? records.filter((rec) => {
          const haystack = [
            rec.employeeName,
            rec.employeeId,
            rec.department,
            rec.status,
            rec.id,
            rec.revisionNotes,
            rec.scores?.overall,
            rec.scores?.band,
          ]
            .filter((v) => v !== undefined && v !== null)
            .join(" ")
            .toLowerCase();
          return haystack.includes(query);
        })
      : records;

    if (!filtered.length) {
      savedListEl.innerHTML = `<p class="pe-muted">${
        query ? "No matching saved evaluations." : "No saved evaluations yet."
      }</p>`;
      return;
    }

    savedListEl.innerHTML = "";
    filtered.slice(0, 12).forEach((rec) => {
      const statusText = (rec.status || "draft").toUpperCase();
      const canDeleteThis =
        Boolean(perms.canDeleteRecords) &&
        (Boolean(perms.canApprove) || (rec.status || "draft") === "draft" || rec.status === "submitted" || rec.status === "returned");

      const item = document.createElement("div");
      item.className = "pe-saved-item";
      item.innerHTML = `
        <div>
          <strong>${escapeAttr(rec.employeeName || "Employee")}</strong>
          <div class="pe-muted">${escapeAttr(statusText)} · Overall: ${escapeAttr(rec.scores?.overall ?? "—")}</div>
          ${rec.status === "returned" && rec.revisionNotes ? `<div class="pe-muted">Revision: ${escapeAttr(rec.revisionNotes)}</div>` : ""}
        </div>
        <div class="pe-saved-actions" style="display:flex;gap:6px;">
          <button type="button" class="btn-secondary btn-sm" data-load-id="${escapeAttr(rec.id)}">Load</button>
          ${
            canDeleteThis
              ? `<button type="button" class="btn-danger btn-sm" data-delete-id="${escapeAttr(rec.id)}" data-delete-label="${escapeAttr(rec.employeeName || rec.id)}" data-delete-status="${escapeAttr(statusText)}">Delete</button>`
              : ""
          }
        </div>`;
      savedListEl.appendChild(item);
    });
  }

  function saveWithStatus(status) {
    if (status === "approved" && !perms.canApprove) {
      showToast("Only Upper Management can approve evaluations.");
      return;
    }

    syncStateFromDom();

    if (state.ratingPeriod) {
      state.ratingPeriod = state.ratingPeriod.split("-").map((part) => formatMmDdYy(part)).join("-");
    }
    state.startDateEmployee = formatMmDdYy(state.startDateEmployee);
    state.startDateSuperior = formatMmDdYy(state.startDateSuperior);
    state.endDateEmployee = formatMmDdYy(state.endDateEmployee);
    state.endDateSuperior = formatMmDdYy(state.endDateSuperior);
    state.regularizationDate = formatMmDdYy(state.regularizationDate);

    const approvalFields =
      status === "approved"
        ? {
            approvedAt: new Date().toLocaleString(),
            approvedByActor: user?.name || user?.email || "Upper Management",
            revisionNotes: "",
            revisionRequestedBy: "",
            revisionRequestedAt: "",
          }
        : {};

    const totals = computeEvaluationTotals(state.functionalGoals, state.behavioralAvg);
    const saved = persistRecord({
      ...state,
      ...approvalFields,
      status,
      actorId: user?.id || null,
      actorRole: user?.role || "staff",
      scores: totals,
    });

    state = { ...getDefaultEvaluationData(), ...saved };
    applyStateToDom();
    renderSavedRecords();
    showToast(
      `Saved as ${status.toUpperCase()} (${saved.id}) · Overall Score: ${totals.overall.toFixed(2)} (${totals.band})`
    );
  }

  function requestRevision() {
    if (!perms.canApprove) {
      showToast("Only Upper Management can return an evaluation for revision.");
      return;
    }

    const reason = window.prompt(
      "Reason for revision / re-evaluation (e.g., clarify KPI weights or behavioral remarks):"
    );
    if (reason === null) return;

    const trimmedReason = reason.trim();
    if (!trimmedReason) {
      showToast("Please enter a revision note before returning the evaluation.");
      return;
    }

    syncStateFromDom();
    const totals = computeEvaluationTotals(state.functionalGoals, state.behavioralAvg);
    const saved = persistRecord({
      ...state,
      status: "returned",
      revisionNotes: trimmedReason,
      revisionRequestedBy: user?.name || user?.email || "Upper Management",
      revisionRequestedAt: new Date().toLocaleString(),
      actorId: user?.id || null,
      actorRole: user?.role || "upper_management",
      scores: totals,
    });

    state = { ...getDefaultEvaluationData(), ...saved };
    applyStateToDom();
    renderSavedRecords();
    showToast(`Returned for revision (${saved.id}).`);
  }

  employeeSearchInput?.addEventListener("input", renderEmployeeSearchSuggestions);
  immediateSuperiorInput?.addEventListener("input", (e) => renderRoleSuggestions("superior", e.target.value));
  immediateSuperiorInput?.addEventListener("focus", (e) => renderRoleSuggestions("superior", e.target.value));
  departmentHeadInput?.addEventListener("input", (e) => renderRoleSuggestions("head", e.target.value));
  departmentHeadInput?.addEventListener("focus", (e) => renderRoleSuggestions("head", e.target.value));
  savedSearchInput?.addEventListener("input", renderSavedRecords);

  containerEl.querySelector("#peSyncBehavioralAvgBtn")?.addEventListener("click", () => {
    syncStateFromDom();
    const avg = computeBehavioralAverageFromItems(state.behavioralItems);
    state.behavioralAvg = avg;
    behavioralInput.value = avg.toFixed(2);
    updateScores();
    showToast(`Updated Behavioral Average to ${avg.toFixed(2)} from criteria scores.`);
  });

  formEl.addEventListener("click", (e) => {
    const scoreBtn = e.target.closest("[data-beh-pick-score]");
    if (scoreBtn && perms.canEditRatings) {
      const row = scoreBtn.closest(".pe-behavioral-row");
      const scoreInput = row?.querySelector(".pe-beh-score");
      if (scoreInput) {
        scoreInput.value = scoreBtn.getAttribute("data-beh-pick-score") || "0";
        syncStateFromDom();
        renderBehavioralRows();
        updateScores();
      }
      return;
    }

    const pickBtn = e.target.closest("[data-role-pick]");
    if (!pickBtn) return;
    const pickedName = pickBtn.getAttribute("data-role-name") || "";
    const roleKind = pickBtn.getAttribute("data-role-pick");

    if (roleKind === "superior") {
      immediateSuperiorInput.value = pickedName;
      immediateSuperiorSuggestionsEl.innerHTML = "";
    } else if (roleKind === "head") {
      departmentHeadInput.value = pickedName;
      departmentHeadSuggestionsEl.innerHTML = "";
    }
    syncStateFromDom();
    syncSyncedNames();
  });

  formEl.addEventListener(
    "blur",
    (e) => {
      if (
        e.target.matches(
          "#peStartEmpDate, #peStartSupDate, #peEndEmpDate, #peEndSupDate, #peRegularizationDate"
        )
      ) {
        e.target.value = formatMmDdYy(e.target.value);
        syncStateFromDom();
      } else if (e.target.matches("#peRatingPeriod")) {
        e.target.value = e.target.value.split("-").map((part) => formatMmDdYy(part)).join("-");
        syncStateFromDom();
      }
    },
    true
  );

  formEl.addEventListener("input", () => {
    syncStateFromDom();
    syncSyncedNames();
    updateScores();
  });

  formEl.addEventListener("change", () => {
    syncStateFromDom();
    syncSyncedNames();
    syncEvalTypeVisibility();
    updateScores();
  });

  containerEl.querySelector("#peAddKpiBtn")?.addEventListener("click", () => {
    syncStateFromDom();
    state.functionalGoals.push({
      id: `fg-${state.functionalGoals.length + 1}`,
      functionName: "",
      kpi: "",
      weight: 0,
      actualAchievement: "",
      comments: "",
      rating: 2.0,
    });
    renderKpiRows();
    updateScores();
  });

  kpiListEl.addEventListener("click", (e) => {
    const removeBtn = e.target.closest("[data-remove-idx]");
    if (!removeBtn) return;
    const removeIdx = Number(removeBtn.dataset.removeIdx);
    if (Number.isNaN(removeIdx)) return;
    syncStateFromDom();
    state.functionalGoals.splice(removeIdx, 1);
    renderKpiRows();
    updateScores();
  });

  containerEl.querySelector("#pePrintPdfBtn")?.addEventListener("click", () => {
    syncStateFromDom();
    const totals = computeEvaluationTotals(state.functionalGoals, state.behavioralAvg);
    openDocumentSheetPreview({ ...state, scores: totals }, totals, "a4");
  });

  containerEl.querySelector("#peSaveDraftBtn")?.addEventListener("click", () => saveWithStatus("draft"));
  containerEl.querySelector("#peSubmitBtn")?.addEventListener("click", () => saveWithStatus("submitted"));
  containerEl.querySelector("#peRequestRevisionBtn")?.addEventListener("click", requestRevision);
  containerEl.querySelector("#peApproveBtn")?.addEventListener("click", () => saveWithStatus("approved"));
  containerEl.querySelector("#peAcknowledgeBtn")?.addEventListener("click", () => saveWithStatus("acknowledged"));

  savedListEl.addEventListener("click", (e) => {
    const deleteBtn = e.target.closest("[data-delete-id]");
    if (deleteBtn) {
      const recordId = deleteBtn.dataset.deleteId;
      const label = deleteBtn.dataset.deleteLabel || recordId;
      const statusText = deleteBtn.dataset.deleteStatus || "RECORD";
      if (!recordId) return;

      const confirmed = window.confirm(
        `Warning: Permanently delete this ${statusText} evaluation for "${label}" (${recordId})? This cannot be undone.`
      );
      if (!confirmed) return;

      if (!deleteSavedRecordById(recordId)) return;
      if (state.id === recordId) {
        state = getDefaultEvaluationData();
        applyStateToDom();
      }
      renderSavedRecords();
      showToast(`Deleted ${statusText.toLowerCase()} record (${recordId}).`);
      return;
    }

    const loadBtn = e.target.closest("[data-load-id]");
    if (!loadBtn) return;
    const found = loadSavedRecords().find((r) => r.id === loadBtn.dataset.loadId);
    if (!found) return;
    state = { ...getDefaultEvaluationData(), ...found };
    applyStateToDom();
    showToast(`Loaded ${found.id} (${found.status}).`);
  });

  applyStateToDom();
  renderSavedRecords();

  loadDatabaseXmlEmployees().then((loaded) => {
    if (Array.isArray(loaded) && loaded.length > 0) {
      xmlEmployees = loaded;
      renderRoleSuggestions("superior", state.immediateSuperior);
      renderRoleSuggestions("head", state.departmentHead);
      if (employeeSearchInput?.value?.trim()) {
        renderEmployeeSearchSuggestions();
      }
    }
  });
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
    loginUrl: "../Login Page/login.html",
    activeNavId: "evaluation_form",
  });
  sidebar.setUser(currentUser);
  initEvaluationFormPage({
    containerEl: document.getElementById("mainContent"),
    user: currentUser,
  });
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", bootPage);
} else {
  bootPage();
}