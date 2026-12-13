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
| `DB_PASSWORD` | `password` |
| `JPA_DDL_AUTO` | `update` |
| `SEED_ENABLED` | `true` |
| `JWT_SECRET` | Development-only key |
| `JWT_EXPIRATION_MS` | `86400000` |
| `PORT` | `8080` |

Start the backend:

```powershell
Set-Location .\backend
.\mvnw.cmd spring-boot:run
```

Health: `http://localhost:8080/api/health`

OpenAPI: `http://localhost:8080/swagger-ui.html`

## Database

`database/schema.sql` is a MySQL 8 table baseline that mirrors the JPA entities. It does not select a database. Create/select the database externally, then apply the script.

The default `JPA_DDL_AUTO=update` allows Hibernate to create/update tables from entities. The SQL file is not a migration history. For an existing schema, use `JPA_DDL_AUTO=validate`. See [docs/MIGRATIONS.md](docs/MIGRATIONS.md).

Seeded demo accounts use `demo123`; the seeder runs only when the users table is empty and can be disabled with `SEED_ENABLED=false`.

## Documentation

- [HTTP API contract](docs/API_CONTRACT.md)
- [Frontend guide](docs/FRONTEND_GUIDE.md)
- [Frontend test cases](docs/FRONTEND_TEST_CASES.md)
- [Schema migration approach](docs/MIGRATIONS.md)
