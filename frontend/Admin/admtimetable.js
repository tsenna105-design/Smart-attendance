const API_URL = "http://localhost:5000/api/timetable";

const adminProfile = document.getElementById("adminProfile");
const profileDropdown = document.getElementById("profileDropdown");
const todayDate = document.getElementById("todayDate");
const departmentFilter = document.getElementById("departmentFilter");
const dayFilter = document.getElementById("dayFilter");
const venueFilter = document.getElementById("venueFilter");
const timetableTable = document.getElementById("timetableTable");
const timetableTableBody = document.getElementById("timetableTableBody");
const emptyState = document.getElementById("emptyState");
const createTimetableBtn = document.getElementById("createTimetableBtn");
const previousWeek = document.getElementById("previousWeek");
const nextWeek = document.getElementById("nextWeek");
const weekLabel = document.getElementById("weekLabel");
const totalSessions = document.getElementById("totalSessions");
const sessionCount = document.getElementById("sessionCount");

let sessions = [];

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

    const today = new Date();

    todayDate.textContent = today.toLocaleDateString("en-GB", {
        weekday: "long",
        day: "numeric",
        month: "long",
        year: "numeric"
    });
}

function showWeek() {
    if (!weekLabel) return;

    const today = new Date();
    const day = today.getDay();

    const monday = new Date(today);

    monday.setDate(
        today.getDate() - (day === 0 ? 6 : day - 1)
    );

    const sunday = new Date(monday);

    sunday.setDate(monday.getDate() + 6);

    weekLabel.textContent =
        `${monday.toLocaleDateString("en-US", {
            month: "long",
            day: "numeric",
            year: "numeric"
        })} - ${sunday.toLocaleDateString("en-US", {
            month: "long",
            day: "numeric",
            year: "numeric"
        })}`;
}

async function loadTimetable() {

    try {

        const response = await fetch(API_URL);

        if (!response.ok) {
            throw new Error("Failed to load timetable");
        }

        sessions = await response.json();

        if (totalSessions) {
            totalSessions.textContent = sessions.length;
        }

        loadVenues();
        displayTimetable();

    } catch (error) {

        console.error("Error loading timetable:", error);

        timetableTableBody.innerHTML = "";

        if (emptyState) {
            emptyState.style.display = "block";
        }

        if (totalSessions) {
            totalSessions.textContent = "0";
        }

        if (sessionCount) {
            sessionCount.textContent = "Unable to load timetable";
        }
    }
}

function getDepartmentClass(department) {

    if (!department) {
        return "";
    }

    return department
        .toLowerCase()
        .trim()
        .replace(/\s+/g, "-");
}

function loadVenues() {

    if (!venueFilter) {
        return;
    }

    const venues = [
        ...new Set(
            sessions
                .map(session => session.venue)
                .filter(Boolean)
        )
    ];

    venueFilter.innerHTML =
        `<option value="all">All Venues</option>`;

    venues.forEach(function (venue) {

        const option = document.createElement("option");

        option.value = venue
            .toLowerCase()
            .trim()
            .replace(/\s+/g, "-");

        option.textContent = venue;

        venueFilter.appendChild(option);
    });
}

function displayTimetable() {

    const selectedDepartment =
        departmentFilter.value;

    const selectedDay =
        dayFilter.value;

    const selectedVenue =
        venueFilter.value;

    const filteredSessions = sessions.filter(function (session) {

        const department =
            getDepartmentClass(session.department);

        const day =
            (session.day || "").toLowerCase();

        const venue =
            (session.venue || "")
                .toLowerCase()
                .trim()
                .replace(/\s+/g, "-");

        const matchesDepartment =
            selectedDepartment === "all" ||
            department === selectedDepartment;

        const matchesDay =
            selectedDay === "all" ||
            day === selectedDay;

        const matchesVenue =
            selectedVenue === "all" ||
            venue === selectedVenue;

        return (
            matchesDepartment &&
            matchesDay &&
            matchesVenue
        );
    });

    timetableTableBody.innerHTML = "";

    if (filteredSessions.length === 0) {

        emptyState.style.display = "block";

    } else {

        emptyState.style.display = "none";

        filteredSessions.forEach(function (session) {

            const status =
                session.status || "Scheduled";

            const row =
                document.createElement("tr");

            row.dataset.department =
                getDepartmentClass(session.department);

            row.dataset.day =
                (session.day || "").toLowerCase();

            row.dataset.venue =
                (session.venue || "")
                    .toLowerCase()
                    .trim()
                    .replace(/\s+/g, "-");

            row.innerHTML = `
                <td>
                    <strong>${session.day || "-"}</strong>
                </td>

                <td>
                    ${session.time || "-"}
                </td>

                <td>
                    <div class="unit-name">
                        <strong>
                            ${session.unit_name || "-"}
                        </strong>

                        <small>
                            ${session.unit_code || "-"}
                        </small>
                    </div>
                </td>

                <td>
                    ${session.lecturer || "—"}
                </td>

                <td>
                    ${session.venue || "—"}
                </td>

                <td>
                    ${session.students ?? "—"}
                </td>

                <td>
                    <span class="status ${status.toLowerCase()}">
                        ${status}
                    </span>
                </td>

                <td>
                    <button
                        class="view-btn"
                        data-session="${session.unit_code || ""}"
                    >
                        <i class="fa-solid fa-eye"></i>
                    </button>
                </td>
            `;

            timetableTableBody.appendChild(row);
        });
    }

    if (sessionCount) {

        sessionCount.textContent =
            `Showing ${filteredSessions.length} of ${sessions.length} sessions`;
    }

    addViewButtons();
}

function addViewButtons() {

    document.querySelectorAll(".view-btn").forEach(function (button) {

        button.addEventListener("click", function () {

            const session =
                button.dataset.session;

            alert(
                "Viewing timetable session: " +
                session
            );
        });
    });
}

if (departmentFilter) {
    departmentFilter.addEventListener(
        "change",
        displayTimetable
    );
}

if (dayFilter) {
    dayFilter.addEventListener(
        "change",
        displayTimetable
    );
}

if (venueFilter) {
    venueFilter.addEventListener(
        "change",
        displayTimetable
    );
}

if (createTimetableBtn) {

    createTimetableBtn.addEventListener(
        "click",
        function () {
            alert(
                "Create Timetable form will be connected here."
            );
        }
    );
}

if (previousWeek) {

    previousWeek.addEventListener(
        "click",
        function () {
            alert("Previous week selected.");
        }
    );
}

if (nextWeek) {

    nextWeek.addEventListener(
        "click",
        function () {
            alert("Next week selected.");
        }
    );
}

showDate();
showWeek();
loadTimetable();