package com.sdmit.campuscopilot.user;

import com.sdmit.campuscopilot.config.DataSeeder;
import com.sdmit.campuscopilot.security.AuthUser;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/admin")
@PreAuthorize("hasRole('ADMIN')")
@RequiredArgsConstructor
public class AdminUserController {

    private final UserService userService;
    private final DataSeeder dataSeeder;

    public record CreateUserRequest(String name, String email, String role, String password) {
    }

    public record RoleRequest(String role) {
    }

    public record ActiveRequest(@NotNull(message = "isActive must be true or false") Boolean isActive) {
    }

    @PostMapping("/demo/reset")
    public java.util.Map<String, Boolean> resetDemo() {
        dataSeeder.reset();
        return java.util.Map.of("success", true);
    }

    @GetMapping("/stats")
    public UserService.AdminStats stats() {
        return userService.stats();
    }

    @GetMapping("/users")
    public List<UserDto> users() {
        return userService.listAll();
    }

    @PostMapping("/users")
    @ResponseStatus(HttpStatus.CREATED)
    public UserDto create(@RequestBody CreateUserRequest request) {
        return userService.create(request.name(), request.email(), request.role(), request.password());
    }

    @PatchMapping("/users/{id}/role")
    public UserDto updateRole(@PathVariable Long id, @RequestBody RoleRequest request) {
        return userService.updateRole(id, request.role());
    }

    @PatchMapping("/users/{id}/active")
    public UserDto setActive(@AuthenticationPrincipal AuthUser me, @PathVariable Long id,
                             @Valid @RequestBody ActiveRequest request) {
        return userService.setActive(me.id(), id, request.isActive());
    }
}
