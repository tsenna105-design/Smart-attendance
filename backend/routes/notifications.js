const express = require("express");
const db = require("../config/db");

const router = express.Router();

router.get("/student/:registrationNumber", (req, res) => {

    const registrationNumber = req.params.registrationNumber;

    const studentSql = `
        SELECT id
        FROM students
        WHERE registration_number = ?
    `;

    db.query(
        studentSql,
        [registrationNumber],
        (studentErr, students) => {

            if (studentErr) {
                return res.status(500).json({
                    error: "Failed to find student"
                });
            }

            if (students.length === 0) {
                return res.status(404).json({
                    error: "Student not found"
                });
            }

            const studentId = students[0].id;

            const notificationSql = `
                SELECT
                    id,
                    title,
                    message,
                    is_read
                FROM notifications
                WHERE recipient_type = 'student'
                AND recipient_id = ?
                ORDER BY id DESC
            `;

            db.query(
                notificationSql,
                [studentId],
                (notificationErr, notifications) => {

                    if (notificationErr) {
                        return res.status(500).json({
                            error: "Failed to fetch notifications"
                        });
                    }

                    const unreadCount = notifications.filter(
                        notification => notification.is_read === 0
                    ).length;

                    res.json({
                        notifications,
                        unreadCount
                    });
                }
            );
        }
    );
});

router.put("/student/:notificationId/read", (req, res) => {

    const notificationId = req.params.notificationId;

    const sql = `
        UPDATE notifications
        SET is_read = 1
        WHERE id = ?
        AND recipient_type = 'student'
    `;

    db.query(
        sql,
        [notificationId],
        (err, result) => {

            if (err) {
                return res.status(500).json({
                    error: "Failed to update notification"
                });
            }

            res.json({
                message: "Notification marked as read"
            });
        }
    );
});

router.put("/student/:registrationNumber/read-all", (req, res) => {

    const registrationNumber = req.params.registrationNumber;

    const studentSql = `
        SELECT id
        FROM students
        WHERE registration_number = ?
    `;

    db.query(
        studentSql,
        [registrationNumber],
        (studentErr, students) => {

            if (studentErr) {
                return res.status(500).json({
                    error: "Failed to find student"
                });
            }

            if (students.length === 0) {
                return res.status(404).json({
                    error: "Student not found"
                });
            }

            const studentId = students[0].id;

            const sql = `
                UPDATE notifications
                SET is_read = 1
                WHERE recipient_type = 'student'
                AND recipient_id = ?
            `;

            db.query(
                sql,
                [studentId],
                (err) => {

                    if (err) {
                        return res.status(500).json({
                            error: "Failed to update notifications"
                        });
                    }

                    res.json({
                        message: "All notifications marked as read"
                    });
                }
            );
        }
    );
});

module.exports = router;