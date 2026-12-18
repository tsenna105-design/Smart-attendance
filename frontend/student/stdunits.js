
document.addEventListener("DOMContentLoaded", () => {
    const API = "http://localhost:5000/api/enrolments";
    const token = localStorage.getItem("authToken");

    const enrolledContainer = document.getElementById("enrolledUnits");
    const availableContainer = document.getElementById("availableUnits");
    const enrolledCount = document.getElementById("enrolledCount");
    const availableCount = document.getElementById("availableCount");
    const searchInput = document.getElementById("unitSearch");
    const message = document.getElementById("message");
    const studentName = document.getElementById("studentName");

    let enrolledUnits = [];
    let availableUnits = [];

    if (!token) {
        window.location.href = "../login/login.html";
        return;
    }

    function showMessage(text, type) {
        message.textContent = text;
        message.className = "message " + type;
    }

    async function apiRequest(url, options = {}) {
        const response = await fetch(url, {
            ...options,
            headers: {
                Authorization: `Bearer ${token}`,
                "Content-Type": "application/json",
                ...(options.headers || {})
            }
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.error || data.message || "Request failed");
        }

        return data;
    }

    function createUnitCard(unit, enrolled) {
        const card = document.createElement("div");
        card.className = "unit-card";

        const title = document.createElement("h3");
        title.textContent = `${unit.unit_code} - ${unit.unit_name}`;

        const department = document.createElement("p");
        department.textContent = `Department: ${unit.department || "Not specified"}`;

        const button = document.createElement("button");
        button.className = enrolled
            ? "unit-button drop-button"
            : "unit-button";

        button.textContent = enrolled ? "Drop Unit" : "Enrol in Unit";

        button.addEventListener("click", () => {
            if (enrolled) {
                dropUnit(unit.unit_id);
            } else {
                enrolUnit(unit.id);
            }
        });

        card.append(title, department, button);

        return card;
    }

    function renderEnrolledUnits() {
        enrolledContainer.replaceChildren();

        enrolledCount.textContent = enrolledUnits.length;

        if (enrolledUnits.length === 0) {
            enrolledContainer.innerHTML =
                '<p class="empty">You have not enrolled in any units yet.</p>';
            return;
        }

        enrolledUnits.forEach(unit => {
            enrolledContainer.appendChild(
                createUnitCard(unit, true)
            );
        });
    }

    function renderAvailableUnits() {
        availableContainer.replaceChildren();

        const search = searchInput.value.trim().toLowerCase();

        const filteredUnits = availableUnits.filter(unit =>
            unit.unit_code.toLowerCase().includes(search) ||
            unit.unit_name.toLowerCase().includes(search) ||
            (unit.department || "").toLowerCase().includes(search)
        );

        availableCount.textContent = availableUnits.length;

        if (filteredUnits.length === 0) {
            availableContainer.innerHTML =
                '<p class="empty">No available units found.</p>';
            return;
        }

        filteredUnits.forEach(unit => {
            availableContainer.appendChild(
                createUnitCard(unit, false)
            );
        });
    }

    async function loadUnits() {
        enrolledContainer.innerHTML =
            '<p class="loading">Loading enrolled units...</p>';

        availableContainer.innerHTML =
            '<p class="loading">Loading available units...</p>';

        try {
            const [enrolled, available] = await Promise.all([
                apiRequest(`${API}/my-units`),
                apiRequest(`${API}/available-units`)
            ]);

            enrolledUnits = enrolled;
            availableUnits = available;

            renderEnrolledUnits();
            renderAvailableUnits();

        } catch (error) {
            enrolledContainer.innerHTML =
                '<p class="empty">Failed to load enrolled units.</p>';

            availableContainer.innerHTML =
                '<p class="empty">Failed to load available units.</p>';

            showMessage(error.message, "error");
        }
    }

    async function enrolUnit(unitId) {
        try {
            const result = await apiRequest(API, {
                method: "POST",
                body: JSON.stringify({
                    unit_id: unitId
                })
            });

            showMessage(result.message, "success");
            await loadUnits();

        } catch (error) {
            showMessage(error.message, "error");
        }
    }

    async function dropUnit(unitId) {
        if (!confirm("Are you sure you want to drop this unit?")) {
            return;
        }

        try {
            const result = await apiRequest(`${API}/${unitId}`, {
                method: "DELETE"
            });

            showMessage(result.message, "success");
            await loadUnits();

        } catch (error) {
            showMessage(error.message, "error");
        }
    }

    searchInput.addEventListener("input", renderAvailableUnits);

    const loggedInUser = localStorage.getItem("loggedInUser");

    if (loggedInUser) {
        try {
            const user = JSON.parse(loggedInUser);
            studentName.textContent =
                user.full_name || user.name || "Student";
        } catch {
            studentName.textContent = loggedInUser;
        }
    }

    loadUnits();
});
