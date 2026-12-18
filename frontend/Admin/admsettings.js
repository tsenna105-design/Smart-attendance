const adminProfile = document.getElementById("adminProfile");
const profileDropdown = document.getElementById("profileDropdown");
const todayDate = document.getElementById("todayDate");

const photoInput = document.getElementById("photoInput");
const photoPreview = document.getElementById("photoPreview");

const passwordForm = document.getElementById("passwordForm");
const formMessage = document.getElementById("formMessage");

const API_URL = "http://localhost:5000/api/admin";

const identityNumber = localStorage.getItem("adminIdentity");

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

todayDate.textContent = new Date().toLocaleDateString("en-GB", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric"
});

document.querySelectorAll(".toggle-password").forEach(function (button) {
    button.addEventListener("click", function () {
        const input = document.getElementById(button.dataset.target);
        const icon = button.querySelector("i");

        if (input.type === "password") {
            input.type = "text";
            icon.classList.remove("fa-eye");
            icon.classList.add("fa-eye-slash");
        } else {
            input.type = "password";
            icon.classList.remove("fa-eye-slash");
            icon.classList.add("fa-eye");
        }
    });
});

async function loadAdminSettings() {
    if (!identityNumber) {
        console.error("Admin identity not found");
        return;
    }

    try {
        const response = await fetch(
            `${API_URL}/settings/${encodeURIComponent(identityNumber)}`
        );

        if (!response.ok) {
            throw new Error("Failed to load admin settings");
        }

        const admin = await response.json();

        const profileName = document.querySelector(".photo-info h3");
        const accountDetails = document.querySelectorAll(".account-item strong");

        if (profileName) {
            profileName.textContent = admin.name;
        }

        if (accountDetails.length >= 4) {
            accountDetails[0].textContent = admin.name;
            accountDetails[1].textContent = admin.identity_number;
            accountDetails[2].textContent = admin.email || "Not provided";
            accountDetails[3].textContent = "Administrator";
        }

        const firstLetter = admin.name
            ? admin.name.charAt(0).toUpperCase()
            : "A";

        photoPreview.textContent = firstLetter;

        document.querySelectorAll(".profile-avatar").forEach(function (avatar) {
            avatar.textContent = firstLetter;
        });

        const topName = document.querySelector(".profile-info strong");

        if (topName) {
            topName.textContent = admin.name;
        }

    } catch (error) {
        console.error("Settings error:", error);
    }
}

photoInput.addEventListener("change", function () {
    const file = photoInput.files[0];

    if (!file) {
        return;
    }

    if (!file.type.startsWith("image/")) {
        alert("Please select an image file.");
        photoInput.value = "";
        return;
    }

    const reader = new FileReader();

    reader.onload = function (event) {
        photoPreview.innerHTML =
            `<img src="${event.target.result}" alt="Profile Photo">`;
    };

    reader.readAsDataURL(file);
});

passwordForm.addEventListener("submit", async function (event) {
    event.preventDefault();

    const currentPassword =
        document.getElementById("currentPassword").value;

    const newPassword =
        document.getElementById("newPassword").value;

    const confirmPassword =
        document.getElementById("confirmPassword").value;

    formMessage.textContent = "";

    if (!identityNumber) {
        formMessage.textContent = "Admin identity not found.";
        formMessage.style.color = "#dc2626";
        return;
    }

    if (currentPassword === "") {
        formMessage.textContent = "Enter your current password.";
        formMessage.style.color = "#dc2626";
        return;
    }

    if (newPassword.length < 8) {
        formMessage.textContent =
            "New password must contain at least 8 characters.";
        formMessage.style.color = "#dc2626";
        return;
    }

    if (!/[A-Z]/.test(newPassword) ||
        !/[a-z]/.test(newPassword)) {
        formMessage.textContent =
            "Password must contain uppercase and lowercase letters.";
        formMessage.style.color = "#dc2626";
        return;
    }

    if (!/[0-9]/.test(newPassword)) {
        formMessage.textContent =
            "Password must contain at least one number.";
        formMessage.style.color = "#dc2626";
        return;
    }

    if (newPassword !== confirmPassword) {
        formMessage.textContent = "New passwords do not match.";
        formMessage.style.color = "#dc2626";
        return;
    }

    try {
        const response = await fetch(`${API_URL}/password`, {
            method: "PUT",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                identity_number: identityNumber,
                current_password: currentPassword,
                new_password: newPassword
            })
        });

        const data = await response.json();

        if (!response.ok) {
            formMessage.textContent =
                data.message || "Failed to update password.";
            formMessage.style.color = "#dc2626";
            return;
        }

        formMessage.textContent = data.message;
        formMessage.style.color = "#21be5b";

        passwordForm.reset();

    } catch (error) {
        console.error(error);

        formMessage.textContent =
            "Could not connect to the server.";
        formMessage.style.color = "#dc2626";
    }
});

loadAdminSettings();