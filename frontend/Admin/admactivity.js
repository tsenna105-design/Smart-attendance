const adminProfile = document.getElementById("adminProfile");
const profileDropdown = document.getElementById("profileDropdown");
const todayDate = document.getElementById("todayDate");
const activitySearch = document.getElementById("activitySearch");
const activityFilter = document.getElementById("activityFilter");
const timeFilter = document.getElementById("timeFilter");
const activityItems = document.querySelectorAll(".activity-item");
const activityCount = document.getElementById("activityCount");
const emptyState = document.getElementById("emptyState");
const clearActivity = document.getElementById("clearActivity");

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

const today = new Date();

todayDate.textContent = today.toLocaleDateString("en-GB", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric"
});

function filterActivities() {
    const searchValue = activitySearch.value.toLowerCase().trim();
    const categoryValue = activityFilter.value;
    const timeValue = timeFilter.value;
    let visibleCount = 0;

    activityItems.forEach(function (item) {
        const text = item.textContent.toLowerCase();
        const category = item.dataset.category;
        const time = item.dataset.time;

        const matchesSearch = text.includes(searchValue);
        const matchesCategory = categoryValue === "all" || category === categoryValue;
        const matchesTime = timeValue === "all" || time === timeValue;

        if (matchesSearch && matchesCategory && matchesTime) {
            item.style.display = "flex";
            visibleCount++;
        } else {
            item.style.display = "none";
        }
    });

    activityCount.textContent = `Showing ${visibleCount} ${visibleCount === 1 ? "activity" : "activities"}`;

    if (visibleCount === 0) {
        emptyState.style.display = "block";
    } else {
        emptyState.style.display = "none";
    }
}

activitySearch.addEventListener("input", filterActivities);
activityFilter.addEventListener("change", filterActivities);
timeFilter.addEventListener("change", filterActivities);

clearActivity.addEventListener("click", function () {
    const confirmed = confirm("Are you sure you want to clear the activity list?");

    if (confirmed) {
        activityItems.forEach(function (item) {
            item.style.display = "none";
        });

        activityCount.textContent = "Showing 0 activities";
        emptyState.style.display = "block";
    }
});

document.querySelectorAll(".page-number").forEach(function (button) {
    button.addEventListener("click", function () {
        document.querySelectorAll(".page-number").forEach(function (page) {
            page.classList.remove("active");
        });

        button.classList.add("active");
    });
});

document.getElementById("previousPage").addEventListener("click", function () {
    alert("Previous page selected.");
});

document.getElementById("nextPage").addEventListener("click", function () {
    alert("Next page selected.");
});