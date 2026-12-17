# Tara Mati! - Mati City Tourism Directory and Local Business Information System

Tara Mati! is a modern web application for discovering tourist destinations, local businesses, restaurants, accommodations, and other useful establishments in Mati City, Davao Oriental, Philippines.

## Features

- **Homepage** with hero section and search
- **Listings** page with search, category filters, and sorting
- **Listing details** page
- **About** and **Contact** pages
- **Authentication** (login/register) — Tourists, business owners, and admins
- **Tourist Dashboard** for managing saved places and exploring approved listings
- **Business-owner Dashboard** for managing listings and tracking review status
- **Admin Dashboard** for managing listings, accounts, business verification, and support messages
- Inline BIR and government-ID previews in the admin dashboard; files are stored as private database blobs
- Contact form messages for problems and feedback, delivered to the admin inbox
- **SQLite database** with user and listing storage
- **Responsive design** for desktop, tablet, and mobile

## Technology Stack

- **Frontend:** Vanilla HTML5, CSS3, JavaScript (ES6+)
- **Backend:** Node.js, Express.js
- **Database:** SQLite (better-sqlite3)
- **Authentication:** Node.js scrypt password hashes and signed HTTP-only session cookies

## Project Structure

```
tara-mati/
├── public/
│   ├── index.html
│   ├── listings.html
│   ├── listing-details.html
│   ├── about.html
│   ├── contact.html
│   ├── login.html
│   ├── register.html
│   ├── admin.html
│   ├── tourist-dashboard.html
│   ├── business-dashboard.html
│   ├── business-verification.html
│   ├── css/
│   ├── images/
│   └── js/
│       ├── admin.js
│       ├── auth.js
│       ├── contact.js
│       ├── business-dashboard.js
│       ├── tourist-dashboard.js
│       ├── listing-details.js
│       ├── business-verification.js
│       ├── models/
│       ├── views/
│       ├── controllers/
│       └── services/
├── server/
│   ├── config/
│   ├── controllers/
│   ├── middleware/
│   │   └── business-documents.js
│   ├── routes/
│   ├── database/
│   │   ├── init.js
│   │   └── create-admin.js
│   └── app.js
├── package.json
└── .gitignore
```

## Getting Started

### Prerequisites

- Node.js (version 22 or higher)
- npm (comes with Node.js)

### Installation

1. Install dependencies:
   ```
   npm install
   ```

2. Initialize the database (the server also initializes it automatically):
   ```
   npm run db:init
   ```

3. Create the first administrator. Set these environment variables in your shell:
   - `ADMIN_EMAIL`
   - `ADMIN_PASSWORD` (at least 8 characters)
   - `ADMIN_NAME`

   For PowerShell, for example:
   ```
   $env:ADMIN_EMAIL = "admin@example.com"
   $env:ADMIN_PASSWORD = "use-a-unique-password"
   $env:ADMIN_NAME = "Site Administrator"
   npm run admin:create
   Remove-Item Env:ADMIN_EMAIL, Env:ADMIN_PASSWORD, Env:ADMIN_NAME
   ```

   In development, the server creates a private session key under the ignored `data/private/` directory and reuses it across restarts. For production, set a persistent, private `SESSION_SECRET` before starting the server.

4. Start the server:
   ```
   npm start
   ```

### Shared online database with Turso

The app uses local SQLite unless both `TURSO_DATABASE_URL` and `TURSO_AUTH_TOKEN` are set. When configured, the Express server connects to Turso and stores accounts, listings, favorites, support messages, and protected business-verification documents there. Keep the token server-side; never put it in frontend code or commit it.

To migrate the current local database:

1. Create a Turso **libSQL** database (the default SQLite-compatible database type) and create an authentication token. Do not use the newer `--tursodb` engine with this app's libSQL client.
2. Copy `.env.example` to `.env`, then set `TURSO_DATABASE_URL` and `TURSO_AUTH_TOKEN` to the values from Turso. Keep `.env` private; it is ignored by Git.
3. Stop the local server and back up the `data` folder. Ensure the Turso database is empty; the migration command creates its schema and refuses to merge into an already populated database.
4. Run `npm run db:migrate:turso`. It copies the local users (including password hashes), listings, saved places, contact messages, and verification files into Turso. The source SQLite database and files are left unchanged. If the local database or verification folder is stored elsewhere, set `LOCAL_DATABASE_PATH` or `LOCAL_DOCUMENTS_PATH` in `.env`.
5. To run locally against SQLite again, remove or blank both Turso variables. With both set, the app uses Turso instead of the local database.

The current SQLite file and any legacy verification uploads are local-only until this migration succeeds. After migrating, all devices must use the same deployed site URL to share accounts and data. A new device should sign in again; local session cookies are not migrated.

### Deploying on Render

The included `render.yaml` configures a free Render web service from the `ram` branch. Connect the GitHub repository as a Blueprint and provide `TURSO_DATABASE_URL` and `TURSO_AUTH_TOKEN` as private service environment variables. Render generates `SESSION_SECRET` for the deployed app. The Render free service can sleep while idle; application data remains in Turso. Free-service availability and Turso quotas/limits apply.

Business verification documents are stored as BLOBs in the same private database and are returned only through the admin-protected preview API. Do not commit the local database, `.env`, or verification files.

### Demo Accounts

Public registration supports tourist and business-owner accounts. Business-owner sign-up requires a BIR Certificate of Registration and a valid government-issued ID (PDF, JPG, or PNG, up to 5 MB each). Documents are stored outside the public directory and can only be viewed by admins in the dashboard. Business owners must pass manual admin verification before submitting listings; rejected owners can replace their documents from the verification page. Verified business owners can add, edit, and remove their listings from the business dashboard; edits return a listing to pending review. Tourists can browse approved listings without uploading documents.

Existing business-owner accounts created before document verification was added are grandfathered and remain usable.

### Accessing the Site

After starting the server, open your browser and go to:

- `http://localhost:3000` (Home)
- `http://localhost:3000/listings` (Listings)
- `http://localhost:3000/login` (Login)
- `http://localhost:3000/admin` (Admin dashboard; administrator sign-in required)
- `http://localhost:3000/business-dashboard` (Business-owner dashboard; verified business-owner sign-in required)
- `http://localhost:3000/tourist-dashboard` (Tourist dashboard; tourist sign-in required)
- `http://localhost:3000/tourist-listings` (Dedicated tourist listings and category filters)

### API Endpoints

- `GET /api/listings` — Get all approved listings
- `GET /api/listings/:id` — Get a single listing by ID
- `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/logout` — Account access
- `POST /api/auth/business-documents` — Replace verification documents for a pending/rejected business-owner account
- `GET /api/admin/overview`, `GET /api/admin/users` — Administrator dashboard data
- `GET /api/admin/contact-messages` — Admin-only support inbox
- `PATCH /api/admin/contact-messages/:id/read` — Mark a contact message as read
- `GET /api/admin/users/:id/documents/:documentType` — Admin-only inline document preview (`bir` or `id`)
- `PATCH /api/admin/users/:id/verification` — Admin verification decision
- `/api/admin/listings` — Administrator listing creation, editing, approval, rejection, and deletion
- `/api/admin/users/:id/role` — Administrator role management
- `GET /api/business/dashboard` — Signed-in business owner's listings and status counts
- `PUT` / `DELETE /api/business/listings/:id` — Edit or remove an owner's listing
- `GET /api/tourist/dashboard` — Tourist profile summary and saved places
- `GET /api/tourist/favorites`, `POST /api/tourist/favorites/:listingId`, `DELETE /api/tourist/favorites/:listingId` — Manage saved places
- `POST /api/contact` — Send a problem report or feedback message to the admin inbox
- `POST /api/listings` — Submit a listing for review (verified business owners only)

## Scripts

- `npm start` — Start the Express server
- `npm run db:init` — Create database tables
- `npm run db:migrate:turso` — Migrate the local SQLite database and verification files to an empty Turso database
- `npm run admin:create` — Create an administrator from environment variables

## Note

This project uses sample data for demonstration. Any sample listings are placeholders and not verified businesses.

## UI Enhancements
- Mati tourism-inspired SVG logo and compact mark
- Compact login and registration cards with floating labels
- Tourist and Business Owner public registration roles
- Shared responsive hamburger navigation with role-aware menu links

## Interactive Maps
- Listing Details pages use Leaflet and OpenStreetMap for listing-specific maps.
- The Listings page provides List and Map views for approved listings.
- Administrators and permitted Business Owners can enter optional latitude and longitude values.
- Listings without verified coordinates show a clear unavailable-location message instead of inaccurate map markers.
