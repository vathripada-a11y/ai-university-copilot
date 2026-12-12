package com.sdmit.campuscopilot.notice;

import com.sdmit.campuscopilot.academic.Subject;
import com.sdmit.campuscopilot.academic.SubjectRepository;
import com.sdmit.campuscopilot.common.ApiException;
import com.sdmit.campuscopilot.common.Dates;
import com.sdmit.campuscopilot.security.AuthUser;
import com.sdmit.campuscopilot.user.Role;
import com.sdmit.campuscopilot.user.User;
import com.sdmit.campuscopilot.user.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.*;
import java.util.regex.Pattern;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Transactional
public class NoticeService {

    private static final Pattern ADMIN_AUDIENCE = Pattern.compile("ALL|STUDENTS|FACULTY|SECTION [A-Z]");

    private final NoticeRepository notices;
    private final UserRepository users;
    private final SubjectRepository subjects;

    public record NoticeDto(Long id, String title, String content, String audience, String category, String priority,
                            String publishedDate, String publishedBy) {
    }

    public record AudienceOption(String value, String label) {
    }

    public record NoticeRequest(String title, String content, String body, String audience) {
    }

    static NoticeDto toDto(Notice n) {
        return new NoticeDto(n.getId(), n.getTitle(), n.getContent(), n.getAudience(), n.getCategory(),
                n.getPriority(), n.getPublishedDate().toString(), n.getPublishedBy());
    }

    /** Sections a faculty member teaches = sections of students in the classes of their subjects. */
    private Set<String> facultySections(Long facultyId) {
        Set<String> sections = new TreeSet<>();
        for (Subject s : subjects.findByFacultyIdOrderByCode(facultyId)) {
            users.findByRoleAndDepartmentAndSemesterAndActiveTrueOrderByUsn(Role.STUDENT, s.getDepartment(),
                            s.getSemester())
                    .forEach(u -> {
                        if (u.getSection() != null) sections.add("SECTION " + u.getSection().toUpperCase());
                    });
        }
        return sections;
    }

    /** Admin sees all notices; students and faculty see only those addressed to them. */
    @Transactional(readOnly = true)
    public List<NoticeDto> visibleTo(AuthUser me) {
        List<Notice> all = notices.findAllByOrderByPublishedDateDescIdDesc();
        if (me.role() == Role.ADMIN) return all.stream().map(NoticeService::toDto).toList();

        Set<String> allowed = new HashSet<>(List.of("ALL"));
        if (me.role() == Role.STUDENT) {
            User student = users.findById(me.id()).orElseThrow(() -> ApiException.unauthorized("Unauthenticated"));
            allowed.add("STUDENTS");
            if (student.getSection() != null) allowed.add("SECTION " + student.getSection().toUpperCase());
        } else {
            allowed.add("FACULTY");
            allowed.addAll(facultySections(me.id()));
        }
        return all.stream().filter(n -> allowed.contains(n.getAudience())).map(NoticeService::toDto).toList();
    }

    @Transactional(readOnly = true)
    public List<AudienceOption> facultyAudiences(Long facultyId) {
        String dept = users.findById(facultyId).map(User::getDepartment).orElse("ISE");
        return facultySections(facultyId).stream()
                .map(v -> new AudienceOption(v, dept + " · " + capitalize(v))).toList();
    }

    /** "SECTION A" -> "Section A" */
    private String capitalize(String v) {
        return "Section " + v.substring("SECTION ".length());
    }

    public NoticeDto publishAsFaculty(Long facultyId, NoticeRequest r) {
        String title = clean(r.title());
        String body = clean(r.body() != null ? r.body() : r.content());
        String audience = clean(r.audience()).toUpperCase();
        if (title.isEmpty()) throw ApiException.badRequest("Title is required");
        if (body.isEmpty()) throw ApiException.badRequest("Notice body is required");
        if (!facultySections(facultyId).contains(audience)) {
            throw ApiException.forbidden("Unauthorized: you can only publish to sections you teach.");
        }
        User faculty = users.findById(facultyId).orElseThrow(() -> ApiException.unauthorized("Unauthenticated"));
        Notice n = new Notice();
        n.setTitle(title);
        n.setContent(body);
        n.setAudience(audience);
        n.setCategory("DEPARTMENT");
        n.setPriority("MEDIUM");
        n.setPublishedDate(Dates.today());
        n.setPublishedBy(faculty.getName());
        n.setAuthor(faculty);
        return toDto(notices.save(n));
    }

    public NoticeDto saveAsAdmin(Long adminId, Long noticeId, NoticeRequest r) {
        String title = clean(r.title());
        String content = clean(r.content() != null ? r.content() : r.body());
        String audience = clean(r.audience()).toUpperCase();
        if (title.isEmpty()) throw ApiException.badRequest("Title is required");
        if (content.isEmpty()) throw ApiException.badRequest("Content is required");
        if (!ADMIN_AUDIENCE.matcher(audience).matches()) {
            throw ApiException.badRequest("Audience must be ALL, STUDENTS, FACULTY or SECTION <letter>");
        }
        Notice n;
        if (noticeId == null) {
            n = new Notice();
            User admin = users.findById(adminId).orElseThrow(() -> ApiException.unauthorized("Unauthenticated"));
            n.setPublishedBy(admin.getName());
            n.setAuthor(admin);
            n.setPublishedDate(Dates.today());
        } else {
            n = notices.findById(noticeId).orElseThrow(() -> ApiException.notFound("Notice not found"));
        }
        n.setTitle(title);
        n.setContent(content);
        n.setAudience(audience);
        return toDto(notices.save(n));
    }

    public NoticeDto delete(Long noticeId) {
        Notice n = notices.findById(noticeId).orElseThrow(() -> ApiException.notFound("Notice not found"));
        NoticeDto dto = toDto(n);
        notices.delete(n);
        return dto;
    }

    private String clean(String s) {
        return s == null ? "" : s.trim();
    }
}
