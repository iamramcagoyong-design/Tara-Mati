const message = document.getElementById("adminMessage");
const sections = {
  overview: document.getElementById("overviewSection"),
  listings: document.getElementById("listingsSection"),
  users: document.getElementById("usersSection"),
  messages: document.getElementById("messagesSection")
};
let overviewData;
let users = [];
let contactMessages = [];
const contactTopicLabels = {
  website_issue: "Website problem",
  listing_issue: "Listing correction",
  account_help: "Account or business verification",
  feedback: "Feedback or suggestion",
  other: "Other"
};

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

function setSection(name) {
  Object.entries(sections).forEach(([key, section]) => {
    section.hidden = key !== name;
  });
  document.querySelectorAll(".admin-nav[data-section]").forEach(button => {
    button.classList.toggle("active", button.dataset.section === name);
  });
}

function renderOverview() {
  const counts = overviewData.counts;
  document.getElementById("overviewStats").innerHTML = [
    ["Pending review", counts.pendingListings, "Needs attention"],
    ["Published listings", counts.approvedListings, "Visible to visitors"],
    ["Total listings", counts.totalListings, "Across all statuses"],
    ["Registered users", counts.totalUsers, "Business accounts"]
  ].map(([label, count, note]) => `
    <article class="admin-stat">
      <span>${escapeHtml(label)}</span>
      <strong>${Number(count)}</strong>
      <small>${escapeHtml(note)}</small>
    </article>
  `).join("");

  const pending = overviewData.listings.filter(listing => listing.status === "pending").slice(0, 5);
  document.getElementById("pendingPreview").innerHTML = pending.length
    ? `<ul class="pending-preview">${pending.map(listing => `
        <li><div><strong>${escapeHtml(listing.name)}</strong><span>${escapeHtml(listing.owner_name || "Admin listing")} · ${escapeHtml(listing.created_at)}</span></div>
          <button type="button" class="table-action" data-review="${Number(listing.id)}">Review</button>
        </li>`).join("")}</ul>`
    : `<p class="admin-empty">You're all caught up. There are no pending listings.</p>`;
}

function renderListings() {
  const statusFilter = document.getElementById("statusFilter").value;
  const filtered = statusFilter === "all"
    ? overviewData.listings
    : overviewData.listings.filter(listing => listing.status === statusFilter);
  const target = document.getElementById("listingsTable");
  if (!filtered.length) {
    target.innerHTML = '<p class="admin-empty">No listings match this status.</p>';
    return;
  }
  target.innerHTML = `<table class="admin-table">
    <thead><tr><th>Listing</th><th>Owner</th><th>Status</th><th>Updated</th><th>Actions</th></tr></thead>
    <tbody>${filtered.map(listing => `<tr>
      <td><strong>${escapeHtml(listing.name)}</strong><small>${escapeHtml(listing.category)} · ${escapeHtml(listing.location)}</small></td>
      <td>${escapeHtml(listing.owner_name || "Administrator")}<small>${escapeHtml(listing.owner_email || "")}</small></td>
      <td><span class="status-pill status-${escapeHtml(listing.status)}">${escapeHtml(listing.status)}</span></td>
      <td>${escapeHtml(listing.updated_at || listing.created_at)}</td>
      <td class="table-actions">
        ${listing.status === "pending" ? `<button type="button" class="table-action" data-action="approve" data-id="${Number(listing.id)}">Approve</button>
        <button type="button" class="table-action reject-action" data-action="reject" data-id="${Number(listing.id)}">Reject</button>` : ""}
        <button type="button" class="table-action" data-action="edit" data-id="${Number(listing.id)}">Edit</button>
        <button type="button" class="table-action delete-action" data-action="delete" data-id="${Number(listing.id)}">Delete</button>
      </td>
    </tr>`).join("")}</tbody>
  </table>`;
}

function renderUsers() {
  const target = document.getElementById("usersTable");
  if (!users.length) {
    target.innerHTML = '<p class="admin-empty">No registered users yet.</p>';
    return;
  }
  target.innerHTML = `<table class="admin-table">
    <thead><tr><th>Name</th><th>Email</th><th>Business</th><th>Joined</th><th>Verification</th><th>Documents</th><th>Role</th></tr></thead>
    <tbody>${users.map(user => `<tr>
      <td><strong>${escapeHtml(user.full_name)}</strong></td>
      <td>${escapeHtml(user.email)}</td>
      <td>${escapeHtml(user.business_name || "—")}</td>
      <td>${escapeHtml(user.created_at)}</td>
      <td>${user.role === "business_owner"
        ? (user.verification_status === "not_required"
          ? '<span class="status-pill status-legacy">Pre-existing account</span>'
          : `<label class="sr-only" for="user-verification-${Number(user.id)}">Verification status for ${escapeHtml(user.full_name)}</label>
          <select id="user-verification-${Number(user.id)}" class="user-verification-select" data-verification-id="${Number(user.id)}">
            <option value="pending" ${user.verification_status === "pending" ? "selected" : ""}>Pending</option>
            <option value="verified" ${user.verification_status === "verified" ? "selected" : ""}>Verified</option>
            <option value="rejected" ${user.verification_status === "rejected" ? "selected" : ""}>Rejected</option>
          </select>`)
        : "—"}</td>
      <td>${user.role === "business_owner" && user.verification_status === "not_required"
        ? "Not required"
        : user.role === "business_owner" ? `<div class="verification-doc-links">
        ${user.has_bir_document ? `<button type="button" class="table-action" data-document-type="bir" data-user-id="${Number(user.id)}">View BIR</button>` : "<span>BIR missing</span>"}
        ${user.has_government_id ? `<button type="button" class="table-action" data-document-type="id" data-user-id="${Number(user.id)}">View ID</button>` : "<span>ID missing</span>"}
      </div>` : "—"}</td>
      <td><label class="sr-only" for="user-role-${Number(user.id)}">Role for ${escapeHtml(user.full_name)}</label>
        <select id="user-role-${Number(user.id)}" class="user-role-select" data-user-id="${Number(user.id)}">
          <option value="tourist" ${user.role === "tourist" ? "selected" : ""}>Tourist</option>
          <option value="business_owner" ${user.role === "business_owner" ? "selected" : ""}>Business owner</option>
          <option value="admin" ${user.role === "admin" ? "selected" : ""}>Administrator</option>
        </select>
      </td>
    </tr>`).join("")}</tbody>
  </table>`;
}

async function refreshOverview() {
  overviewData = await api("/api/admin/overview");
  renderOverview();
  renderListings();
}

async function refreshUsers() {
  users = await api("/api/admin/users");
  renderUsers();
}

function renderContactMessages(data) {
  contactMessages = data.messages;
  const unreadCount = Number(data.unreadCount);
  const countBadge = document.getElementById("newContactMessageCount");
  countBadge.textContent = unreadCount;
  countBadge.hidden = unreadCount === 0;

  const target = document.getElementById("contactMessagesList");
  if (!contactMessages.length) {
    target.innerHTML = '<div class="admin-panel"><p class="admin-empty">No messages have been received.</p></div>';
    return;
  }
  target.innerHTML = contactMessages.map(contactMessage => `
    <article class="admin-contact-message ${contactMessage.is_read ? "" : "is-unread"}">
      <div class="admin-contact-message-heading">
        <div>
          <span class="status-pill ${contactMessage.is_read ? "status-approved" : "status-pending"}">
            ${contactMessage.is_read ? "Read" : "New"}
          </span>
          <h2>${escapeHtml(contactTopicLabels[contactMessage.topic] || contactMessage.topic)}</h2>
          <p class="admin-contact-message-meta">
            <strong>${escapeHtml(contactMessage.name)}</strong> ·
            <a href="mailto:${encodeURIComponent(contactMessage.email).replace(/%40/gi, "@")}">${escapeHtml(contactMessage.email)}</a> ·
            ${escapeHtml(contactMessage.created_at)}
          </p>
        </div>
        ${contactMessage.is_read ? "" : `<button type="button" class="table-action" data-mark-read="${Number(contactMessage.id)}">Mark as read</button>`}
      </div>
      <p class="admin-contact-message-body">${escapeHtml(contactMessage.message)}</p>
    </article>
  `).join("");
}

async function refreshContactMessages() {
  renderContactMessages(await api("/api/admin/contact-messages"));
}

function openListingDialog(listing) {
  const dialog = document.getElementById("listingDialog");
  const form = document.getElementById("listingForm");
  form.reset();
  document.getElementById("listingId").value = listing ? listing.id : "";
  document.getElementById("listingDialogTitle").textContent = listing ? "Edit listing" : "Add listing";
  if (listing) {
    Object.entries({
      name: listing.name,
      category: listing.category,
      location: listing.location,
      price: listing.price,
      phone: listing.phone,
      email: listing.email,
      status: listing.status,
      image: listing.image,
      latitude: listing.latitude,
      longitude: listing.longitude,
      description: listing.description
    }).forEach(([name, value]) => { form.elements[name].value = value || ""; });
  } else {
    form.elements.status.value = "approved";
  }
  dialog.hidden = false;
  form.elements.name.focus();
}

function closeListingDialog() {
  document.getElementById("listingDialog").hidden = true;
}

document.querySelectorAll(".admin-nav[data-section]").forEach(button => {
  button.addEventListener("click", async () => {
    setSection(button.dataset.section);
    try {
      if (button.dataset.section === "users") await refreshUsers();
      if (button.dataset.section === "listings") await refreshOverview();
      if (button.dataset.section === "messages") await refreshContactMessages();
    } catch (error) {
      showMessage(error.message, true);
    }
  });
});

document.querySelectorAll("[data-open-section]").forEach(button => {
  button.addEventListener("click", () => {
    setSection(button.dataset.openSection);
    document.getElementById("statusFilter").value = "pending";
    renderListings();
  });
});

document.getElementById("statusFilter").addEventListener("change", renderListings);
document.getElementById("createListingButton").addEventListener("click", () => openListingDialog());
document.getElementById("closeListingDialog").addEventListener("click", closeListingDialog);
document.getElementById("cancelListingDialog").addEventListener("click", closeListingDialog);
document.getElementById("listingDialog").addEventListener("click", event => {
  if (event.target.id === "listingDialog") closeListingDialog();
});

document.getElementById("listingForm").addEventListener("submit", async event => {
  event.preventDefault();
  const form = event.currentTarget;
  const values = Object.fromEntries(new FormData(form).entries());
  values.price = Number(values.price);
  values.latitude = values.latitude === "" ? null : Number(values.latitude);
  values.longitude = values.longitude === "" ? null : Number(values.longitude);
  const listingId = document.getElementById("listingId").value;
  try {
    await api(listingId ? `/api/admin/listings/${listingId}` : "/api/admin/listings", {
      method: listingId ? "PUT" : "POST",
      body: JSON.stringify(values)
    });
    closeListingDialog();
    showMessage(listingId ? "Listing updated." : "Listing created.");
    await refreshOverview();
  } catch (error) {
    showMessage(error.message, true);
  }
});

document.getElementById("listingsTable").addEventListener("click", async event => {
  const button = event.target.closest("button[data-action]");
  if (!button) return;
  const listing = overviewData.listings.find(item => item.id === Number(button.dataset.id));
  if (!listing) return;

  if (button.dataset.action === "edit") {
    openListingDialog(listing);
    return;
  }
  if (button.dataset.action === "delete" && !window.confirm(`Delete "${listing.name}"? This cannot be undone.`)) return;

  try {
    if (button.dataset.action === "delete") {
      await api(`/api/admin/listings/${listing.id}`, { method: "DELETE" });
      showMessage("Listing deleted.");
    } else {
      await api(`/api/admin/listings/${listing.id}/status`, {
        method: "PATCH",
        body: JSON.stringify({ status: button.dataset.action === "approve" ? "approved" : "rejected" })
      });
      showMessage(`Listing ${button.dataset.action === "approve" ? "approved" : "rejected"}.`);
    }
    await refreshOverview();
  } catch (error) {
    showMessage(error.message, true);
  }
});

document.getElementById("pendingPreview").addEventListener("click", event => {
  const button = event.target.closest("button[data-review]");
  if (!button) return;
  document.getElementById("statusFilter").value = "pending";
  setSection("listings");
  renderListings();
  const listing = overviewData.listings.find(item => item.id === Number(button.dataset.review));
  if (listing) openListingDialog(listing);
});

document.getElementById("usersTable").addEventListener("change", async event => {
  const select = event.target.closest("select[data-user-id]");
  if (!select) return;
  select.disabled = true;
  try {
    await api(`/api/admin/users/${select.dataset.userId}/role`, {
      method: "PATCH",
      body: JSON.stringify({ role: select.value })
    });
    showMessage("User role updated.");
    await refreshUsers();
  } catch (error) {
    showMessage(error.message, true);
    await refreshUsers();
  }
});

document.getElementById("usersTable").addEventListener("change", async event => {
  const select = event.target.closest("select[data-verification-id]");
  if (!select) return;
  select.disabled = true;
  try {
    await api(`/api/admin/users/${select.dataset.verificationId}/verification`, {
      method: "PATCH",
      body: JSON.stringify({ status: select.value })
    });
    showMessage("Business verification status updated.");
    await refreshUsers();
  } catch (error) {
    showMessage(error.message, true);
    await refreshUsers();
  }
});

function closeDocumentPreview() {
  document.getElementById("documentPreviewFrame").src = "about:blank";
  document.getElementById("documentPreviewDialog").hidden = true;
}

document.getElementById("usersTable").addEventListener("click", event => {
  const button = event.target.closest("button[data-document-type]");
  if (!button) return;
  const user = users.find(item => item.id === Number(button.dataset.userId));
  if (!user) return;

  const documentType = button.dataset.documentType;
  document.getElementById("documentPreviewTitle").textContent =
    `${documentType === "bir" ? "BIR Certificate" : "Government ID"} — ${user.full_name}`;
  document.getElementById("documentPreviewFrame").src =
    `/api/admin/users/${user.id}/documents/${documentType}`;
  document.getElementById("documentPreviewDialog").hidden = false;
  document.getElementById("closeDocumentPreview").focus();
});

document.getElementById("contactMessagesList").addEventListener("click", async event => {
  const button = event.target.closest("button[data-mark-read]");
  if (!button) return;
  button.disabled = true;
  try {
    await api(`/api/admin/contact-messages/${button.dataset.markRead}/read`, { method: "PATCH" });
    await refreshContactMessages();
  } catch (error) {
    showMessage(error.message, true);
    button.disabled = false;
  }
});

document.getElementById("closeDocumentPreview").addEventListener("click", closeDocumentPreview);
document.getElementById("documentPreviewDialog").addEventListener("click", event => {
  if (event.target.id === "documentPreviewDialog") closeDocumentPreview();
});
document.addEventListener("keydown", event => {
  if (event.key === "Escape" && !document.getElementById("documentPreviewDialog").hidden) {
    closeDocumentPreview();
  }
});

document.getElementById("logoutButton").addEventListener("click", async () => {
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
  if (user.role !== "admin") {
    window.location.replace("index.html");
    return;
  }

  document.getElementById("adminName").textContent = user.fullName;
  try {
    await refreshOverview();
    await refreshContactMessages();
  } catch (error) {
    showMessage(error.message, true);
  }
}

initialize();
