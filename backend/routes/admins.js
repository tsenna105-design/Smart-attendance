
const express = require("express");
const db = require("../config/db");

const router = express.Router();

router.get("/dashboard", async (req, res) => {
    try {
        const query = (sql) => new Promise((resolve, reject) => {
            db.query(sql, (err, results) => {
                if (err) reject(err);
                else resolve(results);
            });
        });

        const [students] = await query(
            "SELECT COUNT(*) AS total FROM students"
        );

        const [lecturers] = await query(
            "SELECT COUNT(*) AS total FROM lecturers"
        );

        const [units] = await query(
            "SELECT COUNT(*) AS total FROM units"
        );

        res.json({
            totalStudents: students.total,
            totalLecturers: lecturers.total,
            totalUnits: units.total,
            unreadNotifications: 0,
            activity: []
        });

    } catch (error) {
        console.error("Admin dashboard error:", error);

        res.status(500).json({
            error: "Failed to load dashboard",
            details: error.message
        });
    }
});

router.get("/", (req, res) => {
    db.query(
        `SELECT id, identity_number, full_name, email, created_at
         FROM admins`,
        (err, results) => {
            if (err) {
                return res.status(500).json({
                    error: "Failed to fetch admins"
                });
            }

            res.json(results);
        }
    );
});

router.get("/profile/:identityNumber", (req, res) => {
    const identityNumber = req.params.identityNumber;

    db.query(
        `SELECT id, identity_number, full_name, email, created_at
         FROM admins
         WHERE identity_number = ?`,
        [identityNumber],
        (err, results) => {
            if (err) {
                console.error("Admin profile database error:", err);
                return res.status(500).json({
                    error: "Failed to fetch admin profile"
                });
            }

            if (results.length === 0) {
                return res.status(404).json({
                    error: "Admin not found"
                });
            }

            res.json(results[0]);
        }
    );
});

router.get("/:id", (req, res) => {
    db.query(
        `SELECT id, identity_number, full_name, email, created_at
         FROM admins
         WHERE id = ?`,
        [req.params.id],
        (err, results) => {
            if (err) {
                return res.status(500).json({
                    error: "Failed to fetch admin"
                });
            }

            if (results.length === 0) {
                return res.status(404).json({
                    error: "Admin not found"
                });
            }

            res.json(results[0]);
        }
    );
});

router.post("/", (req, res) => {
    const identityNumber = req.body.identity_number;
    const fullName = req.body.full_name || req.body.name;
    const email = req.body.email || null;
    const password = req.body.password;

    if (!identityNumber || !fullName || !password) {
        return res.status(400).json({
            error: "Identity number, full name and password are required"
        });
    }

    db.query(
        `INSERT INTO admins (identity_number, full_name, email, password)
         VALUES (?, ?, ?, ?)`,
        [identityNumber, fullName, email, password],
        (err, result) => {
            if (err) {
                console.error("Admin creation error:", err);
                return res.status(500).json({
                    error: "Failed to add admin"
                });
            }

            res.status(201).json({
                message: "Admin added successfully",
                id: result.insertId
            });
        }
    );
});

router.put("/:id", (req, res) => {
    const identityNumber = req.body.identity_number;
    const fullName = req.body.full_name || req.body.name;
    const email = req.body.email || null;

    if (!identityNumber || !fullName) {
        return res.status(400).json({
            error: "Identity number and full name are required"
        });
    }

    db.query(
        `UPDATE admins
         SET identity_number = ?, full_name = ?, email = ?
         WHERE id = ?`,
        [identityNumber, fullName, email, req.params.id],
        (err, result) => {
            if (err) {
                console.error("Admin update error:", err);
                return res.status(500).json({
                    error: "Failed to update admin"
                });
            }

            if (result.affectedRows === 0) {
                return res.status(404).json({
                    error: "Admin not found"
                });
            }

            res.json({
                message: "Admin updated successfully"
            });
        }
    );
});

router.delete("/:id", (req, res) => {
    db.query(
        "DELETE FROM admins WHERE id = ?",
        [req.params.id],
        (err, result) => {
            if (err) {
                return res.status(500).json({
                    error: "Failed to delete admin"
                });
            }

            if (result.affectedRows === 0) {
                return res.status(404).json({
                    error: "Admin not found"
                });
            }

            res.json({
                message: "Admin deleted successfully"
            });
        }
    );
});

module.exports = router;
