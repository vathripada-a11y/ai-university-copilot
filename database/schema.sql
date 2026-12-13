-- =============================================================================
-- AI University Copilot & Intelligent Campus Management Platform
-- SDMIT Ujire, 5th Sem ISE Mini Project
-- Database Schema (MySQL 8), MySQL-specific table definitions
--
-- This file mirrors the JPA entities in backend/src/main/java/com/sdmit/campuscopilot.
-- It is a manually apply-able baseline, not a migration history.
--
-- The backend's default JPA_DDL_AUTO=update lets Hibernate create/update tables from
-- the entities. Applying this file manually is an alternative for existing
-- environments; start the backend with JPA_DDL_AUTO=validate to verify the schema,
-- or JPA_DDL_AUTO=none when validation is intentionally disabled.
--
-- Create/select a database outside this file, then apply it:
--   mysql -u root -p -e "CREATE DATABASE IF NOT EXISTS campus_copilot ..."
--   mysql -u root -p campus_copilot < database/schema.sql
--
-- The script intentionally does not contain CREATE DATABASE or USE so it cannot
-- accidentally select or modify a database other than the one supplied by mysql.
-- =============================================================================

CREATE TABLE IF NOT EXISTS users (
    id            BIGINT       NOT NULL AUTO_INCREMENT PRIMARY KEY,
    name          VARCHAR(120) NOT NULL,
    email         VARCHAR(150) NOT NULL,
    password_hash VARCHAR(100) NOT NULL,
    role          VARCHAR(20)  NOT NULL,              -- STUDENT | FACULTY | ADMIN
    active        BIT          NOT NULL DEFAULT 1,
    usn           VARCHAR(20)  NULL,
    department    VARCHAR(60)  NOT NULL DEFAULT 'ISE',
    semester      INT          NULL,
    section       VARCHAR(10)  NULL,
    designation   VARCHAR(120) NULL,
    phone         VARCHAR(30)  NULL,
    avatar        VARCHAR(500) NULL,
    CONSTRAINT uq_users_email UNIQUE (email),
    CONSTRAINT uq_users_usn UNIQUE (usn)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS subjects (
    id         BIGINT       NOT NULL AUTO_INCREMENT PRIMARY KEY,
    code       VARCHAR(20)  NOT NULL,
    name       VARCHAR(150) NOT NULL,
    short_name VARCHAR(40)  NULL,
    credits    INT          NOT NULL,
    department VARCHAR(60)  NOT NULL,
    semester   INT          NOT NULL,
    faculty_id BIGINT       NOT NULL,
    CONSTRAINT uq_subjects_code UNIQUE (code),
    CONSTRAINT fk_subjects_faculty FOREIGN KEY (faculty_id) REFERENCES users (id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS timetable_slots (
    id          BIGINT      NOT NULL AUTO_INCREMENT PRIMARY KEY,
    day_of_week VARCHAR(12) NOT NULL,                  -- MONDAY .. SATURDAY
    subject_id  BIGINT      NOT NULL,
    faculty_id  BIGINT      NOT NULL,
    room        VARCHAR(80) NOT NULL,
    start_time  TIME        NOT NULL,
    end_time    TIME        NOT NULL,
    CONSTRAINT fk_slot_subject FOREIGN KEY (subject_id) REFERENCES subjects (id),
    CONSTRAINT fk_slot_faculty FOREIGN KEY (faculty_id) REFERENCES users (id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS attendance_records (
    id         BIGINT      NOT NULL AUTO_INCREMENT PRIMARY KEY,
    student_id BIGINT      NOT NULL,
    subject_id BIGINT      NOT NULL,
    class_date DATE        NOT NULL,
    status     VARCHAR(10) NOT NULL,                   -- PRESENT | ABSENT
    CONSTRAINT uq_attendance UNIQUE (student_id, subject_id, class_date),
    CONSTRAINT fk_att_student FOREIGN KEY (student_id) REFERENCES users (id),
    CONSTRAINT fk_att_subject FOREIGN KEY (subject_id) REFERENCES subjects (id),
    INDEX idx_attendance_subject_date (subject_id, class_date)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS assignments (
    id          BIGINT       NOT NULL AUTO_INCREMENT PRIMARY KEY,
    subject_id  BIGINT       NOT NULL,
    created_by  BIGINT       NOT NULL,
    title       VARCHAR(200) NOT NULL,
    description TEXT         NULL,
    due_date    DATE         NOT NULL,
    total_marks INT          NULL,
    CONSTRAINT fk_asg_subject FOREIGN KEY (subject_id) REFERENCES subjects (id),
    CONSTRAINT fk_asg_creator FOREIGN KEY (created_by) REFERENCES users (id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS submissions (
    id              BIGINT       NOT NULL AUTO_INCREMENT PRIMARY KEY,
    assignment_id   BIGINT       NOT NULL,
    student_id      BIGINT       NOT NULL,
    submission_text TEXT         NULL,
    file_name       VARCHAR(255) NULL,
    status          VARCHAR(12)  NOT NULL,             -- SUBMITTED | LATE
    submitted_at    DATETIME(6)  NOT NULL,
    CONSTRAINT uq_submission UNIQUE (assignment_id, student_id),
    CONSTRAINT fk_sub_assignment FOREIGN KEY (assignment_id) REFERENCES assignments (id),
    CONSTRAINT fk_sub_student FOREIGN KEY (student_id) REFERENCES users (id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS notices (
    id             BIGINT       NOT NULL AUTO_INCREMENT PRIMARY KEY,
    title          VARCHAR(200) NOT NULL,
    content        TEXT         NOT NULL,
    audience       VARCHAR(30)  NOT NULL,              -- ALL | STUDENTS | FACULTY | SECTION A
    category       VARCHAR(30)  NOT NULL DEFAULT 'GENERAL',
    priority       VARCHAR(10)  NOT NULL DEFAULT 'MEDIUM',
    published_date DATE         NOT NULL,
    published_by   VARCHAR(150) NOT NULL,
    author_id      BIGINT       NULL,
    CONSTRAINT fk_notice_author FOREIGN KEY (author_id) REFERENCES users (id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS copilot_logs (
    id        BIGINT       NOT NULL AUTO_INCREMENT PRIMARY KEY,
    role      VARCHAR(20)  NOT NULL,
    question  VARCHAR(600) NOT NULL,
    tool_used VARCHAR(60)  NULL,
    status    VARCHAR(10)  NOT NULL,                   -- OK | BLOCKED | UNKNOWN
    timestamp DATETIME(6)  NOT NULL
) ENGINE=InnoDB;
