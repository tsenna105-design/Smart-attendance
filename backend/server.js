require("dotenv").config();

const express = require("express");
const cors = require("cors");
const db = require("./config/db");

const studentsRoutes = require("./routes/students");
const lecturersRoutes = require("./routes/lecturers");
const adminsRoutes = require("./routes/admins");
const authRoutes = require("./routes/auth");
const attendanceRoutes = require("./routes/attendance");
const notificationRoutes = require("./routes/notifications");
const unitsRoutes = require("./routes/units");


const app = express();

app.use(cors());
app.use(express.json());

app.use("/api/students", studentsRoutes);
app.use("/api/lecturers", lecturersRoutes);
app.use("/api/admins", adminsRoutes);
app.use("/api/auth", authRoutes);
app.use("/api/attendance", attendanceRoutes);
app.use("/api/notifications", notificationRoutes);
app.use("/api/units", unitsRoutes);

app.get("/", (req, res) => {
    res.json({
        message: "Smart Attendance Backend is running"
    });
});
app.post("/api/students", async (req, res) => {
    const { registration_number, name, email, phone, course } = req.body;

    if (!registration_number || !name) {
        return res.status(400).json({
            message: "Registration number and name are required"
        });
    }

    try {
        const [result] = await db.query(
            `INSERT INTO students
            (registration_number, name, email, phone, course)
            VALUES (?, ?, ?, ?, ?)`,
            [
                registration_number,
                name,
                email || null,
                phone || null,
                course || null
            ]
        );

        res.status(201).json({
            message: "Student added successfully",
            id: result.insertId
        });

    } catch (error) {
        if (error.code === "ER_DUP_ENTRY") {
            return res.status(409).json({
                message: "Registration number already exists"
            });
        }

        console.error(error);

        res.status(500).json({
            message: "Failed to add student"
        });
    }
});
const PORT = 5000;

app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
});
app.put("/api/notifications/:id/read", async (req, res) => {
    try {
        await db.query(
            `UPDATE notifications
             SET is_read = 1
             WHERE id = ?`,
            [req.params.id]
        );

        res.json({
            message: "Notification marked as read"
        });

    } catch (error) {
        console.error(error);

        res.status(500).json({
            message: "Failed to update notification"
        });
    }
});

app.put("/api/notifications/read-all", async (req, res) => {
    try {
        await db.query(
            `UPDATE notifications
             SET is_read = 1`
        );

        res.json({
            message: "All notifications marked as read"
        });

    } catch (error) {
        console.error(error);

        res.status(500).json({
            message: "Failed to update notifications"
        });
    }
});
app.get("/api/admins/profile/:identity_number", async (req, res) => {
    try {
        const [rows] = await db.query(
            `SELECT
                id,
                identity_number,
                full_name,
                email,
                created_at
             FROM admins
             WHERE identity_number = ?`,
            [req.params.identity_number]
        );

        if (rows.length === 0) {
            return res.status(404).json({
                message: "Admin not found"
            });
        }

        res.json(rows[0]);

    } catch (error) {
        console.error("Admin profile error:", error);

        res.status(500).json({
            message: "Failed to load admin profile"
        });
    }
});
app.get("/api/admins/settings/:identity_number", async (req, res) => {
    try {
        const [rows] = await db.query(
            `SELECT
                id,
                identity_number,
                name,
                email
             FROM admins
             WHERE identity_number = ?`,
            [req.params.identity_number]
        );

        if (rows.length === 0) {
            return res.status(404).json({
                message: "Admin not found"
            });
        }

        res.json(rows[0]);

    } catch (error) {
        console.error(error);

        res.status(500).json({
            message: "Failed to load admin settings"
        });
    }
});
app.put("/api/admins/password", async (req, res) => {
    const {
        identity_number,
        current_password,
        new_password
    } = req.body;

    if (!identity_number || !current_password || !new_password) {
        return res.status(400).json({
            message: "All password fields are required"
        });
    }

    try {
        const [rows] = await db.query(
            `SELECT password
             FROM admins
             WHERE identity_number = ?`,
            [identity_number]
        );

        if (rows.length === 0) {
            return res.status(404).json({
                message: "Admin not found"
            });
        }

        if (rows[0].password !== current_password) {
            return res.status(401).json({
                message: "Current password is incorrect"
            });
        }

        await db.query(
            `UPDATE admins
             SET password = ?
             WHERE identity_number = ?`,
            [new_password, identity_number]
        );

        res.json({
            message: "Password updated successfully"
        });

    } catch (error) {
        console.error(error);

        res.status(500).json({
            message: "Failed to update password"
        });
    }
});
app.get("/api/students/home/:registration_number", async (req, res) => {
    try {
        const [rows] = await db.query(
            `SELECT
                id,
                registration_number,
                name,
                email,
                phone,
                course
             FROM students
             WHERE registration_number = ?`,
            [req.params.registration_number]
        );

        if (rows.length === 0) {
            return res.status(404).json({
                message: "Student not found"
            });
        }

        res.json(rows[0]);

    } catch (error) {
        console.error(error);

        res.status(500).json({
            message: "Failed to load student home"
        });
    }
});