package com.sdmit.campuscopilot.security;

import com.sdmit.campuscopilot.user.Role;

/** The authenticated caller, taken from the JWT and re-checked against the database on every request. */
public record AuthUser(Long id, String email, Role role) {
}
