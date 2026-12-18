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
- Inline BIR and government-ID previews in the admin dashboard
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

3. Create the first administrator using either the public first-time setup page or the CLI.

   For the browser setup, generate a strong secret:

   ```
   node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
   ```

   Set the resulting value as `ADMIN_SETUP_SECRET` in the server environment (Render: **Dashboard → your service → Environment**). Keep it private; do not commit it or share it. Then open `https://your-service.onrender.com/admin-setup`, enter the secret, and choose an administrator name, email, and password. The setup page is public, but account creation requires the secret and is disabled as soon as an admin exists. Admin passwords must be 12-128 characters and are stored as scrypt hashes. The setup secret is not an admin password.

   Render Free services use an ephemeral filesystem, so SQLite accounts and other local database data may be lost after a restart or redeploy. Keep the setup secret private so you can recreate the first admin if the database is reset; lasting data requires persistent database storage.

   Alternatively, create an admin from the command line by setting these environment variables:
   - `ADMIN_EMAIL`
   - `ADMIN_PASSWORD` (at least 8 characters)
   - `ADMIN_NAME`

   For PowerShell, for example:
   ```
   Set-Location "pathfile"
   $env:ADMIN_EMAIL = "admin@example.com"
   $env:ADMIN_PASSWORD = "use-a-unique-password"
   $env:ADMIN_NAME = "Site Administrator"
   npm run admin:create
   Remove-Item Env:ADMIN_EMAIL, Env:ADMIN_PASSWORD, Env:ADMIN_NAME
   ```

   The script creates an account with the `admin` role and stores the password as a scrypt hash, not plaintext. Use a valid email, a password 8-128 characters long, and a name of at least 2 characters. The repository does not include a shared default admin password. Create the account against the same SQLite database the app will use; if you deploy a fresh database, create an admin there too.

   In development, the server creates a private session key under the ignored `data/private/` directory and reuses it across restarts. For production, set a persistent, private `SESSION_SECRET` before starting the server.

4. Start the server:
   ```
   npm start
   ```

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
- `npm run admin:create` — Create an administrator from environment variables
- `npm test` — Run the tests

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
