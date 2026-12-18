function logout() {
    localStorage.removeItem("loggedInUser");
    localStorage.removeItem("userRole");
    localStorage.removeItem("studentRegistration");

    sessionStorage.clear();

    window.location.href = "../login/login.html";
}