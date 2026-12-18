const statusElement = document.getElementById("verificationStatus");
const messageElement = document.getElementById("verificationMessage");
const form = document.getElementById("verificationForm");

async function getAccount() {
  const response = await fetch("/api/auth/me", { credentials: "same-origin" });
  const result = await response.json();
  if (!response.ok) throw new Error(result.message || "Please sign in again.");
  return result.data;
}

function renderStatus(status) {
  statusElement.className = `verification-status status-${status}`;
  if (status === "verified") {
    statusElement.textContent = "Verified — you can now submit business listings.";
    form.hidden = true;
    return;
  }
  if (status === "rejected") {
    statusElement.textContent = "Documents need attention. Upload updated copies for another review.";
  } else {
    statusElement.textContent = "Pending administrator review. You can replace your documents below while they are pending.";
  }
  form.hidden = false;
}

form.addEventListener("submit", async event => {
  event.preventDefault();
  messageElement.textContent = "";
  const button = form.querySelector('button[type="submit"]');
  button.disabled = true;
  button.textContent = "Uploading...";
  try {
    const response = await fetch("/api/auth/business-documents", {
      method: "POST",
      credentials: "same-origin",
      body: new FormData(form)
    });
    const result = await response.json();
    if (!response.ok) throw new Error(result.message || "Could not upload the documents.");
    form.reset();
    renderStatus(result.data.verificationStatus);
    messageElement.textContent = "Documents submitted. You can submit listings after an administrator verifies them.";
  } catch (error) {
    messageElement.textContent = error.message;
  } finally {
    button.disabled = false;
    button.textContent = "Submit documents for review";
  }
});

document.getElementById("verificationLogout").addEventListener("click", async () => {
  try {
    const response = await fetch("/api/auth/logout", { method: "POST", credentials: "same-origin" });
    if (!response.ok) throw new Error("Could not sign out. Please try again.");
    window.location.href = "login.html";
  } catch (error) {
    messageElement.textContent = error.message;
  }
});

async function initialize() {
  try {
    const user = await getAccount();
    if (user.role !== "business_owner") {
      window.location.replace("index.html");
      return;
    }
    renderStatus(user.verificationStatus);
  } catch {
    window.location.replace("login.html");
  }
}

initialize();
