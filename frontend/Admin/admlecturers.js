const API_URL = "http://localhost:5000/api/lecturers";

const lecturerTableBody = document.getElementById("lecturerTableBody");
const lecturerSearch = document.getElementById("lecturerSearch");
const departmentFilter = document.getElementById("departmentFilter");
const statusFilter = document.getElementById("statusFilter");
const addLecturerBtn = document.getElementById("addLecturerBtn");
const emptyState = document.getElementById("emptyState");
const adminProfile = document.getElementById("adminProfile");
const profileDropdown = document.getElementById("profileDropdown");
const todayDate = document.getElementById("todayDate");
const totalLecturers = document.getElementById("totalLecturers");
const lecturerCount = document.getElementById("lecturerCount");

let lecturers = [];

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

async function loadLecturers() {
    try {
        const response = await fetch(API_URL);

        if (!response.ok) {
            throw new Error("Failed to load lecturers");
        }

        lecturers = await response.json();

        updateTotalLecturers();
        displayLecturers();

    } catch (error) {
        console.error("Error loading lecturers:", error);

        lecturerTableBody.innerHTML = "";
        emptyState.style.display = "block";

        if (totalLecturers) {
            totalLecturers.textContent = "0";
        }

        if (lecturerCount) {
            lecturerCount.textContent = "Unable to load lecturers";
        }
    }
}

function updateTotalLecturers() {
    if (totalLecturers) {
        totalLecturers.textContent = lecturers.length.toLocaleString();
    }
}

function getInitials(name) {
    if (!name) return "L";

    return name
        .trim()
        .split(/\s+/)
        .map(word => word.charAt(0))
        .join("")
        .substring(0, 2)
        .toUpperCase();
}

function getDepartmentClass(department) {
    if (!department) return "";

    return department
        .toLowerCase()
        .trim()
        .replace(/\s+/g, "-");
}

function displayLecturers() {
    const searchValue = lecturerSearch
        ? lecturerSearch.value.toLowerCase().trim()
        : "";

    const selectedDepartment = departmentFilter
        ? departmentFilter.value
        : "all";

    let filteredLecturers = lecturers.filter(lecturer => {

        const name = (lecturer.name || "").toLowerCase();

        const employeeNumber =
            (lecturer.employee_number || "").toLowerCase();

        const department =
            (lecturer.department || "").toLowerCase();

        const matchesSearch =
            name.includes(searchValue) ||
            employeeNumber.includes(searchValue);

        let matchesDepartment = true;

        if (selectedDepartment !== "all") {
            matchesDepartment =
                getDepartmentClass(department) === selectedDepartment;
        }

        return matchesSearch && matchesDepartment;
    });

    lecturerTableBody.innerHTML = "";

    if (filteredLecturers.length === 0) {
        emptyState.style.display = "block";
    } else {
        emptyState.style.display = "none";

        filteredLecturers.forEach(lecturer => {

            const row = document.createElement("tr");

            row.innerHTML = `
                <td>
                    <div class="lecturer-info">
                        <div class="lecturer-avatar">
                            ${getInitials(lecturer.name)}
                        </div>

                        <div>
                            <strong>${lecturer.name}</strong>
                            <small>${lecturer.email || "No email"}</small>
                        </div>
                    </div>
                </td>

                <td>${lecturer.employee_number}</td>

                <td>${lecturer.department || "-"}</td>

                <td>—</td>

                <td>—</td>

                <td>
                    <span class="status active">
                        Active
                    </span>
                </td>

                <td>
                    <button
                        class="view-btn"
                        data-lecturer="${lecturer.name}"
                    >
                        <i class="fa-solid fa-eye"></i>
                    </button>
                </td>
            `;

            lecturerTableBody.appendChild(row);
        });
    }

    if (lecturerCount) {
        lecturerCount.textContent =
            `Showing ${filteredLecturers.length} of ${lecturers.length} lecturers`;
    }
}

function createLecturerModal() {
    const existingModal = document.getElementById("lecturerModal");

    if (existingModal) {
        existingModal.remove();
    }

    const modal = document.createElement("div");

    modal.id = "lecturerModal";

    modal.innerHTML = `
        <div class="lecturer-modal-overlay">

            <div class="lecturer-modal">

                <div class="modal-header">

                    <div>
                        <h2>Add Lecturer</h2>
                        <p>Register a new lecturer in the system.</p>
                    </div>

                    <button type="button" id="closeLecturerModal">
                        <i class="fa-solid fa-xmark"></i>
                    </button>

                </div>

                <form id="lecturerForm">

                    <div class="form-group">
                        <label>Employee Number</label>
                        <input
                            type="text"
                            id="employeeNumber"
                            required
                        >
                    </div>

                    <div class="form-group">
                        <label>Lecturer Name</label>
                        <input
                            type="text"
                            id="lecturerName"
                            required
                        >
                    </div>

                    <div class="form-group">
                        <label>Email</label>
                        <input
                            type="email"
                            id="lecturerEmail"
                        >
                    </div>

                    <div class="form-group">
                        <label>Phone</label>
                        <input
                            type="text"
                            id="lecturerPhone"
                        >
                    </div>

                    <div class="form-group">
                        <label>Department</label>
                        <input
                            type="text"
                            id="lecturerDepartment"
                        >
                    </div>

                    <div class="form-group">
                        <label>Password</label>
                        <input
                            type="password"
                            id="lecturerPassword"
                            required
                        >
                    </div>

                    <div class="modal-actions">

                        <button
                            type="button"
                            id="cancelLecturerBtn"
                        >
                            Cancel
                        </button>

                        <button
                            type="submit"
                            class="save-lecturer-btn"
                        >
                            <i class="fa-solid fa-user-plus"></i>
                            Save Lecturer
                        </button>

                    </div>

                </form>

            </div>

        </div>
    `;

    document.body.appendChild(modal);

    document
        .getElementById("closeLecturerModal")
        .addEventListener("click", closeLecturerModal);

    document
        .getElementById("cancelLecturerBtn")
        .addEventListener("click", closeLecturerModal);

    document
        .getElementById("lecturerForm")
        .addEventListener("submit", addLecturer);
}

function closeLecturerModal() {
    const modal = document.getElementById("lecturerModal");

    if (modal) {
        modal.remove();
    }
}

async function addLecturer(event) {
    event.preventDefault();

    const employeeNumber =
        document.getElementById("employeeNumber").value.trim();

    const name =
        document.getElementById("lecturerName").value.trim();

    const email =
        document.getElementById("lecturerEmail").value.trim();

    const phone =
        document.getElementById("lecturerPhone").value.trim();

    const department =
        document.getElementById("lecturerDepartment").value.trim();

    const password =
        document.getElementById("lecturerPassword").value;

    if (!employeeNumber || !name || !password) {
        alert("Employee number, name and password are required.");
        return;
    }

    try {
        const response = await fetch(API_URL, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                employee_number: employeeNumber,
                name: name,
                email: email,
                phone: phone,
                department: department,
                password: password
            })
        });

        const data = await response.json();

        if (!response.ok) {
            alert(data.message || "Failed to add lecturer.");
            return;
        }

        alert("Lecturer added successfully.");

        closeLecturerModal();

        await loadLecturers();

    } catch (error) {
        console.error("Error adding lecturer:", error);
        alert("Could not connect to the server.");
    }
}

if (addLecturerBtn) {
    addLecturerBtn.addEventListener("click", createLecturerModal);
}

if (lecturerSearch) {
    lecturerSearch.addEventListener("input", displayLecturers);
}

if (departmentFilter) {
    departmentFilter.addEventListener("change", displayLecturers);
}

if (statusFilter) {
    statusFilter.addEventListener("change", displayLecturers);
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
loadLecturers();