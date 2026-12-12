package com.sdmit.campuscopilot.attendance;

import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertEquals;

class AttendanceMathTest {

    @Test
    void percentageIsRoundedToOneDecimal() {
        assertEquals(68.8, AttendanceService.percentage(22, 32));
        assertEquals(100.0, AttendanceService.percentage(16, 16));
        assertEquals(0.0, AttendanceService.percentage(0, 0));
    }

    @Test
    void shortageIsClassesNeededToReach75Percent() {
        // 22/32 -> need n with (22+n)/(32+n) >= 0.75  =>  n >= 3*32 - 4*22 = 8
        assertEquals(8, AttendanceService.shortage(22, 32));
        assertEquals(0, AttendanceService.shortage(24, 32)); // exactly 75%
        assertEquals(0, AttendanceService.shortage(30, 32));
    }
}
