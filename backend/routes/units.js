
const express = require("express");
const db = require("../config/db");

const router = express.Router();

router.get("/", (req, res) => {
    const sql = `
        SELECT
            u.id,
            u.unit_code AS code,
            u.unit_name AS name,
            u.department,
            u.description,
            u.status,
            u.lecturer_id,
            l.name AS lecturer,
            NULL AS students
        FROM units u
        LEFT JOIN lecturers l ON u.lecturer_id = l.id
        ORDER BY u.unit_name ASC
    `;

    db.query(sql, (err, results) => {
        if (err) {
            console.error("Fetch units error:", err);
            return res.status(500).json({
                message: "Failed to fetch units",
                error: err.message
            });
        }

        res.json(results);
    });
});

router.get("/:id", (req, res) => {
    db.query(
        `SELECT
            u.id,
            u.unit_code AS code,
            u.unit_name AS name,
            u.department,
            u.description,
            u.status,
            u.lecturer_id,
            l.name AS lecturer,
            NULL AS students
         FROM units u
         LEFT JOIN lecturers l ON u.lecturer_id = l.id
         WHERE u.id = ?`,
        [req.params.id],
        (err, results) => {
            if (err) {
                return res.status(500).json({
                    message: "Failed to fetch unit",
                    error: err.message
                });
            }

            if (results.length === 0) {
                return res.status(404).json({
                    message: "Unit not found"
                });
            }

            res.json(results[0]);
        }
    );
});

router.post("/", (req, res) => {
    const { name, code, department, description } = req.body;
    const rawLecturerId = req.body.lecturer_id;

    if (!name || !code) {
        return res.status(400).json({
            message: "Unit name and unit code are required"
        });
    }

    const lecturerId =
        rawLecturerId === undefined ||
        rawLecturerId === null ||
        rawLecturerId === ""
            ? null
            : Number(rawLecturerId);

    if (
        lecturerId !== null &&
        (!Number.isInteger(lecturerId) || lecturerId <= 0)
    ) {
        return res.status(400).json({
            message: "Invalid lecturer ID"
        });
    }

    const insertUnit = () => {
        db.query(
            `INSERT INTO units
             (unit_name, unit_code, department, description, lecturer_id)
             VALUES (?, ?, ?, ?, ?)`,
            [
                name.trim(),
                code.trim(),
                department || null,
                description || null,
                lecturerId
            ],
            (err, result) => {
                if (err) {
                    console.error("Add unit error:", err);

                    if (err.code === "ER_DUP_ENTRY") {
                        return res.status(409).json({
                            message: "This unit code already exists"
                        });
                    }

                    return res.status(500).json({
                        message: "Failed to add unit",
                        error: err.message
                    });
                }

                res.status(201).json({
                    message: "Unit added successfully",
                    id: result.insertId
                });
            }
        );
    };

    if (lecturerId === null) {
        return insertUnit();
    }

    db.query(
        "SELECT id FROM lecturers WHERE id = ?",
        [lecturerId],
        (err, results) => {
            if (err) {
                return res.status(500).json({
                    message: "Failed to verify lecturer",
                    error: err.message
                });
            }

            if (results.length === 0) {
                return res.status(400).json({
                    message: "Selected lecturer does not exist"
                });
            }

            insertUnit();
        }
    );
});

router.put("/:id", (req, res) => {
    const { name, code, department, description, status } = req.body;

    const hasLecturerId = Object.prototype.hasOwnProperty.call(
        req.body,
        "lecturer_id"
    );

    const rawLecturerId = req.body.lecturer_id;

    const lecturerId =
        rawLecturerId === undefined ||
        rawLecturerId === null ||
        rawLecturerId === ""
            ? null
            : Number(rawLecturerId);

    if (!name || !code) {
        return res.status(400).json({
            message: "Unit name and unit code are required"
        });
    }

    if (
        hasLecturerId &&
        lecturerId !== null &&
        (!Number.isInteger(lecturerId) || lecturerId <= 0)
    ) {
        return res.status(400).json({
            message: "Invalid lecturer ID"
        });
    }

    const updateUnit = () => {
        db.query(
            `UPDATE units
             SET unit_name = ?,
                 unit_code = ?,
                 department = ?,
                 description = ?,
                 status = ?,
                 lecturer_id = CASE WHEN ? = 1 THEN ? ELSE lecturer_id END
             WHERE id = ?`,
            [
                name.trim(),
                code.trim(),
                department || null,
                description || null,
                status || "Active",
                hasLecturerId ? 1 : 0,
                lecturerId,
                req.params.id
            ],
            (err, result) => {
                if (err) {
                    console.error("Update unit error:", err);

                    if (err.code === "ER_DUP_ENTRY") {
                        return res.status(409).json({
                            message: "This unit code already exists"
                        });
                    }

                    return res.status(500).json({
                        message: "Failed to update unit",
                        error: err.message
                    });
                }

                if (result.affectedRows === 0) {
                    return db.query(
                        "SELECT id FROM units WHERE id = ?",
                        [req.params.id],
                        (checkErr, rows) => {
                            if (checkErr) {
                                return res.status(500).json({
                                    message: "Failed to verify unit",
                                    error: checkErr.message
                                });
                            }

                            if (rows.length === 0) {
                                return res.status(404).json({
                                    message: "Unit not found"
                                });
                            }

                            res.json({
                                message: "Unit updated successfully"
                            });
                        }
                    );
                }

                res.json({
                    message: "Unit updated successfully"
                });
            }
        );
    };

    if (!hasLecturerId || lecturerId === null) {
        return updateUnit();
    }

    db.query(
        "SELECT id FROM lecturers WHERE id = ?",
        [lecturerId],
        (err, results) => {
            if (err) {
                return res.status(500).json({
                    message: "Failed to verify lecturer",
                    error: err.message
                });
            }

            if (results.length === 0) {
                return res.status(400).json({
                    message: "Selected lecturer does not exist"
                });
            }

            updateUnit();
        }
    );
});

router.delete("/:id", (req, res) => {
    db.query(
        "DELETE FROM units WHERE id = ?",
        [req.params.id],
        (err, result) => {
            if (err) {
                console.error("Delete unit error:", err);

                return res.status(500).json({
                    message: "Failed to delete unit",
                    error: err.message
                });
            }

            if (result.affectedRows === 0) {
                return res.status(404).json({
                    message: "Unit not found"
                });
            }

            res.json({
                message: "Unit deleted successfully"
            });
        }
    );
});

module.exports = router;
