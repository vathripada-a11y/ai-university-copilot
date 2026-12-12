package com.sdmit.campuscopilot.notice;

import com.sdmit.campuscopilot.security.AuthUser;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api")
@RequiredArgsConstructor
public class NoticeController {

    private final NoticeService service;

    @GetMapping("/notices/me")
    public List<NoticeService.NoticeDto> mine(@AuthenticationPrincipal AuthUser me) {
        return service.visibleTo(me);
    }

    @GetMapping("/faculty/notices/audiences")
    @PreAuthorize("hasRole('FACULTY')")
    public List<NoticeService.AudienceOption> audiences(@AuthenticationPrincipal AuthUser me) {
        return service.facultyAudiences(me.id());
    }

    @PostMapping("/faculty/notices")
    @PreAuthorize("hasRole('FACULTY')")
    @ResponseStatus(HttpStatus.CREATED)
    public NoticeService.NoticeDto publish(@AuthenticationPrincipal AuthUser me,
                                           @RequestBody NoticeService.NoticeRequest request) {
        return service.publishAsFaculty(me.id(), request);
    }

    @GetMapping("/admin/notices")
    @PreAuthorize("hasRole('ADMIN')")
    public List<NoticeService.NoticeDto> all(@AuthenticationPrincipal AuthUser me) {
        return service.visibleTo(me);
    }

    @PostMapping("/admin/notices")
    @PreAuthorize("hasRole('ADMIN')")
    @ResponseStatus(HttpStatus.CREATED)
    public NoticeService.NoticeDto create(@AuthenticationPrincipal AuthUser me,
                                          @RequestBody NoticeService.NoticeRequest request) {
        return service.saveAsAdmin(me.id(), null, request);
    }

    @PutMapping("/admin/notices/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public NoticeService.NoticeDto update(@AuthenticationPrincipal AuthUser me, @PathVariable Long id,
                                          @RequestBody NoticeService.NoticeRequest request) {
        return service.saveAsAdmin(me.id(), id, request);
    }

    @DeleteMapping("/admin/notices/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public NoticeService.NoticeDto delete(@PathVariable Long id) {
        return service.delete(id);
    }
}
