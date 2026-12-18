const express = require("express");
const db = require("../config/db");

const router = express.Router();

router.get("/", (req, res) => {
    const sql = "SELECT * FROM students";

    db.query(sql, (err, results) => {
        if (err) {
            return res.status(500).json({
                error: "Failed to fetch students"
            });
        }

        res.json(results);
    });
});

router.get("/home", (req, res) => {

    const registrationNumber = req.query.registration_number;

    if (!registrationNumber) {
        return res.status(400).json({
            error: "Registration number is required"
        });
    }

    const studentSql = `
        SELECT
            id,
            registration_number,
            name,
            email,
            phone,
            course,
            year
        FROM students
        WHERE registration_number = ?
    `;

    db.query(
        studentSql,
        [registrationNumber],
        (err, students) => {

            if (err) {
                return res.status(500).json({
                    error: "Failed to fetch student"
                });
            }

            if (students.length === 0) {
                return res.status(404).json({
                    error: "Student not found"
                });
            }

            const student = students[0];

            const attendanceSql = `
                SELECT
                    COUNT(*) AS total,
                    SUM(
                        CASE
                            WHEN status = 'Present'
                            THEN 1
                            ELSE 0
                        END
                    ) AS present
                FROM attendance
                WHERE student_id = ?
            `;

            db.query(
                attendanceSql,
                [student.id],
                (attendanceErr, attendanceResults) => {

                    if (attendanceErr) {
                        return res.status(500).json({
                            error: "Failed to fetch attendance"
                        });
                    }

                    const total =
                        Number(attendanceResults[0].total) || 0;

                    const present =
                        Number(attendanceResults[0].present) || 0;

                    const attendance =
                        total > 0
                            ? Math.round((present / total) * 100)
                            : 0;

                    res.json({
                        ...student,
                        attendance,
                        total_attendance: total,
                        present_attendance: present,
                        absent_attendance: total - present
                    });
                }
            );
        }
    );
});

router.get("/:id", (req, res) => {

    const sql = "SELECT * FROM students WHERE id = ?";

    db.query(
        sql,
        [req.params.id],
        (err, results) => {

            if (err) {
                return res.status(500).json({
                    error: "Failed to fetch student"
                });
            }

            if (results.length === 0) {
                return res.status(404).json({
                    error: "Student not found"
                });
            }

            res.json(results[0]);
        }
    );
});

router.post("/", (req, res) => {

    const {
        registration_number,
        name,
        email,
        phone,
        course,
        year,
        password
    } = req.body;

    if (!registration_number || !name || !password) {
        return res.status(400).json({
            error: "Registration number, name and password are required"
        });
    }

    const sql = `
        INSERT INTO students
        (registration_number, name, email, phone, course, year, password)
        VALUES (?, ?, ?, ?, ?, ?, ?)
    `;

    db.query(
        sql,
        [
            registration_number,
            name,
            email,
            phone,
            course,
            year,
            password
        ],
        (err, result) => {

            if (err) {
                return res.status(500).json({
                    error: "Failed to add student"
                });
            }

            res.status(201).json({
                message: "Student added successfully",
                id: result.insertId
            });
        }
    );
});

router.put("/:id", (req, res) => {

    const {
        registration_number,
        name,
        email,
        phone,
        course,
        year
    } = req.body;

    const sql = `
        UPDATE students
        SET registration_number = ?,
            name = ?,
            email = ?,
            phone = ?,
            course = ?,
            year = ?
        WHERE id = ?
    `;

    db.query(
        sql,
        [
            registration_number,
            name,
            email,
            phone,
            course,
            year,
            req.params.id
        ],
        (err, result) => {

            if (err) {
                return res.status(500).json({
                    error: "Failed to update student"
                });
            }

            if (result.affectedRows === 0) {
                return res.status(404).json({
                    error: "Student not found"
                });
            }

            res.json({
                message: "Student updated successfully"
            });
        }
    );
});

router.delete("/:id", (req, res) => {

    const sql = "DELETE FROM students WHERE id = ?";

    db.query(
        sql,
        [req.params.id],
        (err, result) => {

            if (err) {
                return res.status(500).json({
                    error: "Failed to delete student"
                });
            }

            if (result.affectedRows === 0) {
                return res.status(404).json({
                    error: "Student not found"
                });
            }

            res.json({
                message: "Student deleted successfully"
            });
        }
    );
});

module.exports = router;