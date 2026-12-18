const lecturerProfile = document.getElementById("lecturerProfile");
const profileDropdown = document.getElementById("profileDropdown");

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