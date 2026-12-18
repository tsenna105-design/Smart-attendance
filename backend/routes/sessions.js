
const express = require("express");
const router = express.Router();
const db = require("../config/db");
const { verifyToken, requireLecturer } = require("../middleware/auth");

router.use(verifyToken, requireLecturer);

router.get("/", (req, res) => {
    const sql = `
        SELECT
            id,
            unit_id,
            lecturer_id,
            session_date,
            started_at,
            closes_at,
            status,
            created_at
        FROM attendance_sessions
        WHERE lecturer_id = ?
        ORDER BY created_at DESC
    `;

    db.query(sql, [req.user.userId], (err, results) => {
        if (err) {
            console.error("Sessions error:", err);
            return res.status(500).json({
                error: "Failed to retrieve sessions"
            });
        }

        res.json(results);
    });
});

router.post("/", (req, res) => {
    const { unit_id } = req.body;
    const lecturerId = req.user.userId;

    if (!unit_id) {
        return res.status(400).json({
            error: "Unit ID is required"
        });
    }

    const unitSql = `
        SELECT id
        FROM units
        WHERE id = ?
        AND lecturer_id = ?
    `;

    db.query(unitSql, [unit_id, lecturerId], (unitError, units) => {
        if (unitError) {
            console.error(unitError);
            return res.status(500).json({
                error: "Failed to verify unit"
            });
        }

        if (units.length === 0) {
            return res.status(403).json({
                error: "You are not assigned to this unit"
            });
        }

        const activeSql = `
            SELECT id
            FROM attendance_sessions
            WHERE unit_id = ?
            AND lecturer_id = ?
            AND status = 'active'
            AND closes_at > NOW()
        `;

        db.query(
            activeSql,
            [unit_id, lecturerId],
            (activeError, activeSessions) => {
                if (activeError) {
                    console.error(activeError);
                    return res.status(500).json({
                        error: "Failed to check active sessions"
                    });
                }

                if (activeSessions.length > 0) {
                    return res.status(409).json({
                        error: "An active session already exists for this unit",
                        session_id: activeSessions[0].id
                    });
                }

                const insertSql = `
                    INSERT INTO attendance_sessions
                    (
                        unit_id,
                        lecturer_id,
                        session_date,
                        started_at,
                        closes_at,
                        status
                    )
                    VALUES (
                        ?,
                        ?,
                        CURDATE(),
                        NOW(),
                        DATE_ADD(NOW(), INTERVAL 40 MINUTE),
                        'active'
                    )
                `;

                db.query(
                    insertSql,
                    [unit_id, lecturerId],
                    (insertError, result) => {
                        if (insertError) {
                            console.error(insertError);
                            return res.status(500).json({
                                error: "Failed to start attendance session"
                            });
                        }

                        db.query(
                            `SELECT * FROM attendance_sessions WHERE id = ?`,
                            [result.insertId],
                            (fetchError, sessions) => {
                                if (fetchError) {
                                    console.error(fetchError);
                                    return res.status(500).json({
                                        error: "Session started but could not be retrieved"
                                    });
                                }

                                res.status(201).json({
                                    message: "Attendance session started successfully",
                                    session: sessions[0]
                                });
                            }
                        );
                    }
                );
            }
        );
    });
});

router.get("/:id", (req, res) => {
    const sql = `
        SELECT *
        FROM attendance_sessions
        WHERE id = ?
        AND lecturer_id = ?
    `;

    db.query(
        sql,
        [req.params.id, req.user.userId],
        (err, results) => {
            if (err) {
                console.error(err);
                return res.status(500).json({
                    error: "Failed to retrieve session"
                });
            }

            if (results.length === 0) {
                return res.status(404).json({
                    error: "Session not found"
                });
            }

            res.json(results[0]);
        }
    );
});

router.post("/:id/close", (req, res) => {
    const sessionId = req.params.id;
    const lecturerId = req.user.userId;

    const sessionSql = `
        SELECT id, unit_id, session_date, status
        FROM attendance_sessions
        WHERE id = ?
        AND lecturer_id = ?
    `;

    db.query(
        sessionSql,
        [sessionId, lecturerId],
        (sessionError, sessions) => {
            if (sessionError) {
                console.error(sessionError);
                return res.status(500).json({
                    error: "Failed to retrieve session"
                });
            }

            if (sessions.length === 0) {
                return res.status(404).json({
                    error: "Session not found"
                });
            }

            const session = sessions[0];

            if (session.status === "closed") {
                return res.json({
                    message: "Session is already closed"
                });
            }

            if (session.status === "cancelled") {
                return res.status(400).json({
                    error: "Cancelled sessions cannot be closed"
                });
            }

            const absentSql = `
                INSERT INTO attendance
                (
                    session_id,
                    student_id,
                    unit_id,
                    attendance_date,
                    status
                )
                SELECT
                    ?,
                    e.student_id,
                    e.unit_id,
                    ?,
                    'absent'
                FROM student_unit_enrolments e
                WHERE e.unit_id = ?
                AND e.status = 'Active'
                AND NOT EXISTS (
                    SELECT 1
                    FROM attendance a
                    WHERE a.session_id = ?
                    AND a.student_id = e.student_id
                )
            `;

            db.query(
                absentSql,
                [
                    sessionId,
                    session.session_date,
                    session.unit_id,
                    sessionId
                ],
                (absentError, absentResult) => {
                    if (absentError) {
                        console.error(absentError);
                        return res.status(500).json({
                            error: "Failed to record absent students"
                        });
                    }

                    const updateSql = `
                        UPDATE attendance_sessions
                        SET status = 'closed'
                        WHERE id = ?
                        AND lecturer_id = ?
                    `;

                    db.query(
                        updateSql,
                        [sessionId, lecturerId],
                        (updateError) => {
                            if (updateError) {
                                console.error(updateError);
                                return res.status(500).json({
                                    error: "Failed to close session"
                                });
                            }

                            res.json({
                                message: "Attendance session closed successfully",
                                absent_students: absentResult.affectedRows
                            });
                        }
                    );
                }
            );
        }
    );
});

module.exports = router;
