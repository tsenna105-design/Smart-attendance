
const express = require("express");
const router = express.Router();
const db = require("../config/db");

// Get timetable entries
router.get("/", (req, res) => {
    const { campus, day, room, semester } = req.query;

    let sql = `
        SELECT
            id,
            campus,
            section,
            teaching_mode,
            day,
            room,
            capacity,
            start_time,
            end_time,
            CONCAT(
                TIME_FORMAT(start_time, '%h:%i %p'),
                ' - ',
                TIME_FORMAT(end_time, '%h:%i %p')
            ) AS time,
            unit_text,
            unit_text AS unit_name,
            unit_text AS unit_code,
            room AS venue,
            NULL AS department,
            NULL AS lecturer,
            capacity,
            semester,
            timetable_version,
            'Scheduled' AS status
        FROM timetable_entries
        WHERE 1 = 1
    `;

    const params = [];

    if (campus) {
        sql += " AND campus = ?";
        params.push(campus);
    }

    if (day) {
        sql += " AND day = ?";
        params.push(day);
    }

    if (room) {
        sql += " AND room = ?";
        params.push(room);
    }

    if (semester) {
        sql += " AND semester = ?";
        params.push(semester);
    }

    sql += `
        ORDER BY
            FIELD(day, 'Monday', 'Tuesday', 'Wednesday',
                  'Thursday', 'Friday', 'Saturday', 'Sunday'),
            start_time,
            room
    `;

    db.query(sql, params, (err, results) => {
        if (err) {
            console.error("Timetable retrieval error:", err);

            return res.status(500).json({
                message: "Failed to retrieve timetable",
                error: err.message
            });
        }

        res.json(results);
    });
});

// Get timetable summary
router.get("/summary", (req, res) => {
    const sql = `
        SELECT
            COUNT(*) AS totalSessions,
            COUNT(DISTINCT room) AS totalVenues,
            COUNT(DISTINCT campus) AS totalCampuses,
            COUNT(DISTINCT day) AS totalDays
        FROM timetable_entries
    `;

    db.query(sql, (err, results) => {
        if (err) {
            console.error("Timetable summary error:", err);

            return res.status(500).json({
                message: "Failed to retrieve timetable summary"
            });
        }

        res.json(results[0]);
    });
});

module.exports = router;
