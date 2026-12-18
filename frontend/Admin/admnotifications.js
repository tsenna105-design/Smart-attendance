const API_URL = "http://localhost:5000/api/notifications";

const adminProfile = document.getElementById("adminProfile");
const profileDropdown = document.getElementById("profileDropdown");
const todayDate = document.getElementById("todayDate");

const notificationFilter = document.getElementById("notificationFilter");
const notificationList = document.getElementById("notificationList");
const emptyState = document.getElementById("emptyState");

const totalCount = document.getElementById("totalCount");
const unreadCount = document.getElementById("unreadCount");
const notificationBadge = document.getElementById("notificationBadge");

const markAllRead = document.getElementById("markAllRead");

let notifications = [];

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

    const today = new Date();

    if (todayDate) {
        todayDate.textContent = today.toLocaleDateString("en-GB", {
            weekday: "long",
            day: "numeric",
            month: "long",
            year: "numeric"
        });
    }
}

async function loadNotifications() {

    try {

        const response = await fetch(API_URL);

        if (!response.ok) {
            throw new Error("Failed to load notifications");
        }

        notifications = await response.json();

        updateCounts();
        displayNotifications();

    } catch (error) {

        console.error("Error loading notifications:", error);

        notifications = [];

        updateCounts();
        displayNotifications();
    }
}

function updateCounts() {

    const total = notifications.length;

    const unread = notifications.filter(function (notification) {
        return Number(notification.is_read) === 0;
    }).length;

    if (totalCount) {
        totalCount.textContent = total;
    }

    if (unreadCount) {
        unreadCount.textContent = unread;
    }

    if (notificationBadge) {
        notificationBadge.textContent = unread;
    }
}

function getIcon(category) {

    if (category === "students") {
        return "fa-user-plus";
    }

    if (category === "attendance") {
        return "fa-fingerprint";
    }

    if (category === "timetable") {
        return "fa-calendar-days";
    }

    if (category === "system") {
        return "fa-server";
    }

    return "fa-bell";
}

function getIconClass(category) {

    if (category === "students") {
        return "blue";
    }

    if (category === "attendance") {
        return "green";
    }

    if (category === "timetable") {
        return "purple";
    }

    if (category === "system") {
        return "red";
    }

    return "blue";
}

function displayNotifications() {

    if (!notificationList) {
        return;
    }

    const selectedFilter =
        notificationFilter
            ? notificationFilter.value
            : "all";

    const filteredNotifications =
        notifications.filter(function (notification) {

            if (selectedFilter === "all") {
                return true;
            }

            if (selectedFilter === "unread") {
                return Number(notification.is_read) === 0;
            }

            return notification.category === selectedFilter;
        });

    notificationList.innerHTML = "";

    if (filteredNotifications.length === 0) {

        if (emptyState) {
            emptyState.style.display = "block";
        }

        return;
    }

    if (emptyState) {
        emptyState.style.display = "none";
    }

    filteredNotifications.forEach(function (notification) {

        const item = document.createElement("div");

        item.className =
            Number(notification.is_read) === 0
                ? "notification-item unread"
                : "notification-item";

        item.dataset.category =
            notification.category || "system";

        const icon =
            getIcon(notification.category);

        const iconClass =
            getIconClass(notification.category);

        item.innerHTML = `
            <div class="notification-icon ${iconClass}">
                <i class="fa-solid ${icon}"></i>
            </div>

            <div class="notification-content">
                <strong>${notification.title || "Notification"}</strong>

                <p>${notification.message || ""}</p>

                <small>
                    ${formatDate(notification.created_at)}
                </small>
            </div>

            <button
                class="read-btn"
                title="Mark as read"
                data-id="${notification.id}">
                <i class="fa-solid fa-check"></i>
            </button>
        `;

        notificationList.appendChild(item);
    });

    addReadButtons();
}

function addReadButtons() {

    document.querySelectorAll(".read-btn").forEach(function (button) {

        button.addEventListener("click", function () {

            const id = button.dataset.id;

            markAsRead(id);
        });
    });
}

async function markAsRead(id) {

    try {

        const response = await fetch(
            `${API_URL}/${id}/read`,
            {
                method: "PUT"
            }
        );

        if (!response.ok) {
            throw new Error("Failed to mark notification as read");
        }

        const notification =
            notifications.find(function (item) {
                return String(item.id) === String(id);
            });

        if (notification) {
            notification.is_read = 1;
        }

        updateCounts();
        displayNotifications();

    } catch (error) {

        console.error(
            "Error marking notification as read:",
            error
        );
    }
}

async function markAllNotificationsRead() {

    try {

        const response = await fetch(
            `${API_URL}/read-all`,
            {
                method: "PUT"
            }
        );

        if (!response.ok) {
            throw new Error("Failed to mark all notifications as read");
        }

        notifications.forEach(function (notification) {
            notification.is_read = 1;
        });

        updateCounts();
        displayNotifications();

    } catch (error) {

        console.error(
            "Error marking all notifications as read:",
            error
        );
    }
}

function formatDate(date) {

    if (!date) {
        return "";
    }

    const notificationDate = new Date(date);
    const now = new Date();

    const seconds =
        Math.floor(
            (now - notificationDate) / 1000
        );

    if (seconds < 60) {
        return "Just now";
    }

    if (seconds < 3600) {
        return `${Math.floor(seconds / 60)} minutes ago`;
    }

    if (seconds < 86400) {
        return `${Math.floor(seconds / 3600)} hours ago`;
    }

    if (seconds < 172800) {
        return "Yesterday";
    }

    return notificationDate.toLocaleDateString("en-GB", {
        day: "numeric",
        month: "short",
        year: "numeric"
    });
}

if (notificationFilter) {
    notificationFilter.addEventListener(
        "change",
        displayNotifications
    );
}

if (markAllRead) {
    markAllRead.addEventListener(
        "click",
        markAllNotificationsRead
    );
}

showDate();
loadNotifications();