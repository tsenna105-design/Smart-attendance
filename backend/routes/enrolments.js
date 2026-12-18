
const express = require("express");
const db = require("../config/db");
const { verifyToken, requireStudent } = require("../middleware/auth");

const router = express.Router();

router.use(verifyToken, requireStudent);

// GET STUDENT'S ENROLLED UNITS
router.get("/my-units", (req, res) => {
    const sql = `
        SELECT
            e.id AS enrolment_id,
            e.enrolment_date,
            e.status,
            u.id AS unit_id,
            u.unit_code,
            u.unit_name,
            u.department
        FROM student_unit_enrolments e
        INNER JOIN units u ON e.unit_id = u.id
        WHERE e.student_id = ?
        AND e.status = 'Active'
        ORDER BY u.unit_code
    `;

    db.query(sql, [req.user.userId], (err, results) => {
        if (err) {
            console.error(err);
            return res.status(500).json({
                error: "Failed to fetch enrolled units"
            });
        }

        res.json(results);
    });
});

// GET AVAILABLE UNITS
router.get("/available-units", (req, res) => {
    const sql = `
        SELECT
            u.id,
            u.unit_code,
            u.unit_name,
            u.department
        FROM units u
        WHERE NOT EXISTS (
            SELECT 1
            FROM student_unit_enrolments e
            WHERE e.unit_id = u.id
            AND e.student_id = ?
            AND e.status = 'Active'
        )
        ORDER BY u.unit_code
    `;

    db.query(sql, [req.user.userId], (err, results) => {
        if (err) {
            console.error(err);
            return res.status(500).json({
                error: "Failed to fetch available units"
            });
        }

        res.json(results);
    });
});

// ENROL IN A UNIT
router.post("/", (req, res) => {
    const unitId = Number(req.body.unit_id);

    if (!Number.isInteger(unitId) || unitId <= 0) {
        return res.status(400).json({
            error: "A valid unit ID is required"
        });
    }

    const sql = `
        INSERT INTO student_unit_enrolments
            (student_id, unit_id, status)
        VALUES (?, ?, 'Active')
        ON DUPLICATE KEY UPDATE
            status = IF(status = 'Dropped', 'Active', status),
            enrolment_date = IF(
                status = 'Dropped',
                CURRENT_TIMESTAMP,
                enrolment_date
            )
    `;

    db.query(sql, [req.user.userId, unitId], (err) => {
        if (err) {
            console.error(err);

            if (err.code === "ER_NO_REFERENCED_ROW_2") {
                return res.status(404).json({
                    error: "Student or unit not found"
                });
            }

            return res.status(500).json({
                error: "Failed to enrol in unit"
            });
        }

        res.json({
            message: "Unit enrolment processed successfully"
        });
    });
});

// DROP A UNIT
router.delete("/:unitId", (req, res) => {
    const unitId = Number(req.params.unitId);

    if (!Number.isInteger(unitId) || unitId <= 0) {
        return res.status(400).json({
            error: "Invalid unit ID"
        });
    }

    const sql = `
        UPDATE student_unit_enrolments
        SET status = 'Dropped'
        WHERE student_id = ?
        AND unit_id = ?
        AND status = 'Active'
    `;

    db.query(sql, [req.user.userId, unitId], (err, result) => {
        if (err) {
            console.error(err);
            return res.status(500).json({
                error: "Failed to drop unit"
            });
        }

        if (result.affectedRows === 0) {
            return res.status(404).json({
                error: "Active enrolment not found"
            });
        }

        res.json({
            message: "Unit dropped successfully"
        });
    });
});

module.exports = router;
