document.addEventListener("DOMContentLoaded", function () {

    const lecturerProfile =
        document.getElementById("lecturerProfile");

    const profileDropdown =
        document.getElementById("profileDropdown");

    const startAttendance =
        document.getElementById("startAttendance");

    const closeAttendance =
        document.getElementById("closeAttendance");

    const viewAbsentees =
        document.getElementById("viewAbsentees");

    const sessionStatus =
        document.getElementById("sessionStatus");

    const sessionStatusText =
        document.getElementById("sessionStatusText");

    const resultStatus =
        document.getElementById("resultStatus");

    const presentCount =
        document.getElementById("presentCount");

    const absentCount =
        document.getElementById("absentCount");

    const totalStudentsElement =
        document.getElementById("totalStudents");

    const attendanceRate =
        document.getElementById("attendanceRate");

    const progressText =
        document.getElementById("progressText");

    const attendanceProgress =
        document.getElementById("attendanceProgress");

    const lastUpdated =
        document.getElementById("lastUpdated");

    const finalPresent =
        document.getElementById("finalPresent");

    const finalAbsent =
        document.getElementById("finalAbsent");

    const finalRate =
        document.getElementById("finalRate");

    const todayDate =
        document.getElementById("todayDate");

    const unitCode =
        document.getElementById("unitCode");

    const unitName =
        document.getElementById("unitName");

    const unitTime =
        document.getElementById("unitTime");

    const unitVenue =
        document.getElementById("unitVenue");

    const expectedStudents =
        document.getElementById("expectedStudents");

    const sessionExpected =
        document.getElementById("sessionExpected");

    const searchInput =
        document.getElementById("unitSearch");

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
    let selectedUnit = null;
    let selectedTimetable = null;
    let totalStudents = 0;
    let presentStudents = 0;
    let sessionId = null;
    let sessionStarted = false;
    let sessionClosed = false;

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

    function updateLecturerDetails(data) {

        const profileName =
            document.querySelector(".profile-info h4");

        if (profileName) {
            profileName.textContent =
                data.name;
        }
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

            updateLecturerDetails(data);

            await loadUnits();

        } catch (error) {

            console.error(
                "Failed to load lecturer:",
                error
            );

        }
    }

    async function loadUnits() {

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

            if (units.length === 0) {

                unitCode.textContent =
                    "No Unit Selected";

                unitName.textContent =
                    "No assigned units found";

                unitTime.textContent =
                    "--";

                unitVenue.textContent =
                    "--";

                expectedStudents.textContent =
                    "0 Students";

                sessionExpected.textContent =
                    "0";

                return;
            }

            const params =
                new URLSearchParams(
                    window.location.search
                );

            const requestedUnit =
                params.get("unit");

            if (requestedUnit) {

                selectedUnit =
                    units.find(function (unit) {

                        return unit.unit_code
                            .toLowerCase() ===
                            requestedUnit
                                .toLowerCase();

                    });

            }

            if (!selectedUnit) {
                selectedUnit = units[0];
            }

            await loadUnitDetails();

        } catch (error) {

            console.error(error);

            unitCode.textContent =
                "Unable to Load";

            unitName.textContent =
                "Could not load assigned units";

        }
    }

    async function loadUnitDetails() {

        unitCode.textContent =
            selectedUnit.unit_code;

        unitName.textContent =
            selectedUnit.unit_name;

        try {

            const timetableResponse =
                await fetch(
                    "http://localhost:5000/api/attendance/unit/" +
                    selectedUnit.id +
                    "/timetable"
                );

            if (timetableResponse.ok) {

                const timetable =
                    await timetableResponse.json();

                if (timetable.length > 0) {

                    const today =
                        new Date().toLocaleDateString(
                            "en-US",
                            {
                                weekday: "long"
                            }
                        );

                    selectedTimetable =
                        timetable.find(function (item) {

                            return item.day
                                .toLowerCase() ===
                                today.toLowerCase();

                        }) || timetable[0];

                    unitTime.textContent =
                        formatTime(
                            selectedTimetable.start_time
                        ) +
                        " - " +
                        formatTime(
                            selectedTimetable.end_time
                        );

                    unitVenue.textContent =
                        selectedTimetable.venue || "--";

                } else {

                    unitTime.textContent =
                        "--";

                    unitVenue.textContent =
                        "--";
                }
            }

            await loadStudents();

        } catch (error) {

            console.error(error);

        }
    }

    async function loadStudents() {

        try {

            const response =
                await fetch(
                    "http://localhost:5000/api/attendance/unit/" +
                    selectedUnit.id +
                    "/students"
                );

            if (!response.ok) {
                throw new Error(
                    "Failed to load students"
                );
            }

            const students =
                await response.json();

            totalStudents =
                students.length;

            totalStudentsElement.textContent =
                totalStudents;

            expectedStudents.textContent =
                totalStudents +
                " Students";

            sessionExpected.textContent =
                totalStudents;

            updateAttendance();

        } catch (error) {

            console.error(error);

            totalStudents = 0;

            updateAttendance();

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
            hour >= 12 ? "PM" : "AM";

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

    function updateAttendance() {

        const absentStudents =
            Math.max(
                totalStudents -
                presentStudents,
                0
            );

        const rate =
            totalStudents > 0
                ? Math.round(
                    (presentStudents /
                        totalStudents) *
                    100
                )
                : 0;

        presentCount.textContent =
            presentStudents;

        absentCount.textContent =
            absentStudents;

        totalStudentsElement.textContent =
            totalStudents;

        attendanceRate.textContent =
            rate + "%";

        progressText.textContent =
            presentStudents +
            " / " +
            totalStudents;

        attendanceProgress.style.width =
            rate + "%";

        finalPresent.textContent =
            presentStudents;

        finalAbsent.textContent =
            absentStudents;

        finalRate.textContent =
            rate + "%";

        const now =
            new Date();

        lastUpdated.textContent =
            "Last updated: " +
            now.toLocaleTimeString(
                [],
                {
                    hour: "2-digit",
                    minute: "2-digit"
                }
            );
    }

    async function createSession() {

        if (!selectedUnit) {

            alert(
                "No unit has been selected."
            );

            return false;
        }

        if (totalStudents === 0) {

            alert(
                "No students are registered for this unit."
            );

            return false;
        }

        const now =
            new Date();

        const date =
            now.toISOString()
                .split("T")[0];

        const startTime =
            now.toTimeString()
                .split(" ")[0];

        let endTime = null;

        if (selectedTimetable) {
            endTime =
                selectedTimetable.end_time;
        }

        try {

            const response =
                await fetch(
                    "http://localhost:5000/api/attendance/session",
                    {
                        method: "POST",
                        headers: {
                            "Content-Type":
                                "application/json"
                        },
                        body: JSON.stringify({
                            unit_id:
                                selectedUnit.id,

                            timetable_id:
                                selectedTimetable
                                    ? selectedTimetable.id
                                    : null,

                            session_date:
                                date,

                            start_time:
                                startTime,

                            end_time:
                                endTime
                        })
                    }
                );

            const data =
                await response.json();

            if (!response.ok) {

                alert(
                    data.error ||
                    "Failed to create attendance session."
                );

                return false;
            }

            sessionId =
                data.session_id;

            localStorage.setItem(
                "activeAttendanceSession",
                sessionId
            );

            return true;

        } catch (error) {

            console.error(error);

            alert(
                "Unable to connect to the attendance server."
            );

            return false;
        }
    }

    lecturerProfile.addEventListener(
        "click",
        function (event) {

            event.stopPropagation();

            profileDropdown.classList.toggle(
                "show"
            );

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

            profileDropdown.classList.remove(
                "show"
            );

        }
    );

    startAttendance.addEventListener(
        "click",
        async function () {

            if (sessionClosed ||
                sessionStarted) {
                return;
            }

            startAttendance.disabled =
                true;

            const created =
                await createSession();

            if (!created) {

                startAttendance.disabled =
                    false;

                return;
            }

            sessionStarted =
                true;

            sessionStatus.classList.remove(
                "status-ready"
            );

            sessionStatus.classList.add(
                "status-active"
            );

            sessionStatus.innerHTML =
                '<span class="status-dot"></span> Session Active';

            sessionStatusText.textContent =
                "In Progress";

            resultStatus.innerHTML =
                '<i class="fas fa-circle"></i> Session Active';

            startAttendance.innerHTML =
                '<i class="fas fa-circle"></i> Attendance Running';

            startAttendance.style.background =
                "#16a34a";

            viewAbsentees.disabled =
                false;

        }
    );

    closeAttendance.addEventListener(
        "click",
        function () {

            if (!sessionStarted) {

                alert(
                    "Start the attendance session first."
                );

                return;
            }

            if (sessionClosed) {
                return;
            }

            const confirmClose =
                confirm(
                    "Are you sure you want to close the attendance session?"
                );

            if (!confirmClose) {
                return;
            }

            sessionClosed =
                true;

            sessionStarted =
                false;

            sessionStatus.classList.remove(
                "status-active"
            );

            sessionStatus.classList.add(
                "status-closed"
            );

            sessionStatus.innerHTML =
                '<span class="status-dot"></span> Session Closed';

            sessionStatusText.textContent =
                "Closed";

            resultStatus.innerHTML =
                '<i class="fas fa-lock"></i> Session Closed';

            startAttendance.disabled =
                true;

            startAttendance.innerHTML =
                '<i class="fas fa-lock"></i> Attendance Closed';

            closeAttendance.disabled =
                true;

            updateAttendance();

        }
    );

    viewAbsentees.addEventListener(
        "click",
        function () {

            if (!sessionId) {

                alert(
                    "No attendance session is available."
                );

                return;
            }

            window.location.href =
                "absentees.html?session=" +
                encodeURIComponent(
                    sessionId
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

                if (!searchValue) {
                    return;
                }

                if (
                    selectedUnit &&
                    selectedUnit.unit_code
                        .toLowerCase()
                        .includes(searchValue)
                ) {

                    window.location.href =
                        "attendance.html?unit=" +
                        encodeURIComponent(
                            selectedUnit.unit_code
                        );

                }

            }
        );
    }

    if (todayDate) {

        const today =
            new Date();

        todayDate.textContent =
            today.toLocaleDateString(
                "en-GB",
                {
                    weekday: "long",
                    day: "numeric",
                    month: "long",
                    year: "numeric"
                }
            );

    }

    loadLecturer();

    updateAttendance();

});
setInterval(
    loadAttendanceData,
    10000
);
async function loadAttendanceData() {

    if (!sessionId) {
        return;
    }

    try {

        const response =
            await fetch(
                "http://localhost:5000/api/attendance/session/" +
                encodeURIComponent(sessionId)
            );

        if (!response.ok) {
            return;
        }

        const data =
            await response.json();

        totalStudents =
            Number(data.total_students) || 0;

        presentStudents =
            Number(data.present_students) || 0;

        updateAttendance();

    } catch (error) {

        console.error(error);

    }
}