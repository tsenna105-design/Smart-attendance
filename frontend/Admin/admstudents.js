const API_URL = "http://localhost:5000/api/students";

const studentTable = document.getElementById("studentTable");
const studentSearch = document.getElementById("studentSearch");
const courseFilter = document.getElementById("courseFilter");
const attendanceFilter = document.getElementById("attendanceFilter");
const addStudentBtn = document.getElementById("addStudentBtn");
const emptyState = document.getElementById("emptyState");
const adminProfile = document.getElementById("adminProfile");
const profileDropdown = document.getElementById("profileDropdown");
const todayDate = document.getElementById("todayDate");

let students = [];

function showDate() {
    if (!todayDate) return;

    const today = new Date();

    todayDate.textContent = today.toLocaleDateString("en-KE", {
        weekday: "long",
        year: "numeric",
        month: "long",
        day: "numeric"
    });
}

async function loadStudents() {
    try {
        const response = await fetch(API_URL);

        if (!response.ok) {
            throw new Error("Failed to load students");
        }

        students = await response.json();

        updateTotalStudents();
        displayStudents();

    } catch (error) {
        console.error(error);
        studentTable.innerHTML = "";
        emptyState.style.display = "block";
    }
}

function updateTotalStudents() {
    const totalCard = document.querySelector(".summary-card h2");

    if (totalCard) {
        totalCard.textContent = students.length.toLocaleString();
    }
}

function getInitials(name) {
    return name
        .split(" ")
        .map(word => word.charAt(0))
        .join("")
        .substring(0, 2)
        .toUpperCase();
}

function getCourseClass(course) {
    if (!course) return "";

    return course
        .toLowerCase()
        .replace(/\s+/g, "-");
}

function displayStudents() {
    const searchValue = studentSearch.value.toLowerCase().trim();
    const selectedCourse = courseFilter.value;

    let filteredStudents = students.filter(student => {
        const name = (student.name || "").toLowerCase();
        const registration = (student.registration_number || "").toLowerCase();
        const course = (student.course || "").toLowerCase();

        const matchesSearch =
            name.includes(searchValue) ||
            registration.includes(searchValue);

        let matchesCourse = true;

        if (selectedCourse !== "all") {
            matchesCourse = getCourseClass(course) === selectedCourse;
        }

        return matchesSearch && matchesCourse;
    });

    studentTable.innerHTML = "";

    if (filteredStudents.length === 0) {
        emptyState.style.display = "block";
        return;
    }

    emptyState.style.display = "none";

    filteredStudents.forEach(student => {
        const row = document.createElement("tr");

        row.innerHTML = `
            <td>
                <div class="student-info">
                    <div class="student-avatar">${getInitials(student.name)}</div>
                    <div>
                        <strong>${student.name}</strong>
                        <small>${student.email || "No email"}</small>
                    </div>
                </div>
            </td>

            <td>${student.registration_number}</td>

            <td>${student.course || "-"}</td>

            <td>-</td>

            <td>
                <strong class="attendance-good">-</strong>
            </td>

            <td>
                <span class="badge not-eligible">Pending</span>
            </td>

            <td>
                <span class="status active">Active</span>
            </td>

            <td>
                <button class="view-btn" data-student="${student.name}">
                    <i class="fa-solid fa-eye"></i>
                </button>
            </td>
        `;

        studentTable.appendChild(row);
    });

    const footer = document.querySelector(".table-footer span");

    if (footer) {
        footer.textContent = `Showing ${filteredStudents.length} of ${students.length} students`;
    }
}


   
if (studentSearch) {
    studentSearch.addEventListener("input", displayStudents);
}

if (courseFilter) {
    courseFilter.addEventListener("change", displayStudents);
}

if (attendanceFilter) {
    attendanceFilter.addEventListener("change", displayStudents);
}

if (adminProfile && profileDropdown) {
    adminProfile.addEventListener("click", function(event) {
        event.stopPropagation();
        profileDropdown.classList.toggle("show");
    });

    document.addEventListener("click", function() {
        profileDropdown.classList.remove("show");
    });
}

showDate();
loadStudents();