const studentProfile =
    document.getElementById("studentProfile");

const profileDropdown =
    document.getElementById("profileDropdown");

const todayDate =
    document.getElementById("todayDate");

const unitFilter =
    document.getElementById("unitFilter");

const attendanceRows =
    document.getElementById("attendanceRows");

const overallAttendance =
    document.getElementById("overallAttendance");

const classesPresent =
    document.getElementById("classesPresent");

const classesAbsent =
    document.getElementById("classesAbsent");

const examCardStatus =
    document.getElementById("examCardStatus");

const requirementText =
    document.getElementById("requirementText");

const requirementPercentage =
    document.getElementById("requirementPercentage");

const requirementStatus =
    document.getElementById("requirementStatus");

const API_URL =
    "http://localhost:5000/api/attendance/student";

studentProfile.addEventListener(
    "click",
    function (event) {

        event.stopPropagation();

        profileDropdown.classList.toggle("show");

    }
);

document.addEventListener(
    "click",
    function () {

        profileDropdown.classList.remove("show");

    }
);

profileDropdown.addEventListener(
    "click",
    function (event) {

        event.stopPropagation();

    }
);

todayDate.textContent =
    new Date().toLocaleDateString(
        "en-GB",
        {
            weekday: "long",
            day: "numeric",
            month: "long",
            year: "numeric"
        }
    );

async function loadAttendance() {

    const registrationNumber =
        localStorage.getItem(
            "studentRegistration"
        );

    if (!registrationNumber) {

        console.error(
            "Student registration number not found"
        );

        return;

    }

    try {

        const response =
            await fetch(
                `${API_URL}/${encodeURIComponent(
                    registrationNumber
                )}`
            );

        if (!response.ok) {

            throw new Error(
                "Failed to load attendance"
            );

        }

        const data =
            await response.json();

        updateProfile(data.student);

        updateSummary(data.summary);

        updateUnitFilter(data.units);

        renderUnits(data.units);

    } catch (error) {

        console.error(
            "Student attendance error:",
            error
        );

        attendanceRows.innerHTML = `
            <div class="table-row">
                <span>
                    Unable to load attendance records.
                </span>
            </div>
        `;

    }

}

function updateProfile(student) {

    const profileName =
        document.querySelector(
            ".profile-info h4"
        );

    const profileRegistration =
        document.querySelector(
            ".profile-info p"
        );

    if (profileName) {

        profileName.textContent =
            student.name;

    }

    if (profileRegistration) {

        profileRegistration.textContent =
            student.registration_number;

    }

}

function updateSummary(summary) {

    const attendance =
        Number(summary.attendance) || 0;

    const present =
        Number(summary.present) || 0;

    const absent =
        Number(summary.absent) || 0;

    overallAttendance.textContent =
        attendance + "%";

    classesPresent.textContent =
        present;

    classesAbsent.textContent =
        absent;

    requirementText.textContent =
        attendance + "%";

    requirementPercentage.textContent =
        attendance + "%";

    if (summary.eligible) {

        examCardStatus.textContent =
            "Eligible";

        examCardStatus.className =
            "status-good";

        requirementStatus.textContent =
            "Eligible";

    } else {

        examCardStatus.textContent =
            "Not Eligible";

        examCardStatus.className =
            "status-danger";

        requirementStatus.textContent =
            "Below 80%";

    }

}

function updateUnitFilter(units) {

    const currentValue =
        unitFilter.value;

    unitFilter.innerHTML = `
        <option value="all">
            All Units
        </option>
    `;

    units.forEach(
        function (unit) {

            const option =
                document.createElement("option");

            option.value =
                unit.unit_code;

            option.textContent =
                unit.unit_code;

            unitFilter.appendChild(
                option
            );

        }
    );

    const exists =
        Array.from(
            unitFilter.options
        ).some(
            option =>
                option.value === currentValue
        );

    if (exists) {

        unitFilter.value =
            currentValue;

    }

}

function renderUnits(units) {

    const selectedUnit =
        unitFilter.value;

    const filteredUnits =
        selectedUnit === "all"
            ? units
            : units.filter(
                unit =>
                    unit.unit_code ===
                    selectedUnit
            );

    attendanceRows.innerHTML = "";

    if (filteredUnits.length === 0) {

        attendanceRows.innerHTML = `
            <div class="table-row">
                <span>
                    No attendance records found.
                </span>
            </div>
        `;

        return;

    }

    filteredUnits.forEach(
        function (unit) {

            const row =
                document.createElement("div");

            row.className =
                "table-row";

            const status =
                getStatus(unit.rate);

            row.innerHTML = `
                <div class="unit-name">

                    <div class="unit-icon">
                        <i class="fas fa-book"></i>
                    </div>

                    <div>
                        <strong>
                            ${unit.unit_code}
                        </strong>

                        <small>
                            ${unit.unit_name}
                        </small>
                    </div>

                </div>

                <span>
                    ${unit.lectures}
                </span>

                <span>
                    ${unit.present}
                </span>

                <span>
                    ${unit.absent}
                </span>

                <div class="attendance-value">

                    <strong>
                        ${unit.rate}%
                    </strong>

                    <div class="progress">

                        <div
                            style="width: ${unit.rate}%;">
                        </div>

                    </div>

                </div>

                <span class="status ${status.className}">
                    ${status.text}
                </span>
            `;

            attendanceRows.appendChild(
                row
            );

        }
    );

}

function getStatus(rate) {

    if (rate >= 80) {

        return {
            className: "good",
            text: "Good"
        };

    }

    if (rate >= 70) {

        return {
            className: "warning",
            text: "Minimum"
        };

    }

    return {
        className: "danger",
        text: "Below 80%"
    };

}

unitFilter.addEventListener(
    "change",
    function () {

        const registrationNumber =
            localStorage.getItem(
                "studentRegistration"
            );

        if (!registrationNumber) {
            return;
        }

        fetch(
            `${API_URL}/${encodeURIComponent(
                registrationNumber
            )}`
        )
            .then(
                response =>
                    response.json()
            )
            .then(
                data =>
                    renderUnits(
                        data.units
                    )
            )
            .catch(
                error =>
                    console.error(error)
            );

    }
);

loadAttendance();

setInterval(
    loadAttendance,
    10000
);