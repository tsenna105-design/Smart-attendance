const loggedInUser = localStorage.getItem("loggedInUser");
const userRole = localStorage.getItem("userRole");

if (!loggedInUser || userRole !== "student") {
    window.location.href = "../login/login.html";
}