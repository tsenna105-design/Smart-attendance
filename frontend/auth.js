const loggedInUser = localStorage.getItem("loggedInUser");
const userRole = localStorage.getItem("userRole");

if (!loggedInUser || userRole !== "lecturer") {
    window.location.href = "../login/login.html";
}