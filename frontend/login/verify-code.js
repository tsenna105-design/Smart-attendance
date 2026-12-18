
document.addEventListener("DOMContentLoaded", () => {
    const emailInput = document.getElementById("recoveryEmail");
    const verificationCode = document.getElementById("verificationCode");
    const verificationForm = document.getElementById("verificationForm");
    const sendCodeButton = document.getElementById("sendCode");
    const resendCodeButton = document.getElementById("resendCode");
    const verifyButton = document.getElementById("verifyButton");
    const formMessage = document.getElementById("formMessage");
    const phoneMessage = document.getElementById("phoneMessage");
    const timer = document.getElementById("timer");

    const API_URL = "http://localhost:5000/api/auth";

    const recoveryData = JSON.parse(
        sessionStorage.getItem("passwordRecovery") || "null"
    );

    let timeLeft = 300;
    let timerInterval = null;
    let codeSent = false;

    if (!recoveryData || !recoveryData.role || !recoveryData.identifier) {
        formMessage.textContent = "Recovery session not found. Please start again.";
        formMessage.style.color = "#d71920";
        sendCodeButton.disabled = true;
        return;
    }

    function showMessage(message, success = false) {
        formMessage.textContent = message;
        formMessage.style.color = success ? "#16a34a" : "#d71920";
    }

    function updateTimer() {
        const minutes = Math.floor(timeLeft / 60);
        const seconds = timeLeft % 60;

        timer.textContent =
            `Code expires in ${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;

        if (timeLeft <= 0) {
            timer.textContent = "Code has expired. Request a new one.";
            verificationCode.disabled = true;
            verifyButton.disabled = true;
            return;
        }

        timeLeft--;
    }

    function startTimer() {
        clearInterval(timerInterval);

        timeLeft = 300;
        updateTimer();

        timerInterval = setInterval(() => {
            updateTimer();

            if (timeLeft <= 0) {
                clearInterval(timerInterval);
            }
        }, 1000);
    }

    async function sendCode() {
        const email = emailInput.value.trim();

        if (!email) {
            showMessage("Please enter your registered email address.");
            emailInput.focus();
            return;
        }

        if (!emailInput.checkValidity()) {
            showMessage("Please enter a valid email address.");
            emailInput.focus();
            return;
        }

        sendCodeButton.disabled = true;
        resendCodeButton.disabled = true;

        showMessage("Checking your email and sending verification code...", true);

        try {
            const response = await fetch(`${API_URL}/send-code`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    ...recoveryData,
                    email
                })
            });

            const result = await response.json();

            if (!response.ok) {
                showMessage(result.message || "Unable to send verification code.");
                return;
            }

            codeSent = true;

            phoneMessage.textContent =
                "A verification code has been sent to your registered email address.";

            verificationCode.disabled = false;
            verifyButton.disabled = false;
            resendCodeButton.disabled = false;

            verificationCode.value = "";

            startTimer();

            showMessage(result.message, true);

        } catch (error) {
            showMessage("Unable to connect to the server. Please try again.");
        } finally {
            sendCodeButton.disabled = false;
            resendCodeButton.disabled = !codeSent;
        }
    }

    sendCodeButton.addEventListener("click", sendCode);

    resendCodeButton.addEventListener("click", () => {
        if (!codeSent) return;
        sendCode();
    });

    verificationCode.addEventListener("input", () => {
        verificationCode.value =
            verificationCode.value.replace(/\D/g, "").slice(0, 6);
    });

    verificationForm.addEventListener("submit", async (event) => {
        event.preventDefault();

        if (!codeSent) {
            showMessage("Please request a verification code first.");
            return;
        }

        if (verificationCode.value.length !== 6) {
            showMessage("Please enter the complete 6-digit verification code.");
            return;
        }

        verifyButton.disabled = true;

        showMessage("Verifying your code...", true);

        try {
            const response = await fetch(`${API_URL}/verify-code`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    role: recoveryData.role,
                    identifier: recoveryData.identifier,
                    code: verificationCode.value
                })
            });

            const result = await response.json();

            if (!response.ok) {
                showMessage(result.message || "Incorrect verification code.");
                return;
            }

sessionStorage.setItem("resetToken", result.resetToken);

showMessage("Email verified successfully. Redirecting...", true);

clearInterval(timerInterval);

window.location.href = "./resetpassword.html";

        } catch (error) {
            showMessage("Unable to connect to the server. Please try again.");
        } finally {
            verifyButton.disabled = false;
        }
    });
});
