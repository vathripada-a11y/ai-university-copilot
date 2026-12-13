# Frontend Guide

## What the frontend is

The frontend is a React 18 single-page application built with Vite, Tailwind CSS, React Router, and Lucide icons. It calls the Spring Boot REST API with the Fetch API through `frontend/src/api/http.js`.

The frontend has no mock-data store. Authentication, role checks, and data ownership are enforced by the backend; the frontend also guards navigation for usability.

## Source structure

```text
frontend/src/
├── App.jsx
├── main.jsx
├── api/
│   ├── http.js          # Fetch wrapper, bearer token, JSON/error handling
│   ├── auth.js
│   ├── assignments.js
│   ├── attendance.js
│   ├── copilot.js
│   ├── notices.js
│   ├── timetable.js
│   └── users.js
├── components/
├── context/
├── hooks/
├── pages/
│   ├── auth/
│   ├── student/
│   ├── faculty/
│   └── admin/
├── routes/
└── utils/
```

`components/PlaceholderPage.jsx` is not part of the current application.

## API layer

`src/api/http.js`:

- Uses `VITE_API_URL` or `http://localhost:8080`
- Sends JSON with Fetch
- Reads the JWT from `sessionStorage.campus_token`
- Adds `Authorization: Bearer <token>`
- Parses JSON responses
- Converts server `{error:"..."}` responses to JavaScript errors
- Clears the stored session and redirects to `/login` on a non-login 401

Endpoint-specific functions live in `src/api/*.js`. Pages call those functions and render loading, error, and empty states.

## Authentication and session

`src/api/auth.js` posts credentials to `/api/auth/login`, stores `campus_token` and `campus_user` in `sessionStorage`, and returns the safe user profile.

`AuthContext` restores the profile on mount. It exposes `user`, `role`, `isAuthenticated`, `login`, `logout`, and permission-notice helpers. Logout removes both session values.

The frontend session is only a UI convenience. The backend derives identity and role from the JWT and enforces authorization.

## Routes and role protection

`AppRoutes.jsx` declares:

- `/login`
- Student routes under `/student`
- Faculty routes under `/faculty`
- Admin routes under `/admin`
- Catch-all Not Found

`ProtectedRoute` waits for session restoration, redirects anonymous users to `/login`, and redirects a wrong-role user to their own dashboard. The server remains the security boundary.

The Copilot routes render `ChatPanel` through the shared layout.

## Features by role

| Role | Current screens/actions |
|---|---|
| Student | Dashboard, attendance, timetable, assignments/submission metadata, notices, Copilot |
| Faculty | Dashboard, timetable, assigned offerings/rosters, attendance marking, assignment creation/submission view, notices, Copilot |
| Admin | Dashboard, users, timetable CRUD, attendance overview, notices, Copilot logs, demo reset |

Assignment submission stores text and/or a filename string; it does not upload a file. There is no grading UI or endpoint.

## Copilot

`src/api/copilot.js` sends the question to `POST /api/copilot/ask`.

The backend `CopilotService` matches keywords and returns a response from the signed-in account's permitted data. It is rule-based and is not an AI model. Responses are not generated in the browser.

The UI:

- Keeps messages in component state only
- Displays `OK`, `BLOCKED`, or `UNKNOWN` metadata
- Provides a local "Test unavailable response" chip for UI demonstration
- Does not persist chat history

The admin Copilot Logs page reads `GET /api/admin/copilot/logs`. Logs contain role, sanitized question, tool, status, and timestamp; answer text and user identity are not stored.

## Development commands

```powershell
Set-Location .\frontend
npm ci
npm run dev
npm run build
```

The frontend does not require the mock directory or a local mock database.
