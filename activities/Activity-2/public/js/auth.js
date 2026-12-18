const form = document.getElementById("loginForm") || document.getElementById("registerForm");
const isRegistration = form.id === "registerForm";
const message = document.getElementById("authMessage");
const roleSelect = document.getElementById("role");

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
  const businessNameGroup = document.getElementById("businessNameGroup");
  const businessNameInput = document.getElementById("businessName");
  const verificationDocumentsGroup = document.getElementById("verificationDocumentsGroup");
  const birDocumentInput = document.getElementById("birDocument");
  const governmentIdInput = document.getElementById("governmentId");
  const updateBusinessNameVisibility = () => {
    const isBusinessOwner = roleSelect.value === "business_owner";
    businessNameGroup.hidden = !isBusinessOwner;
    businessNameInput.disabled = !isBusinessOwner;
    verificationDocumentsGroup.hidden = !isBusinessOwner;
    birDocumentInput.disabled = !isBusinessOwner;
    governmentIdInput.disabled = !isBusinessOwner;
    birDocumentInput.required = isBusinessOwner;
    governmentIdInput.required = isBusinessOwner;
  };
  roleSelect.addEventListener("change", updateBusinessNameVisibility);
  updateBusinessNameVisibility();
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
