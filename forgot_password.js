
// --------------------------------------------------
// SMART CIVIC - FORGOT PASSWORD
// MOBILE OTP + 2-MINUTE TIMER + RESEND OTP
// --------------------------------------------------

const API_URL = "https://smartcivic-backend-production.up.railway.app";

let currentIdentifier = "";
let requestId = "";
let otpVerified = false;

let countdownInterval = null;
let remainingSeconds = 120;


// ---------- Elements ----------

const identifierInput = document.getElementById("identifier");
const otpInput = document.getElementById("otp");

const sendOtpBtn = document.getElementById("sendOtpBtn");
const verifyOtpBtn = document.getElementById("verifyOtpBtn");
const resendOtpBtn = document.getElementById("resendOtpBtn");
const resetPasswordBtn = document.getElementById("resetPasswordBtn");

const message = document.getElementById("message");

const step1 = document.getElementById("step1");
const step2 = document.getElementById("step2");
const step3 = document.getElementById("step3");

const timerDisplay = document.getElementById("timer");


// ---------- Show Message ----------

function showMessage(text, success = false) {

    message.textContent = text;
    message.style.color = success ? "green" : "red";

}


// ---------- Mobile Validation ----------

function isValidPhone(phone) {

    return /^[6-9]\d{9}$/.test(phone);

}


// ---------- Stop Timer ----------

function stopTimer() {

    if (countdownInterval) {

        clearInterval(countdownInterval);
        countdownInterval = null;

    }

}


// ---------- Start 2-Minute Timer ----------

function startTimer() {

    stopTimer();

    remainingSeconds = 120;

    resendOtpBtn.disabled = true;
    verifyOtpBtn.disabled = false;

    function updateTimer() {

        const minutes = Math.floor(remainingSeconds / 60);
        const seconds = remainingSeconds % 60;

        timerDisplay.textContent =
            "OTP expires in " +
            String(minutes).padStart(2, "0") +
            ":" +
            String(seconds).padStart(2, "0");

        if (remainingSeconds <= 0) {

            stopTimer();

            timerDisplay.textContent =
                "OTP expired. Please resend OTP.";

            resendOtpBtn.disabled = false;

            verifyOtpBtn.disabled = true;

            showMessage(
                "OTP expired. Click Resend OTP to receive it again."
            );

            return;

        }

        remainingSeconds--;

    }

    updateTimer();

    countdownInterval = setInterval(updateTimer, 1000);

}


// ---------- Send OTP ----------

async function sendOtp() {

    message.textContent = "";

    const phone = identifierInput.value.trim();

    if (!isValidPhone(phone)) {

        showMessage(
            "Enter a valid 10-digit Indian mobile number."
        );

        return;

    }

    currentIdentifier = phone;

    sendOtpBtn.disabled = true;

    try {

        const response = await fetch(
            `${API_URL}/forgot-password/send-otp`,
            {
                method: "POST",

                headers: {
                    "Content-Type": "application/json"
                },

                credentials: "include",

                body: JSON.stringify({
                    identifier: currentIdentifier
                })
            }
        );

        const result = await response.json();

        if (!response.ok) {

            showMessage(
                result.message || "Unable to send OTP."
            );

            return;

        }

        if (!result.request_id) {

            showMessage(
                result.message ||
                "OTP request ID was not received. Please try again."
            );

            return;

        }

        requestId = result.request_id;

        step1.classList.add("hidden");
        step2.classList.remove("hidden");

        otpInput.value = "";

        showMessage(
            result.message || "OTP sent successfully.",
            true
        );

        startTimer();

        otpInput.focus();

    } catch (error) {

        console.error("Send OTP Error:", error);

        showMessage(
            "Cannot connect to the server. Please try again."
        );

    } finally {

        sendOtpBtn.disabled = false;

    }

}


// ---------- Resend OTP ----------

async function resendOtp() {

    message.textContent = "";

    if (!currentIdentifier || !requestId) {

        showMessage("Please request OTP first.");
        return;

    }

    resendOtpBtn.disabled = true;

    try {

        const response = await fetch(
            `${API_URL}/forgot-password/resend-otp`,
            {
                method: "POST",

                headers: {
                    "Content-Type": "application/json"
                },

                credentials: "include",

                body: JSON.stringify({
                    identifier: currentIdentifier
                })
            }
        );

        const result = await response.json();

        if (!response.ok) {

            showMessage(
                result.message || "Unable to resend OTP."
            );

            resendOtpBtn.disabled = false;

            return;

        }

        if (result.request_id) {
            requestId = result.request_id;
        }

        otpInput.value = "";

        verifyOtpBtn.disabled = false;

        showMessage(
            result.message || "OTP resent successfully.",
            true
        );

        startTimer();

        otpInput.focus();

    } catch (error) {

        console.error("Resend OTP Error:", error);

        showMessage(
            "Cannot connect to the server. Please try again."
        );

        resendOtpBtn.disabled = false;

    }

}


// ---------- Verify OTP ----------

async function verifyOtp() {

    message.textContent = "";

    const otp = otpInput.value.trim();

    if (remainingSeconds <= 0) {

        showMessage(
            "OTP expired. Please resend OTP."
        );

        return;

    }

    if (!/^\d{4}$/.test(otp)) {

        showMessage(
            "Please enter the correct 4-digit OTP."
        );

        return;

    }

    verifyOtpBtn.disabled = true;

    try {

        const response = await fetch(
            `${API_URL}/forgot-password/verify-otp`,
            {
                method: "POST",

                headers: {
                    "Content-Type": "application/json"
                },

                credentials: "include",

                body: JSON.stringify({

                    identifier: currentIdentifier,
                    otp: otp,
                    request_id: requestId

                })
            }
        );

        const result = await response.json();

        if (!response.ok || !result.verified) {

            showMessage(
                result.message || "OTP verification failed."
            );

            verifyOtpBtn.disabled = remainingSeconds <= 0;

            return;

        }

        otpVerified = true;

        stopTimer();

        otpInput.disabled = true;

        verifyOtpBtn.disabled = true;
        resendOtpBtn.disabled = true;

        timerDisplay.textContent =
            "Mobile number verified successfully.";

        step2.classList.add("hidden");
        step3.classList.remove("hidden");

        showMessage(
            "OTP verified successfully. Enter your new password.",
            true
        );

        document.getElementById("newPassword").focus();

    } catch (error) {

        console.error("Verify OTP Error:", error);

        showMessage(
            "Cannot connect to the server. Please try again."
        );

        verifyOtpBtn.disabled = false;

    }

}


// ---------- Reset Password ----------

async function resetPassword() {

    if (!otpVerified) {

        showMessage("Please verify your OTP first.");
        return;

    }

    const newPassword =
        document.getElementById("newPassword").value;

    const confirmPassword =
        document.getElementById("confirmPassword").value;

    if (!newPassword || !confirmPassword) {

        showMessage("Please fill in both password fields.");
        return;

    }

    if (newPassword.length < 8) {

        showMessage(
            "Password must contain at least 8 characters."
        );

        return;

    }

    if (newPassword !== confirmPassword) {

        showMessage("Passwords do not match.");
        return;

    }

    resetPasswordBtn.disabled = true;

    try {

        const response = await fetch(
            `${API_URL}/forgot-password/reset`,
            {
                method: "POST",

                headers: {
                    "Content-Type": "application/json"
                },

                credentials: "include",

                body: JSON.stringify({

                    identifier: currentIdentifier,
                    new_password: newPassword,
                    confirm_password: confirmPassword

                })
            }
        );

        const result = await response.json();

        if (!response.ok) {

            showMessage(
                result.message || "Password reset failed."
            );

            return;

        }

        otpVerified = false;

        showMessage(
            "Password reset successfully! Redirecting to Login...",
            true
        );

        step3.classList.add("hidden");

        setTimeout(function () {

            window.location.href = "login.html";

        }, 2000);

    } catch (error) {

        console.error("Reset Password Error:", error);

        showMessage(
            "Cannot connect to the server. Please try again."
        );

    } finally {

        resetPasswordBtn.disabled = false;

    }

}


// ---------- Button Events ----------

sendOtpBtn.addEventListener("click", sendOtp);

resendOtpBtn.addEventListener("click", resendOtp);

verifyOtpBtn.addEventListener("click", verifyOtp);

resetPasswordBtn.addEventListener("click", resetPassword);


// ---------- Prevent Editing Number During OTP Flow ----------

identifierInput.addEventListener("input", function () {

    if (!step2.classList.contains("hidden")) {

        showMessage(
            "Please restart the Forgot Password process to change your mobile number."
        );

    }

});


// ---------- Initial Setup ----------

resendOtpBtn.disabled = true;

