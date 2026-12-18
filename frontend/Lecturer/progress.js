document.addEventListener("DOMContentLoaded", function () {

    const lecturerProfile =
        document.getElementById("lecturerProfile");

    const profileDropdown =
        document.getElementById("profileDropdown");

    const periodSelect =
        document.getElementById("periodSelect");

    const searchInput =
        document.getElementById("unitSearch");

    const unitList =
        document.getElementById("unitList");

    const chartBars =
        document.getElementById("chartBars");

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

    let units = [];

    lecturerProfile.addEventListener(
        "click",
        function (event) {

            event.stopPropagation();

            profileDropdown.classList.toggle("show");

        }
    );

    profileDropdown.addEventListener(
        "click",
        function (event) {

            event.stopPropagation();

        }
    );

    document.addEventListener(
        "click",
        function () {

            profileDropdown.classList.remove("show");

        }
    );

    async function loadLecturer() {

        if (!lecturer.employee_number) {
            return;
        }

        try {

            const response = await fetch(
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

            if (profileName) {
                profileName.textContent =
                    data.name;
            }

        } catch (error) {

            console.error(
                "Failed to load lecturer:",
                error
            );

        }
    }

    async function loadProgress() {

        if (!lecturer.id) {

            unitList.innerHTML =
                "<p>Lecturer information unavailable.</p>";

            return;
        }

        try {

            const response = await fetch(
                "http://localhost:5000/api/attendance/lecturer/" +
                lecturer.id +
                "/progress"
            );

            if (!response.ok) {

                throw new Error(
                    "Failed to fetch progress"
                );

            }

            units =
                await response.json();

            renderSummary();
            renderUnits();
            renderPerformance();
            renderChart();

        } catch (error) {

            console.error(error);

            unitList.innerHTML =
                "<p>Unable to load attendance progress.</p>";

        }
    }

    function renderSummary() {

        let classes = 0;
        let present = 0;
        let absent = 0;

        units.forEach(function (unit) {

            classes +=
                Number(unit.classes) || 0;

            present +=
                Number(unit.present) || 0;

            absent +=
                Number(unit.absent) || 0;

        });

        const total =
            present + absent;

        const rate =
            total > 0
                ? ((present / total) * 100).toFixed(1)
                : "0.0";

        document.getElementById(
            "classesHeld"
        ).textContent = classes;

        document.getElementById(
            "presentRecords"
        ).textContent = present;

        document.getElementById(
            "absentRecords"
        ).textContent = absent;

        document.getElementById(
            "attendanceRate"
        ).textContent = rate + "%";
    }

    function renderUnits() {

        unitList.innerHTML = "";

        if (units.length === 0) {

            unitList.innerHTML =
                "<p>No assigned units found.</p>";

            return;
        }

        units.forEach(function (unit) {

            const row =
                document.createElement("div");

            row.className = "unit-row";

            row.dataset.code =
                unit.unit_code.toLowerCase();

            row.dataset.name =
                unit.unit_name.toLowerCase();

            row.innerHTML = `

                <div class="unit-name">

                    <div class="unit-icon">
                        <i class="fas fa-book"></i>
                    </div>

                    <div>
                        <h3>${unit.unit_code}</h3>
                        <p>${unit.unit_name}</p>
                    </div>

                </div>

                <div class="unit-stat">
                    <span>Classes</span>
                    <strong>${unit.classes}</strong>
                </div>

                <div class="unit-stat">
                    <span>Present</span>
                    <strong>${unit.present}</strong>
                </div>

                <div class="unit-stat">
                    <span>Absent</span>
                    <strong>${unit.absent}</strong>
                </div>

                <div class="unit-rate">

                    <strong>${unit.rate}%</strong>

                    <div class="small-progress">

                        <div style="width: ${unit.rate}%;"></div>

                    </div>

                </div>

            `;

            unitList.appendChild(row);

        });
    }

    function renderPerformance() {

        const highestUnit =
            document.getElementById(
                "highestUnit"
            );

        const highestRate =
            document.getElementById(
                "highestRate"
            );

        const lowestUnit =
            document.getElementById(
                "lowestUnit"
            );

        const lowestRate =
            document.getElementById(
                "lowestRate"
            );

        if (units.length === 0) {

            highestUnit.textContent =
                "No data";

            highestRate.textContent =
                "0%";

            lowestUnit.textContent =
                "No data";

            lowestRate.textContent =
                "0%";

            return;
        }

        const sorted =
            [...units].sort(
                function (a, b) {
                    return b.rate - a.rate;
                }
            );

        const highest =
            sorted[0];

        const lowest =
            sorted[sorted.length - 1];

        highestUnit.textContent =
            highest.unit_code;

        highestRate.textContent =
            highest.rate + "%";

        lowestUnit.textContent =
            lowest.unit_code;

        lowestRate.textContent =
            lowest.rate + "%";
    }

    function renderChart() {

        chartBars.innerHTML = "";

        if (units.length === 0) {
            return;
        }

        units.forEach(function (unit) {

            const item =
                document.createElement("div");

            item.className =
                "bar-item";

            item.innerHTML = `

                <div
                    class="bar"
                    style="height: ${unit.rate}%;">
                </div>

                <span>${unit.unit_code}</span>

            `;

            chartBars.appendChild(item);

        });
    }

    searchInput.addEventListener(
        "input",
        function () {

            const searchValue =
                searchInput.value
                    .toLowerCase()
                    .trim();

            const rows =
                unitList.querySelectorAll(
                    ".unit-row"
                );

            rows.forEach(function (row) {

                const code =
                    row.dataset.code || "";

                const name =
                    row.dataset.name || "";

                row.style.display =
                    code.includes(searchValue) ||
                    name.includes(searchValue)
                        ? ""
                        : "none";

            });

        }
    );

    periodSelect.addEventListener(
        "change",
        function () {

            loadProgress();

        }
    );

    async function refreshProgress() {

        await loadProgress();

    }

    loadLecturer().then(function () {

        loadProgress();

    });

    setInterval(
        refreshProgress,
        10000
    );

});