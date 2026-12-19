# OpsBeacon

**Cloud Incident & Reliability Management Platform**

OpsBeacon is a full-stack MERN application that helps engineering teams organize services, record incidents, track incident resolution, and understand reliability trends from a centralized dashboard.

It is an incident management workspace, not a live cloud-monitoring system. Incidents are created and updated by users; the application does not automatically detect outages or collect infrastructure metrics.

## Features

- User registration, sign-in, session recovery, and logout.
- Secure password hashing and cookie-based JWT authentication.
- Create, view, update, and manage services.
- Report and manage incidents with severity, status, affected service, and assignee information.
- Add resolution notes and review incident activity timelines.
- Search and filter incidents.
- Dashboard overview and analytics for incident volume, severity, status, and unresolved incidents by service.
- Protected API routes and input validation.

## Technology Stack

**Frontend**
- React
- Vite
- Tailwind CSS v4
- React Router
- Axios
- Recharts
- Lucide React

**Backend**
- Node.js
- Express 5
- MongoDB and Mongoose
- JWT and bcryptjs
- Zod
- Helmet, CORS, Morgan, and express-rate-limit

**Testing**
- Jest
- Supertest
- Mocked Mongoose models for backend route tests

## Requirements

- Node.js 20.19+ or 22.12+
- npm
- MongoDB running locally or a reachable MongoDB Atlas database

## Project Structure

```text
opsbeacon/
├── client/
│   ├── src/
│   │   ├── components/
│   │   ├── features/
│   │   └── lib/
│   └── .env.example
├── server/
│   ├── config/
│   ├── constants/
│   ├── lib/
│   ├── middleware/
│   ├── models/
│   ├── routes/
│   ├── test/
│   ├── validation/
│   └── .env.example
└── README.md
```

## Local Setup

### 1. Clone the repository

```bash
git clone https://github.com/madhurisama/opsbeacon.git
cd opsbeacon
```

### 2. Configure the backend

Copy `server/.env.example` to `server/.env`.

Set the following values in `server/.env`:

```env
PORT=5000
MONGODB_URI=your_mongodb_connection_string
JWT_SECRET=your_private_random_secret_at_least_32_characters
```

Use your own MongoDB connection string and a private random JWT secret. Never commit `.env` files or expose database credentials.

Install dependencies and start the backend:

```bash
npm --prefix server install
npm --prefix server start
```

The backend connects to MongoDB before listening for requests. Its default address is `http://localhost:5000`.

### 3. Configure the frontend

The client defaults to the backend API at `http://localhost:5000/api`.

If you need a different API URL, copy `client/.env.example` to `client/.env` and configure `VITE_API_URL`.

Install dependencies and start the frontend:

```bash
npm --prefix client install
npm --prefix client run dev
```

Open the local Vite URL shown in the terminal. For the default local CORS configuration, use `http://localhost:5173` rather than `http://127.0.0.1:5173`.

### 4. Sign in and use the application

Register an account, then sign in. Registration returns an acknowledgement; signing in creates the authenticated session.

You can then create services, report incidents, update incident status, add resolution notes, and explore the dashboard and analytics.

## Authentication and Security

- Passwords are hashed using bcryptjs.
- Authentication uses JWTs stored in HttpOnly cookies.
- Cookies use SameSite=Lax and Secure in production.
- Browser JavaScript cannot read the authentication cookie.
- Axios sends credentials with API requests.
- Token-version checks support server-side session revocation on logout.
- API inputs are validated, and protected routes require authentication.
- Helmet, CORS configuration, and rate limiting provide additional API protections.

Production deployments should use HTTPS and an appropriately configured frontend origin.

## Understanding Service Status

OpsBeacon does not perform health checks or live monitoring of services. Service labels reflect incident state, such as whether unresolved incidents are associated with a service. They should not be interpreted as real-time infrastructure health.

Analytics summarizes recorded incident data. It does not represent telemetry from cloud infrastructure.

## Testing and Validation

The project has been checked with:

- Backend Jest/Supertest tests.
- Frontend lint checks.
- Production frontend build.
- Backend health endpoint verification.
- Manual browser testing of registration, sign-in, service creation, incident creation, filtering, resolution, analytics, logout, and protected-route behavior.

The backend route tests use mocked Mongoose models. They are not a substitute for a full automated integration test against a live MongoDB database.

## Screenshots

### Dashboard
![OpsBeacon Dashboard](https://raw.githubusercontent.com/madhurisama/opsbeacon/main/screenshots/dashboard.png)

### Service Management
![Service Management](https://raw.githubusercontent.com/madhurisama/opsbeacon/main/screenshots/services.png)

### Incident Management
![Incident Management](https://raw.githubusercontent.com/madhurisama/opsbeacon/main/screenshots/incidents.png)

### Analytics
![Analytics](https://raw.githubusercontent.com/madhurisama/opsbeacon/main/screenshots/analytics.png)


## AI-Assisted Development Experience – Code0

Code0 was used throughout the development of OpsBeacon to assist with implementation, debugging, security improvements and testing. I reviewed the generated changes and independently verified the important application workflows.

### 1. Project Foundation and Architecture
- **Code0 assistance:** Helped establish the Express application, React/Vite configuration, Tailwind CSS integration, middleware and project structure.
- **Independent verification:** Checked the application startup, frontend linting and production build, and verified the backend health endpoint.
- **Outcome:** Established a working MERN application foundation.

### 2. Backend API and MongoDB Integration
- **Code0 assistance:** Helped implement authentication, service management, incident management, Mongoose models, REST APIs and request validation.
- **Independent verification:** Tested API responses, checked database connectivity and manually verified service and incident operations.
- **Outcome:** Implemented the backend functionality for managing users, services and incidents.

### 3. React Frontend Development
- **Code0 assistance:** Helped develop reusable UI components, authentication pages, protected routes, dashboard, incident workflows and analytics.
- **Independent verification:** Tested registration, login, navigation, service creation, incident creation, filtering and resolution in the browser.
- **Outcome:** Delivered an interactive frontend integrated with the backend APIs.

### 4. Authentication and Security Improvements
- **Code0 assistance:** Helped strengthen session handling using HttpOnly cookies, token version checks, logout revocation and credentialed CORS.
- **Independent verification:** Tested login, session persistence, logout and protected-route access.
- **Outcome:** Improved authentication and session security without storing JWTs in browser local storage.

### 5. Testing, Debugging and Documentation
- **Code0 assistance:** Helped investigate integration issues, review implementation, run tests and prepare project documentation.
- **Independent verification:** Confirmed backend tests passed (2/2), frontend lint and production build passed, health endpoint returned HTTP 200, and unauthenticated protected requests returned HTTP 401.
- **Outcome:** Completed the main QA checks and documented known limitations.

**Note:** Backend automated tests use mocked Mongoose models; they are not full database integration tests. The application was also manually tested with MongoDB Atlas.


## Current Scope and Limitations

- No automatic incident detection or live cloud monitoring integrations.
- No infrastructure metrics or alert ingestion.
- Service labels are based on recorded incident state.
- Backend automated tests currently use mocked database models.

---

**OpsBeacon** — A centralized workspace for incident tracking and reliability management.
