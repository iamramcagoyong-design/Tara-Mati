const message = document.getElementById("businessMessage");
let dashboardData;

async function api(url, options = {}) {
  const response = await fetch(url, {
    credentials: "same-origin",
    ...options,
    headers: {
      ...(options.body ? { "Content-Type": "application/json" } : {}),
      ...options.headers
    }
  });
  const result = await response.json();
  if (!response.ok) {
    throw new Error(result.message || (result.errors && result.errors.join(" ")) || `Request failed (${response.status}).`);
  }
  return result.data;
}

function escapeHtml(value = "") {
  return String(value).replace(/[&<>"']/g, character => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    "\"": "&quot;",
    "'": "&#39;"
  })[character]);
}

function showMessage(text, isError = false) {
  message.textContent = text;
  message.classList.toggle("is-error", isError);
  message.classList.toggle("is-visible", Boolean(text));
}

function renderDashboard() {
  const counts = dashboardData.counts;
  document.getElementById("businessStats").innerHTML = [
    ["Total listings", counts.total, "Your directory profiles"],
    ["Pending review", counts.pending, "Waiting for admin review"],
    ["Published", counts.approved, "Visible to visitors"],
    ["Needs changes", counts.rejected, "Update and resubmit"]
  ].map(([label, count, note]) => `
    <article class="admin-stat">
      <span>${escapeHtml(label)}</span>
      <strong>${Number(count)}</strong>
      <small>${escapeHtml(note)}</small>
    </article>
  `).join("");

  const target = document.getElementById("ownerListings");
  if (!dashboardData.listings.length) {
    target.innerHTML = '<p class="admin-empty">You have not submitted any listings yet. Use “Add listing” to get started.</p>';
    return;
  }
  target.innerHTML = `<table class="admin-table">
    <thead><tr><th>Listing</th><th>Status</th><th>Last updated</th><th>Actions</th></tr></thead>
    <tbody>${dashboardData.listings.map(listing => `<tr>
      <td><strong>${escapeHtml(listing.name)}</strong><small>${escapeHtml(listing.category)} · ${escapeHtml(listing.location)}</small></td>
      <td><span class="status-pill status-${escapeHtml(listing.status)}">${escapeHtml(listing.status)}</span></td>
      <td>${escapeHtml(listing.updated_at || listing.created_at)}</td>
      <td class="table-actions">
        <button type="button" class="table-action" data-action="edit" data-id="${Number(listing.id)}">Edit</button>
        <button type="button" class="table-action delete-action" data-action="delete" data-id="${Number(listing.id)}">Remove</button>
      </td>
    </tr>`).join("")}</tbody>
  </table>`;
}

async function refreshDashboard() {
  dashboardData = await api("/api/business/dashboard");
  renderDashboard();
}

function openListingDialog(listing) {
  const form = document.getElementById("ownerListingForm");
  form.reset();
  document.getElementById("ownerListingId").value = listing ? listing.id : "";
  document.getElementById("ownerDialogTitle").textContent = listing ? "Edit listing" : "Add listing";
  document.getElementById("ownerEditNotice").hidden = !listing;
  if (listing) {
    Object.entries({
      name: listing.name,
      category: listing.category,
      location: listing.location,
      price: listing.price,
      phone: listing.phone,
      email: listing.email,
      image: listing.image,
      latitude: listing.latitude,
      longitude: listing.longitude,
      description: listing.description
    }).forEach(([name, value]) => { form.elements[name].value = value || ""; });
  }
  document.getElementById("ownerListingDialog").hidden = false;
  form.elements.name.focus();
}

function closeListingDialog() {
  document.getElementById("ownerListingDialog").hidden = true;
}

document.getElementById("createOwnerListing").addEventListener("click", () => openListingDialog());
document.getElementById("closeOwnerDialog").addEventListener("click", closeListingDialog);
document.getElementById("cancelOwnerDialog").addEventListener("click", closeListingDialog);
document.getElementById("ownerListingDialog").addEventListener("click", event => {
  if (event.target.id === "ownerListingDialog") closeListingDialog();
});

document.getElementById("ownerListingForm").addEventListener("submit", async event => {
  event.preventDefault();
  const form = event.currentTarget;
  const values = Object.fromEntries(new FormData(form).entries());
  values.price = Number(values.price);
  values.latitude = values.latitude === "" ? null : Number(values.latitude);
  values.longitude = values.longitude === "" ? null : Number(values.longitude);
  const listingId = document.getElementById("ownerListingId").value;
  try {
    await api(listingId ? `/api/business/listings/${listingId}` : "/api/listings", {
      method: listingId ? "PUT" : "POST",
      body: JSON.stringify(values)
    });
    closeListingDialog();
    showMessage(listingId
      ? "Listing updated and submitted for review."
      : "Listing submitted. It will appear publicly after admin approval.");
    await refreshDashboard();
  } catch (error) {
    showMessage(error.message, true);
  }
});

document.getElementById("ownerListings").addEventListener("click", async event => {
  const button = event.target.closest("button[data-action]");
  if (!button) return;
  const listing = dashboardData.listings.find(item => item.id === Number(button.dataset.id));
  if (!listing) return;
  if (button.dataset.action === "edit") {
    openListingDialog(listing);
    return;
  }
  if (!window.confirm(`Remove "${listing.name}" from your listings?`)) return;
  try {
    await api(`/api/business/listings/${listing.id}`, { method: "DELETE" });
    showMessage("Listing removed.");
    await refreshDashboard();
  } catch (error) {
    showMessage(error.message, true);
  }
});

document.getElementById("businessLogout").addEventListener("click", async () => {
  try {
    await api("/api/auth/logout", { method: "POST" });
    window.location.href = "login.html";
  } catch (error) {
    showMessage(error.message, true);
  }
});

async function initialize() {
  let user;
  try {
    user = await api("/api/auth/me");
  } catch {
    window.location.replace("login.html");
    return;
  }
  if (user.role !== "business_owner") {
    window.location.replace("index.html");
    return;
  }
  if (!["verified", "not_required"].includes(user.verificationStatus)) {
    window.location.replace("business-verification.html");
    return;
  }

  document.getElementById("businessOwnerName").textContent = user.businessName || user.fullName;
  try {
    await refreshDashboard();
  } catch (error) {
    showMessage(error.message, true);
  }
}

initialize();
