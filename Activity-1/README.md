# Tara Mati! — Activity 1

## Activity and Cumulative Scope
This is the Activity 1 starting version reconstructed from Git commit `7508222`. It contains the initial public tourism-directory frontend and early Express/SQLite project structure. This is the baseline stage; later authentication, role dashboards, maps, and verification features are not part of this stage.

## Features Included
- Homepage and public navigation
- Listings directory and listing details
- About and Contact pages
- Category/search-oriented frontend structure
- MVC-style JavaScript models, views, controllers, and services
- Initial Express server, database setup, and package configuration
- Responsive CSS and local image resources

## Technology Stack
- HTML5, CSS3, vanilla JavaScript
- Node.js and Express.js
- SQLite through `better-sqlite3` where included

## Project Structure
- `public/`: public HTML pages, CSS, JavaScript, and images
- `server/`: Express application, database scripts, middleware, and routes
- `package.json` and `package-lock.json`: dependencies and npm scripts
- `data/`: local runtime database files when generated

## Installation and Run
```powershell
npm install
npm run db:init
npm start
```
Open `http://localhost:3000`.

## Database
Run `npm run db:init` or start the server, if supported by the stage scripts. The server uses SQLite and creates local database state under `data/`.

## Known Limitations
This is the earliest reconstructed stage. It does not include Activity 2–6 authentication dashboards, maps, verification, or final UI enhancements.

## Historical Project README

# Tara Mati! - Mati City Tourism Directory and Local Business Information System

Tara Mati! is a modern web application for discovering tourist destinations, local businesses, restaurants, accommodations, and other useful establishments in Mati City, Davao Oriental, Philippines.

## Features

- **Homepage** with hero section and search
- **Listings** page with search, category filters, and sorting
- **Listing details** page
- **About** and **Contact** pages
- **Authentication** (login/register) — Business owners and Admins
- **Admin Dashboard** for managing listings and submissions
- **SQLite database** with user and listing storage
- **Responsive design** for desktop, tablet, and mobile

## Technology Stack

- **Frontend:** Vanilla HTML5, CSS3, JavaScript (ES6+)
- **Backend:** Node.js, Express.js
- **Database:** SQLite (better-sqlite3)
- **Authentication:** bcrypt, express-session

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
│   ├── css/
│   ├── images/
│   └── js/
│       ├── models/
│       ├── views/
│       ├── controllers/
│       └── services/
├── server/
│   ├── config/
│   ├── controllers/
│   ├── middleware/
│   ├── routes/
│   ├── database/
│   └── app.js
├── package.json
└── .gitignore
```

## Getting Started

### Prerequisites

- Node.js (version 16 or higher)
- npm (comes with Node.js)

### Installation

1. Install dependencies:
   ```
   npm install
   ```

2. Initialize and seed the database:
   ```
   npm run db:init
   npm run db:seed
   ```
   (Or run `node server/database/init.js` and `node server/database/seed.js`)

3. Start the server:
   ```
   npm start
   ```

### Demo Accounts

The seed script creates demo accounts. **For local development only.** Change these credentials before deployment.

- **Admin:** admin@tara-mati.local / admin123
- **Business Owner:** business@tara-mati.local / business123

### Accessing the Site

After starting the server, open your browser and go to:

- `http://localhost:3000` (Home)
- `http://localhost:3000/listings` (Listings)
- `http://localhost:3000/login` (Login)

### API Endpoints

- `GET /api/listings` — Get all approved listings
- `GET /api/listings/:id` — Get a single listing by ID
- `POST /api/listings` — Create a listing (admin only)
- `PUT /api/listings/:id` — Update a listing (admin/owner only)
- `DELETE /api/listings/:id` — Delete a listing (admin only)

## Scripts

- `npm start` — Start the Express server
- `npm run db:init` — Create database tables
- `npm run db:seed` — Seed sample data

## Note

This project uses sample data for demonstration. Any sample listings are placeholders and not verified businesses.
