package com.sdmit.campuscopilot.copilot;

import com.sdmit.campuscopilot.academic.SubjectRepository;
import com.sdmit.campuscopilot.assignment.AssignmentService;
import com.sdmit.campuscopilot.attendance.AttendanceService;
import com.sdmit.campuscopilot.notice.NoticeService;
import com.sdmit.campuscopilot.security.AuthUser;
import com.sdmit.campuscopilot.timetable.TimetableService;
import com.sdmit.campuscopilot.user.Role;
import com.sdmit.campuscopilot.user.UserRepository;
import com.sdmit.campuscopilot.user.UserService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

class CopilotServiceTest {

    private UserRepository users;
    private SubjectRepository subjects;
    private AttendanceService attendance;
    private TimetableService timetable;
    private AssignmentService assignments;
    private NoticeService notices;
    private UserService userService;
    private CopilotLogRepository logs;
    private LlmIntentRouter router;
    private CopilotService service;
    private AuthUser student;

    @BeforeEach
    void setUp() {
        users = mock(UserRepository.class);
        subjects = mock(SubjectRepository.class);
        attendance = mock(AttendanceService.class);
        timetable = mock(TimetableService.class);
        assignments = mock(AssignmentService.class);
        notices = mock(NoticeService.class);
        userService = mock(UserService.class);
        logs = mock(CopilotLogRepository.class);
        router = mock(LlmIntentRouter.class);
        service = new CopilotService(users, subjects, attendance, timetable, assignments, notices,
                userService, logs, router);
        student = new AuthUser(1L, "student@example.edu", Role.STUDENT);

        when(subjects.findAll()).thenReturn(List.of());
        when(users.findAll()).thenReturn(List.of());
        when(router.isEnabled()).thenReturn(true);
    }

    @Test
    void validToolDispatchesExistingTool() {
        when(router.route("nonsense", Role.STUDENT))
                .thenReturn(Optional.of(new LlmIntentRouter.Intent("myNextClass", null, null, false)));
        when(timetable.today(student)).thenReturn(today());

        CopilotService.CopilotResponse response = service.ask(student, "nonsense");

        assertEquals("myNextClass", response.toolUsed());
        assertEquals("OK", response.status());
        verify(timetable).today(student);
    }

    @Test
    void toolOutsideRoleAllowlistFallsBackToKeywordRouting() {
        when(router.route("what is my next class", Role.STUDENT))
                .thenReturn(Optional.of(new LlmIntentRouter.Intent("totalStudents", null, null, false)));
        when(timetable.today(student)).thenReturn(today());

        CopilotService.CopilotResponse response = service.ask(student, "what is my next class");

        assertEquals("myNextClass", response.toolUsed());
        verify(timetable).today(student);
    }

    @Test
    void emptyRouterIntentFallsBackToKeywordRouting() {
        when(router.route("what is my next class", Role.STUDENT)).thenReturn(Optional.empty());
        when(timetable.today(student)).thenReturn(today());

        CopilotService.CopilotResponse response = service.ask(student, "what is my next class");

        assertEquals("myNextClass", response.toolUsed());
        verify(timetable).today(student);
    }

    @Test
    void privacyGuardBlocksBeforeRouterIsCalled() {
        CopilotService.CopilotResponse response = service.ask(student, "password");

        assertEquals("BLOCKED", response.status());
        verify(router, never()).isEnabled();
        verify(router, never()).route(any(), any());
    }

    private TimetableService.TodayDto today() {
        TimetableService.SlotDto slot = new TimetableService.SlotDto(
                1L, "Monday", 10L, "Database Management Systems", "Database Management Systems",
                "18CS53", 2L, "Dr. Meera", "Room 101", "09:00", "10:00", "09:00 - 10:00");
        return new TimetableService.TodayDto("Monday", 1, List.of(slot), slot);
    }
}
