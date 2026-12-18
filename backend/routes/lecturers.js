const express = require("express");
const db = require("../config/db");

const router = express.Router();

router.get("/", (req, res) => {
    db.query("SELECT * FROM lecturers", (err, results) => {
        if (err) {
            return res.status(500).json({ error: "Failed to fetch lecturers" });
        }

        res.json(results);
    });
});
router.get("/employee/:employee_number", (req, res) => {
    db.query(
        "SELECT * FROM lecturers WHERE employee_number = ?",
        [req.params.employee_number],
        (err, results) => {
            if (err) {
                return res.status(500).json({
                    error: "Failed to fetch lecturer"
                });
            }

            if (results.length === 0) {
                return res.status(404).json({
                    error: "Lecturer not found"
                });
            }

            res.json(results[0]);
        }
    );
});

router.get("/:id", (req, res) => {
    db.query(
        "SELECT * FROM lecturers WHERE id = ?",
        [req.params.id],
        (err, results) => {
            if (err) {
                return res.status(500).json({ error: "Failed to fetch lecturer" });
            }

            if (results.length === 0) {
                return res.status(404).json({ error: "Lecturer not found" });
            }

            res.json(results[0]);
        }
    );
});

router.post("/", (req, res) => {
    const {
        employee_number,
        name,
        email,
        phone,
        department,
        password
    } = req.body;

    if (!employee_number || !name || !password) {
        return res.status(400).json({
            error: "Employee number, name and password are required"
        });
    }

    const sql = `
        INSERT INTO lecturers
        (employee_number, name, email, phone, department, password)
        VALUES (?, ?, ?, ?, ?, ?)
    `;

    db.query(
        sql,
        [employee_number, name, email, phone, department, password],
        (err, result) => {
            if (err) {
                return res.status(500).json({
                    error: "Failed to add lecturer"
                });
            }

            res.status(201).json({
                message: "Lecturer added successfully",
                id: result.insertId
            });
        }
    );
});

router.put("/:id", (req, res) => {
    const {
        employee_number,
        name,
        email,
        phone,
        department
    } = req.body;

    const sql = `
        UPDATE lecturers
        SET employee_number = ?,
            name = ?,
            email = ?,
            phone = ?,
            department = ?
        WHERE id = ?
    `;

    db.query(
        sql,
        [employee_number, name, email, phone, department, req.params.id],
        (err, result) => {
            if (err) {
                return res.status(500).json({
                    error: "Failed to update lecturer"
                });
            }

            if (result.affectedRows === 0) {
                return res.status(404).json({
                    error: "Lecturer not found"
                });
            }

            res.json({
                message: "Lecturer updated successfully"
            });
        }
    );
});

router.delete("/:id", (req, res) => {
    db.query(
        "DELETE FROM lecturers WHERE id = ?",
        [req.params.id],
        (err, result) => {
            if (err) {
                return res.status(500).json({
                    error: "Failed to delete lecturer"
                });
            }

            if (result.affectedRows === 0) {
                return res.status(404).json({
                    error: "Lecturer not found"
                });
            }

            res.json({
                message: "Lecturer deleted successfully"
            });
        }
    );
});

module.exports = router;