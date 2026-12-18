# Smart Attendance 

A full-stack web-based attendance management system designed to simplify student attendance tracking through fingerprint authentication, real-time attendance sessions, and role-based dashboards.

## Project Overview

The Smart Attendance Management System provides a centralized platform for managing attendance in an educational institution. It allows administrators to manage academic records, lecturers to conduct attendance sessions, and students to mark attendance using fingerprint verification.

The system is designed to improve attendance accuracy, reduce manual record-keeping, and make attendance monitoring more efficient.

## Key Features

### Administrator
- Manage student and lecturer records.
- Manage academic units and timetable information.
- Monitor attendance activities.
- View attendance statistics and student performance.
- Manage notifications and system settings.

### Lecturer
- View assigned academic units.
- Start and manage attendance sessions.
- Monitor student attendance in real time.
- View present and absent students.
- Track attendance percentages and class statistics.

### Student
- View enrolled academic units.
- Mark attendance through fingerprint authentication.
- View personal attendance records.
- Monitor attendance progress.
- Receive notifications.

### Fingerprint Authentication
- WebAuthn-based fingerprint authentication.
- Compatible with supported Windows Hello biometric devices.
- Prevents students from repeatedly marking attendance for the same session.
- Associates verified attendance with active class sessions.

## Technology Stack

| Area | Technologies |
|---|---|
| Frontend | HTML5, CSS3, JavaScript |
| Backend | Node.js, Express.js |
| Database | MySQL |
| Authentication | JSON Web Tokens (JWT) |
| Biometric Authentication | WebAuthn, SimpleWebAuthn |
| Development Tools | Visual Studio Code, Git, GitHub, XAMPP |

## Project Structure

```text
Smart-attendance/
│
├── backend/
│   ├── config/
│   ├── middleware/
│   ├── routes/
│   ├── server.js
│   ├── package.json
│   └── package-lock.json
│
├── frontend/
│   ├── Admin/
│   ├── Lecturer/
│   ├── student/
│   ├── login/
│   └── fingerprint/
│
├── fingerprint-test/
│   └── fingerprint_test.cpp
│
├── .gitignore
└── README.md
```

## Getting Started

### Prerequisites

Install the following:

- Node.js and npm
- MySQL or XAMPP
- Git
- A modern web browser
- A supported fingerprint authentication device for biometric testing

### 1. Clone the Repository

```bash
git clone https://github.com/tsenna105-design/Smart-attendance.git
```

Navigate into the project:

```bash
cd Smart-attendance
```

### 2. Set Up the Database

1. Start MySQL through XAMPP.
2. Open phpMyAdmin.
3. Create a database named `smart_attendance`.
4. Import the database schema and required academic data.

Note: The database export is not included in this repository. The database structure and initial records must be prepared separately.

### 3. Configure Environment Variables

Navigate to the backend directory:

```bash
cd backend
```

Create a `.env` file:

```env
PORT=5000

DB_HOST=localhost
DB_USER=root
DB_PASSWORD=your_mysql_password
DB_NAME=smart_attendance
DB_PORT=3306

JWT_SECRET=your_secure_jwt_secret
```

Update the values to match your local MySQL configuration.

**Never upload your `.env` file or expose database credentials and authentication secrets.**

### 4. Install Dependencies

Inside the backend directory, run:

```bash
npm install
```

### 5. Start the Backend Server

```bash
npm start
```

The backend server should run at:

```text
http://localhost:5000
```

### 6. Run the Frontend

Open the frontend using a local development server, such as the VS Code Live Server extension.

Use the appropriate local frontend URL configured in your application.

For WebAuthn fingerprint authentication, ensure the browser origin matches the configured WebAuthn origin and RP ID.

## Security

- Environment variables are used for sensitive configuration.
- JWT-based authentication protects secured API endpoints.
- Role-based authorization separates administrator, lecturer, and student access.
- WebAuthn provides biometric authentication through supported devices.

## Project Goals

This project demonstrates practical experience in:

- Full-stack web application development.
- REST API development using Node.js and Express.
- Relational database design and MySQL integration.
- Frontend development using HTML, CSS, and JavaScript.
- Authentication and authorization.
- Biometric authentication using WebAuthn.
- Git version control and GitHub project management.

## Future Improvements

- Automated attendance reports and PDF exports.
- Enhanced analytics and visual dashboards.
- Improved mobile responsiveness.
- Deployment to a production hosting environment.
- Automated testing and expanded security validation.

## Author

Senna Tom

GitHub: [@tsenna105-design](https://github.com/tsenna105-design)

---

*Developed as a full-stack web development project focused on improving attendance management through modern web technologies and biometric authentication.*
