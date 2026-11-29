# Campus Copilot Frontend

This folder contains the React/Vite frontend for the AI University Copilot & Intelligent Campus Management Platform demonstration. The application uses seeded in-memory mock data; it does not currently connect to the Spring Boot backend or a real AI service.

## Prerequisites

- Node.js and npm installed.
- A terminal opened in this `frontend/` directory.

The repository does not declare a specific Node.js version.

## Install and run

From Windows PowerShell at the repository root:

```powershell
Set-Location .\frontend
npm install
npm run dev
```

Open the local URL printed by Vite in the terminal.

## Build and preview

```powershell
npm run build
npm run preview
```

`npm run build` creates the production frontend in `dist/`. `npm run preview` serves that built output locally.

## Demo accounts

All seeded demo accounts use password `demo123`.

| Role | Account |
|---|---|
| Student | `student1@demo.edu` — Ananya Rao |
| Student | `student2@demo.edu` — Rahul Shetty |
| Student | `student3@demo.edu` — Sneha Bhat |
| Student | `student4@demo.edu` — Karthik Pai |
| Student | `student5@demo.edu` — Pooja Hegde |
| Student | `student6@demo.edu` — Varun Nayak |
| Student | `student7@demo.edu` — Deepa Kulal |
| Student | `student8@demo.edu` — Manoj Gowda |
| Student | `student9@demo.edu` — Tanvi Shenoy |
| Student | `student10@demo.edu` — Aditya Acharya |
| Faculty | `faculty1@demo.edu` — Dr. Meera K |
| Faculty | `faculty2@demo.edu` — Prof. Suresh B |
| Admin | `admin@demo.edu` — SDMIT Admin Office |

The login page also provides quick-login buttons for Ananya Rao, Rahul Shetty, Dr. Meera K, and SDMIT Admin Office.

## Project structure

```text
frontend/
  public/                  Static assets
  src/
    api/                   Mock data-access functions and permission checks
    components/            Shared layout, sidebar, topbar, tables, badges, chat, and states
    context/               Login/session context
    hooks/                 Shared dialog focus behavior
    mock/                  Seed users, subjects, attendance, timetable, assignments, notices
    pages/
      auth/                Login page
      student/             Student dashboard, attendance, timetable, assignments, notices
      faculty/             Faculty dashboard, timetable, offerings, attendance, assignments, notices
      admin/               Admin dashboard, users, timetable, attendance overview, notices, Copilot logs
      NotFound.jsx         Unknown-route page
    routes/                Role-aware route declarations and protection
    App.jsx                Browser router and authentication provider
    main.jsx               React application entry point
    index.css              Global and Tailwind styles
  index.html                HTML document title and favicon link
```

## Data and demo behavior

Screens use functions in `src/api/`; those functions access `src/mock/db.js`. Data changes are held in memory and are lost after a full page reload. Login state is stored separately in `sessionStorage`. Admins can use the confirmed Reset demo data action to restore the initial mock records without logging out.

The Copilot uses local keyword matching over role-permitted mock data. It makes no external AI or network request. This is a prototype, not a production authentication or data service.

## Troubleshooting

- If `node` or `npm` is not recognized, install Node.js (which includes npm), reopen PowerShell, and check `node --version` and `npm --version`.
- If Vite reports missing packages, run `npm install` from `frontend/`, then retry the command.
- Use the exact local address printed by `npm run dev`; Vite may print a different port if its default port is busy.
- If the build fails, read the first reported error and check the referenced source file. Do not modify package versions or configuration as a workaround without reviewing the project requirements.

For detailed explanations, manual test procedures, and actual API-function behavior, see [`../docs/FRONTEND_GUIDE.md`](../docs/FRONTEND_GUIDE.md), [`../docs/FRONTEND_TEST_CASES.md`](../docs/FRONTEND_TEST_CASES.md), and [`../docs/API_CONTRACT.md`](../docs/API_CONTRACT.md).
