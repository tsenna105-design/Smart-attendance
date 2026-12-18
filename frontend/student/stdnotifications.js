const studentProfile = document.getElementById("studentProfile");
const profileDropdown = document.getElementById("profileDropdown");
const todayDate = document.getElementById("todayDate");
const notificationFilter = document.getElementById("notificationFilter");
const markAllRead = document.getElementById("markAllRead");
const unreadCount = document.getElementById("unreadCount");
const notificationList = document.querySelector(".notification-list");
const emptyState = document.getElementById("emptyState");

const profileName = document.querySelector(".profile-info h4");
const profileRegistration = document.querySelector(".profile-info p");
const notificationBadge = document.querySelector(".notification-count");

const API_URL = "http://localhost:5000/api/notifications";

let notifications = [];

studentProfile.addEventListener("click", function (event) {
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

function formatTime(id) {
    const date = new Date(id);

    if (isNaN(date.getTime())) {
        return "Recent";
    }

    return date.toLocaleDateString("en-GB", {
        day: "numeric",
        month: "short",
        year: "numeric"
    });
}

function getNotificationType(notification) {

    const text = `${notification.title} ${notification.message}`.toLowerCase();

    if (
        text.includes("attendance") ||
        text.includes("absent") ||
        text.includes("present")
    ) {
        return "attendance";
    }

    return "general";
}

function getNotificationIcon(notification) {

    const text = `${notification.title} ${notification.message}`.toLowerCase();

    if (text.includes("warning") || text.includes("below") || text.includes("dropped")) {
        return {
            className: "warning",
            icon: "fa-triangle-exclamation"
        };
    }

    if (text.includes("updated") || text.includes("success")) {
        return {
            className: "success",
            icon: "fa-circle-check"
        };
    }

    if (text.includes("exam")) {
        return {
            className: "info",
            icon: "fa-info"
        };
    }

    return {
        className: "neutral",
        icon: "fa-calendar-check"
    };
}

function renderNotifications() {

    const selectedType = notificationFilter.value;

    const filtered = notifications.filter(function (notification) {

        const type = getNotificationType(notification);

        if (selectedType === "all") {
            return true;
        }

        if (selectedType === "unread") {
            return Number(notification.is_read) === 0;
        }

        return type === selectedType;
    });

    notificationList.innerHTML = "";

    if (filtered.length === 0) {
        emptyState.style.display = "block";
        return;
    }

    emptyState.style.display = "none";

    filtered.forEach(function (notification) {

        const type = getNotificationType(notification);
        const icon = getNotificationIcon(notification);

        const item = document.createElement("div");

        item.className = `notification-item ${Number(notification.is_read) === 0 ? "unread" : ""} ${type}-notification`;
        item.dataset.type = type;

        item.innerHTML = `
            <div class="notification-icon ${icon.className}">
                <i class="fas ${icon.icon}"></i>
            </div>

            <div class="notification-content">

                <div class="notification-title">
                    <h3>${notification.title}</h3>
                    ${Number(notification.is_read) === 0 ? '<span class="unread-dot"></span>' : ""}
                </div>

                <p>${notification.message}</p>

                <span class="notification-time">
                    <i class="fas fa-clock"></i>
                    ${formatTime(notification.id)}
                </span>

            </div>

            ${
                Number(notification.is_read) === 0
                    ? `<button class="read-button" title="Mark as read" data-id="${notification.id}">
                        <i class="fas fa-check"></i>
                    </button>`
                    : ""
            }
        `;

        notificationList.appendChild(item);
    });

    document.querySelectorAll(".read-button").forEach(function (button) {

        button.addEventListener("click", function () {
            markNotificationRead(button.dataset.id);
        });

    });
}

async function loadNotifications() {

    const registration = localStorage.getItem("studentRegistration");

    if (!registration) {
        window.location.href = "../login/login.html";
        return;
    }

    try {

        const response = await fetch(
            `${API_URL}/student/${encodeURIComponent(registration)}`
        );

        if (!response.ok) {
            throw new Error("Failed to load notifications");
        }

        const data = await response.json();

        notifications = data.notifications || [];

        profileName.textContent = data.student.name;
        profileRegistration.textContent = data.student.registration_number;

        unreadCount.textContent = data.unread;

        if (data.unread > 0) {
            notificationBadge.textContent = data.unread;
            notificationBadge.style.display = "flex";
        } else {
            notificationBadge.style.display = "none";
        }

        renderNotifications();

    } catch (error) {
        console.error(error);

        notifications = [];
        unreadCount.textContent = "0";
        notificationBadge.style.display = "none";

        renderNotifications();
    }
}

async function markNotificationRead(notificationId) {

    try {

        await fetch(
            `${API_URL}/student/${notificationId}/read`,
            {
                method: "PUT"
            }
        );

        await loadNotifications();

    } catch (error) {
        console.error(error);
    }
}

async function markAllNotificationsRead() {

    const registration = localStorage.getItem("studentRegistration");

    if (!registration) {
        return;
    }

    try {

        await fetch(
            `${API_URL}/student/${encodeURIComponent(registration)}/read-all`,
            {
                method: "PUT"
            }
        );

        await loadNotifications();

    } catch (error) {
        console.error(error);
    }
}

markAllRead.addEventListener("click", function () {
    markAllNotificationsRead();
});

notificationFilter.addEventListener("change", function () {
    renderNotifications();
});

loadNotifications();

setInterval(loadNotifications, 10000);