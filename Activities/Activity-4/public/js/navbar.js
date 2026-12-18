const navbar = document.querySelector(".navbar");

if (navbar) {
  const container = navbar.querySelector(".container") || navbar;

  const brand = container.querySelector(".navbar-brand");
  if (brand) {
    brand.innerHTML = '<img class="navbar-brand-logo" src="images/tara-mati-logo.svg" alt="Tara Mati! Discover Mati City">';
  }

  container.querySelector(".nav-links")?.remove();

  const menuButton = document.createElement("button");
  menuButton.type = "button";
  menuButton.className = "hamburger-button";
  menuButton.setAttribute("aria-label", "Open navigation menu");
  menuButton.setAttribute("aria-expanded", "false");
  menuButton.setAttribute("aria-controls", "siteNavigation");
  menuButton.innerHTML = '<span></span><span></span><span></span>';

  const menu = document.createElement("div");
  menu.id = "siteNavigation";
  menu.className = "navbar-menu";
  menu.setAttribute("aria-hidden", "true");

  container.append(menuButton, menu);

  function closeMenu(restoreFocus = false) {
    menuButton.classList.remove("is-open");
    menu.classList.remove("is-open");
    menuButton.setAttribute("aria-expanded", "false");
    menuButton.setAttribute("aria-label", "Open navigation menu");
    menu.setAttribute("aria-hidden", "true");
    if (restoreFocus) menuButton.focus();
  }

  function openMenu() {
    menuButton.classList.add("is-open");
    menu.classList.add("is-open");
    menuButton.setAttribute("aria-expanded", "true");
    menuButton.setAttribute("aria-label", "Close navigation menu");
    menu.setAttribute("aria-hidden", "false");
  }

  menuButton.addEventListener("click", () => {
    menu.classList.contains("is-open") ? closeMenu() : openMenu();
  });

  document.addEventListener("keydown", event => {
    if (event.key === "Escape" && menu.classList.contains("is-open")) closeMenu(true);
  });

  document.addEventListener("click", event => {
    if (menu.classList.contains("is-open") && !navbar.contains(event.target)) closeMenu();
  });

  async function getSession() {
    try {
      const response = await fetch("/api/auth/me", { credentials: "same-origin" });
      if (response.status === 401) return null;
      const result = await response.json();
      return response.ok ? result.data : null;
    } catch {
      return null;
    }
  }

  function icon(name) {
    const icons = { home: "⌂", listings: "▦", about: "i", contact: "✉", login: "→", register: "＋", dashboard: "□", logout: "↗", users: "♙", submissions: "✓" };
    return icons[name] || "•";
  }

  function link(href, label, name, active = false) {
    return `<a class="navbar-menu-link${active ? " is-active" : ""}" href="${href}"${active ? ' aria-current="page"' : ""}><span aria-hidden="true">${icon(name)}</span><strong>${label}</strong></a>`;
  }

  function renderMenu(user) {
    const page = location.pathname.split("/").pop() || "index.html";
    let html = link("index.html", "Home", "home", page === "index.html" || page === "");
    html += link("listings.html", "Listings", "listings", page === "listings.html" || page === "listing-details.html");
    html += link("about.html", "About", "about", page === "about.html");
    html += link("contact.html", "Contact", "contact", page === "contact.html");

    if (!user) {
      html += link("login.html", "Login", "login", page === "login.html");
      html += link("register.html", "Register", "register", page === "register.html");
    } else if (user.role === "admin") {
      html += link("/admin", "Admin Dashboard", "dashboard", page === "admin.html");
      html += link("/admin", "Listing Management", "listings");
      html += link("/admin", "Business Submissions", "submissions");
      html += '<button class="navbar-menu-link navbar-logout" type="button"><span aria-hidden="true">↗</span><strong>Logout</strong></button>';
    } else if (user.role === "business_owner") {
      html += link("/business-dashboard", "Business Owner Dashboard", "dashboard", page === "business-dashboard.html");
      html += link("/business-dashboard", "My Listings", "listings");
      html += '<button class="navbar-menu-link navbar-logout" type="button"><span aria-hidden="true">↗</span><strong>Logout</strong></button>';
    } else {
      html += link("/tourist-dashboard", "Tourist Dashboard", "dashboard", page === "tourist-dashboard.html");
      html += '<button class="navbar-menu-link navbar-logout" type="button"><span aria-hidden="true">↗</span><strong>Logout</strong></button>';
    }

    menu.innerHTML = html;

    menu.querySelectorAll("a").forEach(anchor => anchor.addEventListener("click", () => closeMenu()));
    menu.querySelector(".navbar-logout")?.addEventListener("click", async () => {
      await fetch("/api/auth/logout", { method: "POST", credentials: "same-origin" });
      location.href = "index.html";
    });
  }

  getSession().then(renderMenu);

  const footerBrand = document.querySelector("footer .footer-section");
  if (footerBrand && !footerBrand.querySelector(".footer-logo-mark")) {
    const mark = document.createElement("img");
    mark.className = "footer-logo-mark";
    mark.src = "images/tara-mati-mark.svg";
    mark.alt = "Tara Mati!";
    footerBrand.prepend(mark);
  }
}
