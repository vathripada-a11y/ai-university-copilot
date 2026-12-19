# AI University Copilot & Campus Management Platform

SDMIT Ujire — 5th Semester ISE Mini Project

## What this project is

AI University Copilot is a role-based campus management platform for students, faculty, and admins, covering attendance, timetable, assignments, and notices. The current Copilot is a server-side rule-based keyword assistant that maps questions to permitted backend tools and builds answers from the signed-in user's permitted data. It is not an AI/LLM model.

## Current implementation

This repository contains a React/Vite frontend and a Spring Boot 3 backend for role-based campus workflows.

- React 18 + Vite + Tailwind CSS + React Router
- Fetch-based frontend API client (`frontend/src/api/http.js`)
- Spring Boot 3.3, Java 17, Spring Security, Spring Data JPA/Hibernate
- JWT bearer authentication
- MySQL 8 persistence
- Bean Validation and springdoc OpenAPI/Swagger
- Server-side rule-based Copilot responses using the signed-in account's permitted data

## Architecture

```text
Browser
  -> React (Vite)
  -> REST API with JWT
  -> Spring Boot
       controller -> service -> repository
  -> MySQL
```

The Copilot sits in the backend `copilot/` package. Its controller receives authenticated questions, its service applies privacy and ownership guards, and its rule-based keyword router dispatches to existing role-specific tools that use the normal services and repositories.

## Roles and demo accounts

Demo accounts exist only when `DEMO_ENABLED=true` on the backend. The demo password is `demo123`, confirmed in `DataSeeder`.

| Role | What they can do | Demo emails |
|---|---|---|
| Student | View the dashboard, attendance, timetable, assignments, and notices | `student1@demo.edu` through `student10@demo.edu` |
| Faculty | View the dashboard and teaching timetable, view offerings and rosters, mark attendance, create assignments, and publish notices | `faculty1@demo.edu`, `faculty2@demo.edu` |
| Admin | View the dashboard, manage users, manage the timetable, view attendance overview, manage notices, view Copilot logs, and reset demo data | `admin@demo.edu` |

## Tech stack

| Area | Technology and version |
|---|---|
| Frontend | React 18.3.1, Vite 5.4.21, Tailwind CSS 4.3.3, React Router 6.30.4 |
| Backend | Java 17, Spring Boot 3.3.6, Spring Security, Spring Data JPA/Hibernate |
| Database | MySQL 8 target; schema baseline in `database/schema.sql` |
| Auth | JWT with JJWT 0.12.6 |
| API docs | springdoc OpenAPI 2.6.0 |

<!-- TODO: Confirm the exact MySQL connector version managed by Spring Boot. -->

## Folder overview

```text
ai-university-copilot/
├── README.md
├── database/
│   ├── schema.sql
│   └── seed.sql
├── docs/
│   ├── API_CONTRACT.md
│   ├── FRONTEND_GUIDE.md
│   ├── FRONTEND_TEST_CASES.md
│   └── MIGRATIONS.md
├── frontend/
│   ├── package.json
│   └── src/
│       ├── App.jsx
│       ├── main.jsx
│       ├── api/             # Fetch wrappers and endpoint calls
│       ├── components/      # Layout, navigation, tables, chat, states
│       ├── context/         # Auth/session context
│       ├── hooks/
│       ├── pages/
│       │   ├── auth/        # Login
│       │   ├── student/
│       │   ├── faculty/
│       │   └── admin/
│       ├── routes/
│       └── utils/
└── backend/
    ├── pom.xml
    ├── mvnw / mvnw.cmd
    └── src/
        ├── main/java/com/sdmit/campuscopilot/
        │   ├── academic/
        │   ├── assignment/
        │   ├── attendance/
        │   ├── auth/
        │   ├── common/
        │   ├── config/
        │   ├── copilot/
        │   ├── notice/
        │   ├── security/
        │   ├── timetable/
        │   └── user/
        └── main/resources/application.properties
```

## Backend modules

- `academic/` — subject entities/repositories and faculty offering and roster endpoints.
- `assignment/` — assignment creation, student submissions, and faculty submission views.
- `attendance/` — student attendance, faculty marking and summaries, and admin attendance overview.
- `auth/` — login and current-user lookup.
- `common/` — shared exceptions, dates, health endpoint, and global error handling.
- `config/` — security/CORS, demo seeding/reset, and JWT secret validation.
- `copilot/` — rule-based keyword routing, permission-checked tool dispatch, and Copilot logs.
- `notice/` — notice persistence, audience filtering, and faculty/admin publishing.
- `security/` — JWT generation/parsing, request authentication filter, and authenticated-user context.
- `timetable/` — timetable entities, student/faculty schedules, and admin timetable management.
- `user/` — user persistence, role/account management, and admin statistics.

## Features currently present

- JWT login and role-protected REST endpoints
- Student dashboard, attendance, timetable, assignments, and notices
- Faculty dashboard, teaching timetable, offerings/rosters, attendance marking, assignment creation, and notices
- Admin dashboard, user management, timetable management, attendance overview, notice management, Copilot logs, and demo reset
- Server-side rule-based Copilot responses using the signed-in account's permitted data

Not present: signup, password reset, profile editing, grading, real file upload, exams/marks.

## Run the frontend

Prerequisites: Node.js 18.x or 20+, and npm.

```powershell
Set-Location .\frontend
npm ci
npm run dev
```

Vite prints the local URL. The frontend uses `VITE_API_URL` when set; otherwise it calls `http://localhost:8080`.

Production build:

```powershell
npm run build
```

## Run the backend

Prerequisites: JDK 17+, MySQL 8, and the included Maven wrapper.

The backend reads these environment variables:

| Variable | Default |
|---|---|
| `DB_URL` | `jdbc:mysql://localhost:3306/campus_copilot?...` |
| `DB_USER` | `root` |
| `DB_PASSWORD` | **Required; no default** |
| `JPA_DDL_AUTO` | `update` |
| `JWT_SECRET` | **Required; no default; at least 32 bytes** |
| `JWT_EXPIRATION_MS` | `7200000` (2 hours) |
| `CORS_ALLOWED_ORIGINS` | `http://localhost:5173` |
| `DEMO_ENABLED` | `false` |
| `PORT` | `8080` |

Generate a JWT secret in Windows PowerShell 5.1:

```powershell
$bytes = New-Object byte[] 32
$rng = [System.Security.Cryptography.RandomNumberGenerator]::Create()
$rng.GetBytes($bytes)
$rng.Dispose()
$env:JWT_SECRET = [Convert]::ToBase64String($bytes)
```

Start the backend locally with environment variables:

```powershell
Set-Location .\backend
$env:DB_PASSWORD = 'replace-with-your-database-password'
$env:JWT_SECRET = 'replace-with-the-generated-secret'
$env:CORS_ALLOWED_ORIGINS = 'http://localhost:5173'
$env:DEMO_ENABLED = 'false'
.\mvnw.cmd spring-boot:run
```

The backend exits during startup when `DB_PASSWORD` or `JWT_SECRET` is missing. It also rejects a JWT secret shorter than 32 bytes or the old committed default.

Health: `http://localhost:8080/api/health`

OpenAPI: `http://localhost:8080/swagger-ui.html`

### Enable demo mode

Demo seeding and the admin reset endpoint are disabled by default. To enable both:

```powershell
$env:DEMO_ENABLED = 'true'
Set-Location .\backend
.\mvnw.cmd spring-boot:run
```

For the frontend demo account buttons, password hint, Demo data badge, and Reset button:

```powershell
Set-Location .\frontend
$env:VITE_DEMO_MODE = 'true'
npm run dev
```

Use `VITE_DEMO_MODE=false` for a production-style frontend build. `demo123` and `demo.edu` strings are removed from the generated `dist` when demo mode is off.

## Database

`database/schema.sql` is a MySQL 8 table baseline that mirrors the JPA entities. It does not select a database. Create/select the database externally, then apply the script.

The default `JPA_DDL_AUTO=update` allows Hibernate to create/update tables from entities. The SQL file is not a migration history. For an existing schema, use `JPA_DDL_AUTO=validate`. See [docs/MIGRATIONS.md](docs/MIGRATIONS.md).

When demo mode is enabled, seeded demo accounts use `demo123`; the seeder runs only when the users table is empty.

## Security decisions

The current frontend stores the JWT in `sessionStorage` and sends it as a bearer token. This keeps the existing API and token flow unchanged. `sessionStorage` is not readable by another origin, but any successful cross-site scripting (XSS) attack can read it and reuse the token. HttpOnly cookies would prevent JavaScript from reading a token, but they introduce CSRF risk and require a CSRF defense, `SameSite` policy, secure cookie flags, and credentialed CORS configuration.

Cookie-based authentication is deferred because it would require coordinated frontend, backend, CORS, CSRF, and deployment changes. The current CORS policy is explicit and does not allow credentialed wildcard origins. A future cookie migration should use `HttpOnly`, `Secure`, and an appropriate `SameSite` policy, with CSRF protection and `Access-Control-Allow-Credentials` only for explicit trusted origins.

Refresh tokens and revocation require additional server state and lifecycle rules. A refresh token should be rotated on use, stored only in a protected cookie or hashed server-side, and revoked on logout or account deactivation. Access-token revocation would require a server-side denylist or short-lived tokens plus session/version checks; either approach adds database/cache operations and operational complexity.

## Screenshots

Screenshots will be added soon.

<!-- TODO: Add screenshots under docs/screenshots/, then restore these lines:
![Login](docs/screenshots/login.png)
![Student dashboard](docs/screenshots/student-dashboard.png)
![Faculty dashboard](docs/screenshots/faculty-dashboard.png)
![Admin dashboard](docs/screenshots/admin-dashboard.png)
-->

## Team

- Thripada V A
- Srujana K G
- Sanjana N S
- Kavana R Pandry

Mini project coordinator: Ms. Monica S.<br>
HOD: Dr. G P Hegde.<br>
SDM Institute of Technology, Ujire — 5th semester ISE mini project.

## Roadmap

### Phase 1 — done

- JWT login and role-based access for Student, Faculty, and Admin
- Dashboards
- Attendance
- Timetable
- Assignments
- Notices
- Server-side rule-based Copilot

### Phase 2 — planned

- Exams and marks
- Academic records
- Events
- Campus services

### Phase 3 — planned

- LLM-backed Copilot using a free-tier API
- Analytics
- Admin summaries

## Documentation

- [HTTP API contract](docs/API_CONTRACT.md)
- [Frontend guide](docs/FRONTEND_GUIDE.md)
- [Frontend test cases](docs/FRONTEND_TEST_CASES.md)
- [Schema migration approach](docs/MIGRATIONS.md)
