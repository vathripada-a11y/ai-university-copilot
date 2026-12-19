# HTTP API Contract

This contract is generated from the `@RequestMapping`, `@GetMapping`, `@PostMapping`, `@PutMapping`, `@PatchMapping`, and `@DeleteMapping` annotations in `backend/src/main/java/com/sdmit/campuscopilot/**/*Controller.java`.

Base URL: `http://localhost:8080` unless `VITE_API_URL` overrides it in the frontend.

## Authentication

- `POST /api/auth/login` returns a JWT token and a safe `UserDto`.
- Send authenticated requests as `Authorization: Bearer <token>`.
- JWTs are stored by the frontend in `sessionStorage`.
- `/api/health` and `/api/auth/login` are anonymous.
- `/api/admin/**` is restricted to `ADMIN`.
- Method-specific `@PreAuthorize` rules restrict faculty/student endpoints.
- All other `/api/**` endpoints require authentication.

## Status codes

| Code | Meaning |
|---|---|
| 200 | Successful read/update/delete |
| 201 | Resource created |
| 400 | Invalid or malformed request |
| 401 | Missing/invalid JWT or invalid login |
| 403 | Authenticated but role/ownership denied, or account inactive |
| 404 | Resource not found |
| 409 | Unique constraint conflict |
| 405 | HTTP method not allowed |
| 500 | Unhandled server error |

Errors are JSON: `{"error":"message"}`.

## Endpoint table

| Method | URL | Roles allowed | Request body / parameters | Response | Success status |
|---|---|---|---|---|---|
| GET | `/api/health` | Anonymous | None | `{"status":"ok"}` | 200 |
| POST | `/api/auth/login` | Anonymous | `{email,password}` | `{token,user:UserDto}` | 200 |
| GET | `/api/auth/me` | Any authenticated role | None | `UserDto` | 200 |
| GET | `/api/notices/me` | Any authenticated role | None | `NoticeDto[]` | 200 |
| GET | `/api/timetable/me` | Any authenticated role | None | `SlotDto[]` | 200 |
| GET | `/api/timetable/today` | Any authenticated role | None | `TodayDto` | 200 |
| POST | `/api/copilot/ask` | Any authenticated role | `{question}` | `CopilotResponse` | 200 |
| GET | `/api/assignments/me` | `STUDENT` | None | `MyAssignments` | 200 |
| POST | `/api/assignments/{id}/submit` | `STUDENT` | Optional `{text,fileName}` | `{id,status}` | 201 |
| GET | `/api/faculty/assignments` | `FACULTY` | None | `FacultyAssignments` | 200 |
| GET | `/api/faculty/assignments/{id}/submissions` | `FACULTY` | Path `id` | `SubmissionsView` | 200 |
| POST | `/api/faculty/assignments` | `FACULTY` | `{subjectId,title,description,deadline,totalMarks}` | `FacultyAssignment` | 201 |
| GET | `/api/faculty/offerings` | `FACULTY` | None | `{offerings:Offering[],count}` | 200 |
| GET | `/api/faculty/offerings/{subjectId}/roster` | `FACULTY` | Path `subjectId` | `{offering:Offering,students:RosterStudent[]}` | 200 |
| GET | `/api/faculty/attendance/stats` | `FACULTY` | None | `FacultyStats` | 200 |
| GET | `/api/faculty/offerings/{subjectId}/attendance` | `FACULTY` | Path `subjectId`; optional query `date=YYYY-MM-DD` | `AttendanceRoster` | 200 |
| PUT | `/api/faculty/offerings/{subjectId}/attendance` | `FACULTY` | `{date,entries:[{studentId,status}]}` | `{savedCount}` | 200 |
| GET | `/api/faculty/notices/audiences` | `FACULTY` | None | `AudienceOption[]` | 200 |
| POST | `/api/faculty/notices` | `FACULTY` | `{title,body,audience}` | `NoticeDto` | 201 |
| GET | `/api/admin/stats` | `ADMIN` | None | `AdminStats` | 200 |
| GET | `/api/admin/users` | `ADMIN` | None | `UserDto[]` | 200 |
| POST | `/api/admin/users` | `ADMIN` | `{name,email,role,password}` | `UserDto` | 201 |
| PATCH | `/api/admin/users/{id}/role` | `ADMIN` | `{role}` | `UserDto` | 200 |
| PATCH | `/api/admin/users/{id}/active` | `ADMIN` | `{isActive}` | `UserDto` | 200 |
| POST | `/api/admin/demo/reset` | `ADMIN` when `app.demo.enabled=true` | None | `{success:true}` | 200 |
| GET | `/api/admin/timetable` | `ADMIN` | None | `AdminTimetable` | 200 |
| POST | `/api/admin/timetable` | `ADMIN` | `{day,subjectId,facultyId,room,startTime,endTime}` | `SlotDto` | 201 |
| PUT | `/api/admin/timetable/{id}` | `ADMIN` | `{day,subjectId,facultyId,room,startTime,endTime}` | `SlotDto` | 200 |
| DELETE | `/api/admin/timetable/{id}` | `ADMIN` | Path `id` | `SlotDto` | 200 |
| GET | `/api/admin/attendance` | `ADMIN` | None | `AdminOverview` | 200 |
| GET | `/api/admin/notices` | `ADMIN` | None | `NoticeDto[]` | 200 |
| POST | `/api/admin/notices` | `ADMIN` | `{title,content,audience}` | `NoticeDto` | 201 |
| PUT | `/api/admin/notices/{id}` | `ADMIN` | `{title,content,audience}` | `NoticeDto` | 200 |
| DELETE | `/api/admin/notices/{id}` | `ADMIN` | Path `id` | `NoticeDto` | 200 |
| GET | `/api/admin/copilot/logs` | `ADMIN` | None | `LogDto[]` | 200 |
| GET | `/api/attendance/me` | `STUDENT` | None | `MyAttendance` | 200 |

## Response shapes

The response records are defined in backend service/controller classes.

| Shape | Fields |
|---|---|
| `UserDto` | `id,name,email,role,usn,department,semester,section,designation,phone,avatar,isActive` |
| `AdminStats` | `totalStudents,totalFaculty,noticesPublished,activeUsers` |
| `NoticeDto` | `id,title,content,audience,category,priority,publishedDate,publishedBy` |
| `AudienceOption` | `value,label` |
| `SlotDto` | `id,day,subjectId,subject,subjectName,code,facultyId,faculty,room,startTime,endTime,time` |
| `TodayDto` | `day,count,slots,nextClass` |
| `AdminTimetable` | `timetable,subjects,faculty` |
| `CopilotResponse` | `answer,toolUsed,status` (`OK`, `BLOCKED`, or `UNKNOWN`) |
| `LogDto` | `id,role,question,toolUsed,status,timestamp` |
| `MyAttendance` | `overallPercentage,totalAttended,totalClasses,subjects,hasWarning,lowAttendanceSubjects` |
| `FacultyStats` | `pendingToMarkCount,classesMarkedThisWeek,averageClassAttendance` |
| `AttendanceRoster` | `subject,date,students,hasClassScheduled` |
| `AdminOverview` | `rows,subjects` |
| `MyAssignments` | `assignments,pendingCount,overdueCount,submittedCount,totalCount` |
| `FacultyAssignments` | `assignments,totalCreated` |
| `SubmissionsView` | `assignmentId,submittedCount,totalCount,onTimeCount,lateCount,submissions,notSubmitted` |
| `Offering` | `id,code,name,shortName,credits,semester,department,studentCount` |
| `RosterStudent` | `id,name,usn,attendancePercentage` |

For endpoint-specific validation and ownership behavior, the backend services are authoritative.

## Feature status

| Feature | Status | Notes |
|---|---|---|
| JWT login and role access | Implemented | Login, bearer JWT, role guards, and authenticated current-user endpoint |
| Student attendance/timetable/notices | Implemented | Server-derived from the signed-in student |
| Faculty offerings/rosters | Implemented | Only subjects assigned to the signed-in faculty |
| Faculty attendance marking | Implemented | Roster loading and upsert behavior |
| Admin attendance overview | Implemented | Read-only overview |
| Timetable management | Implemented | Student/faculty views and admin CRUD |
| Assignments | Partial | Student submission and faculty create/view submissions exist; no grading endpoint or grade field |
| Notices | Implemented | Faculty/admin publishing and admin edit/delete |
| User management | Implemented | Create, role change, active/deactivate |
| Demo reset | Partial | Admin endpoint exists only when `app.demo.enabled=true`; disabled mode returns 404 |
| Copilot | Partial | Server rule-based keyword assistant using permitted data; no AI model |
| Copilot logs | Implemented | Admin metadata logs; answers and user identities are not stored |
| Signup/password reset/profile editing | Missing | No endpoints or pages |
| Grading | Missing | No grade endpoint or UI |
| File upload | Missing | Assignment submission stores a filename string only |
| Exams/marks | Missing | No endpoints or pages |
