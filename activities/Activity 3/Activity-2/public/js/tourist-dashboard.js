const message = document.getElementById("touristMessage");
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

function showMessage(text, isError = false) {
  message.textContent = text;
  message.classList.toggle("is-error", isError);
  message.classList.toggle("is-visible", Boolean(text));
}

function createFavoriteCard(listing) {
  const card = document.createElement("article");
  card.className = "listing-card";

  const imageWrapper = document.createElement("div");
  imageWrapper.className = "listing-card-image";
  const image = document.createElement("img");
  if (listing.image) image.src = listing.image;
  image.alt = listing.name;
  image.loading = "lazy";
  imageWrapper.appendChild(image);

  const badge = document.createElement("span");
  badge.className = "listing-card-badge";
  badge.textContent = "Saved";
  imageWrapper.appendChild(badge);

  const content = document.createElement("div");
  content.className = "listing-card-content";
  const title = document.createElement("h3");
  title.textContent = listing.name;
  const category = document.createElement("div");
  category.className = "category";
  category.textContent = listing.category.replace(/-/g, " ");
  const location = document.createElement("div");
  location.className = "location";
  location.textContent = `📍 ${listing.location}`;
  const description = document.createElement("p");
  description.className = "tourist-card-description";
  description.textContent = listing.description || "";
  const price = document.createElement("div");
  price.className = "price";
  price.textContent = new Intl.NumberFormat("en-PH", {
    style: "currency",
    currency: "PHP"
  }).format(listing.price);

  const actions = document.createElement("div");
  actions.className = "tourist-card-actions";
  const detailsLink = document.createElement("a");
  detailsLink.className = "listing-card-btn";
  detailsLink.href = `listing-details.html?listing=${encodeURIComponent(listing.id)}`;
  detailsLink.textContent = "View details";
  const removeButton = document.createElement("button");
  removeButton.className = "tourist-remove-button";
  removeButton.type = "button";
  removeButton.dataset.removeFavorite = listing.id;
  removeButton.textContent = "Remove";
  actions.append(detailsLink, removeButton);

  content.append(title, category, location, description, price, actions);
  card.append(imageWrapper, content);
  return card;
}

function renderDashboard() {
  document.getElementById("touristName").textContent = dashboardData.user.fullName;
  document.getElementById("touristEmail").textContent = dashboardData.user.email;

  document.getElementById("touristStats").innerHTML = `
    <article class="admin-stat">
      <span>Saved places</span>
      <strong>${Number(dashboardData.counts.favorites)}</strong>
      <small>Your travel shortlist</small>
    </article>
    <article class="admin-stat">
      <span>Places to explore</span>
      <strong>${Number(dashboardData.counts.approvedListings)}</strong>
      <small>Approved Mati City listings</small>
    </article>
  `;

  const target = document.getElementById("savedPlaces");
  target.replaceChildren();
  if (!dashboardData.favorites.length) {
    const empty = document.createElement("div");
    empty.className = "empty-state tourist-empty-state";
    const heading = document.createElement("h3");
    heading.textContent = "No saved places yet";
    const text = document.createElement("p");
    text.textContent = "Browse the directory and save places you would like to visit.";
    const link = document.createElement("a");
    link.className = "admin-button";
    link.href = "/tourist-listings";
    link.textContent = "Explore listings";
    empty.append(heading, text, link);
    target.appendChild(empty);
    return;
  }

  dashboardData.favorites.forEach(listing => target.appendChild(createFavoriteCard(listing)));
}

async function refreshDashboard() {
  dashboardData = await api("/api/tourist/dashboard");
  renderDashboard();
}

document.getElementById("savedPlaces").addEventListener("click", async event => {
  const button = event.target.closest("button[data-remove-favorite]");
  if (!button) return;
  button.disabled = true;
  try {
    await api(`/api/tourist/favorites/${button.dataset.removeFavorite}`, { method: "DELETE" });
    showMessage("Place removed from your saved list.");
    await refreshDashboard();
  } catch (error) {
    showMessage(error.message, true);
    button.disabled = false;
  }
});

document.getElementById("touristLogout").addEventListener("click", async () => {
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
  if (user.role !== "tourist") {
    window.location.replace(user.role === "admin"
      ? "/admin"
      : user.role === "business_owner" ? "/business-dashboard" : "index.html");
    return;
  }

  try {
    await refreshDashboard();
  } catch (error) {
    showMessage(error.message, true);
  }
}

initialize();
