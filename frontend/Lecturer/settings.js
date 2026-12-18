const lecturerProfile = document.getElementById("lecturerProfile");
const profileDropdown = document.getElementById("profileDropdown");

const changePhoto = document.getElementById("changePhoto");
const changePassword = document.getElementById("changePassword");
const darkMode = document.getElementById("darkMode");
const logout = document.getElementById("logout");

lecturerProfile.addEventListener("click", function (event) {
    event.stopPropagation();

    profileDropdown.classList.toggle("show");
});

document.addEventListener("click", function () {
    profileDropdown.classList.remove("show");
});

profileDropdown.addEventListener("click", function (event) {
    event.stopPropagation();
});

changePhoto.addEventListener("click", function () {
    const input = document.createElement("input");

    input.type = "file";
    input.accept = "image/*";

    input.click();

    input.addEventListener("change", function () {
        const file = input.files[0];

        if (file) {
            const imageUrl = URL.createObjectURL(file);

            document.querySelector(".settings-profile-image").innerHTML =
                `<img src="${imageUrl}" alt="Profile Photo">`;

            document.querySelector(".profile-image").innerHTML =
                `<img src="${imageUrl}" alt="Profile Photo">`;

            alert("Profile photo updated successfully!");
        }
    });
});

changePassword.addEventListener("click", function () {
    const currentPassword = prompt("Enter your current password:");

    if (!currentPassword) {
        return;
    }

    const newPassword = prompt("Enter your new password:");

    if (!newPassword) {
        return;
    }

    const confirmPassword = prompt("Confirm your new password:");

    if (newPassword !== confirmPassword) {
        alert("Passwords do not match.");
        return;
    }

    if (newPassword.length < 6) {
        alert("Password must be at least 6 characters.");
        return;
    }

    alert("Password changed successfully!");
});

darkMode.addEventListener("change", function () {
    document.body.classList.toggle("dark-mode", darkMode.checked);
});

logout.addEventListener("click", function () {
    const confirmLogout = confirm("Are you sure you want to logout?");

    if (confirmLogout) {
        window.location.href = "login.html";
    }
});