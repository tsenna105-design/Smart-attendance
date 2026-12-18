function logout() {
    sessionStorage.removeItem("loggedInRole");
    sessionStorage.removeItem("loggedInUser");
    window.location.href = "../login/login.html";
}