package com.sdmit.campuscopilot.attendance;

import com.sdmit.campuscopilot.security.AuthUser;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api")
@RequiredArgsConstructor
public class AttendanceController {

    private final AttendanceService service;

    public record MarkRequest(String date, List<AttendanceService.MarkEntry> entries) {
    }

    @GetMapping("/attendance/me")
    @PreAuthorize("hasRole('STUDENT')")
    public AttendanceService.MyAttendance mine(@AuthenticationPrincipal AuthUser me) {
        return service.myAttendance(me.id());
    }

    @GetMapping("/faculty/attendance/stats")
    @PreAuthorize("hasRole('FACULTY')")
    public AttendanceService.FacultyStats facultyStats(@AuthenticationPrincipal AuthUser me) {
        return service.facultyStats(me.id());
    }

    @GetMapping("/faculty/offerings/{subjectId}/attendance")
    @PreAuthorize("hasRole('FACULTY')")
    public AttendanceService.AttendanceRoster roster(@AuthenticationPrincipal AuthUser me, @PathVariable Long subjectId,
                                                     @RequestParam(required = false) String date) {
        return service.roster(me.id(), subjectId, date);
    }

    @PutMapping("/faculty/offerings/{subjectId}/attendance")
    @PreAuthorize("hasRole('FACULTY')")
    public Map<String, Object> mark(@AuthenticationPrincipal AuthUser me, @PathVariable Long subjectId,
                                    @RequestBody MarkRequest request) {
        return service.mark(me.id(), subjectId, request.date(), request.entries());
    }

    @GetMapping("/admin/attendance")
    @PreAuthorize("hasRole('ADMIN')")
    public AttendanceService.AdminOverview adminOverview() {
        return service.adminOverview();
    }
}
