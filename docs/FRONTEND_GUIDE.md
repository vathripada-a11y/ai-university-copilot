# Frontend Guide

## What this frontend is

The frontend is a React single-page application for a small SDMIT Ujire ISE demonstration. It uses Vite for development/building, React Router for navigation, Tailwind CSS for styling, and lucide-react for icons. Campus data is supplied by a local in-memory mock store. Login and Copilot are demo implementations: there is no Spring Boot connection or live AI service in the current frontend.

The application currently provides Student, Faculty, and Admin dashboards and pages for attendance, timetables, assignments, notices, user management, and Copilot. It does not provide exam/marks, campus-service, or analytics modules.

## Installation requirements and commands

Install Node.js and npm before working in the frontend. `frontend/package.json` does not specify a required Node.js version.

From Windows PowerShell at the repository root:

```powershell
Set-Location .\frontend
npm install
npm run dev
```

Open the local address printed by Vite. To create a production build:

```powershell
npm run build
```

The package scripts are `dev`, `build`, and `preview`.

## Source structure

```text
frontend/
  public/                 Static assets, including the local favicon
  src/
    api/                  Mock API functions and permission checks
    components/           Shared layout, navigation, tables, badges, chat, and states
    context/              Authentication/session context
    hooks/                Shared dialog focus behavior
    mock/                 In-memory seed data and reset helper
    pages/
      auth/               Login
      student/            Student dashboard and screens
      faculty/             Faculty dashboard and screens
      admin/               Admin dashboard and screens
      NotFound.jsx         Unknown-route page
    routes/                Route declarations and role guard
    App.jsx                BrowserRouter, AuthProvider, and route entry
    main.jsx               React DOM entry and global stylesheet
    index.css              Global and Tailwind styles
```

`components/` also contains shared pieces such as `Layout`, `Sidebar`, `Topbar`, `PageHeader`, `DataTable`, `StatCard`, `StatusBadge`, `ErrorState`, `ChatPanel`, and `PlaceholderPage`. The current role routes render their specific pages; Copilot navigation uses the shared `Layout` to render `ChatPanel` at each role's `/copilot` route.

## Important source files

- `src/App.jsx` and `src/main.jsx` start the React app and provide the browser router and auth context.
- `src/routes/AppRoutes.jsx` declares public, role-protected, Copilot, and not-found routes.
- `src/routes/ProtectedRoute.jsx` enforces signed-in and role checks in the client.
- `src/context/AuthContext.jsx` holds the current user state and login/logout actions.
- `src/api/*.js` contains the mock data-access functions; `src/mock/db.js` contains seed data and reset behavior.
- `src/components/Layout.jsx`, `Sidebar.jsx`, and `Topbar.jsx` provide shared navigation and account controls.
- `src/api/copilot.js` contains the Copilot intent matching, role registry, privacy checks, and logging.
- `src/components/ChatPanel.jsx` and `src/pages/admin/CopilotLogs.jsx` provide the chat UI and admin log view.

## Features by role

| Role | Main screens and actions |
|---|---|
| Student | Dashboard; attendance summary and subject filter; timetable by weekday; pending/submitted/overdue assignments and mock submission; audience-filtered notices; Copilot. |
| Faculty | Dashboard; own teaching timetable and course offerings/rosters; attendance marking for assigned offerings; assignment creation; section notice publishing; Copilot. |
| Admin | Dashboard counts; user search, filters, role/status management; timetable editing; read-only attendance overview; notice management; Copilot and metadata logs; confirmed demo-data reset. |

## Login and session

The login screen calls `login` in `AuthContext`, which calls `loginApi` in `src/api/auth.js`. That function finds a matching email in the in-memory `USERS` collection, checks the demo password and active status, and rejects invalid or deactivated accounts. On success, it stores a copy of the user's profile in browser `sessionStorage` under `campus_user`; the password is removed before storing or returning the profile.

`AuthProvider` restores the current profile from `sessionStorage` when the app loads. Its `user`, `role`, and `isAuthenticated` values are read by pages and shared components. Logout removes the stored session and clears the context state. This is only a local demonstration flow: the seed passwords are plain mock data and `sessionStorage` is not a production authentication system.

## Routes and role protection

`src/routes/AppRoutes.jsx` declares public login/root routes, role-specific route groups, and a catch-all Not Found route. The root route sends a signed-in user to the dashboard for their role. `ProtectedRoute` waits for session restoration, redirects signed-out visitors to `/login`, and redirects users with the wrong role to their own dashboard. It also asks the shared context to show an access-restricted notice.

Role route protection improves navigation but is not a server security boundary. The functions in `src/api/` also check the current session and role before returning or changing protected mock data. When a real backend is connected, authorization and record ownership must be enforced by Spring Boot using the authenticated server-side principal; never trust a user ID supplied by the browser for a “my” request.

## API layer and mock store

Screens call functions in `src/api/` rather than editing seed arrays directly. The API functions retrieve the current identity with `getCurrentUser`, apply role/ownership checks, and read or update `src/mock/db.js`. They return promises (often with a short simulated delay) and reject with an error when a request is invalid or unauthorized. UI screens render loading, error, and empty states around these calls.

The mock store exports `USERS`, `SUBJECTS`, `ATTENDANCE`, `ATTENDANCE_LOG`, `TIMETABLE`, `ASSIGNMENTS`, `NOTICES`, and `copilotLogs`. The student submission records are held in a module-local `Map` in `api/assignments.js`, not in `db.js`. The admin-only demo reset restores the mock collections to their initial values and clears that submission map. Mock changes are in memory and do not survive a full page reload; the session profile is separate and remains in `sessionStorage`.

### Connecting a backend later

`API_CONTRACT.md` documents the current frontend API functions and their mock behavior. It does not define HTTP endpoints. To connect a Spring Boot backend in a later stage:

1. Agree and document actual server routes and request/response shapes with the backend team before adding network calls.
2. Keep the screen-facing functions as the frontend's API boundary, replacing mock-store work only when those routes are implemented.
3. Keep request and response shapes consistent where practical, and translate HTTP error responses into useful frontend errors.
4. Use a secure authenticated session or token strategy agreed with the backend. Do not send passwords in later requests or save them in browser storage.
5. Have the server derive the current user from the authenticated principal for self-scoped and role-scoped operations. Validate role, ownership, and inputs on the server even when the UI hides controls.
6. Keep demo-data reset unavailable in production; it is a local prototype convenience, not a normal campus operation.

## Copilot implementation

`src/api/copilot.js` contains a keyword-based intent matcher and a private role-to-tool registry. It gets the role from the current session and calls existing mock API functions to assemble answers. It does not call an LLM or make a network request.

- Students can ask about their attendance, timetable, next class, pending/overdue assignments, and notices visible to them.
- Faculty can ask about their assigned teaching schedule, class attendance summaries for their own offerings, and notices visible to them.
- Admins can ask for student/faculty/active-user counts, the available system overview, and recent notices.

The implementation returns `{ answer, toolUsed, status }`, where status is `OK`, `BLOCKED`, or `UNKNOWN`. It blocks requests that mention another user's private information or sensitive account fields. A faculty question naming an unassigned subject is also blocked. Unsupported questions return a prompt describing topics available to that role. The logs store request metadata in the in-memory `copilotLogs` array; sensitive questions are redacted, and answers are not stored.

The role registry currently maps these local tool names:

| Role | Tool names |
|---|---|
| Student | `myNextClass`, `myAttendance`, `myTimetable`, `myPendingAssignments`, `recentNotices` |
| Faculty | `myTeachingSchedule`, `myClassAttendanceSummary`, `recentNotices` |
| Admin | `totalStudents`, `totalFaculty`, `activeUsers`, `systemOverview`, `recentNotices` |

Intent detection uses simple keywords and recognizes configured subject names/codes and weekdays for schedule questions. This is deliberately limited; unrelated questions should return `UNKNOWN` rather than be answered as if understood.

The role's AI Copilot sidebar link opens the chat at `/student/copilot`, `/faculty/copilot`, or `/admin/copilot`. Chat messages are held in component state, not persisted as session history. The “Test unavailable response” chip exercises a local simulated unavailable response; it does not disable or contact an AI service.

The Admin Copilot Logs page shows role, sanitized question, tool, status, and timestamp. It does not expose answer text or user identity. The current page does not include a status filter.

## Demo accounts

All seeded users use the demo password `demo123`.

| Role | Name | Email |
|---|---|---|
| Student | Ananya Rao | `student1@demo.edu` |
| Student | Rahul Shetty | `student2@demo.edu` |
| Student | Sneha Bhat | `student3@demo.edu` |
| Student | Karthik Pai | `student4@demo.edu` |
| Student | Pooja Hegde | `student5@demo.edu` |
| Student | Varun Nayak | `student6@demo.edu` |
| Student | Deepa Kulal | `student7@demo.edu` |
| Student | Manoj Gowda | `student8@demo.edu` |
| Student | Tanvi Shenoy | `student9@demo.edu` |
| Student | Aditya Acharya | `student10@demo.edu` |
| Faculty | Dr. Meera K | `faculty1@demo.edu` |
| Faculty | Prof. Suresh B | `faculty2@demo.edu` |
| Admin | SDMIT Admin Office | `admin@demo.edu` |

The login page offers quick-login buttons for Ananya, Rahul, Dr. Meera, and the Admin Office. Other seeded accounts can be entered in the email field.

## Suggested viva demonstrations

- **Ananya (student):** Show the DBMS attendance shortage, subject breakdown, weekly timetable, assignments and recent notices. Ask Copilot about attendance or a class, then try asking for Rahul's attendance to demonstrate blocking.
- **Rahul (student):** Compare his attendance with Ananya's and demonstrate that Copilot answers using only the logged-in student's data.
- **Dr. Meera (faculty):** Show assigned offerings and rosters, mark attendance for an offering, create an assignment, publish to an available section, and ask Copilot about her schedule or class summary.
- **Prof. Suresh (faculty):** Show his different assigned courses and ask Copilot about a subject outside his teaching assignments to demonstrate blocking.
- **Admin Office:** Show live dashboard counts, add or deactivate a user, edit the timetable, manage notices, filter the read-only attendance overview, review Copilot metadata, and reset demo data with confirmation.

## Implementation notes for reviewers

- The Copilot chat currently renders as a page inside the role layout rather than as a floating drawer.
- The unavailable-response demonstration is a test chip; the current UI does not provide the requested “simulate LLM down” toggle or navigation shortcut buttons.
- Copilot chat messages are not retained across component unmounts or page reloads.
- The Copilot log records the role, not a user ID/name, and the admin page has no status filter.
- “File name” on student assignment submission is metadata only; the frontend does not upload files.
- All current data and role checks are client-side mock behavior. They must not be treated as real authentication or authorization for a deployed system.
