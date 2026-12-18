const studentProfile = document.getElementById("studentProfile");
const profileDropdown = document.getElementById("profileDropdown");
const todayDate = document.getElementById("todayDate");

const welcomeHeading = document.getElementById("welcomeHeading");
const studentRegistration = document.getElementById("studentRegistration");
const studentCourse = document.getElementById("studentCourse");

const overallAttendance = document.getElementById("overallAttendance");
const attendanceStatus = document.getElementById("attendanceStatus");
const requirementPercentage = document.getElementById("requirementPercentage");
const currentAttendance = document.getElementById("currentAttendance");
const attendanceProgress = document.getElementById("attendanceProgress");

const classesPresent = document.getElementById("classesPresent");
const classesAbsent = document.getElementById("classesAbsent");
const registeredUnits = document.getElementById("registeredUnits");

const unitList = document.getElementById("unitList");
const warningCard = document.getElementById("warningCard");
const warningMessage = document.getElementById("warningMessage");

const profileName = document.querySelector(".profile-info h4");
const profileRegistration = document.querySelector(".profile-info p");
const profileImage = document.querySelector(".profile-image");
const studentName = document.querySelector(".student-details h2");
const studentAvatar = document.querySelector(".student-avatar");

const API_URL = "http://localhost:5000/api";

studentProfile.addEventListener("click", function (event) {
    event.stopPropagation();
    profileDropdown.classList.toggle("show");
});

document.addEventListener("click", function () {
    profileDropdown.classList.remove("show");
});

profileDropdown.addEventListener("click", function (event) {
    event.stopPropagation();
});

todayDate.textContent = new Date().toLocaleDateString("en-GB", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric"
});

async function loadStudentHome() {

    const registration = localStorage.getItem("studentRegistration");

    if (!registration) {
        window.location.href = "../login/login.html";
        return;
    }

    try {

        const response = await fetch(
            `${API_URL}/students/home/${encodeURIComponent(registration)}`
        );

        if (!response.ok) {
            throw new Error("Student could not be loaded");
        }

        const student = await response.json();

        if (welcomeHeading) {
            welcomeHeading.textContent = `Welcome back, ${student.name}`;
        }

        if (profileName) {
            profileName.textContent = student.name;
        }

        if (profileRegistration) {
            profileRegistration.textContent = student.registration_number;
        }

        if (studentName) {
            studentName.textContent = student.name;
        }

        if (studentRegistration) {
            studentRegistration.textContent =
                `Registration Number: ${student.registration_number}`;
        }

        if (studentCourse) {
            studentCourse.textContent =
                student.course || "Course not provided";
        }

        const firstLetter = student.name
            ? student.name.charAt(0).toUpperCase()
            : "S";

        if (profileImage) {
            profileImage.innerHTML = `<span>${firstLetter}</span>`;
        }

        if (studentAvatar) {
            studentAvatar.innerHTML = `<span>${firstLetter}</span>`;
        }

        const attendance = Number(student.attendance) || 0;

        if (overallAttendance) {
            overallAttendance.textContent = `${attendance}%`;
        }

        if (currentAttendance) {
            currentAttendance.textContent = `${attendance}%`;
        }

        if (requirementPercentage) {
            requirementPercentage.textContent = `${attendance}%`;
        }

        if (attendanceProgress) {
            attendanceProgress.style.width = `${attendance}%`;
        }

        if (classesPresent) {
            classesPresent.textContent =
                student.present_attendance || 0;
        }

        if (classesAbsent) {
            classesAbsent.textContent =
                student.absent_attendance || 0;
        }

        if (attendanceStatus) {

            if (attendance >= 80) {
                attendanceStatus.textContent = "Good Standing";
                attendanceStatus.style.color = "#16a34a";
            } else {
                attendanceStatus.textContent = "Attendance Warning";
                attendanceStatus.style.color = "#dc2626";
            }
        }

        if (warningCard) {
            warningCard.style.display =
                attendance < 80 ? "flex" : "none";
        }

        if (warningMessage && attendance < 80) {
            warningMessage.textContent =
                `Your attendance is ${attendance}%. You need at least 80% attendance to qualify for an exam card.`;
        }

        await loadAttendanceData(registration);

    } catch (error) {

        console.error("Student home error:", error);

    }
}

async function loadAttendanceData(registration) {

    try {

        const response = await fetch(
            `${API_URL}/attendance/student/${encodeURIComponent(registration)}`
        );

        if (!response.ok) {
            throw new Error("Attendance could not be loaded");
        }

        const data = await response.json();

        if (registeredUnits) {
            registeredUnits.textContent = data.units.length;
        }

        if (unitList) {

            unitList.innerHTML = "";

            if (data.units.length === 0) {

                unitList.innerHTML = `
                    <div class="no-unit-data">
                        No registered units found.
                    </div>
                `;

                return;
            }

            data.units.forEach(function (unit) {

                const item = document.createElement("div");

                item.className = "unit-item";

                item.innerHTML = `
                    <div>
                        <strong>${unit.unit_code}</strong>
                        <span>${unit.unit_name}</span>
                    </div>

                    <div>
                        <strong>${unit.rate}%</strong>
                        <span>${unit.present} / ${unit.lectures} classes</span>
                    </div>
                `;

                unitList.appendChild(item);
            });
        }

    } catch (error) {

        console.error("Attendance data error:", error);

    }
}

loadStudentHome();

setInterval(loadStudentHome, 10000);