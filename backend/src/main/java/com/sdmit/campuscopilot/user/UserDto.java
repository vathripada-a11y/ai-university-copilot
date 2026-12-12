package com.sdmit.campuscopilot.user;

/** Safe public view of a user: never includes the password hash. */
public record UserDto(
        Long id,
        String name,
        String email,
        Role role,
        String usn,
        String department,
        Integer semester,
        String section,
        String designation,
        String phone,
        String avatar,
        boolean isActive) {

    public static UserDto from(User u) {
        return new UserDto(u.getId(), u.getName(), u.getEmail(), u.getRole(), u.getUsn(), u.getDepartment(),
                u.getSemester(), u.getSection(), u.getDesignation(), u.getPhone(), u.getAvatar(), u.isActive());
    }
}
