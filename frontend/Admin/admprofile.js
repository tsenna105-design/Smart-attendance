const adminProfile = document.getElementById("adminProfile");
const profileDropdown = document.getElementById("profileDropdown");
const todayDate = document.getElementById("todayDate");

const API_URL = "http://localhost:5000/api/admin/profile";

if (adminProfile && profileDropdown) {
    adminProfile.addEventListener("click", function (event) {
        event.stopPropagation();
        profileDropdown.classList.toggle("show");
    });

    document.addEventListener("click", function () {
        profileDropdown.classList.remove("show");
    });
}

if (todayDate) {
    todayDate.textContent = new Date().toLocaleDateString("en-KE", {
        weekday: "long",
        year: "numeric",
        month: "long",
        day: "numeric"
    });
}

async function loadAdminProfile() {
    const identityNumber = localStorage.getItem("adminIdentity");

    if (!identityNumber) {
        console.error("Admin identity not found in localStorage.");
        return;
    }

    try {
        const response = await fetch(
            `${API_URL}/${encodeURIComponent(identityNumber)}`
        );

        if (!response.ok) {
            throw new Error(`Server returned status ${response.status}`);
        }

        const admin = await response.json();

        const name = admin.full_name || "Administrator";
        const identity = admin.identity_number || identityNumber;
        const email = admin.email || "Not provided";
        const firstLetter = name.charAt(0).toUpperCase();

        const elements = {
            adminName: name,
            profileCardName: name,
            detailFullName: name,
            detailIdentity: identity,
            detailEmail: email,
            detailPhone: "Not provided",
            detailRole: "Administrator",
            detailOffice: "Administration",
            detailStatus: "Active",
            detailAccess: "Full System Access"
        };

        Object.entries(elements).forEach(function ([id, value]) {
            const element = document.getElementById(id);

            if (element) {
                element.textContent = value;
            }
        });

        document.querySelectorAll(".profile-avatar, .large-avatar")
            .forEach(function (avatar) {
                avatar.textContent = firstLetter;
            });

        console.log("Admin profile loaded successfully.");

    } catch (error) {
        console.error("Unable to load admin profile:", error);
    }
}

loadAdminProfile();