# Frontend Test Cases

These are manual procedures for the current React frontend and Spring Boot API. They have not been executed as a complete test run. `Actual result` and `Status` remain **Not Tested** until performed.

All seeded accounts use `demo123`. Run the backend with MySQL and `DEMO_ENABLED=true` for the seeded scenarios.

| Test Case ID | Feature | Preconditions | Steps | Expected result | Actual result | Status |
|---|---|---|---|---|---|---|
| AUTH-01 | Student login | Signed out; seeded student exists | Submit `student1@demo.edu` / `demo123` | Student dashboard opens; JWT and profile are stored in sessionStorage | Not Tested | Not Tested |
| AUTH-02 | Faculty login | Signed out; seeded faculty exists | Submit `faculty1@demo.edu` / `demo123` | Faculty dashboard opens | Not Tested | Not Tested |
| AUTH-03 | Admin login | Signed out; seeded admin exists | Submit `admin@demo.edu` / `demo123` | Admin dashboard opens | Not Tested | Not Tested |
| AUTH-04 | Invalid login | Signed out | Submit unknown email or wrong password | Login is rejected with `Invalid email or password` | Not Tested | Not Tested |
| AUTH-05 | Deactivated account | Admin has deactivated a test account | Attempt login for that account | Login is rejected with `Account deactivated` | Not Tested | Not Tested |
| ACCESS-01 | Anonymous route guard | Signed out | Open `/student/attendance` | Redirect to `/login` | Not Tested | Not Tested |
| ACCESS-02 | Wrong-role route guard | Signed in as Student | Open `/faculty` and `/admin/users` | Redirect to Student dashboard with access notice | Not Tested | Not Tested |
| ACCESS-03 | Server authorization | Signed in as Student | Call a faculty/admin endpoint with the student JWT | Server returns 403 | Not Tested | Not Tested |
| STU-01 | Student dashboard | Signed in as Student | Open `/student` | Server-derived attendance, today, assignments, and notices appear | Not Tested | Not Tested |
| STU-02 | Student attendance | Signed in as Student | Open Attendance and filter a subject | Overall/per-subject attendance loads; filter changes rows | Not Tested | Not Tested |
| STU-03 | Student timetable | Signed in as Student | Select each weekday | Only that day's server timetable slots appear | Not Tested | Not Tested |
| STU-04 | Student assignments | Signed in as Student | Open Pending, Submitted, and Overdue tabs | Server status counts and assignment rows match | Not Tested | Not Tested |
| STU-05 | Assignment submission | Pending assignment exists | Submit text | Server creates a submission and the assignment moves to Submitted | Not Tested | Not Tested |
| STU-06 | Assignment validation | Pending assignment exists | Submit with no text and no filename | Inline validation prevents submission | Not Tested | Not Tested |
| STU-07 | Filename metadata | Pending assignment exists | Submit a filename without text | Server stores filename metadata; no file is uploaded | Not Tested | Not Tested |
| STU-08 | Student notices | Signed in as Student | Open Notices | Only notices visible to the signed-in student appear | Not Tested | Not Tested |
| FAC-01 | Faculty dashboard | Signed in as Faculty | Open `/faculty` | Server-derived own timetable, offerings, attendance stats, assignments, and notices appear | Not Tested | Not Tested |
| FAC-02 | Faculty offerings | Signed in as Faculty | Open My Offerings and select an offering | Only assigned offerings and matching roster appear | Not Tested | Not Tested |
| FAC-03 | Faculty ownership | Signed in as Faculty | Request another faculty's subject ID | Server returns 403/404 and no data is revealed | Not Tested | Not Tested |
| FAC-04 | Attendance roster | Assigned offering exists | Select offering/date | Roster loads with saved statuses | Not Tested | Not Tested |
| FAC-05 | Attendance save | Roster loaded | Mark all present and save | Server upserts statuses and reports saved count | Not Tested | Not Tested |
| FAC-06 | Attendance resave | Attendance already saved | Change status and save same date | Existing row updates; no duplicate record | Not Tested | Not Tested |
| FAC-07 | Assignment create | Assigned offering exists | Create assignment with valid deadline | Assignment appears in faculty list | Not Tested | Not Tested |
| FAC-08 | Assignment deadline validation | Create form open | Choose a past deadline | Assignment is not created; validation feedback appears | Not Tested | Not Tested |
| FAC-09 | Notice publish | Signed in as Faculty | Publish to an audience returned by the API | Notice is created and visible to matching users | Not Tested | Not Tested |
| ADM-01 | Admin dashboard | Signed in as Admin | Open `/admin` | Live server counts appear | Not Tested | Not Tested |
| ADM-02 | User search/filter | Signed in as Admin | Search and filter users | Table reflects filters and no-match state | Not Tested | Not Tested |
| ADM-03 | Create user | Signed in as Admin | Create a valid unique account | Server creates user and password is not returned | Not Tested | Not Tested |
| ADM-04 | Duplicate email | Existing email is known | Create another user with that email | Server returns 409/validation error | Not Tested | Not Tested |
| ADM-05 | Role change | User exists | Change role | Server updates and table displays new role | Not Tested | Not Tested |
| ADM-06 | Deactivate account | Test account exists | Deactivate account, then attempt login | Account is blocked; admin cannot deactivate own account | Not Tested | Not Tested |
| ADM-07 | Timetable CRUD | Signed in as Admin | Create, edit, and delete a valid slot | Server returns updated slot list; delete requires confirmation | Not Tested | Not Tested |
| ADM-08 | Timetable validation | Existing slots available | Submit end <= start or conflicting slot | Server/UI rejects invalid slot | Not Tested | Not Tested |
| ADM-09 | Attendance overview | Signed in as Admin | Search/filter subject and shortage | Read-only overview matches server rows | Not Tested | Not Tested |
| ADM-10 | Notice CRUD | Signed in as Admin | Create, edit, cancel delete, confirm delete | Server persists create/edit/delete with confirmation | Not Tested | Not Tested |
| ADM-11 | Demo reset | Admin has changed demo data | Confirm Reset demo data | Server resets seed data and session remains active | Not Tested | Not Tested |
| COP-01 | Student Copilot | Signed in as Student | Ask about own attendance | Server returns an `OK` rule-based answer using that student's data | Not Tested | Not Tested |
| COP-02 | Copilot privacy | Signed in as Ananya | Ask for Rahul's attendance | Server returns `BLOCKED` and does not reveal Rahul's data | Not Tested | Not Tested |
| COP-03 | Faculty Copilot | Signed in as Faculty | Ask about own schedule | Server returns assigned schedule data | Not Tested | Not Tested |
| COP-04 | Admin Copilot | Signed in as Admin | Ask for system overview | Server returns role-permitted counts/notices | Not Tested | Not Tested |
| COP-05 | Unsupported Copilot | Signed in with any role | Ask an unrelated question | Server returns `UNKNOWN` with supported-topic guidance | Not Tested | Not Tested |
| COP-06 | Copilot logs | Admin; requests made | Open Copilot Logs | Metadata entries show role, sanitized question, tool, status, timestamp; no answers/user identities | Not Tested | Not Tested |
| UI-01 | Responsive layout | Browser at 360px | Visit dashboard, table, form/modal, and Copilot | Controls remain usable without page-level horizontal overflow | Not Tested | Not Tested |
| UI-02 | Keyboard dialog behavior | Mobile width; dialog page open | Open modal, Tab, Escape, and restore focus | Focus stays within modal and returns to trigger | Not Tested | Not Tested |
| UI-03 | Logout/back behavior | Signed in | Logout, then browser Back | Protected content is unavailable; sign-in appears | Not Tested | Not Tested |
| UI-04 | API error feedback | Backend unavailable or invalid form | Trigger request failure or validation error | Visible error message appears; no success-shaped fallback | Not Tested | Not Tested |
