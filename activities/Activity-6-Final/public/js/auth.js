const form = document.getElementById("loginForm") || document.getElementById("registerForm");
const isRegistration = form.id === "registerForm";
const message = document.getElementById("authMessage");
const roleSelect = document.getElementById("role");

function setupPasswordToggle(inputId, toggleId) {
  const input = document.getElementById(inputId);
  const toggle = document.getElementById(toggleId);
  if (!input || !toggle) return;
  toggle.addEventListener("click", () => {
    const visible = input.type === "text";
    input.type = visible ? "password" : "text";
    toggle.classList.toggle("is-visible", !visible);
    toggle.setAttribute("aria-pressed", String(!visible));
    toggle.setAttribute("aria-label", visible ? "Show password" : "Hide password");
    input.focus();
  });
}

setupPasswordToggle("password", "passwordToggle");
setupPasswordToggle("confirmPassword", "confirmPasswordToggle");

function getUserDestination(user) {
  if (user.role === "admin") return "/admin";
  if (user.role === "business_owner") {
    return ["verified", "not_required"].includes(user.verificationStatus)
      ? "/business-dashboard"
      : "business-verification.html";
  }
  if (user.role === "tourist") return "/tourist-dashboard";
  return "index.html";
}

if (roleSelect) {
  const roleInputs = document.querySelectorAll('input[name="accountRole"]');
  const roleCards = document.querySelectorAll(".role-card");
  const businessFields = document.getElementById("businessFields");
  const businessNameInput = document.getElementById("businessName");
  const businessCategoryInput = document.getElementById("businessCategory");
  const verificationDocumentsGroup = document.getElementById("verificationDocumentsGroup");
  const birDocumentInput = document.getElementById("birDocument");
  const governmentIdInput = document.getElementById("governmentId");

  const updateRole = () => {
    const checked = document.querySelector('input[name="accountRole"]:checked');
    const isBusinessOwner = checked?.value === "business_owner";
    roleSelect.value = isBusinessOwner ? "business_owner" : "tourist";
    if (businessFields) businessFields.hidden = !isBusinessOwner;
    if (businessNameInput) {
      businessNameInput.disabled = !isBusinessOwner;
      businessNameInput.required = isBusinessOwner;
    }
    if (businessCategoryInput) {
      businessCategoryInput.disabled = !isBusinessOwner;
      businessCategoryInput.required = isBusinessOwner;
    }
    if (verificationDocumentsGroup) verificationDocumentsGroup.hidden = !isBusinessOwner;
    if (birDocumentInput) {
      birDocumentInput.disabled = !isBusinessOwner;
      birDocumentInput.required = isBusinessOwner;
    }
    if (governmentIdInput) {
      governmentIdInput.disabled = !isBusinessOwner;
      governmentIdInput.required = isBusinessOwner;
    }
    roleCards.forEach(card => {
      card.classList.toggle("is-selected", card.querySelector("input")?.checked);
    });
  };

  roleInputs.forEach(input => input.addEventListener("change", updateRole));
  updateRole();
}

form.addEventListener("submit", async event => {
  event.preventDefault();
  message.textContent = "";
  const body = isRegistration
    ? {
        fullName: document.getElementById("fullName").value.trim(),
        email: document.getElementById("email").value.trim(),
        password: document.getElementById("password").value,
        role: roleSelect.value,
        businessName: roleSelect.value === "business_owner"
          ? document.getElementById("businessName").value.trim()
          : ""
      }
    : {
        email: document.getElementById("email").value.trim(),
        password: document.getElementById("password").value
      };

  if (isRegistration && body.password !== document.getElementById("confirmPassword").value) {
    message.textContent = "Passwords do not match.";
    return;
  }

  const submitButton = form.querySelector('button[type="submit"]');
  submitButton.disabled = true;
  submitButton.textContent = isRegistration ? "Creating account..." : "Signing in...";
  try {
    const requestBody = isRegistration ? new FormData(form) : body;
    const response = await fetch(`/api/auth/${isRegistration ? "register" : "login"}`, {
      method: "POST",
      credentials: "same-origin",
      headers: isRegistration ? {} : { "Content-Type": "application/json" },
      body: isRegistration ? requestBody : JSON.stringify(requestBody)
    });
    const result = await response.json();
    if (!response.ok) throw new Error(result.message || "Unable to complete your request.");
    window.location.href = getUserDestination(result.data);
  } catch (error) {
    message.textContent = error.message;
  } finally {
    submitButton.disabled = false;
    submitButton.textContent = isRegistration ? "Create Account" : "Sign In";
  }
});

async function redirectAuthenticatedUser() {
  try {
    const response = await fetch("/api/auth/me", { credentials: "same-origin" });
    if (response.status === 401) return;
    const result = await response.json();
    if (!response.ok) throw new Error(result.message || "Unable to check your current session.");
    window.location.replace(getUserDestination(result.data));
  } catch (error) {
    message.textContent = error.message || "Unable to check your current session.";
  }
}

redirectAuthenticatedUser();
