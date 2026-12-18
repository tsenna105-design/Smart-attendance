const loginForm = document.getElementById("loginForm");
const role = document.getElementById("role");
const userId = document.getElementById("userId");
const userIdLabel = document.getElementById("userIdLabel");
const password = document.getElementById("password");
const showPassword = document.getElementById("showPassword");
const loginMessage = document.getElementById("loginMessage");

role.addEventListener("change", () => {
    if (role.value === "student") {
        userIdLabel.textContent = "Registration Number";
        userId.placeholder = "Enter your registration number";
    } else if (role.value === "lecturer") {
        userIdLabel.textContent = "Employee Number";
        userId.placeholder = "Enter your employee number";
    } else if (role.value === "admin") {
        userIdLabel.textContent = "Identity Number";
        userId.placeholder = "Enter your identity number";
    }
});

showPassword.addEventListener("click", () => {
    if (password.type === "password") {
        password.type = "text";
        showPassword.innerHTML = '<i class="fas fa-eye-slash"></i>';
    } else {
        password.type = "password";
        showPassword.innerHTML = '<i class="fas fa-eye"></i>';
    }
});

loginForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    loginMessage.textContent = "";

    const selectedRole = role.value;
    const identifier = userId.value.trim();
    const enteredPassword = password.value;

    if (!selectedRole || !identifier || !enteredPassword) {
        loginMessage.textContent = "Please fill in all fields.";
        return;
    }

    try {
        const response = await fetch("http://localhost:5000/api/auth/login", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                role: selectedRole,
                identifier: identifier,
                password: enteredPassword
            })
        });

        const data = await response.json();

        if (!response.ok) {
            loginMessage.textContent = data.error || "Login failed.";
            return;
        }

        localStorage.setItem("loggedInUser", JSON.stringify(data.user));
        localStorage.setItem("userRole", data.role);

        if (data.role === "admin") {
            window.location.href = "../Admin/admhome.html";
        }

        if (data.role === "lecturer") {
            window.location.href = "../Lecturer/home.html";
        }

        if (data.role === "student") {
            localStorage.setItem(
                "studentRegistration",
                data.user.registration_number
            );

            window.location.href = "../student/stdhome.html";
        }

    } catch (error) {
        loginMessage.textContent = "Unable to connect to the server.";
    }
});