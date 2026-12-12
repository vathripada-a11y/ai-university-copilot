package com.sdmit.campuscopilot.timetable;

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
public class TimetableController {

    private final TimetableService service;

    @GetMapping("/timetable/me")
    public List<TimetableService.SlotDto> mine(@AuthenticationPrincipal AuthUser me) {
        return service.mine(me);
    }

    @GetMapping("/timetable/today")
    public TimetableService.TodayDto today(@AuthenticationPrincipal AuthUser me) {
        return service.today(me);
    }

    @GetMapping("/admin/timetable")
    @PreAuthorize("hasRole('ADMIN')")
    public TimetableService.AdminTimetable adminView() {
        return service.adminView();
    }

    @PostMapping("/admin/timetable")
    @PreAuthorize("hasRole('ADMIN')")
    @ResponseStatus(HttpStatus.CREATED)
    public TimetableService.SlotDto create(@RequestBody TimetableService.SlotRequest request) {
        return service.create(request);
    }

    @PutMapping("/admin/timetable/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public TimetableService.SlotDto update(@PathVariable Long id, @RequestBody TimetableService.SlotRequest request) {
        return service.update(id, request);
    }

    @DeleteMapping("/admin/timetable/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public TimetableService.SlotDto delete(@PathVariable Long id) {
        return service.delete(id);
    }
}
