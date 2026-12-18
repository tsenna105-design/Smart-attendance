const express = require("express");
const router = express.Router();
const db = require("../config/db");

router.get("/lecturer/:lecturerId/units", (req, res) => {

    const lecturerId = req.params.lecturerId;

    const sql = `
        SELECT
            u.id,
            u.unit_code,
            u.unit_name
        FROM units u
        WHERE u.lecturer_id = ?
        ORDER BY u.unit_code
    `;

    db.query(sql, [lecturerId], (err, results) => {

        if (err) {
            console.error(err);

            return res.status(500).json({
                error: "Failed to fetch lecturer units"
            });
        }

        res.json(results);
    });
});

router.get("/unit/:unitId/timetable", (req, res) => {

    const unitId = req.params.unitId;

    const sql = `
        SELECT
            t.id,
            t.unit_id,
            t.day,
            t.start_time,
            t.end_time,
            t.venue
        FROM timetable t
        WHERE t.unit_id = ?
        ORDER BY
            FIELD(
                t.day,
                'Monday',
                'Tuesday',
                'Wednesday',
                'Thursday',
                'Friday',
                'Saturday',
                'Sunday'
            ),
            t.start_time
    `;

    db.query(sql, [unitId], (err, results) => {

        if (err) {
            console.error(err);

            return res.status(500).json({
                error: "Failed to fetch timetable"
            });
        }

        res.json(results);
    });
});

router.get("/unit/:unitId/students", (req, res) => {

    const unitId = req.params.unitId;

    const sql = `
        SELECT
            s.id,
            s.registration_number,
            s.name,
            s.email
        FROM unit_students us
        INNER JOIN students s
            ON us.student_id = s.id
        WHERE us.unit_id = ?
        ORDER BY s.name
    `;

    db.query(sql, [unitId], (err, results) => {

        if (err) {
            console.error(err);

            return res.status(500).json({
                error: "Failed to fetch unit students"
            });
        }

        res.json(results);
    });
});

router.post("/session", (req, res) => {

    const {
        unit_id,
        timetable_id,
        session_date,
        start_time,
        end_time
    } = req.body;

    if (!unit_id || !session_date || !start_time) {

        return res.status(400).json({
            error: "Unit, session date and start time are required"
        });
    }

    const sql = `
        INSERT INTO attendance_sessions
        (unit_id, timetable_id, session_date, start_time, end_time)
        VALUES (?, ?, ?, ?, ?)
    `;

    db.query(
        sql,
        [
            unit_id,
            timetable_id || null,
            session_date,
            start_time,
            end_time || null
        ],
        (err, result) => {

            if (err) {
                console.error(err);

                return res.status(500).json({
                    error: "Failed to create attendance session"
                });
            }

            res.status(201).json({
                message: "Attendance session created successfully",
                session_id: result.insertId
            });

        }
    );
});

router.get("/session/:sessionId", (req, res) => {

    const sessionId =
        req.params.sessionId;

    const sql = `
        SELECT
            ats.id,
            ats.unit_id,
            ats.timetable_id,
            ats.session_date,
            ats.start_time,
            ats.end_time,
            u.unit_code,
            u.unit_name,
            COUNT(DISTINCT us.student_id) AS total_students,
            COUNT(DISTINCT CASE
                WHEN a.status = 'Present'
                THEN a.student_id
            END) AS present_students,
            COUNT(DISTINCT CASE
                WHEN a.status = 'Absent'
                THEN a.student_id
            END) AS absent_students
        FROM attendance_sessions ats
        INNER JOIN units u
            ON ats.unit_id = u.id
        LEFT JOIN unit_students us
            ON us.unit_id = u.id
        LEFT JOIN attendance a
            ON a.session_id = ats.id
            AND a.student_id = us.student_id
        WHERE ats.id = ?
        GROUP BY
            ats.id,
            ats.unit_id,
            ats.timetable_id,
            ats.session_date,
            ats.start_time,
            ats.end_time,
            u.unit_code,
            u.unit_name
    `;

    db.query(sql, [sessionId], (err, results) => {

        if (err) {
            console.error(err);

            return res.status(500).json({
                error: "Failed to fetch attendance session"
            });
        }

        if (results.length === 0) {

            return res.status(404).json({
                error: "Attendance session not found"
            });
        }

        const session = results[0];

        const total =
            Number(session.total_students) || 0;

        const present =
            Number(session.present_students) || 0;

        const absent =
            Number(session.absent_students) || 0;

        const rate =
            total > 0
                ? Number(
                    ((present / total) * 100)
                        .toFixed(1)
                )
                : 0;

        res.json({
            id: session.id,
            unit_id: session.unit_id,
            timetable_id: session.timetable_id,
            session_date: session.session_date,
            start_time: session.start_time,
            end_time: session.end_time,
            unit_code: session.unit_code,
            unit_name: session.unit_name,
            total_students: total,
            present_students: present,
            absent_students: absent,
            attendance_rate: rate
        });
    });
});

router.post("/session/:sessionId/scan", (req, res) => {

    const sessionId =
        req.params.sessionId;

    const {
        student_id,
        registration_number
    } = req.body;

    if (!student_id && !registration_number) {

        return res.status(400).json({
            error: "Student ID or registration number is required"
        });
    }

    const findStudentSql = student_id
        ? `
            SELECT id, registration_number, name
            FROM students
            WHERE id = ?
        `
        : `
            SELECT id, registration_number, name
            FROM students
            WHERE registration_number = ?
        `;

    const studentValue =
        student_id || registration_number;

    db.query(
        findStudentSql,
        [studentValue],
        (studentError, students) => {

            if (studentError) {
                console.error(studentError);

                return res.status(500).json({
                    error: "Failed to find student"
                });
            }

            if (students.length === 0) {

                return res.status(404).json({
                    error: "Student not found"
                });
            }

            const student =
                students[0];

            const sessionSql = `
                SELECT
                    id,
                    unit_id,
                    session_date
                FROM attendance_sessions
                WHERE id = ?
            `;

            db.query(
                sessionSql,
                [sessionId],
                (sessionError, sessions) => {

                    if (sessionError) {
                        console.error(sessionError);

                        return res.status(500).json({
                            error: "Failed to find attendance session"
                        });
                    }

                    if (sessions.length === 0) {

                        return res.status(404).json({
                            error: "Attendance session not found"
                        });
                    }

                    const session =
                        sessions[0];

                    const enrollmentSql = `
                        SELECT id
                        FROM unit_students
                        WHERE unit_id = ?
                        AND student_id = ?
                    `;

                    db.query(
                        enrollmentSql,
                        [
                            session.unit_id,
                            student.id
                        ],
                        (enrollmentError, enrollment) => {

                            if (enrollmentError) {
                                console.error(
                                    enrollmentError
                                );

                                return res.status(500).json({
                                    error:
                                        "Failed to verify student enrollment"
                                });
                            }

                            if (enrollment.length === 0) {

                                return res.status(403).json({
                                    error:
                                        "Student is not registered for this unit"
                                });
                            }

                            const existingSql = `
                                SELECT id
                                FROM attendance
                                WHERE session_id = ?
                                AND student_id = ?
                            `;

                            db.query(
                                existingSql,
                                [
                                    sessionId,
                                    student.id
                                ],
                                (existingError, existing) => {

                                    if (existingError) {
                                        console.error(
                                            existingError
                                        );

                                        return res.status(500).json({
                                            error:
                                                "Failed to check attendance record"
                                        });
                                    }

                                    if (existing.length > 0) {

                                        return res.json({
                                            message:
                                                "Attendance already recorded",
                                            student: student
                                        });
                                    }

                                    const insertSql = `
                                        INSERT INTO attendance
                                        (
                                            student_id,
                                            unit_id,
                                            session_id,
                                            attendance_date,
                                            status
                                        )
                                        VALUES (?, ?, ?, ?, 'Present')
                                    `;

                                    db.query(
                                        insertSql,
                                        [
                                            student.id,
                                            session.unit_id,
                                            sessionId,
                                            session.session_date
                                        ],
                                        (insertError) => {

                                            if (insertError) {
                                                console.error(
                                                    insertError
                                                );

                                                return res.status(500).json({
                                                    error:
                                                        "Failed to record attendance"
                                                });
                                            }

                                            res.status(201).json({
                                                message:
                                                    "Attendance recorded successfully",
                                                student: student,
                                                session_id:
                                                    sessionId
                                            });

                                        }
                                    );
                                }
                            );
                        }
                    );
                }
            );
        }
    );
});

router.post("/session/:sessionId/close", (req, res) => {

    const sessionId =
        req.params.sessionId;

    const sessionSql = `
        SELECT
            id,
            unit_id
        FROM attendance_sessions
        WHERE id = ?
    `;

    db.query(
        sessionSql,
        [sessionId],
        (sessionError, sessions) => {

            if (sessionError) {
                console.error(sessionError);

                return res.status(500).json({
                    error: "Failed to find attendance session"
                });
            }

            if (sessions.length === 0) {

                return res.status(404).json({
                    error: "Attendance session not found"
                });
            }

            const session =
                sessions[0];

            const absentSql = `
                INSERT INTO attendance
                (
                    student_id,
                    unit_id,
                    session_id,
                    attendance_date,
                    status
                )
                SELECT
                    us.student_id,
                    us.unit_id,
                    ?,
                    CURDATE(),
                    'Absent'
                FROM unit_students us
                WHERE us.unit_id = ?
                AND NOT EXISTS (
                    SELECT 1
                    FROM attendance a
                    WHERE a.session_id = ?
                    AND a.student_id = us.student_id
                )
            `;

            db.query(
                absentSql,
                [
                    sessionId,
                    session.unit_id,
                    sessionId
                ],
                (absentError) => {

                    if (absentError) {
                        console.error(absentError);

                        return res.status(500).json({
                            error:
                                "Failed to record absent students"
                        });
                    }

                    const updateSql = `
                        UPDATE attendance_sessions
                        SET end_time = CURTIME()
                        WHERE id = ?
                    `;

                    db.query(
                        updateSql,
                        [sessionId],
                        (updateError) => {

                            if (updateError) {
                                console.error(updateError);

                                return res.status(500).json({
                                    error:
                                        "Failed to close attendance session"
                                });
                            }

                            res.json({
                                message:
                                    "Attendance session closed successfully"
                            });

                        }
                    );
                }
            );
        }
    );
});

router.get(
    "/session/:sessionId/absentees",
    (req, res) => {

        const sessionId =
            req.params.sessionId;

        const sql = `
            SELECT
                s.id,
                s.registration_number,
                s.name,
                a.status
            FROM attendance a
            INNER JOIN students s
                ON a.student_id = s.id
            WHERE a.session_id = ?
            AND a.status = 'Absent'
            ORDER BY s.name
        `;

        db.query(
            sql,
            [sessionId],
            (err, results) => {

                if (err) {
                    console.error(err);

                    return res.status(500).json({
                        error:
                            "Failed to fetch absent students"
                    });
                }

                res.json(results);
            }
        );
    }
);

router.get(
    "/lecturer/:lecturerId/progress",
    (req, res) => {

        const lecturerId =
            req.params.lecturerId;

        const sql = `
            SELECT
                u.id,
                u.unit_code,
                u.unit_name,
                COUNT(DISTINCT a.session_id) AS classes,
                SUM(
                    CASE
                        WHEN a.status = 'Present'
                        THEN 1
                        ELSE 0
                    END
                ) AS present,
                SUM(
                    CASE
                        WHEN a.status = 'Absent'
                        THEN 1
                        ELSE 0
                    END
                ) AS absent
            FROM units u
            LEFT JOIN attendance a
                ON u.id = a.unit_id
            WHERE u.lecturer_id = ?
            GROUP BY
                u.id,
                u.unit_code,
                u.unit_name
            ORDER BY u.unit_code
        `;

        db.query(
            sql,
            [lecturerId],
            (err, results) => {

                if (err) {
                    console.error(err);

                    return res.status(500).json({
                        error:
                            "Failed to fetch attendance progress"
                    });
                }

                const progress =
                    results.map(unit => {

                        const present =
                            Number(unit.present) || 0;

                        const absent =
                            Number(unit.absent) || 0;

                        const total =
                            present + absent;

                        const rate =
                            total > 0
                                ? Number(
                                    (
                                        (present / total) *
                                        100
                                    ).toFixed(1)
                                )
                                : 0;

                        return {
                            id: unit.id,
                            unit_code:
                                unit.unit_code,
                            unit_name:
                                unit.unit_name,
                            classes:
                                Number(unit.classes) || 0,
                            present,
                            absent,
                            rate
                        };

                    });

                res.json(progress);
            }
        );
    }
);

router.get(
    "/student/:registrationNumber",
    (req, res) => {

        const registrationNumber =
            req.params.registrationNumber;

        const studentSql = `
            SELECT
                id,
                registration_number,
                name,
                course,
                year
            FROM students
            WHERE registration_number = ?
        `;

        db.query(
            studentSql,
            [registrationNumber],
            (studentError, students) => {

                if (studentError) {
                    console.error(studentError);

                    return res.status(500).json({
                        error: "Failed to fetch student"
                    });
                }

                if (students.length === 0) {
                    return res.status(404).json({
                        error: "Student not found"
                    });
                }

                const student =
                    students[0];

                const attendanceSql = `
                    SELECT
                        u.id,
                        u.unit_code,
                        u.unit_name,

                        COUNT(a.id) AS lectures,

                        SUM(
                            CASE
                                WHEN a.status = 'Present'
                                THEN 1
                                ELSE 0
                            END
                        ) AS present,

                        SUM(
                            CASE
                                WHEN a.status = 'Absent'
                                THEN 1
                                ELSE 0
                            END
                        ) AS absent

                    FROM unit_students us

                    INNER JOIN units u
                        ON us.unit_id = u.id

                    LEFT JOIN attendance a
                        ON a.student_id = us.student_id
                        AND a.unit_id = us.unit_id

                    WHERE us.student_id = ?

                    GROUP BY
                        u.id,
                        u.unit_code,
                        u.unit_name

                    ORDER BY u.unit_code
                `;

                db.query(
                    attendanceSql,
                    [student.id],
                    (attendanceError, units) => {

                        if (attendanceError) {
                            console.error(attendanceError);

                            return res.status(500).json({
                                error:
                                    "Failed to fetch student attendance"
                            });
                        }

                        let totalPresent = 0;
                        let totalAbsent = 0;

                        const unitAttendance =
                            units.map(unit => {

                                const present =
                                    Number(unit.present) || 0;

                                const absent =
                                    Number(unit.absent) || 0;

                                const lectures =
                                    present + absent;

                                totalPresent += present;
                                totalAbsent += absent;

                                const rate =
                                    lectures > 0
                                        ? Number(
                                            (
                                                (present /
                                                    lectures) *
                                                100
                                            ).toFixed(1)
                                        )
                                        : 0;

                                return {
                                    id: unit.id,
                                    unit_code:
                                        unit.unit_code,
                                    unit_name:
                                        unit.unit_name,
                                    lectures,
                                    present,
                                    absent,
                                    rate
                                };

                            });

                        const totalClasses =
                            totalPresent +
                            totalAbsent;

                        const overallAttendance =
                            totalClasses > 0
                                ? Number(
                                    (
                                        (totalPresent /
                                            totalClasses) *
                                        100
                                    ).toFixed(1)
                                )
                                : 0;

                        res.json({

                            student: {
                                id: student.id,
                                registration_number:
                                    student.registration_number,
                                name: student.name,
                                course: student.course,
                                year: student.year
                            },

                            summary: {
                                total_classes:
                                    totalClasses,

                                present:
                                    totalPresent,

                                absent:
                                    totalAbsent,

                                attendance:
                                    overallAttendance,

                                eligible:
                                    overallAttendance >= 80
                            },

                            units:
                                unitAttendance

                        });

                    }
                );

            }
        );

    }
);
module.exports = router;