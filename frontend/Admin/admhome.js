
const API_URL = "http://localhost:5000/api/admins/dashboard";



const adminProfile = document.getElementById("adminProfile");
const profileDropdown = document.getElementById("profileDropdown");
const todayDate = document.getElementById("todayDate");

const totalStudents = document.getElementById("totalStudents");
const totalLecturers = document.getElementById("totalLecturers");
const totalUnits = document.getElementById("totalUnits");

const notificationBadge = document.getElementById("notificationBadge");
const activityList = document.getElementById("activityList");
const attendancePeriod = document.getElementById("attendancePeriod");

const addStudentBtn = document.getElementById("addStudentBtn");
const quickStudent = document.getElementById("quickStudent");
const quickLecturer = document.getElementById("quickLecturer");
const quickUnit = document.getElementById("quickUnit");
const quickTimetable = document.getElementById("quickTimetable");

function loadAdminName() {
    try {
        const savedUser = localStorage.getItem("loggedInUser");
        const userRole = localStorage.getItem("userRole");

        if (!savedUser || userRole !== "admin") {
            return;
        }

        const admin = JSON.parse(savedUser);
        const name = admin.full_name || admin.name || "Administrator";

        const nameElement = document.getElementById("adminName");
        const welcomeElement = document.getElementById("adminNameDisplay");
        const avatarElement = document.querySelector(".profile-avatar");

        if (nameElement) {
            nameElement.textContent = admin.full_name || admin.name || "Administrator";
        }

        if (welcomeElement) {
            welcomeElement.textContent = admin.full_name || admin.name || "Administrator";
        }

        if (avatarElement) {
            avatarElement.textContent = name.charAt(0).toUpperCase();
        }
    } catch (error) {
        console.error("Error loading administrator name:", error);
    }
}

if (adminProfile && profileDropdown) {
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
}

function showDate() {
    if (!todayDate) return;

    todayDate.textContent = new Date().toLocaleDateString("en-GB", {
        weekday: "long",
        day: "numeric",
        month: "long",
        year: "numeric"
    });
}


async function loadDashboard() {
    try {
        const response = await fetch(API_URL);

        const responseText = await response.text();

        console.log("Dashboard HTTP Status:", response.status);
        console.log("Dashboard Response:", responseText);

        if (!response.ok) {
            throw new Error(`HTTP ${response.status}: ${responseText}`);
        }

        const data = JSON.parse(responseText);

        console.log("Dashboard Data:", data);

        if (totalStudents) {
            totalStudents.textContent = data.totalStudents ?? 0;
        }

        if (totalLecturers) {
            totalLecturers.textContent = data.totalLecturers ?? 0;
        }

        if (totalUnits) {
            totalUnits.textContent = data.totalUnits ?? 0;
        }

        if (notificationBadge) {
            notificationBadge.textContent = data.unreadNotifications ?? 0;
        }

        displayActivity(data.activity);

    } catch (error) {
        console.error("Error loading dashboard:", error);
    }
}


function displayActivity(activity) {
    if (!activityList) return;

    activityList.innerHTML = "";

    if (!activity || activity.length === 0) {
        activityList.innerHTML = `
            <div class="activity-item">
                <div class="activity-icon blue">
                    <i class="fa-solid fa-circle-info"></i>
                </div>
                <div>
                    <strong>No recent activity</strong>
                    <p>No recent system activity available.</p>
                </div>
            </div>
        `;
        return;
    }

    activity.forEach(function (item) {
        let icon = "fa-circle-info";
        let iconClass = "blue";

        if (item.type === "student") {
            icon = "fa-user-plus";
            iconClass = "blue";
        } else if (item.type === "lecturer") {
            icon = "fa-user-tie";
            iconClass = "purple";
        }

        const activityItem = document.createElement("div");
        activityItem.className = "activity-item";

        const iconContainer = document.createElement("div");
        iconContainer.className = `activity-icon ${iconClass}`;

        const iconElement = document.createElement("i");
        iconElement.className = `fa-solid ${icon}`;
        iconContainer.appendChild(iconElement);

        const details = document.createElement("div");

        const title = document.createElement("strong");
        title.textContent = item.title || "System activity";

        const description = document.createElement("p");
        description.textContent = item.description || "";

        const date = document.createElement("small");
        date.textContent = formatDate(item.created_at);

        details.append(title, description, date);
        activityItem.append(iconContainer, details);
        activityList.appendChild(activityItem);
    });
}

function formatDate(date) {
    if (!date) return "";

    const itemDate = new Date(date);
    const seconds = Math.floor((new Date() - itemDate) / 1000);

    if (seconds < 60) return "Just now";
    if (seconds < 3600) return `${Math.floor(seconds / 60)} minutes ago`;
    if (seconds < 86400) return `${Math.floor(seconds / 3600)} hours ago`;
    if (seconds < 172800) return "Yesterday";

    return itemDate.toLocaleDateString("en-GB", {
        day: "numeric",
        month: "short",
        year: "numeric"
    });
}

if (attendancePeriod) {
    attendancePeriod.addEventListener("change", function () {
        console.log("Attendance period:", attendancePeriod.value);
    });
}

if (addStudentBtn) {
    addStudentBtn.addEventListener("click", function () {
        window.location.href = "admstudents.html";
    });
}

if (quickStudent) {
    quickStudent.addEventListener("click", function () {
        window.location.href = "admstudents.html";
    });
}

if (quickLecturer) {
    quickLecturer.addEventListener("click", function () {
        window.location.href = "admlecturers.html";
    });
}

if (quickUnit) {
    quickUnit.addEventListener("click", function () {
        window.location.href = "admunits.html";
    });
}

if (quickTimetable) {
    quickTimetable.addEventListener("click", function () {
        window.location.href = "admtimetable.html";
    });
}

loadAdminName();
showDate();
loadDashboard();
