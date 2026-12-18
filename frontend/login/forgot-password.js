
document.addEventListener("DOMContentLoaded", () => {
    const role = document.getElementById("role");
    const identifier = document.getElementById("identifier");
    const identifierLabel = document.getElementById("identifierLabel");
    const recoveryForm = document.getElementById("recoveryForm");
    const formMessage = document.getElementById("formMessage");

    const API_URL = "http://localhost:5000/api/auth";

    role.addEventListener("change", () => {
        if (role.value === "student") {
            identifierLabel.textContent = "Registration Number";
            identifier.placeholder = "Enter your registration number";
        } else if (role.value === "lecturer") {
            identifierLabel.textContent = "Employee Number";
            identifier.placeholder = "Enter your employee number";
        } else if (role.value === "admin") {
            identifierLabel.textContent = "Admin Identity Number";
            identifier.placeholder = "Enter your admin identity number";
        }

        identifier.value = "";
        formMessage.textContent = "";
    });

    recoveryForm.addEventListener("submit", async (event) => {
        event.preventDefault();

        formMessage.textContent = "";
        formMessage.style.color = "";

        if (!role.value) {
            formMessage.textContent = "Please select your account type.";
            formMessage.style.color = "#d71920";
            return;
        }

        if (!identifier.value.trim()) {
            formMessage.textContent = "Please enter your identification number.";
            formMessage.style.color = "#d71920";
            identifier.focus();
            return;
        }

        const recoveryData = {
            role: role.value,
            identifier: identifier.value.trim()
        };

        try {
            formMessage.textContent = "Checking your account...";
            formMessage.style.color = "#555";

            const response = await fetch(`${API_URL}/check-account`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify(recoveryData)
            });

            const result = await response.json();

            if (!response.ok) {
                formMessage.textContent = result.message || "Account not found.";
                formMessage.style.color = "#d71920";
                return;
            }

            sessionStorage.setItem(
                "passwordRecovery",
                JSON.stringify(recoveryData)
            );

            window.location.href = "verify-code.html";

        } catch (error) {
            formMessage.textContent = "Unable to connect to the server. Please try again.";
            formMessage.style.color = "#d71920";
        }
    });
});
