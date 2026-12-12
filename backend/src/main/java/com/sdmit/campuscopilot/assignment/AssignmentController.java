package com.sdmit.campuscopilot.assignment;

import com.sdmit.campuscopilot.security.AuthUser;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api")
@RequiredArgsConstructor
public class AssignmentController {

    private final AssignmentService service;

    public record SubmitRequest(String text, String fileName) {
    }

    @GetMapping("/assignments/me")
    @PreAuthorize("hasRole('STUDENT')")
    public AssignmentService.MyAssignments mine(@AuthenticationPrincipal AuthUser me) {
        return service.mine(me.id());
    }

    @PostMapping("/assignments/{id}/submit")
    @PreAuthorize("hasRole('STUDENT')")
    @ResponseStatus(HttpStatus.CREATED)
    public AssignmentService.SubmitResult submit(@AuthenticationPrincipal AuthUser me, @PathVariable Long id,
                                                 @RequestBody(required = false) SubmitRequest request) {
        SubmitRequest body = request == null ? new SubmitRequest(null, null) : request;
        return service.submit(me.id(), id, body.text(), body.fileName());
    }

    @GetMapping("/faculty/assignments")
    @PreAuthorize("hasRole('FACULTY')")
    public AssignmentService.FacultyAssignments facultyList(@AuthenticationPrincipal AuthUser me) {
        return service.facultyList(me.id());
    }

    @GetMapping("/faculty/assignments/{id}/submissions")
    @PreAuthorize("hasRole('FACULTY')")
    public AssignmentService.SubmissionsView submissions(@AuthenticationPrincipal AuthUser me, @PathVariable Long id) {
        return service.submissionsFor(me.id(), id);
    }

    @PostMapping("/faculty/assignments")
    @PreAuthorize("hasRole('FACULTY')")
    @ResponseStatus(HttpStatus.CREATED)
    public AssignmentService.FacultyAssignment create(@AuthenticationPrincipal AuthUser me,
                                                      @RequestBody AssignmentService.CreateRequest request) {
        return service.create(me.id(), request);
    }
}
