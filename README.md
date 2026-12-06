# CivicPulse — Smart City Problem Reporter (MERN Stack)

A full-stack civic-tech platform enabling citizens to report local infrastructure issues with GPS coordinates and photos, track resolution progress publicly, and empower municipal administrators and field staff to verify, assign, resolve, and analyze civic complaints.

---

## Key Features

- **Public Civic Portal**: Home page with live database metrics, About Us, 6-step How It Works lifecycle, Contact Us form (stored in MongoDB), Public Complaint Tracking (`SCR-YYYY-XXXXXX`), and Interactive OpenStreetMap Civic Map.
- **Role-Based Authentication & Authorization**: JWT authentication + bcrypt password hashing (`saltRounds = 12`) with strict backend RBAC and object-level access control for `citizen`, `staff`, and `admin` roles.
- **Geospatial Reporting (Leaflet + MongoDB `2dsphere`)**: Interactive Leaflet map location picker, automatic browser geolocation capture, GeoJSON `[longitude, latitude]` storage, and `$near` geospatial queries suggesting nearby similar complaints.
- **Secure Image Uploads (Multer + Cloudinary)**: MIME type (`JPEG`, `PNG`, `WEBP`) and size (`5 MB` max, up to `5` files) validation with Cloudinary cloud storage (and safe local `uploads/` fallback when Cloudinary credentials are omitted in local dev).
- **Citizen Dashboard**: Complaint KPIs, search & filters, detailed history timeline, support/upvote community complaints, 1–5 star resolution feedback, and complaint reopening requests.
- **Staff Operations Dashboard**: View only assigned tasks, interactive field map, log work progress (`In Progress`), and upload after-resolution photos & evidence (`Resolved`).
- **Admin Command Center & Recharts Analytics**: Live MongoDB-aggregated KPIs, category breakdown, status pie chart, monthly trends, department-wise performance, area/ward statistics, resolution evidence review, citizen/staff account management, and department configuration.
- **In-App Notification System**: Automated notifications on submission, verification, assignment, work start, resolution, rejection, and reopening, with unread badge count and mark-as-read controls.

---

## Project Structure

```text
smart-city-reporter/
  backend/
    config/         # MongoDB connection, Cloudinary setup, domain constants
    controllers/    # Auth, Issues, Notifications, Departments, Feedback, Analytics, Users, Contact
    middleware/     # JWT protect/authorize, Multer upload validation, error handler
    models/         # User, Issue (2dsphere), Department, IssueHistory, Notification, Feedback, ContactMessage
    routes/         # Express REST routers
    services/       # Image upload & notification services
    tests/          # End-to-end API integration tests (node:test + supertest + mongodb-memory-server)
    uploads/        # Local fallback directory for dev image uploads
    utils/          # ApiError, asyncHandler, trackingId generator, seed script
    app.js
    server.js
    .env.example
  frontend/
    src/
      assets/
      components/   # Navbar, Footer, IssuesMap, LocationPickerMap, NotificationBell, ComplaintTimeline, Badges
      context/      # AuthContext, ToastContext
      dashboards/   # CitizenDashboard, StaffDashboard, AdminDashboard
      hooks/        # useNotifications
      layouts/      # PublicLayout, DashboardLayout
      pages/        # HomePage, AboutPage, HowItWorksPage, ContactPage, LoginPage, RegisterPage, ReportProblemPage, TrackComplaintPage, PublicMapPage
      routes/       # ProtectedRoute
      services/     # Axios API client & shared constants
      App.jsx
      main.jsx
    .env.example
    vite.config.js
  README.md
  .gitignore
```

---

## Local Setup Instructions

### Prerequisites
- **Node.js** v18+ (tested on Node v24)
- **MongoDB** (Local MongoDB Community Server or MongoDB Atlas connection URI)
- **Cloudinary Account** (free tier works for cloud image storage; optional for local dev fallback)

### 1. Configure & Start Backend

```bash
cd smart-city-reporter/backend
npm install
cp .env.example .env
```

Edit `backend/.env` with your MongoDB URI, a strong `JWT_SECRET`, and Cloudinary credentials:

```env
PORT=5000
NODE_ENV=development
CLIENT_URL=http://localhost:5173
MONGO_URI=mongodb://127.0.0.1:27017/smart_city_reporter
JWT_SECRET=your_long_random_secret_string
JWT_EXPIRES_IN=7d
CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_api_key
CLOUDINARY_API_SECRET=your_api_secret
```

Seed initial departments, sample issues, and demo accounts (optional):

```bash
npm run seed
```

Start the backend API server:

```bash
npm run dev
```

### 2. Configure & Start Frontend

```bash
cd smart-city-reporter/frontend
npm install
cp .env.example .env
npm run dev
```

Open `http://localhost:5173` in your browser. Vite proxies `/api` and `/uploads` requests directly to `http://localhost:5000`.

### 3. Run Automated Backend Integration Tests

```bash
cd smart-city-reporter/backend
npm test
```

---

## Seeded Demo Credentials (after `npm run seed`)

| Role    | Email                      | Password     |
| ------- | -------------------------- | ------------ |
| Admin   | `admin@smartcity.gov`      | `Admin@1234` |
| Staff   | `staff.roads@smartcity.gov`| `Staff@1234` |
| Staff   | `staff.water@smartcity.gov`| `Staff@1234` |
| Citizen | `citizen@smartcity.gov`    | `Citizen@1234` |

---

## Deployment Guide

1. **Database**: Provision a MongoDB Atlas cluster and copy its SRV connection string into `MONGO_URI`. Ensure the `2dsphere` index on `Issue.location` is created automatically by Mongoose (`syncIndexes` / default autoIndex).
2. **Media Storage**: Add your `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, and `CLOUDINARY_API_SECRET` in your backend host environment and set `REQUIRE_CLOUDINARY=true`.
3. **Backend Hosting (Render / Railway / Fly.io / AWS)**:
   - Root directory: `smart-city-reporter/backend`
   - Build command: `npm install`
   - Start command: `npm start`
   - Environment variables: `PORT`, `NODE_ENV=production`, `MONGO_URI`, `JWT_SECRET`, `CLIENT_URL=https://your-frontend-domain.com`, Cloudinary variables.
4. **Frontend Hosting (Vercel / Netlify / Cloudflare Pages)**:
   - Root directory: `smart-city-reporter/frontend`
   - Build command: `npm run build`
   - Output directory: `dist`
   - Environment variable: `VITE_API_URL=https://your-backend-domain.com/api`
   - Configure SPA rewrite (`/* -> /index.html`) so React Router routes like `/track/SCR-2026-A104F2` resolve directly.
