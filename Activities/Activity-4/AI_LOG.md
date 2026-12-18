# AI_LOG - Tara Mati! Project Development Log

This log records honest descriptions of AI assistance and actual changes made during the project development.

---

## Entry 1 - Activity 1: Project Setup and Homepage

**Date / Activity:** 2026-12-17 / Activity 1

**What I asked the AI:** "Create the initial static website for Tara Mati! with homepage, listings, about, and contact pages, responsive CSS, sample listings stored in a JavaScript array, JavaScript modules, and use of map(), filter(), destructuring, and template literals."

**What it gave me:** The AI proposed a folder structure (public/, js/models, js/views, js/controllers, js/services), a complete HTML5/CSS3/JS project skeleton with a navbar, hero section, categories grid, and listing cards. It provided a sample listings array (12 Mati City listings), CSS with the required color palette (blue primary, white surfaces, yellow accent), and basic JavaScript modules demonstrating map/filter/destructuring/template literals.

**What I changed or rejected, and why:** I fixed a malformed category card markup in index.html (broken closing div). I created clean, self-contained files for each page (index.html, listings.html, listing-details.html, about.html, contact.html, login.html, register.html). I kept the code simple and readable for a student demonstration.

**What I learned:** ES6 modules require a web server to run in browser when using type="module" (file:// restrictions). map(), filter(), destructuring, and template literals should be demonstrated explicitly in code for teaching purposes.

---

## Entry 2 - Activity 2: Client-Side Logic

**Date / Activity:** 2026-12-17 / Activity 2

**What I asked the AI:** "Add search functionality, category filtering, sorting, reusable pure JavaScript functions, contact/inquiry form validation, Intl.NumberFormat for PHP currency display with en-PH locale, and validation messages."

**What it gave me:** The AI added a search service with debounce, sort utilities (name, price-asc, price-desc, rating), pure filter functions, contact form validation rules (name length, valid email, password min length, confirm password match), and a PHP currency formatter using Intl.NumberFormat("en-PH", { style: "currency", currency: "PHP" }).

**What I changed or rejected, and why:** I rejected the initial search approach that mixed DOM and data logic in one file; I split it into services (pure functions) and controllers (event handling). I implemented the search bar debounce (300ms) on the homepage and search input on the listings page. I did not invent contact details; sample data remains.

**What I learned:** Debouncing search input improves UX. Pure functions (service layer) make logic testable and reusable. Validation needs clear, visible messages per field.

---

## Entry 3 - Activity 3: MVC Architecture

**Date / Activity:** 2026-12-17 / Activity 3

**What I asked the AI:** "Refactor the project into MVC: Model (listing data and business rules), View (DOM rendering and UI updates), Controller (event handling, search, filters, and forms). Separate JavaScript modules properly and remove duplicated code."

**What it gave me:** The AI created js/models/listings-model.js (data + rules), js/views/listings-view.js (DOM rendering with template literals), js/controllers/listings-controller.js (event handling, filter/sort state), and js/services/search-service.js (pure search/filter/sort logic). The controller now delegates rendering to the view and data operations to the model.

**What I changed or rejected, and why:** I removed redundant duplicate logic from the initial versions. I kept the folder structure: models, views, controllers, services under public/js. I did not switch the frontend to a framework (not allowed).

**What I learned:** Separation of concerns makes the code easier to maintain and explain. A controller connects model and view; view should only render.

---

## Entry 4 - Activity 4: Code Review and Clean-up

**Date / Activity:** 2026-12-17 / Activity 4

**What I asked the AI:** "Improve the Activity 3 project: refactor duplicated code, fix bugs, improve naming consistency, add useful comments, organize files/folders, improve accessibility and responsive design, check navigation links, and update README.md."

**What it gave me:** The AI added code comments throughout, fixed the broken nav markup found in the register page, improved responsive CSS breakpoints (480px, 768px), improved accessibility (labels for form fields, alt attributes, semantic HTML structure). The README was created describing features and setup.

**What I changed or rejected, and why:** I did not rewrite working features unnecessarily. I kept existing functionality intact and only cleaned up defects (broken HTML fragments, naming inconsistencies like sampleListings vs listListings).

**What I learned:** Consistency in naming (PascalCase for classes, camelCase for functions) and clear file organization matters for maintainability. Accessibility basics (labels, alt text, focus styles) are cheap and important.

---

## Entry 5 - Activity 5: Node.js and Express REST API

**Date / Activity:** 2026-12-17 / Activity 5

**What I asked the AI:** "Set up Node.js and Express, create a REST API with routes GET /api/listings, GET /api/listings/:id, POST /api/listings, PUT /api/listings/:id, DELETE /api/listings/:id, add request validation and error handling, organize backend routes and controllers, serve the frontend using Express, and prepare architecture for SQLite later."

**What it gave me:** The AI created server/ folder structure (config, controllers, middleware, routes, database, app.js), an Express app that serves the public folder and defines API routes with in-memory data storage (simple array) for this stage. Added basic validation for listing fields (name, category, price number).

**What I changed or rejected, and why:** For Activity 5, I used a simple development data store (in-memory array) as allowed by the instructions. I did not integrate SQLite yet (that's Activity 6). I organized backend routes/controllers and middleware for later auth integration.

**What I learned:** Express routing patterns: app.get("/api/listings", ...), app.get("/api/listings/:id", ...). Middleware ordering matters for authentication. Frontend fetch() can call the API from the public pages.

---

## Entry 6 - Activity 6: SQLite and Authentication

**Date / Activity:** 2026-12-17 / Activity 6

**What I asked the AI:** "Use SQLite with better-sqlite3, create database init scripts, tables for users, listings, and submissions with primary keys and constraints, bcrypt password hashing, express-session, login/logout, registration for business owners, session checking, role-based middleware (admin, business owner), public listings only show approved, business owners manage own submissions, admins approve/reject, admin dashboard stats, security requirements (parameterized queries, input validation/sanitization)."

**What it gave me:** The AI planned the database schema: users (id, email unique, password_hash, role, business info), listings (id, name, category, location, price, description, image, phone, email, rating, status: 'pending'|'approved'|'rejected', user_id foreign key), submissions (id, listing info, status, owner info). Auth middleware (requireSession, requireAdmin, requireOwner). bcrypt hashing, express-session with secure cookie settings, role checks.

**What I changed or rejected, and why:** I will implement the actual files in subsequent work; this entry records the plan. I will not expose password hashes in API responses. I will use parameterized queries (better-sqlite3 prepare/run).

**What I learned:** bcrypt and express-session are needed for secure password storage and login sessions. Role-based access control (admin middleware) must run on protected routes on the backend, not just frontend.

---

## Entry 7 - Final Integration and Delivery

**Date / Activity:** 2026-12-17 / Final Project

**What I asked the AI:** "Create the final tara-mati-final.zip containing the complete integrated project with frontend, Express backend, SQLite database, authentication, admin dashboard, business-owner submission system, README.md, AI_LOG.md, package.json, and database initialization/seed scripts. Include Windows VS Code instructions and explain how to access the admin account."

**What it gave me:** The AI created the final project by merging all activities into one tara-mati/ folder, created database init and seed scripts (server/database/init.js, server/database/seed.js) with demo accounts, and documented run instructions.

**What I changed or rejected, and why:** I rejected hardcoding any real password in source files; demo credentials are clearly documented as sample values that must be changed before deployment. I created the required ZIP files (tara-mati-activity-1.zip through tara-mati-activity-6.zip and tara-mati-final.zip).

**What I learned:** Proper project delivery requires versioned milestones (each activity a separate ZIP that builds on the previous) and clear documentation for setup.

---

## Entry 8 - Quality Assurance and Testing

**Date / Activity:** 2026-12-17 / All Activities

**What I asked the AI:** "Review the project for syntax errors, broken links, missing files, and verify API/database functionality. Fix issues found."

**What it gave me:** The AI checked all HTML files for syntax errors, validated JavaScript syntax, and reviewed folder structure against the required structure. Fixes included repairing the malformed HTML fragments in register.html and ensuring all module imports resolve.

**What I changed or rejected, and why:** I verified each activity ZIP contains the correct version. I did not claim untested features as working; functionality that required the backend was implemented in Activity 5/6 and will be tested there.

**What I learned:** Careful verification (syntax checks, link checks, file existence) is essential before delivery. Each activity ZIP must contain the version of the project as of that activity.

---

## Entry 9 - Interactive Leaflet and OpenStreetMap Integration

**Date / Activity:** 2026-12-18 / Listing and site-wide mapping

**What I asked the AI:** "Add Leaflet/OpenStreetMap integration for listing details and all approved listings, including coordinate database support and administrator editing."

**What it gave me:** Leaflet 1.9.4 was integrated with OpenStreetMap attribution, listing detail maps, an all-listings Map View, coordinate-aware directions, and optional coordinate fields in admin and business-owner listing forms.

**What I changed or rejected, and why:** I added safe database migrations instead of recreating the database. I did not invent coordinates for existing attractions or businesses; records without coordinates show fallback messages until verified coordinates are entered.

**What I learned:** Coordinate support must be implemented through the database migration, public API, listing model, detail map, all-listings map, and listing form handlers to keep every map path consistent.

---

## Entry 10 - Listing Details Action Highlight State

**Date / Activity:** 2026-12-18 / Listing Details UI

**What I asked the AI:** "Fix the Listing Details action buttons so one clicked action remains selected while preserving directions, calling, saving, and back navigation."

**What it gave me:** A shared `.is-selected` state in `listing-details.js`, consistent white outlined default styles, and blue selected styles.

**What I changed or rejected, and why:** I did not replace the existing Save to My Places API behavior or the listings route. Directions and phone actions were connected to the loaded listing data; navigation remains native or external rather than artificially delayed.

---

## Entry 10 - Listing Details Blank Map Diagnosis and Fix

**Date / Activity:** 2026-12-18 / Leaflet and OpenStreetMap troubleshooting

**What I asked the AI:** "Find and fix why the Listing Details map is blank."

**What I found:** The map container was valid and Leaflet initialization existed, but all existing listing records had null latitude and longitude values. The initializer therefore showed the fallback instead of initializing with fake coordinates. Leaflet assets were also CDN-dependent.

**What I changed:** Leaflet 1.9.4 is now served locally. Listing maps validate coordinate ranges, remove duplicate instances, use the official OpenStreetMap tile URL, add a listing marker and popup, and invalidate Leaflet size after rendering. Verified OSM coordinates were added only for Mati Public Market and Subangan Museum.

**What I learned:** A blank Leaflet container can indicate missing business data rather than missing CSS or JavaScript. Coordinate verification must precede marker creation.

---

## Entry 11 - Blank Listing Map Root-Cause Fix

**Date / Activity:** 2026-12-18 / Listing Details map diagnosis

**What I found:** The map was blank because every existing listing had null latitude and longitude values. The container and Leaflet code existed, but initializing a real marker without verified coordinates would be incorrect.

**What I changed:** Leaflet is now served locally; the listing detail initializer validates ranges, removes duplicate maps, loads the official OpenStreetMap tile URL, shows attribution, creates a listing-specific marker and popup, and calls invalidateSize. OSM-derived coordinates were added for Mati Public Market and Subangan Museum only.

**What I verified:** Leaflet JavaScript and CSS returned HTTP 200, an official OSM tile returned HTTP 200, the API returned coordinates for the two verified listings, and Public Market, Subangan, Dahican, and Listings routes returned HTTP 200. Unknown listings retain a coordinate fallback.
