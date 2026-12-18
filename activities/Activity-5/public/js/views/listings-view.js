/**
 * Listings View - DOM rendering for Tara Mati! listings
 * Uses template literals for clean HTML generation
 */

import { categories } from "../models/listings-model.js";

// Helper to format currency using Intl.NumberFormat (en-PH, PHP)
export function formatPrice(value) {
  return new Intl.NumberFormat("en-PH", {
    style: "currency",
    currency: "PHP"
  }).format(value);
}

export function formatListingPrice(listing) {
  return listing.price_label || formatPrice(listing.price);
}

// Helper to get category display name
export function getCategoryName(categoryId) {
  const category = categories.find(c => c.id === categoryId);
  return category ? category.name : categoryId;
}

export function getListingCategoryLabel(listing) {
  return listing.category_label || getCategoryName(listing.category);
}

// Render a single listing card into a container
export function renderListingCard(listing) {
  const image = document.createElement("img");
  image.src = listing.image;
  image.alt = listing.name;
  image.loading = "lazy";

  const badge = document.createElement("span");
  badge.className = "listing-card-badge";
  badge.textContent = "Approved";

  const content = document.createElement("div");
  content.className = "listing-card-content";

  const title = document.createElement("h3");
  title.textContent = listing.name;

  const category = document.createElement("div");
  category.className = "category";
  category.textContent = getListingCategoryLabel(listing);

  const location = document.createElement("div");
  location.className = "location";
  location.innerHTML = `📍 ${listing.location}`;

  const description = document.createElement("p");
  description.style.color = "var(--text-light)";
  description.textContent = listing.description;

  const price = document.createElement("div");
  price.className = "price";
  price.textContent = formatListingPrice(listing);

  const button = document.createElement("button");
  button.className = "listing-card-btn";
  button.textContent = "View Details";
  button.addEventListener("click", () => {
    window.location.href = `listing-details.html?listing=${listing.id}`;
  });

  content.appendChild(title);
  content.appendChild(category);
  content.appendChild(location);
  content.appendChild(description);
  content.appendChild(price);
  content.appendChild(button);

  const card = document.createElement("div");
  card.className = "listing-card";
  const imageWrapper = document.createElement("div");
  imageWrapper.className = "listing-card-image";
  imageWrapper.appendChild(image);
  imageWrapper.appendChild(badge);
  card.appendChild(imageWrapper);
  card.appendChild(content);

  return card;
}

// Render all listing cards into a grid container
export function renderListings(listings, gridElement) {
  gridElement.innerHTML = "";
  if (!listings || listings.length === 0) {
    const empty = document.createElement("div");
    empty.className = "empty-state";
    const h3 = document.createElement("h3");
    h3.textContent = "No listings found";
    const p = document.createElement("p");
    p.textContent = "Try adjusting your search or filters.";
    empty.appendChild(h3);
    empty.appendChild(p);
    gridElement.appendChild(empty);
    return;
  }
  listings.forEach(listing => {
    gridElement.appendChild(renderListingCard(listing));
  });
}

// Render category cards
export function renderCategories(container) {
  container.innerHTML = "";
  categories.forEach(cat => {
    const article = document.createElement("article");
    article.className = "category-card";
    article.dataset.category = cat.id;
    article.innerHTML = `
      <div class="cat-icon">${cat.icon}</div>
      <h3>${cat.name}</h3>
      <p>${cat.count} listings</p>
    `;
    container.appendChild(article);
  });
}

// Render a single listing detail
export function renderListingDetails(listing, container) {
  if (!listing) {
    const no = document.createElement("p");
    no.textContent = "Listing not found.";
    container.appendChild(no);
    return;
  }

  const escapeHtml = value => String(value ?? "").replace(/[&<>"']/g, character => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    "\"": "&quot;",
    "'": "&#39;"
  })[character]);
  const rating = Number(listing.rating);
  const metaItems = [
    ["Price", formatListingPrice(listing)],
    ["Phone", listing.phone],
    ["Email", listing.email],
    ["Rating", Number.isFinite(rating) && rating > 0 ? `⭐ ${rating}` : ""]
  ].filter(([, value]) => value);

  const html = `
    <h1>${escapeHtml(listing.name)}</h1>
    <span class="category-badge">${escapeHtml(getListingCategoryLabel(listing))}</span>
    <div class="location-info">📍 ${escapeHtml(listing.location)}</div>
    <div class="description">${escapeHtml(listing.description)}</div>
    <div class="listing-meta">
      ${metaItems.map(([label, value]) => `
        <div class="meta-item"><span class="meta-label">${escapeHtml(label)}</span><span class="meta-value">${escapeHtml(value)}</span></div>
      `).join("")}
    </div>
  `;
  container.innerHTML = html;
}
