const studentProfile = document.getElementById("studentProfile");
const profileDropdown = document.getElementById("profileDropdown");
const todayDate = document.getElementById("todayDate");

const profileName = document.getElementById("profileName");
const profileRegistration = document.getElementById("profileRegistration");

const studentName = document.getElementById("studentName");
const studentRegistration = document.getElementById("studentRegistration");
const fullName = document.getElementById("fullName");
const registrationNumber = document.getElementById("registrationNumber");
const course = document.getElementById("course");
const yearOfStudy = document.getElementById("yearOfStudy");

const registeredUnits = document.getElementById("registeredUnits");
const overallAttendance = document.getElementById("overallAttendance");
const examCardStatus = document.getElementById("examCardStatus");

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

const today = new Date();

todayDate.textContent = today.toLocaleDateString("en-GB", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric"
});

async function loadProfile() {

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
            throw new Error("Failed to load student profile");
        }

        const data = await response.json();

        profileName.textContent = data.name;
        profileRegistration.textContent = data.registration_number;

        studentName.textContent = data.name;
        studentRegistration.textContent = data.registration_number;

        fullName.textContent = data.name;
        registrationNumber.textContent = data.registration_number;
        course.textContent = data.course || "Not provided";
        yearOfStudy.textContent = data.year || "Not provided";

        overallAttendance.textContent = `${data.attendance}%`;

        loadAcademicOverview(data);

    } catch (error) {

        console.error(error);

        profileName.textContent = "Unable to load";
        profileRegistration.textContent = "";
        studentName.textContent = "Unable to load";
    }
}

async function loadAcademicOverview(student) {

    try {

        const response = await fetch(
            `${API_URL}/attendance/student/${encodeURIComponent(student.registration_number)}`
        );

        if (!response.ok) {
            throw new Error("Failed to load attendance");
        }

        const data = await response.json();

        registeredUnits.textContent = data.units.length;
        overallAttendance.textContent = `${data.summary.attendance}%`;

        if (data.summary.eligible) {
            examCardStatus.textContent = "Eligible";
            examCardStatus.className = "eligible";
        } else {
            examCardStatus.textContent = "Not Eligible";
            examCardStatus.className = "not-eligible";
        }

    } catch (error) {

        console.error(error);

        registeredUnits.textContent = "0";
        examCardStatus.textContent = "Checking...";
    }
}

loadProfile();