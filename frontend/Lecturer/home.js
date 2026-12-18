document.addEventListener("DOMContentLoaded", function () {

    const searchInput =
        document.querySelector(".search input");

    const notification =
        document.querySelector(".notification-icon");

    const lecturerProfile =
        document.querySelector(".lecturer-profile");

    const scheduleGrid =
        document.querySelector("#scheduleToday");

    const loggedInUser =
        localStorage.getItem("loggedInUser");

    const userRole =
        localStorage.getItem("userRole");

    if (!loggedInUser || userRole !== "lecturer") {

        window.location.href =
            "../login/login.html";

        return;
    }

    let lecturer;

    try {

        lecturer =
            JSON.parse(loggedInUser);

    } catch (error) {

        localStorage.removeItem("loggedInUser");
        localStorage.removeItem("userRole");

        window.location.href =
            "../login/login.html";

        return;
    }

    async function loadLecturer() {

        if (!lecturer.employee_number) {
            return;
        }

        try {

            const response =
                await fetch(
                    "http://localhost:5000/api/lecturers/employee/" +
                    encodeURIComponent(
                        lecturer.employee_number
                    )
                );

            if (!response.ok) {
                return;
            }

            const data =
                await response.json();

            lecturer = data;

            localStorage.setItem(
                "loggedInUser",
                JSON.stringify(data)
            );

            const profileName =
                document.querySelector(
                    ".profile-info h4"
                );

            const welcomeHeading =
                document.querySelector(
                    ".welcome h1"
                );

            if (profileName) {
                profileName.textContent =
                    data.name;
            }

            if (welcomeHeading) {

                const hour =
                    new Date().getHours();

                let greeting =
                    "Good Morning";

                if (hour >= 12 && hour < 17) {
                    greeting =
                        "Good Afternoon";
                } else if (hour >= 17) {
                    greeting =
                        "Good Evening";
                }

                welcomeHeading.textContent =
                    greeting +
                    ", " +
                    data.name +
                    " 👋";
            }

            await loadSchedule();

        } catch (error) {

            console.error(
                "Failed to load lecturer:",
                error
            );

        }
    }

    async function loadSchedule() {

        try {

            const response =
                await fetch(
                    "http://localhost:5000/api/attendance/lecturer/" +
                    lecturer.id +
                    "/units"
                );

            if (!response.ok) {
                throw new Error(
                    "Failed to load units"
                );
            }

            const units =
                await response.json();

            scheduleGrid.innerHTML = "";

            if (units.length === 0) {

                scheduleGrid.innerHTML =
                    `
                    <div class="no-results">
                        No assigned units found.
                    </div>
                    `;

                return;
            }

            const today =
                new Date().toLocaleDateString(
                    "en-US",
                    {
                        weekday: "long"
                    }
                );

            let todayClasses = [];

            for (const unit of units) {

                try {

                    const timetableResponse =
                        await fetch(
                            "http://localhost:5000/api/attendance/unit/" +
                            unit.id +
                            "/timetable"
                        );

                    if (!timetableResponse.ok) {
                        continue;
                    }

                    const timetable =
                        await timetableResponse.json();

                    timetable.forEach(
                        function (item) {

                            if (
                                item.day &&
                                item.day.toLowerCase() ===
                                today.toLowerCase()
                            ) {

                                todayClasses.push({
                                    unit: unit,
                                    timetable: item
                                });

                            }

                        }
                    );

                } catch (error) {

                    console.error(error);

                }
            }

            if (todayClasses.length === 0) {

                scheduleGrid.innerHTML =
                    `
                    <div class="no-results">
                        No classes scheduled for today.
                    </div>
                    `;

                return;
            }

            todayClasses.sort(
                function (a, b) {

                    return a.timetable.start_time
                        .localeCompare(
                            b.timetable.start_time
                        );

                }
            );

            todayClasses.forEach(
                function (item) {

                    const card =
                        document.createElement("div");

                    card.className =
                        "schedule-card";

                    card.innerHTML = `
                        <div class="unit-info">
                            <h3>
                                ${item.unit.unit_code}
                            </h3>

                            <p>
                                ${item.unit.unit_name}
                            </p>
                        </div>

                        <div class="schedule-time">
                            <i class="fas fa-clock"></i>
                            <span>
                                ${formatTime(
                                    item.timetable.start_time
                                )}
                                -
                                ${formatTime(
                                    item.timetable.end_time
                                )}
                            </span>
                        </div>

                        <div class="schedule-venue">
                            <i class="fas fa-location-dot"></i>
                            <span>
                                ${item.timetable.venue || "--"}
                            </span>
                        </div>

                        <div class="schedule-actions">

                            <button
                                class="attendance-btn"
                                data-unit="${item.unit.unit_code}">
                                Take Attendance
                            </button>

                            <button
                                class="view-btn"
                                data-unit="${item.unit.unit_code}">
                                View Absentees
                            </button>

                        </div>
                    `;

                    scheduleGrid.appendChild(card);

                }
            );

            attachScheduleButtons();

        } catch (error) {

            console.error(error);

            scheduleGrid.innerHTML =
                `
                <div class="no-results">
                    Unable to load today's schedule.
                </div>
                `;

        }
    }

    function formatTime(time) {

        if (!time) {
            return "--";
        }

        const parts =
            time.split(":");

        let hour =
            parseInt(parts[0]);

        const minutes =
            parts[1];

        const period =
            hour >= 12
                ? "PM"
                : "AM";

        hour =
            hour % 12 || 12;

        return (
            hour +
            ":" +
            minutes +
            " " +
            period
        );
    }

    function attachScheduleButtons() {

        const attendanceButtons =
            document.querySelectorAll(
                ".attendance-btn"
            );

        attendanceButtons.forEach(
            function (button) {

                button.addEventListener(
                    "click",
                    function () {

                        const unit =
                            button.getAttribute(
                                "data-unit"
                            );

                        if (!unit) {
                            return;
                        }

                        window.location.href =
                            "attendance.html?unit=" +
                            encodeURIComponent(
                                unit
                            );

                    }
                );

            }
        );

        const viewButtons =
            document.querySelectorAll(
                ".view-btn"
            );

        viewButtons.forEach(
            function (button) {

                button.addEventListener(
                    "click",
                    function () {

                        const unit =
                            button.getAttribute(
                                "data-unit"
                            );

                        if (!unit) {
                            return;
                        }

                        window.location.href =
                            "absentees.html?unit=" +
                            encodeURIComponent(
                                unit
                            );

                    }
                );

            }
        );
    }

    const notificationPanel =
        document.createElement("div");

    notificationPanel.className =
        "notification-panel";

    notificationPanel.innerHTML = `
        <div class="panel-header">
            Notifications
        </div>

        <div class="notification-item">
            <p>No new notifications.</p>
        </div>
    `;

    document.body.appendChild(
        notificationPanel
    );

    const profileMenu =
        document.createElement("div");

    profileMenu.className =
        "profile-menu";

    profileMenu.innerHTML = `
        <a href="profile.html">
            <i class="fas fa-user"></i>
            Profile
        </a>

        <a href="settings.html">
            <i class="fas fa-gear"></i>
            Settings
        </a>

        <button type="button" id="logoutBtn">
            <i class="fas fa-right-from-bracket"></i>
            Logout
        </button>
    `;

    document.body.appendChild(
        profileMenu
    );

    if (notification) {

        notification.addEventListener(
            "click",
            function (event) {

                event.stopPropagation();

                notificationPanel.classList.toggle(
                    "active"
                );

                profileMenu.classList.remove(
                    "active"
                );

            }
        );
    }

    if (lecturerProfile) {

        lecturerProfile.addEventListener(
            "click",
            function (event) {

                event.stopPropagation();

                profileMenu.classList.toggle(
                    "active"
                );

                notificationPanel.classList.remove(
                    "active"
                );

            }
        );
    }

    notificationPanel.addEventListener(
        "click",
        function (event) {

            event.stopPropagation();

        }
    );

    profileMenu.addEventListener(
        "click",
        function (event) {

            event.stopPropagation();

        }
    );

    document.addEventListener(
        "click",
        function () {

            notificationPanel.classList.remove(
                "active"
            );

            profileMenu.classList.remove(
                "active"
            );

        }
    );

    if (searchInput) {

        searchInput.addEventListener(
            "input",
            function () {

                const searchValue =
                    searchInput.value
                        .toLowerCase()
                        .trim();

                const cards =
                    document.querySelectorAll(
                        ".schedule-card"
                    );

                let visibleCards = 0;

                cards.forEach(
                    function (card) {

                        const text =
                            card.textContent
                                .toLowerCase();

                        if (
                            text.includes(
                                searchValue
                            )
                        ) {

                            card.style.display =
                                "";

                            visibleCards++;

                        } else {

                            card.style.display =
                                "none";

                        }

                    }
                );

                let noResults =
                    document.querySelector(
                        ".no-results-search"
                    );

                if (
                    visibleCards === 0 &&
                    searchValue !== ""
                ) {

                    if (!noResults) {

                        noResults =
                            document.createElement(
                                "div"
                            );

                        noResults.className =
                            "no-results-search";

                        noResults.textContent =
                            "No unit found.";

                        scheduleGrid.appendChild(
                            noResults
                        );
                    }

                } else {

                    if (noResults) {
                        noResults.remove();
                    }

                }

            }
        );
    }

    const logoutBtn =
        document.getElementById(
            "logoutBtn"
        );

    if (logoutBtn) {

        logoutBtn.addEventListener(
            "click",
            function () {

                const confirmLogout =
                    confirm(
                        "Are you sure you want to logout?"
                    );

                if (!confirmLogout) {
                    return;
                }

                sessionStorage.clear();

                localStorage.removeItem(
                    "loggedInUser"
                );

                localStorage.removeItem(
                    "userRole"
                );

                localStorage.removeItem(
                    "loggedIn"
                );

                localStorage.removeItem(
                    "activeAttendanceSession"
                );

                window.location.href =
                    "../login/login.html";

            }
        );
    }

    loadLecturer();

});