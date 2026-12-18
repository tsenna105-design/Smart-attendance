
const express = require("express");
const db = require("../config/db");
const {
    generateRegistrationOptions,
    verifyRegistrationResponse,
    generateAuthenticationOptions,
    verifyAuthenticationResponse
} = require("@simplewebauthn/server");

const { verifyToken, requireStudent } = require("../middleware/auth");

const router = express.Router();

const rpName = process.env.WEBAUTHN_RP_NAME;
const rpID = process.env.WEBAUTHN_RP_ID;
const origin = process.env.WEBAUTHN_ORIGIN;

console.log("WebAuthn configuration:", { rpID, origin });

const query = (sql, values = []) => {
    return new Promise((resolve, reject) => {
        db.query(sql, values, (err, results) => {
            if (err) return reject(err);
            resolve(results);
        });
    });
};

function checkConfiguration() {
    if (!rpName || !rpID || !origin) {
        throw new Error("WebAuthn configuration is missing");
    }
}

async function getStudent(studentId) {
    const results = await query(
        "SELECT id, registration_number, full_name FROM students WHERE id = ?",
        [studentId]
    );

    return results[0];
}

router.post("/register/options", verifyToken, requireStudent, async (req, res) => {
    try {
        checkConfiguration();

        const student = await getStudent(req.user.userId);

        if (!student) {
            return res.status(404).json({
                error: "Student account not found"
            });
        }

        const existing = await query(
            "SELECT credential_id FROM student_passkeys WHERE student_id = ?",
            [student.id]
        );

        const options = await generateRegistrationOptions({
            rpName,
            rpID,
            userID: new Uint8Array(Buffer.from(String(student.id))),
            userName: student.registration_number,
            userDisplayName: student.full_name,
            attestationType: "none",
            authenticatorSelection: {
                authenticatorAttachment: "platform",
                residentKey: "preferred",
                userVerification: "required"
            },
            excludeCredentials: existing.map(item => ({
                id: item.credential_id,
                type: "public-key"
            }))
        });

        await query(
            `INSERT INTO student_passkey_challenges
            (student_id, challenge, challenge_type, expires_at)
            VALUES (?, ?, 'registration', DATE_ADD(NOW(), INTERVAL 5 MINUTE))
            ON DUPLICATE KEY UPDATE
            challenge = VALUES(challenge),
            challenge_type = VALUES(challenge_type),
            expires_at = VALUES(expires_at)`,
            [student.id, options.challenge]
        );

        res.json(options);

    } catch (error) {
        console.error("Registration options error:", error);

        res.status(500).json({
            error: "Unable to start fingerprint registration"
        });
    }
});

router.post("/register/verify", verifyToken, requireStudent, async (req, res) => {
    try {
        checkConfiguration();

        const studentId = req.user.userId;
        const credential = req.body.credential;
        const deviceName = String(
            req.body.deviceName || "Windows Hello"
        ).slice(0, 100);

        if (!credential) {
            return res.status(400).json({
                error: "Credential response is required"
            });
        }

        const challenges = await query(
            `SELECT challenge FROM student_passkey_challenges
             WHERE student_id = ?
             AND challenge_type = 'registration'
             AND expires_at > NOW()`,
            [studentId]
        );

        if (!challenges.length) {
            return res.status(400).json({
                error: "Registration challenge expired. Try again."
            });
        }

        let verification;

        try {
            verification = await verifyRegistrationResponse({
                response: credential,
                expectedChallenge: challenges[0].challenge,
                expectedOrigin: origin,
                expectedRPID: rpID,
                requireUserVerification: true
            });
        } finally {
            await query(
                "DELETE FROM student_passkey_challenges WHERE student_id = ?",
                [studentId]
            );
        }

        if (!verification.verified) {
            return res.status(400).json({
                error: "Fingerprint registration was not verified"
            });
        }

        const savedCredential = verification.registrationInfo.credential;

        await query(
            `INSERT INTO student_passkeys
            (student_id, credential_id, public_key, counter, device_name)
            VALUES (?, ?, ?, ?, ?)`,
            [
                studentId,
                savedCredential.id,
                Buffer.from(savedCredential.publicKey).toString("base64url"),
                savedCredential.counter,
                deviceName
            ]
        );

        res.json({
            verified: true,
            message: "Fingerprint authenticator registered successfully"
        });

    } catch (error) {
        console.error("Registration verification error:", error);

        if (error.code === "ER_DUP_ENTRY") {
            return res.status(409).json({
                error: "This fingerprint authenticator is already registered"
            });
        }

        res.status(500).json({
            error: "Fingerprint registration failed"
        });
    }
});

router.post("/login/options", verifyToken, requireStudent, async (req, res) => {
    try {
        checkConfiguration();

        const studentId = req.user.userId;

        const credentials = await query(
            "SELECT credential_id FROM student_passkeys WHERE student_id = ?",
            [studentId]
        );

        if (!credentials.length) {
            return res.status(404).json({
                error: "No fingerprint authenticator registered"
            });
        }

        const options = await generateAuthenticationOptions({
            rpID,
            allowCredentials: credentials.map(item => ({
                id: item.credential_id,
                type: "public-key"
            })),
            userVerification: "required"
        });

        await query(
            `INSERT INTO student_passkey_challenges
            (student_id, challenge, challenge_type, expires_at)
            VALUES (?, ?, 'authentication', DATE_ADD(NOW(), INTERVAL 5 MINUTE))
            ON DUPLICATE KEY UPDATE
            challenge = VALUES(challenge),
            challenge_type = VALUES(challenge_type),
            expires_at = VALUES(expires_at)`,
            [studentId, options.challenge]
        );

        res.json(options);

    } catch (error) {
        console.error("Authentication options error:", error);

        res.status(500).json({
            error: "Unable to start fingerprint verification"
        });
    }
});

router.post("/login/verify", verifyToken, requireStudent, async (req, res) => {
    try {
        checkConfiguration();

        const studentId = req.user.userId;
        const credential = req.body.credential;
        const sessionId = Number(req.body.sessionId);

        if (!credential || !credential.id) {
            return res.status(400).json({
                error: "Credential response is required"
            });
        }

        const challenges = await query(
            `SELECT challenge FROM student_passkey_challenges
             WHERE student_id = ?
             AND challenge_type = 'authentication'
             AND expires_at > NOW()`,
            [studentId]
        );

        if (!challenges.length) {
            return res.status(400).json({
                error: "Authentication challenge expired. Try again."
            });
        }

        const saved = await query(
            `SELECT * FROM student_passkeys
             WHERE student_id = ? AND credential_id = ?`,
            [studentId, credential.id]
        );

        if (!saved.length) {
            return res.status(404).json({
                error: "Fingerprint authenticator not recognised"
            });
        }

        const storedCredential = saved[0];

        let verification;

        try {
            verification = await verifyAuthenticationResponse({
                response: credential,
                expectedChallenge: challenges[0].challenge,
                expectedOrigin: origin,
                expectedRPID: rpID,
                credential: {
                    id: storedCredential.credential_id,
                    publicKey: Buffer.from(
                        storedCredential.public_key,
                        "base64url"
                    ),
                    counter: Number(storedCredential.counter || 0)
                },
                requireUserVerification: true
            });
        } finally {
            await query(
                "DELETE FROM student_passkey_challenges WHERE student_id = ?",
                [studentId]
            );
        }

        if (!verification.verified) {
            return res.status(401).json({
                error: "Fingerprint verification failed"
            });
        }

        await query(
            "UPDATE student_passkeys SET counter = ? WHERE id = ?",
            [
                verification.authenticationInfo.newCounter,
                storedCredential.id
            ]
        );

        if (!req.body.sessionId) {
            return res.json({
                verified: true,
                studentId,
                message: "Fingerprint verified successfully"
            });
        }

        if (!Number.isInteger(sessionId) || sessionId <= 0) {
            return res.status(400).json({
                verified: true,
                error: "Invalid attendance session ID"
            });
        }

        const sessions = await query(
            `SELECT id, unit_id, session_date
             FROM attendance_sessions
             WHERE id = ?
             AND status = 'active'
             AND closes_at > NOW()`,
            [sessionId]
        );

        if (!sessions.length) {
            return res.status(400).json({
                verified: true,
                error: "Attendance session is closed or expired"
            });
        }

        const session = sessions[0];

        const enrollment = await query(
            `SELECT id
             FROM student_unit_enrolments
             WHERE student_id = ?
             AND unit_id = ?
             AND status = 'Active'`,
            [studentId, session.unit_id]
        );

        if (!enrollment.length) {
            return res.status(403).json({
                verified: true,
                error: "You are not enrolled in this unit"
            });
        }

        const existing = await query(
            `SELECT id FROM attendance
             WHERE session_id = ?
             AND student_id = ?`,
            [sessionId, studentId]
        );

        if (existing.length) {
            return res.status(409).json({
                verified: true,
                error: "Attendance has already been recorded"
            });
        }

        await query(
            `INSERT INTO attendance
            (session_id, student_id, unit_id, attendance_date, status)
            VALUES (?, ?, ?, ?, 'present')`,
            [
                sessionId,
                studentId,
                session.unit_id,
                session.session_date
            ]
        );

        res.status(201).json({
            verified: true,
            attendanceRecorded: true,
            studentId,
            sessionId,
            status: "present",
            message: "Fingerprint verified and attendance recorded successfully"
        });

    } catch (error) {
        console.error("Authentication verification error:", error);

        if (error.code === "ER_DUP_ENTRY") {
            return res.status(409).json({
                error: "Attendance has already been recorded"
            });
        }

        res.status(500).json({
            error: "Fingerprint verification failed"
        });
    }
});

module.exports = router;
