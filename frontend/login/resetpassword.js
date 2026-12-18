document.addEventListener("DOMContentLoaded", () => {
    const newPassword = document.getElementById("newPassword");
    const confirmPassword = document.getElementById("confirmPassword");
    const resetForm = document.getElementById("resetForm");
    const showNewPassword = document.getElementById("showNewPassword");
    const showConfirmPassword = document.getElementById("showConfirmPassword");

    const lengthRequirement = document.getElementById("length");
    const uppercaseRequirement = document.getElementById("uppercase");
    const numberRequirement = document.getElementById("number");
    const specialRequirement = document.getElementById("special");

    const passwordMatch = document.getElementById("passwordMatch");
    const formMessage = document.getElementById("formMessage");
    const resetButton = resetForm.querySelector('button[type="submit"]');

    const API_URL = "http://localhost:5000/api/auth";
    const resetToken = sessionStorage.getItem("resetToken");

    if (!resetToken) {
        window.location.href = "forgot-password.html";
        return;
    }

    function togglePassword(button, input) {
        button.addEventListener("click", () => {
            const isPassword = input.type === "password";
            input.type = isPassword ? "text" : "password";
            button.innerHTML = isPassword
                ? '<i class="fas fa-eye-slash"></i>'
                : '<i class="fas fa-eye"></i>';
        });
    }

    togglePassword(showNewPassword, newPassword);
    togglePassword(showConfirmPassword, confirmPassword);

    function updateRequirement(element, valid) {
        element.classList.toggle("valid", valid);
        element.classList.toggle("invalid", !valid);
        element.querySelector("i").className =
            valid ? "fas fa-check" : "fas fa-circle";
    }

    function validatePassword() {
        const password = newPassword.value;

        const checks = {
            length: password.length >= 8,
            uppercase: /[A-Z]/.test(password),
            number: /[0-9]/.test(password),
            special: /[^A-Za-z0-9]/.test(password)
        };

        updateRequirement(lengthRequirement, checks.length);
        updateRequirement(uppercaseRequirement, checks.uppercase);
        updateRequirement(numberRequirement, checks.number);
        updateRequirement(specialRequirement, checks.special);

        return Object.values(checks).every(Boolean);
    }

    function checkPasswordMatch() {
        if (!confirmPassword.value) {
            passwordMatch.textContent = "";
            return false;
        }

        const matches = newPassword.value === confirmPassword.value;

        passwordMatch.textContent = matches
            ? "Passwords match."
            : "Passwords do not match.";

        passwordMatch.className = matches
            ? "password-match match"
            : "password-match no-match";

        return matches;
    }

    newPassword.addEventListener("input", () => {
        validatePassword();

        if (confirmPassword.value) {
            checkPasswordMatch();
        }
    });

    confirmPassword.addEventListener("input", checkPasswordMatch);

    resetForm.addEventListener("submit", async (event) => {
        event.preventDefault();

        formMessage.textContent = "";
        formMessage.style.color = "#d71920";

        if (!validatePassword()) {
            formMessage.textContent =
                "Please meet all the password requirements.";
            return;
        }

        if (!checkPasswordMatch()) {
            formMessage.textContent = "Your passwords do not match.";
            return;
        }

        resetButton.disabled = true;
        resetButton.querySelector("span").textContent = "Updating Password...";

        try {
            const response = await fetch(`${API_URL}/reset-password`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    resetToken,
                    password: newPassword.value
                })
            });

            const result = await response.json();

            if (!response.ok) {
                formMessage.textContent =
                    result.message || "Unable to reset your password.";
                return;
            }

            formMessage.style.color = "#16a34a";
            formMessage.textContent =
                "Password reset successfully. Redirecting to login...";

            sessionStorage.removeItem("resetToken");
            sessionStorage.removeItem("passwordRecovery");

            resetForm.reset();

            setTimeout(() => {
                window.location.href = "login.html";
            }, 2000);

        } catch (error) {
            formMessage.textContent =
                "Unable to connect to the server. Please try again.";
        } finally {
            resetButton.disabled = false;
            resetButton.querySelector("span").textContent = "Reset Password";
        }
    });
});