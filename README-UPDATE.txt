SMART ATTENDANCE - UPDATE PHASE 1

This patch updates authentication and backend startup. It does not contain a database dump and does not run SQL or modify any existing database.

FILES TO REPLACE
1. Copy backend/server.js to your project's backend/server.js
2. Copy backend/package.json to your project's backend/package.json
3. Copy backend/middleware/auth.js to your project's backend/middleware/auth.js
4. Copy backend/routes/auth.js to your project's backend/routes/auth.js
5. Copy backend/routes/admins.js to your project's backend/routes/admins.js
6. Copy backend/routes/students.js to your project's backend/routes/students.js
7. Copy backend/routes/lecturers.js to your project's backend/routes/lecturers.js
8. Copy frontend/login/login.js to your project's frontend/login/login.js

The other route files are included unchanged for reference and are not replacements in this phase.

IMPORTANT BEFORE STARTING
- Keep your existing backend/.env. Do not replace it with .env.example.
- Add a new AUTH_TOKEN_SECRET entry to backend/.env. Generate a value in PowerShell with:
  node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
- Add/confirm these WebAuthn values in backend/.env, matching the exact frontend origin you use:
  WEBAUTHN_RP_NAME=Smart Attendance
  WEBAUTHN_RP_ID=localhost
  WEBAUTHN_ORIGIN=http://localhost:5502
  Change 5502 if your frontend is served on a different port.
- Do not share backend/.env. It contains credentials.

INSTALL DEPENDENCIES
Open PowerShell in the backend folder and run:
  npm.cmd install

START
  npm.cmd start

EXPECTED ROOT TEST
Open http://localhost:5000/ and expect JSON with status "ok".

PASSWORD MIGRATION
- Existing plain-text passwords remain valid.
- On a successful login, that account's password is upgraded to bcrypt automatically.
- New student, lecturer and admin accounts are saved using bcrypt.
- Password reset saves a bcrypt hash.
- Login now returns a JWT token; frontend login.js stores it as authToken.

SAFETY
- This update does not drop, rename, or alter any database.
- Do not create/import the smart_attendance schema until the remaining route/schema reconciliation is completed.
- Back up the project folder before replacing files.
