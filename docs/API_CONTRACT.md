# Frontend API Function Reference

## Scope

The functions documented here are the actual exports found in `frontend/src/api/`. They are JavaScript functions, not HTTP endpoints. The current frontend does not make REST calls: the functions read or mutate the in-memory collections in `frontend/src/mock/db.js` and, for student assignment submissions, a module-local `Map` in `assignments.js`.

Most data functions are asynchronous and simulate a short delay. When authorization or input validation fails, they generally reject by throwing an `Error`; the calling page catches the error and displays a message. Copilot's `askCopilot` instead returns an outcome with a status for supported, blocked, and unsupported questions. These functions and checks run in the browser and are not a production security boundary.

Abbreviations: Student = `STUDENT`, Faculty = `FACULTY`, Admin = `ADMIN`. “Current session” means the profile loaded from `sessionStorage` by `getCurrentUser()`.

## `auth.js`

| Function | Purpose | Inputs | Outputs | Role permissions | Validation and errors |
|---|---|---|---|---|---|
| `loginApi(email, password)` | Check demo credentials and establish the local session. | `email`, `password` strings. | Safe user profile (user fields except `password`); stores it in `sessionStorage` as `campus_user`. | Anonymous. | Trims/lowercases email. Throws `Account deactivated` for an inactive matched account; otherwise throws `Invalid email or password` for a missing user or wrong password. |
| `logoutApi()` | Clear the local session. | None. | `{ success: true }`. | Any current session; the helper itself does not require a role. | Removes the `campus_user` sessionStorage entry. |
| `getCurrentUser()` | Read the current profile from browser session storage. | None. | Parsed user profile, or `null`. | Any caller. | Returns `null` if no value exists or parsing fails. |

## `users.js`

| Function | Purpose | Inputs | Outputs | Role permissions | Validation and errors |
|---|---|---|---|---|---|
| `getAdminStats()` | Count users by role and current active status, and count notices. | None. | `{ totalStudents, totalFaculty, noticesPublished, activeUsers }`. | Admin only. | Throws `Unauthorized: Admin privilege required.` without an Admin session. |
| `getFacultyOfferings()` | List subjects assigned to the signed-in faculty member. | None. | `{ offerings, count }`. | Faculty only. | Throws `Unauthorized: Faculty privilege required.` without a Faculty session. |
| `getFacultyOfferingRoster(subjectId)` | Return an assigned offering and its department's student roster with attendance percentages. | `subjectId`. | `{ offering, students: [{ id, name, usn, attendancePercentage }] }`. | Faculty only; subject must be assigned to that faculty member. | Throws for missing/invalid Faculty session or an offering not assigned to the caller. Attendance combines baseline records and unique dated attendance-log entries. |
| `getAllUsers()` | Return the admin user list without password fields. | None. | Array of user profiles with `isActive` normalized to `true` unless explicitly false. | Admin only. | Throws `Unauthorized: Admin privilege required.` without an Admin session. |
| `createAdminUser({ name, email, role, password })` | Add a user to the in-memory `USERS` collection. | Object with required `name`, `email`, `role`, and `password`. | Created safe user profile without `password`. New users are active and default to department `ISE`; students also default to semester 5/section A and faculty to an empty `subjectsTaught` list. | Admin only. | Trims name/email, normalizes email to lowercase, validates required fields, email format, one of `STUDENT`/`FACULTY`/`ADMIN`, and duplicate email. Throws a specific validation error or unauthorized error. |
| `updateAdminUserRole(userId, role)` | Change an existing user's role. | `userId`, valid role string. | `{ id, role }`. | Admin only. | Validates the role and user existence; throws for invalid role, missing user, or unauthorized caller. |
| `setAdminUserActive(userId, isActive)` | Activate or deactivate a user. | `userId`, boolean `isActive`. | `{ id, isActive }`. | Admin only. | Requires a boolean and an existing user. Throws if the current Admin attempts to deactivate their own account. |

## `timetable.js`

| Function | Purpose | Inputs | Outputs | Role permissions | Validation and errors |
|---|---|---|---|---|---|
| `getAdminTimetable()` | Return timetable slots plus subject and faculty options for the admin editor. | None. | `{ timetable, subjects, faculty: [{ id, name }] }`; timetable slots include normalized `startTime` and `endTime`. | Admin only. | Throws `Unauthorized: Admin privilege required.` without an Admin session. |
| `createAdminTimetableSlot(input)` | Add a timetable slot. | `{ day, subjectId, facultyId, room, startTime, endTime }`. | Created slot object. | Admin only. | Validates Monday-Saturday, subject, faculty, non-empty room, valid 24-hour times, end after start, and no overlap on the same day for the same faculty or room. Throws on failure. |
| `updateAdminTimetableSlot(slotId, input)` | Update an existing slot. | `slotId` and the same fields as create. | Updated slot object. | Admin only. | Validates the slot exists and reuses create validations, excluding the slot being edited from overlap detection. Throws on failure. |
| `deleteAdminTimetableSlot(slotId)` | Remove a timetable slot. | `slotId`. | Deleted slot object. | Admin only. | Throws when the slot does not exist or caller is not Admin. |
| `getMyTimetable()` | Return a schedule based on the current session. | None. | Array of timetable slots. | Any authenticated role in the current app. Students and Admin receive the full timetable; Faculty receive slots whose `facultyId` matches their profile. | Throws `Unauthenticated` if there is no session. |
| `getClassesToday()` | Return today's slots and first slot for the current session. | None. | `{ day, count, slots, nextClass }`. | Any authenticated role in the current app. Faculty slots are filtered to their `facultyId`; Student and Admin receive the day's full schedule. | Throws `Unauthenticated` if there is no session. Sunday uses Monday as the demo schedule day. |

## `attendance.js`

| Function | Purpose | Inputs | Outputs | Role permissions | Validation and errors |
|---|---|---|---|---|---|
| `getMyAttendance()` | Calculate the signed-in student's subject and overall attendance. | None. | `{ overallPercentage, totalAttended, totalClasses, subjects, hasWarning, lowAttendanceSubjects }`; subject records include attended/total counts, percentage, `isLowAttendance`, `shortageCount`, and subject details. | Student only. | Throws `Unauthorized: Student session required.` without a Student session. Combines seed attendance with dated attendance-log records. |
| `getFacultyAttendanceStats()` | Calculate pending-to-mark count for today's assigned subjects and attendance activity for the current week. | None. | `{ pendingToMarkCount, classesMarkedThisWeek, averageClassAttendance }`. | Faculty only. | Throws `Unauthorized: Faculty session required.` without a Faculty session. |
| `getFacultyAttendanceRoster(subjectId, date = today)` | Load the assigned offering's students and saved statuses for a date. | `subjectId`; optional ISO date string, defaulting to today's date. | `{ subject, date, students: [{ id, name, usn, status }] }`; status is empty when unmarked. | Faculty only; subject must be assigned to caller. | Throws for missing/invalid Faculty session or unassigned subject. The function uses the supplied date to find records but does not separately validate its date format. |
| `markFacultyAttendance(subjectId, date, entries)` | Save or update attendance for every enrolled roster member for one offering/date. | `subjectId`; `date` in `YYYY-MM-DD`; `entries: [{ studentId, status }]`. | `{ savedCount }`. | Faculty only; subject and student IDs must belong to caller's offering roster. | Validates real date, non-empty complete roster, unique valid student IDs, and `PRESENT`/`ABSENT` status. Existing student/subject/date records are replaced, not duplicated. Throws on invalid input or permission failure. |
| `getAdminAttendanceOverview()` | Return calculated attendance rows for every student and subject. | None. | `{ rows: [{ studentId, studentName, usn, subjectId, subjectName, code, attended, total, percentage }], subjects: [{ id, name, code }] }`. | Admin only. | Throws `Unauthorized: Admin privilege required.` without an Admin session. The UI is read-only. |

## `assignments.js`

| Function | Purpose | Inputs | Outputs | Role permissions | Validation and errors |
|---|---|---|---|---|---|
| `resetAssignmentSubmissions()` | Clear the module-local student submission map during demo reset. | None. | No return value. | Internal helper used by `resetDemoData`; it performs no role check itself. | Clears all in-memory submission entries. |
| `getMyAssignments()` | List assignments and status counts for the signed-in student. | None. | `{ assignments, pendingCount, overdueCount, submittedCount, totalCount }`; each assignment includes title, subject, due date, status, submission text, and filename metadata. | Student only. | Throws `Unauthorized: Student session required.` without a Student session. Filters section/department-tagged assignments. Seed statuses are special-cased for Ananya and Rahul; other accounts use Rahul's seed status fallback. |
| `submitAssignment(assignmentId, { text, fileName } = {})` | Save a mock submission for the current student. | Existing `assignmentId`; optional `text` and `fileName` strings. | `{ id: assignmentId, status: "SUBMITTED" or "LATE" }`. | Student only. | Requires an existing assignment and non-empty text or filename; rejects a second submission for the same student/assignment. Status is based on due date. The current API does not separately validate section/enrollment eligibility for a known assignment ID. The UI's filename field is not a file upload. |
| `getFacultyAssignments()` | List assignments created by the signed-in faculty member with submission/total counts. | None. | `{ assignments, totalCreated }`. | Faculty only. | Throws `Unauthorized: Faculty session required.` without a Faculty session. Filters assignments by `facultyId`. |
| `createFacultyAssignment({ subjectId, title, description, deadline })` | Add an assignment for an assigned offering. | Object with `subjectId`, required `title`, optional `description`, and `deadline`. | Created assignment object. | Faculty only; subject must be assigned to caller. | Validates offering ownership, non-empty title, a real `YYYY-MM-DD` date, and a deadline not in the past. Throws on validation or permission failure. |

## `notices.js`

| Function | Purpose | Inputs | Outputs | Role permissions | Validation and errors |
|---|---|---|---|---|---|
| `getMyNotices()` | List notices visible to the current session. | None. | Array of notice objects. | Any authenticated role. Admin gets all notices; students get ALL/STUDENTS/their-section notices; faculty get ALL/FACULTY/available-section notices, filtered by department when a notice has one. | Throws `Unauthenticated` without a session. |
| `getFacultyNoticeAudiences()` | List the section audiences the current faculty member may publish to. | None. | Array of `{ value, label }`. | Faculty only. | Throws `Unauthorized: Faculty session required.` without a Faculty session. Returns an empty array if the faculty member has no subject offering. |
| `publishFacultyNotice({ title, body, audience })` | Publish a notice for an available faculty section. | Required `title`, `body`, and `audience`. | Created notice object (stored with `content`, author, date, category, priority, and department). | Faculty only; audience must be in the caller's available section list. | Requires non-empty title/body and rejects audiences outside the caller's sections. Throws on validation or permission failure. |
| `getAllNotices()` | Return the complete notice collection for management. | None. | Array of notice objects. | Admin only. | Throws `Unauthorized: Admin privilege required.` without an Admin session. |
| `saveAdminNotice(noticeId, { title, content, audience })` | Create or update an admin notice. | Optional/falsy `noticeId` for create; otherwise existing ID. Required title, content, and audience. | Created or updated notice object. | Admin only. | Requires non-empty title/content and audience in `ALL`, `STUDENTS`, `FACULTY`, `SECTION A`. Update throws if the ID does not exist. |
| `deleteAdminNotice(noticeId)` | Remove an admin notice. | `noticeId`. | Deleted notice object. | Admin only. | Throws if caller is not Admin or notice does not exist. |

## `copilot.js`

| Function | Purpose | Inputs | Outputs | Role permissions | Validation and errors |
|---|---|---|---|---|---|
| `askCopilot(question)` | Match a supported intent to a role-specific local tool and create an answer from mock data. | Question string (maximum 500 characters); user identity is taken from the current session, not the question. | `{ answer, toolUsed, status }`, where status is `OK`, `BLOCKED`, or `UNKNOWN`. | Student: own attendance/timetable/next class/assignments/notices. Faculty: own teaching schedule, assigned-course attendance summary, notices. Admin: user counts/system overview/notices. | Empty or overlong input returns UNKNOWN. Another person's private information/sensitive details and faculty questions about unassigned subjects return BLOCKED. Unsupported intent and tool failures return UNKNOWN. Each handled request is logged; credential questions are redacted. No external AI/network call is made. |
| `getAdminCopilotLogs()` | Return request metadata newest-first for the admin log page. | None. | Array of `{ id, role, question, toolUsed, status, timestamp }`. | Admin only. | Throws `Unauthorized: Admin privilege required.` without an Admin session. Answers and user ID/name are not included. |

## `demoData.js`

| Function | Purpose | Inputs | Outputs | Role permissions | Validation and errors |
|---|---|---|---|---|---|
| `resetDemoData()` | Restore the original mutable mock data and clear assignment submission entries. | None. | `{ success: true }`. | Admin only. | Throws `Unauthorized: Admin privilege required.` without an Admin session. Resets mock collections and submission map but does not clear the browser login session. The confirmation prompt is in the Topbar UI, not this function. |

## Important limitations

- There are no REST endpoints or HTTP request/response contracts in the current frontend. A future backend must define those separately.
- Role checks in these modules are useful for the demo but run client-side; a real backend must enforce authentication, authorization, ownership, validation, and data privacy server-side.
- Seed passwords are plain mock values and must not be copied into a production user store.
