
const API_URL = "http://localhost:5000/api/units";
const LECTURERS_URL = "http://localhost:5000/api/lecturers";
const UNITS_PER_PAGE = 20;

const unitTableBody = document.getElementById("unitTableBody");
const unitSearch = document.getElementById("unitSearch");
const departmentFilter = document.getElementById("departmentFilter");
const statusFilter = document.getElementById("statusFilter");
const addUnitBtn = document.getElementById("addUnitBtn");
const emptyState = document.getElementById("emptyState");
const totalUnits = document.getElementById("totalUnits");
const unitCount = document.getElementById("unitCount");
const adminProfile = document.getElementById("adminProfile");
const profileDropdown = document.getElementById("profileDropdown");
const todayDate = document.getElementById("todayDate");

let units = [];
let lecturers = [];
let currentPage = 1;

function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[char]);
}

function getUnitName(unit) {
    return unit.unit_name || unit.name || "";
}

function getUnitCode(unit) {
    return unit.unit_code || unit.code || "";
}

function getDepartment(unit) {
    return unit.department || "";
}

function showDate() {
    if (!todayDate) return;

    todayDate.textContent = new Date().toLocaleDateString("en-KE", {
        weekday: "long",
        year: "numeric",
        month: "long",
        day: "numeric"
    });
}

async function loadLecturers() {
    const response = await fetch(LECTURERS_URL);

    if (!response.ok) {
        throw new Error("Failed to load lecturers.");
    }

    const data = await response.json();

    lecturers = Array.isArray(data)
        ? data
        : Array.isArray(data.lecturers)
            ? data.lecturers
            : Array.isArray(data.data)
                ? data.data
                : [];

    return lecturers;
}

async function loadUnits() {
    try {
        const response = await fetch(API_URL);

        if (!response.ok) {
            throw new Error(`Server error: ${response.status}`);
        }

        const data = await response.json();

        units = Array.isArray(data)
            ? data
            : Array.isArray(data.units)
                ? data.units
                : Array.isArray(data.data)
                    ? data.data
                    : [];

        updateStatistics();
        displayUnits();

    } catch (error) {
        console.error("Error loading units:", error);

        units = [];

        if (unitTableBody) unitTableBody.innerHTML = "";
        if (emptyState) emptyState.style.display = "block";
        if (totalUnits) totalUnits.textContent = "0";
        if (unitCount) unitCount.textContent = "Unable to load units";

        renderPagination(0);
    }
}

function updateStatistics() {
    const cards = document.querySelectorAll(".stats-grid .stat-card");

    if (totalUnits) {
        totalUnits.textContent = units.length;
    }

    if (cards[1]) {
        cards[1].querySelector("h2").textContent =
            units.filter(unit =>
                (unit.status || "Active").toLowerCase() === "active"
            ).length;
    }

    if (cards[2]) {
        cards[2].querySelector("h2").textContent = "—";
    }

    if (cards[3]) {
        const assigned = new Set(
            units
                .filter(unit => unit.lecturer_id)
                .map(unit => unit.lecturer_id)
        );

        cards[3].querySelector("h2").textContent = assigned.size;
    }
}

function getUnitIcon(name) {
    const text = (name || "").toLowerCase();

    if (
        text.includes("math") ||
        text.includes("calculus") ||
        text.includes("statistics")
    ) {
        return "fa-calculator";
    }

    if (
        text.includes("computer") ||
        text.includes("database") ||
        text.includes("operating")
    ) {
        return "fa-code";
    }

    if (text.includes("education")) {
        return "fa-graduation-cap";
    }

    return "fa-book";
}

function getDepartmentClass(department) {
    if (!department) return "";

    return department
        .toLowerCase()
        .trim()
        .replace(/\s+/g, "-");
}

function getFilteredUnits() {
    const searchValue = unitSearch
        ? unitSearch.value.toLowerCase().trim()
        : "";

    const selectedDepartment = departmentFilter
        ? departmentFilter.value
        : "all";

    const selectedStatus = statusFilter
        ? statusFilter.value
        : "all";

    return units.filter(unit => {
        const name = getUnitName(unit).toLowerCase();
        const code = getUnitCode(unit).toLowerCase();
        const department = getDepartment(unit).toLowerCase();
        const lecturer = (unit.lecturer || "").toLowerCase();

        const matchesSearch =
            name.includes(searchValue) ||
            code.includes(searchValue) ||
            department.includes(searchValue) ||
            lecturer.includes(searchValue);

        const matchesDepartment =
            selectedDepartment === "all" ||
            getDepartmentClass(department) === selectedDepartment;

        const status = (unit.status || "active").toLowerCase();

        const matchesStatus =
            selectedStatus === "all" ||
            status === selectedStatus;

        return matchesSearch && matchesDepartment && matchesStatus;
    });
}

function displayUnits() {
    if (!unitTableBody) return;

    const filteredUnits = getFilteredUnits();

    const totalPages = Math.ceil(filteredUnits.length / UNITS_PER_PAGE);

    if (currentPage > totalPages) {
        currentPage = Math.max(1, totalPages);
    }

    const startIndex = (currentPage - 1) * UNITS_PER_PAGE;
    const endIndex = Math.min(
        startIndex + UNITS_PER_PAGE,
        filteredUnits.length
    );

    const pageUnits = filteredUnits.slice(startIndex, endIndex);

    unitTableBody.innerHTML = "";

    if (filteredUnits.length === 0) {
        if (emptyState) emptyState.style.display = "block";
    } else {
        if (emptyState) emptyState.style.display = "none";

        pageUnits.forEach(unit => {
            const name = getUnitName(unit);
            const code = getUnitCode(unit);
            const department = getDepartment(unit);
            const description = unit.description || "Academic unit";
            const lecturer = unit.lecturer || "Not Assigned";
            const students = unit.students ?? "—";
            const status = unit.status || "Active";

            const row = document.createElement("tr");

            row.innerHTML = `
                <td>
                    <div class="unit-info">
                        <div class="unit-icon blue">
                            <i class="fa-solid ${getUnitIcon(name)}"></i>
                        </div>
                        <div>
                            <strong>${escapeHTML(name || "-")}</strong>
                            <small>${escapeHTML(description)}</small>
                        </div>
                    </div>
                </td>

                <td>${escapeHTML(code || "-")}</td>
                <td>${escapeHTML(department || "-")}</td>
                <td>${escapeHTML(lecturer)}</td>
                <td>${escapeHTML(students)}</td>

                <td>
                    <span class="status ${escapeHTML(status.toLowerCase())}">
                        ${escapeHTML(status)}
                    </span>
                </td>

                <td>
                    <button class="view-btn edit-unit-btn"
                        data-id="${escapeHTML(unit.id)}"
                        title="Edit unit">
                        <i class="fa-solid fa-pen"></i>
                    </button>
                </td>
            `;

            unitTableBody.appendChild(row);
        });
    }

    if (unitCount) {
        unitCount.textContent = filteredUnits.length === 0
            ? `Showing 0 of ${units.length} units`
            : `Showing ${startIndex + 1}–${endIndex} of ${filteredUnits.length} matching units`;
    }

    renderPagination(filteredUnits.length);
}

function createPaginationContainer() {
    let pagination = document.getElementById("unitPagination");

    if (pagination) return pagination;

    const table = unitTableBody?.closest("table");

    if (!table) return null;

    pagination = document.createElement("div");
    pagination.id = "unitPagination";

    table.parentElement.insertAdjacentElement("afterend", pagination);

    pagination.style.cssText = `
        display:flex;
        align-items:center;
        justify-content:center;
        flex-wrap:wrap;
        gap:8px;
        padding:20px 10px;
        width:100%;
    `;

    return pagination;
}

function renderPagination(totalUnitsFound) {
    const pagination = createPaginationContainer();

    if (!pagination) return;

    const totalPages = Math.ceil(totalUnitsFound / UNITS_PER_PAGE);

    if (totalPages <= 1) {
        pagination.innerHTML = "";
        return;
    }

    let buttons = `
        <button class="unit-page-btn"
            data-page="${currentPage - 1}"
            ${currentPage === 1 ? "disabled" : ""}>
            Previous
        </button>
    `;

    for (let page = 1; page <= totalPages; page++) {
        if (
            page === 1 ||
            page === totalPages ||
            Math.abs(page - currentPage) <= 2
        ) {
            buttons += `
                <button class="unit-page-btn ${page === currentPage ? "active" : ""}"
                    data-page="${page}">
                    ${page}
                </button>
            `;
        } else if (
            page === currentPage - 3 ||
            page === currentPage + 3
        ) {
            buttons += `<span>...</span>`;
        }
    }

    buttons += `
        <button class="unit-page-btn"
            data-page="${currentPage + 1}"
            ${currentPage === totalPages ? "disabled" : ""}>
            Next
        </button>
    `;

    pagination.innerHTML = buttons;

    if (!document.getElementById("unitPaginationStyles")) {
        const style = document.createElement("style");
        style.id = "unitPaginationStyles";

        style.textContent = `
            #unitPagination .unit-page-btn {
                border: 1px solid #ddd;
                background: white;
                color: #333;
                padding: 9px 14px;
                border-radius: 6px;
                cursor: pointer;
                font-size: 13px;
            }

            #unitPagination .unit-page-btn.active {
                background: #d71920;
                color: white;
                border-color: #d71920;
            }

            #unitPagination .unit-page-btn:disabled {
                opacity: .4;
                cursor: not-allowed;
            }

            #unitPagination .unit-page-btn:not(:disabled):hover {
                border-color: #d71920;
            }

            #quickAddUnitBtn {
                position: fixed;
                right: 28px;
                bottom: 28px;
                z-index: 999;
                background: #d71920;
                color: white;
                border: none;
                border-radius: 30px;
                padding: 14px 22px;
                font-size: 14px;
                font-weight: 600;
                cursor: pointer;
                box-shadow: 0 4px 15px rgba(0,0,0,.2);
            }

            #quickAddUnitBtn:hover {
                background: #b9141b;
                transform: translateY(-2px);
            }

            @media(max-width:600px) {
                #quickAddUnitBtn {
                    right: 15px;
                    bottom: 15px;
                    padding: 12px 17px;
                }
            }
        `;

        document.head.appendChild(style);
    }

    pagination.querySelectorAll(".unit-page-btn").forEach(button => {
        button.addEventListener("click", () => {
            if (button.disabled) return;

            currentPage = Number(button.dataset.page);
            displayUnits();
        });
    });
}

function createQuickAddButton() {
    if (document.getElementById("quickAddUnitBtn")) return;

    const button = document.createElement("button");

    button.id = "quickAddUnitBtn";
    button.type = "button";
    button.innerHTML = '<i class="fa-solid fa-plus"></i> Add Unit';
    button.title = "Add a new academic unit";

    button.addEventListener("click", openAddUnitModal);

    document.body.appendChild(button);
}

async function openAddUnitModal() {
    try {
        await loadLecturers();
        createUnitModal();
    } catch (error) {
        console.error(error);
        alert("Could not load lecturers. Check the lecturers API.");
    }
}

function createUnitModal(unit = null) {
    const existingModal = document.getElementById("unitModal");

    if (existingModal) existingModal.remove();

    const editing = unit !== null;

    const lecturerOptions = lecturers.map(lecturer => `
        <option value="${escapeHTML(lecturer.id)}"
            ${String(lecturer.id) === String(unit?.lecturer_id) ? "selected" : ""}>
            ${escapeHTML(lecturer.name)}
            (${escapeHTML(lecturer.employee_number)})
        </option>
    `).join("");

    const modal = document.createElement("div");
    modal.id = "unitModal";

    modal.innerHTML = `
        <div class="unit-modal-overlay">
            <div class="unit-modal">

                <div class="modal-header">
                    <div>
                        <h2>${editing ? "Edit Unit" : "Add Unit"}</h2>
                        <p>${editing
                            ? "Update academic unit information."
                            : "Register a new academic unit."}</p>
                    </div>

                    <button type="button" id="closeUnitModal">
                        <i class="fa-solid fa-xmark"></i>
                    </button>
                </div>

                <form id="unitForm">

                    <div class="form-group">
                        <label>Unit Name</label>
                        <input type="text" id="unitName"
                            value="${escapeHTML(getUnitName(unit || {}))}"
                            required>
                    </div>

                    <div class="form-group">
                        <label>Unit Code</label>
                        <input type="text" id="unitCode"
                            value="${escapeHTML(getUnitCode(unit || {}))}"
                            required>
                    </div>

                    <div class="form-group">
                        <label>Department</label>
                        <input type="text" id="unitDepartment"
                            value="${escapeHTML(getDepartment(unit || {}))}">
                    </div>

                    <div class="form-group">
                        <label>Description</label>
                        <input type="text" id="unitDescription"
                            value="${escapeHTML(unit?.description || "")}">
                    </div>

                    <div class="form-group">
                        <label>Assign Lecturer</label>
                        <select id="unitLecturer">
                            <option value="">Not Assigned</option>
                            ${lecturerOptions}
                        </select>
                    </div>

                    ${editing ? `
                        <div class="form-group">
                            <label>Status</label>
                            <select id="unitStatus">
                                <option value="Active"
                                    ${(unit.status || "Active") === "Active" ? "selected" : ""}>
                                    Active
                                </option>
                                <option value="Inactive"
                                    ${unit.status === "Inactive" ? "selected" : ""}>
                                    Inactive
                                </option>
                            </select>
                        </div>
                    ` : ""}

                    <div class="modal-actions">
                        <button type="button" id="cancelUnitBtn">
                            Cancel
                        </button>

                        <button type="submit" class="save-unit-btn">
                            <i class="fa-solid fa-floppy-disk"></i>
                            ${editing ? "Update Unit" : "Save Unit"}
                        </button>
                    </div>

                </form>
            </div>
        </div>
    `;

    document.body.appendChild(modal);

    document.getElementById("closeUnitModal")
        .addEventListener("click", closeUnitModal);

    document.getElementById("cancelUnitBtn")
        .addEventListener("click", closeUnitModal);

    document.getElementById("unitForm")
        .addEventListener("submit", event => saveUnit(event, unit));
}

function closeUnitModal() {
    const modal = document.getElementById("unitModal");

    if (modal) modal.remove();
}

async function saveUnit(event, unit = null) {
    event.preventDefault();

    const name = document.getElementById("unitName").value.trim();
    const code = document.getElementById("unitCode").value.trim();
    const department = document.getElementById("unitDepartment").value.trim();
    const description = document.getElementById("unitDescription").value.trim();
    const lecturerId = document.getElementById("unitLecturer").value;
    const statusElement = document.getElementById("unitStatus");

    if (!name || !code) {
        alert("Unit name and unit code are required.");
        return;
    }

    const payload = {
        name,
        code,
        department,
        description,
        lecturer_id: lecturerId || null
    };

    if (statusElement) {
        payload.status = statusElement.value;
    }

    try {
        const response = await fetch(
            unit ? `${API_URL}/${unit.id}` : API_URL,
            {
                method: unit ? "PUT" : "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify(payload)
            }
        );

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || "Failed to save unit.");
        }

        alert(unit
            ? "Unit updated successfully."
            : "Unit added successfully.");

        closeUnitModal();

        currentPage = 1;
        await loadUnits();

    } catch (error) {
        console.error("Save unit error:", error);
        alert(error.message || "Could not connect to the server.");
    }
}

if (addUnitBtn) {
    addUnitBtn.addEventListener("click", openAddUnitModal);
}

if (unitTableBody) {
    unitTableBody.addEventListener("click", async event => {
        const button = event.target.closest(".edit-unit-btn");

        if (!button) return;

        const unit = units.find(
            item => String(item.id) === String(button.dataset.id)
        );

        if (!unit) return;

        try {
            await loadLecturers();
            createUnitModal(unit);
        } catch (error) {
            console.error(error);
            alert("Could not load lecturers. Check the lecturers API.");
        }
    });
}

if (unitSearch) {
    unitSearch.addEventListener("input", () => {
        currentPage = 1;
        displayUnits();
    });
}

if (departmentFilter) {
    departmentFilter.addEventListener("change", () => {
        currentPage = 1;
        displayUnits();
    });
}

if (statusFilter) {
    statusFilter.addEventListener("change", () => {
        currentPage = 1;
        displayUnits();
    });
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
createQuickAddButton();
loadUnits();
