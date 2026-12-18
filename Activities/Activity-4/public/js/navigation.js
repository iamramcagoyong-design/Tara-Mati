const loginLink = document.querySelector('.nav-links a[href="login.html"]');

function dashboardPath(user) {
  if (user.role === "admin") return "/admin";
  if (user.role === "business_owner") {
    return ["verified", "not_required"].includes(user.verificationStatus)
      ? "/business-dashboard"
      : "business-verification.html";
  }
  if (user.role === "tourist") return "/tourist-dashboard";
  return "index.html";
}

async function updateNavigation() {
  if (!loginLink) return;
  const response = await fetch("/api/auth/me", { credentials: "same-origin" });
  if (response.status === 401) return;
  const result = await response.json();
  if (!response.ok) throw new Error(result.message || "Unable to check your account.");

  loginLink.href = dashboardPath(result.data);
  loginLink.textContent = "Dashboard";
}

updateNavigation().catch(error => {
  console.error("Could not update signed-in navigation:", error);
});
