document.addEventListener("DOMContentLoaded", function () {

    const lecturerProfile =
        document.getElementById("lecturerProfile");

    const profileDropdown =
        document.getElementById("profileDropdown");

    const backAttendance =
        document.getElementById("backAttendance");

    const studentSearch =
        document.getElementById("studentSearch");

    const absenteesTable =
        document.getElementById("absenteesTable");

    const totalStudents =
        document.getElementById("totalStudents");

    const presentStudents =
        document.getElementById("presentStudents");

    const absentStudents =
        document.getElementById("absentStudents");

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

    const params =
        new URLSearchParams(
            window.location.search
        );

    const sessionId =
        params.get("session");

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

            if (profileName) {

                profileName.textContent =
                    data.name;

            }

        } catch (error) {

            console.error(error);

        }
    }

    function showMessage(message) {

        absenteesTable.innerHTML = `
            <tr>
                <td colspan="4">${message}</td>
            </tr>
        `;

    }

    async function loadAttendance() {

        if (!sessionId) {

            showMessage(
                "No attendance session selected."
            );

            totalStudents.textContent = "0";
            presentStudents.textContent = "0";
            absentStudents.textContent = "0";

            return;
        }

        try {

            const response =
                await fetch(
                    "http://localhost:5000/api/attendance/session/" +
                    encodeURIComponent(sessionId) +
                    "/absentees"
                );

            if (!response.ok) {

                throw new Error(
                    "Failed to load attendance"
                );

            }

            const absentees =
                await response.json();

            renderAbsentees(absentees);

            await loadSessionSummary();

        } catch (error) {

            console.error(error);

            showMessage(
                "Unable to load attendance records."
            );

        }
    }

    async function loadSessionSummary() {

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

            totalStudents.textContent =
                data.total_students || 0;

            presentStudents.textContent =
                data.present_students || 0;

            absentStudents.textContent =
                data.absent_students || 0;

        } catch (error) {

            console.error(error);

        }
    }

    function renderAbsentees(absentees) {

        absenteesTable.innerHTML = "";

        if (absentees.length === 0) {

            showMessage(
                "No absent students recorded."
            );

            absentStudents.textContent =
                "0";

            return;
        }

        absentees.forEach(
            function (student, index) {

                const row =
                    document.createElement("tr");

                row.innerHTML = `
                    <td>${index + 1}</td>
                    <td>${student.registration_number}</td>
                    <td>${student.name}</td>
                    <td>
                        <span class="status absent">
                            Absent
                        </span>
                    </td>
                `;

                absenteesTable.appendChild(row);

            }
        );

        absentStudents.textContent =
            absentees.length;

    }

    backAttendance.addEventListener(
        "click",
        function () {

            if (sessionId) {

                window.location.href =
                    "attendance.html?session=" +
                    encodeURIComponent(
                        sessionId
                    );

            } else {

                window.location.href =
                    "attendance.html";

            }

        }
    );

    studentSearch.addEventListener(
        "input",
        function () {

            const searchValue =
                studentSearch.value
                    .toLowerCase()
                    .trim();

            const rows =
                absenteesTable.querySelectorAll(
                    "tr"
                );

            rows.forEach(
                function (row) {

                    const rowText =
                        row.textContent
                            .toLowerCase();

                    row.style.display =
                        rowText.includes(
                            searchValue
                        )
                            ? ""
                            : "none";

                }
            );

        }
    );

    loadLecturer();
    loadAttendance();

    setInterval(
        loadAttendance,
        10000
    );

});