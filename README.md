# AI University Copilot & Intelligent Campus Management Platform

SDMIT Ujire — 5th Semester ISE Mini Project

## Current implementation

This repository contains a React/Vite frontend and a Spring Boot 3 backend for role-based campus workflows.

- React 18 + Vite + Tailwind CSS + React Router
- Fetch-based frontend API client (`frontend/src/api/http.js`)
- Spring Boot 3.3, Java 17, Spring Security, Spring Data JPA/Hibernate
- JWT bearer authentication
- MySQL 8 persistence
- Bean Validation and springdoc OpenAPI/Swagger

The Copilot is a server-side rule-based keyword assistant. It is not an AI/LLM model.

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

## Features currently present

- JWT login and role-protected REST endpoints
- Student dashboard, attendance, timetable, assignments, and notices
- Faculty dashboard, teaching timetable, offerings/rosters, attendance marking, assignment creation, and notices
- Admin dashboard, user management, timetable management, attendance overview, notice management, Copilot logs, and demo reset
- Server-side rule-based Copilot responses using the signed-in account's permitted data

Not present: signup, password reset, profile editing, grading, real file upload, exams/marks, or an AI/LLM integration.

## Run the frontend

Prerequisites: Node.js 18+ and npm.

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

## Documentation

- [HTTP API contract](docs/API_CONTRACT.md)
- [Frontend guide](docs/FRONTEND_GUIDE.md)
- [Frontend test cases](docs/FRONTEND_TEST_CASES.md)
- [Schema migration approach](docs/MIGRATIONS.md)
