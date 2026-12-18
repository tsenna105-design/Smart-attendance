
const express = require("express");
const db = require("../config/db");
const nodemailer = require("nodemailer");
const crypto = require("crypto");

const router = express.Router();

const accounts = {
    student: {
        table: "students",
        column: "registration_number"
    },
    lecturer: {
        table: "lecturers",
        column: "employee_number"
    },
    admin: {
        table: "admins",
        column: "identity_number"
    }
};

const transporter = nodemailer.createTransport({
    service: "gmail",
    auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS
    }
});

function hashValue(value) {
    return crypto.createHash("sha256").update(value).digest("hex");
}

router.post("/login", (req, res) => {
    const { role, identifier, password } = req.body;

    if (!role || !identifier || !password) {
        return res.status(400).json({
            error: "Role, identifier and password are required"
        });
    }

    const account = accounts[role];

    if (!account) {
        return res.status(400).json({
            error: "Invalid role"
        });
    }

    const sql = `SELECT * FROM ${account.table} WHERE ${account.column} = ? AND password = ?`;

    db.query(sql, [identifier, password], (err, results) => {
        if (err) {
            console.error("Login error:", err);

            return res.status(500).json({
                error: "Login failed"
            });
        }

        if (results.length === 0) {
            return res.status(401).json({
                error: "Invalid credentials"
            });
        }

        const user = results[0];
        delete user.password;

        res.json({
            message: "Login successful",
            role,
            user
        });
    });
});


router.post("/check-account", (req, res) => {
    const { role, identifier } = req.body;

    if (!role || !identifier || !identifier.trim()) {
        return res.status(400).json({
            message: "Account type and identification number are required."
        });
    }

    const account = accounts[role];

    if (!account) {
        return res.status(400).json({
            message: "Invalid account type."
        });
    }

    const sql = `SELECT id FROM ${account.table} WHERE ${account.column} = ? LIMIT 1`;

    db.query(sql, [identifier.trim()], (err, results) => {
        if (err) {
            console.error("Account check error:", err);

            return res.status(500).json({
                message: "Unable to verify account."
            });
        }

        if (results.length === 0) {
            return res.status(404).json({
                message: "No account found with that identification number."
            });
        }

        res.json({
            message: "Account verified successfully.",
            accountExists: true
        });
    });
});


router.post("/send-code", (req, res) => {
    const { role, identifier, email } = req.body;

    if (!role || !identifier || !email) {
        return res.status(400).json({
            message: "Account details and email are required."
        });
    }

    const account = accounts[role];

    if (!account) {
        return res.status(400).json({
            message: "Invalid account type."
        });
    }

    const sql = `SELECT email FROM ${account.table} WHERE ${account.column} = ? LIMIT 1`;

    db.query(sql, [identifier.trim()], (err, results) => {
        if (err) {
            console.error("Email lookup error:", err);

            return res.status(500).json({
                message: "Unable to verify your email."
            });
        }

        if (results.length === 0) {
            return res.status(404).json({
                message: "Account not found."
            });
        }

        const registeredEmail = (results[0].email || "").trim().toLowerCase();

        if (!registeredEmail || registeredEmail !== email.trim().toLowerCase()) {
            return res.status(400).json({
                message: "The email address does not match the account."
            });
        }

        if (!process.env.EMAIL_USER || !process.env.EMAIL_PASS) {
            return res.status(500).json({
                message: "Email service is not configured."
            });
        }

        const code = crypto.randomInt(100000, 1000000).toString();
        const codeHash = hashValue(code);

        db.query(
            "DELETE FROM password_resets WHERE role = ? AND identifier = ?",
            [role, identifier.trim()],
            (deleteError) => {
                if (deleteError) {
                    console.error("Recovery cleanup error:", deleteError);

                    return res.status(500).json({
                        message: "Unable to prepare verification."
                    });
                }

                db.query(
                    `INSERT INTO password_resets
                    (role, identifier, email, code_hash, expires_at)
                    VALUES (?, ?, ?, ?, DATE_ADD(NOW(), INTERVAL 5 MINUTE))`,
                    [role, identifier.trim(), registeredEmail, codeHash],
                    (insertError, result) => {
                        if (insertError) {
                            console.error("Recovery save error:", insertError);

                            return res.status(500).json({
                                message: "Unable to create verification code."
                            });
                        }

                        transporter.sendMail({
                            from: `"Smart Attendance" <${process.env.EMAIL_USER}>`,
                            to: registeredEmail,
                            subject: "Smart Attendance Password Recovery",
                            text: `Your password recovery verification code is ${code}. It expires in 5 minutes. If you did not request this code, ignore this email.`
                        }, (mailError) => {
                            if (mailError) {
                                console.error("Email sending error:", mailError);

                                db.query(
                                    "DELETE FROM password_resets WHERE id = ?",
                                    [result.insertId]
                                );

                                return res.status(500).json({
                                    message: "Unable to send verification email. Check your Gmail SMTP settings."
                                });
                            }

                            res.json({
                                message: "Verification code sent to your registered email address."
                            });
                        });
                    }
                );
            }
        );
    });
});


router.post("/verify-code", (req, res) => {
    const { role, identifier, code } = req.body;

    if (!role || !identifier || !code) {
        return res.status(400).json({
            message: "Account details and verification code are required."
        });
    }

    if (!accounts[role] || !/^\d{6}$/.test(code)) {
        return res.status(400).json({
            message: "Invalid verification details."
        });
    }

    db.query(
        `SELECT * FROM password_resets
         WHERE role = ? AND identifier = ?
         AND expires_at > NOW()
         AND attempts < 5
         ORDER BY id DESC LIMIT 1`,
        [role, identifier.trim()],
        (err, results) => {
            if (err) {
                console.error("Code lookup error:", err);

                return res.status(500).json({
                    message: "Unable to verify code."
                });
            }

            if (results.length === 0) {
                return res.status(400).json({
                    message: "Your code has expired or is no longer valid. Request a new one."
                });
            }

            const recovery = results[0];
            const submittedHash = hashValue(code);

            if (submittedHash !== recovery.code_hash) {
                db.query(
                    "UPDATE password_resets SET attempts = attempts + 1 WHERE id = ?",
                    [recovery.id]
                );

                return res.status(400).json({
                    message: "Incorrect verification code."
                });
            }

            const resetToken = crypto.randomBytes(32).toString("hex");
            const tokenHash = hashValue(resetToken);

            db.query(
                `UPDATE password_resets
                 SET verified_token_hash = ?,
                     verified_expires_at = DATE_ADD(NOW(), INTERVAL 10 MINUTE)
                 WHERE id = ?`,
                [tokenHash, recovery.id],
                (updateError) => {
                    if (updateError) {
                        console.error("Token update error:", updateError);

                        return res.status(500).json({
                            message: "Unable to complete verification."
                        });
                    }

                    res.json({
                        message: "Email verified successfully.",
                        resetToken
                    });
                }
            );
        }
    );
});
router.post("/send-code", (req, res) => {
    const { role, identifier, email } = req.body;

    if (!role || !identifier || !email) {
        return res.status(400).json({
            message: "Account details and email are required."
        });
    }

    const account = accounts[role];

    if (!account) {
        return res.status(400).json({
            message: "Invalid account type."
        });
    }

    const sql = `SELECT email FROM ${account.table} WHERE ${account.column} = ? LIMIT 1`;

    db.query(sql, [identifier.trim()], (err, results) => {
        if (err) {
            console.error("Email lookup error:", err);
            return res.status(500).json({
                message: "Unable to verify your email."
            });
        }

        if (results.length === 0) {
            return res.status(404).json({
                message: "Account not found."
            });
        }

        const registeredEmail = (results[0].email || "").trim().toLowerCase();

        if (registeredEmail !== email.trim().toLowerCase()) {
            return res.status(400).json({
                message: "The email address does not match the account."
            });
        }

        if (!process.env.EMAIL_USER || !process.env.EMAIL_PASS) {
            return res.status(500).json({
                message: "Email service is not configured."
            });
        }

        const code = crypto.randomInt(100000, 1000000).toString();
        const codeHash = hashValue(code);

        db.query(
            "DELETE FROM password_resets WHERE role = ? AND identifier = ?",
            [role, identifier.trim()],
            (deleteError) => {
                if (deleteError) {
                    console.error(deleteError);
                    return res.status(500).json({
                        message: "Unable to prepare verification."
                    });
                }

                db.query(
                    `INSERT INTO password_resets
                    (role, identifier, email, code_hash, expires_at)
                    VALUES (?, ?, ?, ?, DATE_ADD(NOW(), INTERVAL 5 MINUTE))`,
                    [role, identifier.trim(), registeredEmail, codeHash],
                    (insertError, result) => {
                        if (insertError) {
                            console.error(insertError);
                            return res.status(500).json({
                                message: "Unable to create verification code."
                            });
                        }

                        transporter.sendMail({
                            from: `"Smart Attendance" <${process.env.EMAIL_USER}>`,
                            to: registeredEmail,
                            subject: "Smart Attendance Password Recovery",
                            text: `Your verification code is ${code}. It expires in 5 minutes.`
                        }, (mailError) => {
                            if (mailError) {
                                console.error("Email error:", mailError);

                                db.query(
                                    "DELETE FROM password_resets WHERE id = ?",
                                    [result.insertId]
                                );

                                return res.status(500).json({
                                    message: "Unable to send verification email. Check Gmail SMTP settings."
                                });
                            }

                            res.json({
                                message: "Verification code sent successfully."
                            });
                        });
                    }
                );
            }
        );
    });
});

router.post("/reset-password", (req, res) => {
    const { resetToken, password } = req.body;

    if (!resetToken || !password) {
        return res.status(400).json({
            message: "Reset token and new password are required."
        });
    }

    const validPassword =
        password.length >= 8 &&
        /[A-Z]/.test(password) &&
        /[0-9]/.test(password) &&
        /[^A-Za-z0-9]/.test(password);

    if (!validPassword) {
        return res.status(400).json({
            message: "Password does not meet the security requirements."
        });
    }

    const tokenHash = hashValue(resetToken);

    db.query(
        `SELECT id, role, identifier
         FROM password_resets
         WHERE verified_token_hash = ?
         AND verified_expires_at > NOW()
         LIMIT 1`,
        [tokenHash],
        (err, results) => {
            if (err) {
                console.error("Reset token lookup error:", err);
                return res.status(500).json({
                    message: "Unable to verify reset request."
                });
            }

            if (results.length === 0) {
                return res.status(400).json({
                    message: "Reset session has expired. Please start recovery again."
                });
            }

            const recovery = results[0];
            const account = accounts[recovery.role];

            if (!account) {
                return res.status(400).json({
                    message: "Invalid account type."
                });
            }

            db.query(
                `UPDATE ${account.table}
                 SET password = ?
                 WHERE ${account.column} = ?`,
                [password, recovery.identifier],
                (updateError, updateResult) => {
                    if (updateError) {
                        console.error("Password update error:", updateError);
                        return res.status(500).json({
                            message: "Unable to update password."
                        });
                    }

                    if (updateResult.affectedRows === 0) {
                        return res.status(404).json({
                            message: "Account no longer exists."
                        });
                    }

                    db.query(
                        "DELETE FROM password_resets WHERE id = ?",
                        [recovery.id],
                        (deleteError) => {
                            if (deleteError) {
                                console.error("Recovery cleanup error:", deleteError);
                            }

                            res.json({
                                message: "Password reset successfully."
                            });
                        }
                    );
                }
            );
        }
    );
});

console.log("REGISTERED AUTH ROUTES:",
    router.stack
        .filter(r => r.route)
        .map(r => Object.keys(r.route.methods)[0].toUpperCase() + " " + r.route.path)
);

module.exports = router;
