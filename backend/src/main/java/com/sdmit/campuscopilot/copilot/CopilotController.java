package com.sdmit.campuscopilot.copilot;

import com.sdmit.campuscopilot.security.AuthUser;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api")
@RequiredArgsConstructor
public class CopilotController {

    private final CopilotService service;

    public record AskRequest(String question) {
    }

    @PostMapping("/copilot/ask")
    public CopilotService.CopilotResponse ask(@AuthenticationPrincipal AuthUser me, @RequestBody AskRequest request) {
        return service.ask(me, request.question());
    }

    @GetMapping("/admin/copilot/logs")
    @PreAuthorize("hasRole('ADMIN')")
    public List<CopilotService.LogDto> logs() {
        return service.recentLogs();
    }
}
