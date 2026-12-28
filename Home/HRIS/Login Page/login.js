const XML_DB_URL = "../database.xml";
const DASHBOARD_URL = "../Dashboard/dashboard.html";

const form = document.getElementById("login-form");
const emailInput = document.getElementById("email");
const passwordInput = document.getElementById("password");
const submitBtn = document.getElementById("submit-btn");
const errorBox = document.getElementById("error-box");

function getActiveSessionUser() {
  for (const store of [sessionStorage, localStorage]) {
    try {
      const raw = store?.getItem("eval_user");
      if (!raw) continue;
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === "object" && (parsed.id || parsed.email || parsed.role)) {
        return parsed;
      }
    } catch {
      // Ignore malformed JSON
    }
  }
  return null;
}

function showError(message) {
  errorBox.textContent = message;
  errorBox.classList.add("visible");
}

function clearError() {
  errorBox.textContent = "";
  errorBox.classList.remove("visible");
}

function setSubmitting(isSubmitting) {
  submitBtn.disabled = isSubmitting;
  submitBtn.textContent = isSubmitting ? "Signing In..." : "Sign In";
}

async function fetchUsersFromXml() {
  const response = await fetch(XML_DB_URL, { cache: "no-store" });
  if (!response.ok) {
    throw new Error("Could not read database.xml");
  }
  const xmlText = await response.text();
  const xmlDoc = new DOMParser().parseFromString(xmlText, "application/xml");

  if (xmlDoc.querySelector("parsererror")) {
    throw new Error("Invalid XML syntax in database.xml");
  }

  return Array.from(xmlDoc.querySelectorAll("users > user")).map((node) => ({
    id: node.getAttribute("id") || "",
    staffId: node.getAttribute("staffId") || "",
    role: (node.getAttribute("role") || "").trim(),
    name: node.querySelector("name")?.textContent.trim() || "",
    email: (node.querySelector("email")?.textContent || "").trim().toLowerCase(),
    password: node.querySelector("password")?.textContent || "",
    department: node.querySelector("department")?.textContent.trim() || "",
  }));
}

// If already signed in, skip login page (replace so Back doesn't return here)
if (getActiveSessionUser()) {
  window.location.replace(DASHBOARD_URL);
}

window.addEventListener("pageshow", (event) => {
  if (event.persisted && getActiveSessionUser()) {
    window.location.replace(DASHBOARD_URL);
  }
});

form?.addEventListener("submit", async (event) => {
  event.preventDefault();
  clearError();

  const email = emailInput.value.trim().toLowerCase();
  const password = passwordInput.value;

  if (!email || !password) {
    showError("Please enter both your work email and password.");
    return;
  }

  setSubmitting(true);

  try {
    const users = await fetchUsersFromXml();
    const matched = users.find(
      (u) => u.email === email && u.password === password
    );

    if (!matched) {
      showError("Invalid email or password for local demo.");
      setSubmitting(false);
      return;
    }

    const sessionUser = {
      id: matched.id,
      staffId: matched.staffId,
      name: matched.name,
      email: matched.email,
      role: matched.role,
      department: matched.department,
    };

    sessionStorage.setItem("eval_user", JSON.stringify(sessionUser));
    window.location.replace(DASHBOARD_URL);
  } catch (err) {
    showError(
      "Unable to load database.xml. Make sure you opened login.html via VS Code Live Server."
    );
    setSubmitting(false);
  }
});