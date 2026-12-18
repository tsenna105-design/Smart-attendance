const adminProfile = document.getElementById("adminProfile");
const profileDropdown = document.getElementById("profileDropdown");
const todayDate = document.getElementById("todayDate");
const studentSearch = document.getElementById("studentSearch");
const courseFilter = document.getElementById("courseFilter");
const attendanceFilter = document.getElementById("attendanceFilter");
const studentRows = document.querySelectorAll("#studentTable tbody tr");
const emptyState = document.getElementById("emptyState");
const reportBtn = document.getElementById("reportBtn");

adminProfile.addEventListener("click", function (event) {
    if (event.target.closest(".profile-dropdown")) {
        return;
    }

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

function filterStudents() {
    const search = studentSearch.value.toLowerCase();
    const course = courseFilter.value;
    const level = attendanceFilter.value;

    let visibleRows = 0;

    studentRows.forEach(function (row) {
        const text = row.textContent.toLowerCase();
        const rowCourse = row.dataset.course;
        const rowLevel = row.dataset.level;

        const searchMatch = text.includes(search);
        const courseMatch = course === "all" || rowCourse === course;
        const levelMatch = level === "all" || rowLevel === level;

        if (searchMatch && courseMatch && levelMatch) {
            row.style.display = "";
            visibleRows++;
        } else {
            row.style.display = "none";
        }
    });

    emptyState.style.display = visibleRows === 0 ? "block" : "none";
}

studentSearch.addEventListener("input", filterStudents);
courseFilter.addEventListener("change", filterStudents);
attendanceFilter.addEventListener("change", filterStudents);

document.querySelectorAll(".view-btn").forEach(function (button) {
    button.addEventListener("click", function () {
        const studentName = button.dataset.student;
        alert("Viewing attendance details for " + studentName);
    });
});

reportBtn.addEventListener("click", function () {
    alert("Attendance report will be generated here.");
});

document.querySelectorAll(".page-btn").forEach(function (button) {
    button.addEventListener("click", function () {
        if (button.textContent.trim() !== "") {
            document.querySelectorAll(".page-btn").forEach(function (item) {
                item.classList.remove("active");
            });

            button.classList.add("active");
        }
    });
});