
const jwt = require("jsonwebtoken");

function verifyToken(req, res, next) {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
        return res.status(401).json({
            error: "Authentication token required"
        });
    }

    const token = authHeader.split(" ")[1];

    try {
        const decoded = jwt.verify(
            token,
            process.env.AUTH_TOKEN_SECRET
        );

        req.user = decoded;
        next();

    } catch (error) {
        return res.status(401).json({
            error: "Invalid or expired authentication token"
        });
    }
}

function requireStudent(req, res, next) {
    if (!req.user || req.user.role !== "student") {
        return res.status(403).json({
            error: "Student access required"
        });
    }

    next();
}

function requireLecturer(req, res, next) {
    if (!req.user || req.user.role !== "lecturer") {
        return res.status(403).json({
            error: "Lecturer access required"
        });
    }

    next();
}

function requireAdmin(req, res, next) {
    if (!req.user || req.user.role !== "admin") {
        return res.status(403).json({
            error: "Administrator access required"
        });
    }

    next();
}

module.exports = {
    verifyToken,
    requireStudent,
    requireLecturer,
    requireAdmin
};
