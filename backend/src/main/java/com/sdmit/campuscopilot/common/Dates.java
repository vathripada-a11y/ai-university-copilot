package com.sdmit.campuscopilot.common;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.ZoneId;

/** Campus time (IST) so "today" is right even when the server runs in UTC. */
public final class Dates {

    public static final ZoneId CAMPUS_ZONE = ZoneId.of("Asia/Kolkata");

    private Dates() {
    }

    public static LocalDate today() {
        return LocalDate.now(CAMPUS_ZONE);
    }

    public static LocalDateTime now() {
        return LocalDateTime.now(CAMPUS_ZONE);
    }
}
