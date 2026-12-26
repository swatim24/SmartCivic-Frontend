
// --------------------------------------------------
// SMART CIVIC REGISTRATION - MOBILE OTP ONLY
// 2-MINUTE OTP TIMER + RESEND OTP
// --------------------------------------------------


// ---------- Elements ----------

var form = document.getElementById("registerForm");
var contactEl = document.getElementById("contact");
var otpEl = document.getElementById("otp");

var passEl = document.getElementById("password");
var confirmEl = document.getElementById("confirmPassword");

var otpBlock = document.getElementById("otpBlock");
var otpInfo = document.getElementById("otpInfo");

var otpErrorMsg = document.getElementById("otpErrorMsg");
var otpSuccessMsg = document.getElementById("otpSuccessMsg");

var errorMsg = document.getElementById("errorMsg");
var successMsg = document.getElementById("successMsg");

var sendOtpBtn = document.getElementById("sendOtp");
var verifyOtpBtn = document.getElementById("verifyOtp");
var resendOtpBtn = document.getElementById("resendOtp");

var otpSent = false;
var verified = false;

var currentPhone = "";
var currentRequestId = "";

var countdownInterval = null;
var remainingSeconds = 120;


// ---------- Mobile Validation ----------

function isValidPhone(value) {
    return /^[6-9]\d{9}$/.test(value.trim());
}


// ---------- Clear Messages ----------

function clearOtpMessages() {
    otpErrorMsg.textContent = "";
    otpSuccessMsg.textContent = "";
}

function clearMessages() {
    errorMsg.textContent = "";
    successMsg.textContent = "";
}


// ---------- Password Lock ----------

function setPasswordLocked(locked) {

    passEl.disabled = locked;
    confirmEl.disabled = locked;

    document.getElementById("passField")
        .classList.toggle("locked", locked);

    document.getElementById("confirmField")
        .classList.toggle("locked", locked);
}


// ---------- Timer Display ----------

function createTimerDisplay() {

    var timer = document.getElementById("otpTimer");

    if (!timer) {

        timer = document.createElement("p");

        timer.id = "otpTimer";
        timer.style.marginTop = "8px";
        timer.style.fontSize = "14px";
        timer.style.fontWeight = "600";

        otpInfo.insertAdjacentElement("afterend", timer);
    }

    return timer;
}


// ---------- Stop Timer ----------

function stopOtpTimer() {

    if (countdownInterval) {
        clearInterval(countdownInterval);
        countdownInterval = null;
    }
}


// ---------- Start 2-Minute Timer ----------

function startOtpTimer() {

    stopOtpTimer();

    remainingSeconds = 120;

    var timer = createTimerDisplay();

    resendOtpBtn.disabled = true;

    function updateTimer() {

        var minutes = Math.floor(remainingSeconds / 60);
        var seconds = remainingSeconds % 60;

        timer.textContent =
            "OTP expires in " +
            String(minutes).padStart(2, "0") +
            ":" +
            String(seconds).padStart(2, "0");

        if (remainingSeconds <= 0) {

            stopOtpTimer();

            timer.textContent =
                "OTP expired. Please resend OTP.";

            resendOtpBtn.disabled = false;

            otpErrorMsg.textContent =
                "OTP expired. Click Resend OTP to try again.";

            return;
        }

        remainingSeconds--;
    }

    updateTimer();

    countdownInterval = setInterval(updateTimer, 1000);
}


// ---------- Reset OTP Flow ----------

function resetFlow() {

    stopOtpTimer();

    otpSent = false;
    verified = false;

    currentPhone = "";
    currentRequestId = "";

    otpBlock.classList.add("hidden");

    otpEl.value = "";
    otpEl.disabled = false;

    verifyOtpBtn.disabled = false;
    resendOtpBtn.disabled = false;

    passEl.value = "";
    confirmEl.value = "";

    setPasswordLocked(true);

    var timer = document.getElementById("otpTimer");

    if (timer) {
        timer.textContent = "";
    }

    sessionStorage.removeItem("smartCivicPhone");
    sessionStorage.removeItem("smartCivicContact");
    sessionStorage.removeItem("smartCivicIdentifierType");
    sessionStorage.removeItem("smartCivicPassword");
    sessionStorage.removeItem("smartCivicEmail");

    clearOtpMessages();
    clearMessages();
}


// ---------- Show / Hide Password ----------

document.querySelectorAll(".toggle").forEach(function (btn) {

    btn.addEventListener("click", function () {

        var input = document.getElementById(btn.dataset.target);
        var showing = input.type === "text";

        input.type = showing ? "password" : "text";

        btn.classList.toggle("visible", !showing);

        btn.setAttribute(
            "aria-label",
            showing ? "Show password" : "Hide password"
        );

    });

});


// ---------- Send Mobile OTP ----------

async function sendOtp() {

    clearOtpMessages();
    clearMessages();

    var phone = contactEl.value.trim();

    if (!isValidPhone(phone)) {

        errorMsg.textContent =
            "Enter a valid 10-digit Indian mobile number.";

        return;
    }

    stopOtpTimer();

    currentPhone = phone;
    currentRequestId = "";

    verified = false;
    otpSent = false;

    otpBlock.classList.add("hidden");

    otpEl.value = "";
    otpEl.disabled = false;

    verifyOtpBtn.disabled = false;
    resendOtpBtn.disabled = false;

    passEl.value = "";
    confirmEl.value = "";

    setPasswordLocked(true);

    sendOtpBtn.disabled = true;

    try {

        var response = await fetch(
            "https://smartcivic-backend-production.up.railway.app/send-otp",
            {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                credentials: "include",
                body: JSON.stringify({
                    identifier: currentPhone
                })
            }
        );

        var result = await response.json();

        if (!response.ok) {

            errorMsg.textContent =
                result.message ||
                "Unable to send OTP. Please try again.";

            return;
        }

        if (!result.request_id) {

            errorMsg.textContent =
                "OTP request ID was not received. Please try again.";

            return;
        }

        currentRequestId = result.request_id;

        otpSent = true;

        otpBlock.classList.remove("hidden");

        otpInfo.textContent =
            "OTP sent to +91 " + currentPhone;

        otpSuccessMsg.textContent =
            "OTP sent successfully! Check your mobile SMS.";

        startOtpTimer();

        otpEl.focus();

    } catch (error) {

        console.error("Send OTP Error:", error);

        errorMsg.textContent =
            "Unable to connect to the backend. Please try again.";

    } finally {

        sendOtpBtn.disabled = false;
    }

}


// ---------- Send OTP Button ----------

sendOtpBtn.addEventListener("click", sendOtp);


// ---------- Mobile Number Change ----------

contactEl.addEventListener("input", function () {

    if (otpSent || verified) {
        resetFlow();
    }

    clearOtpMessages();
    clearMessages();

});


// ---------- Verify Mobile OTP ----------

async function verifyOtp() {

    clearOtpMessages();
    clearMessages();

    var otp = otpEl.value.trim();

    if (!otpSent) {

        errorMsg.textContent = "Please send OTP first.";
        return;

    }

    if (remainingSeconds <= 0) {

        otpErrorMsg.textContent =
            "OTP expired. Please resend OTP.";

        return;
    }

    if (!/^\d{4}$/.test(otp)) {

        otpErrorMsg.textContent =
            "Enter the correct 4-digit mobile OTP.";

        return;

    }

    verifyOtpBtn.disabled = true;

    try {

        var response = await fetch(
            "https://smartcivic-backend-production.up.railway.app/verify-otp",
            {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                credentials: "include",
                body: JSON.stringify({
                    identifier: currentPhone,
                    otp: otp,
                    request_id: currentRequestId
                })
            }
        );

        var result = await response.json();

        if (response.ok) {

            verified = true;

            stopOtpTimer();

            otpEl.disabled = true;

            verifyOtpBtn.disabled = true;
            resendOtpBtn.disabled = true;
            sendOtpBtn.disabled = true;

            setPasswordLocked(false);

            var timer = document.getElementById("otpTimer");

            if (timer) {
                timer.textContent = "Mobile number verified.";
            }

            otpSuccessMsg.textContent =
                "Mobile number verified successfully! Now create your password.";

            passEl.focus();

        } else {

            otpErrorMsg.textContent =
                result.message || "OTP verification failed.";

            verifyOtpBtn.disabled = false;
        }

    } catch (error) {

        console.error("Verify OTP Error:", error);

        otpErrorMsg.textContent =
            "Unable to connect to the backend. Please try again.";

        verifyOtpBtn.disabled = false;
    }

}


// ---------- Verify OTP Button ----------

verifyOtpBtn.addEventListener("click", verifyOtp);


// ---------- Resend OTP ----------

async function resendOtp() {

    clearOtpMessages();

    if (!otpSent || !currentPhone || !currentRequestId) {

        otpErrorMsg.textContent =
            "Please request OTP first.";

        return;
    }

    resendOtpBtn.disabled = true;

    try {

        var response = await fetch(
            "https://smartcivic-backend-production.up.railway.app/resend-otp",
            {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                credentials: "include",
                body: JSON.stringify({
                    identifier: currentPhone
                })
            }
        );

        var result = await response.json();

        if (!response.ok) {

            otpErrorMsg.textContent =
                result.message || "Unable to resend OTP.";

            resendOtpBtn.disabled = false;

            return;
        }

        if (result.request_id) {
            currentRequestId = result.request_id;
        }

        otpEl.value = "";
        otpEl.disabled = false;

        verifyOtpBtn.disabled = false;

        otpSuccessMsg.textContent =
            "OTP resent successfully! Check your mobile SMS.";

        startOtpTimer();

        otpEl.focus();

    } catch (error) {

        console.error("Resend OTP Error:", error);

        otpErrorMsg.textContent =
            "Unable to connect to the backend. Please try again.";

        resendOtpBtn.disabled = false;
    }

}


resendOtpBtn.addEventListener("click", resendOtp);


// ---------- Register User ----------

function register() {

    clearMessages();
    clearOtpMessages();

    var pass = passEl.value;
    var confirm = confirmEl.value;

    if (!verified) {

        errorMsg.textContent =
            "Please verify your mobile OTP first.";

    }

    else if (!pass || !confirm) {

        errorMsg.textContent =
            "Please fill in both password fields.";

    }

    else if (pass.length < 8) {

        errorMsg.textContent =
            "Password must be at least 8 characters.";

    }

    else if (pass !== confirm) {

        errorMsg.textContent =
            "Passwords do not match.";

    }

    else {

        sessionStorage.setItem(
            "smartCivicPhone",
            currentPhone
        );

        sessionStorage.setItem(
            "smartCivicContact",
            currentPhone
        );

        sessionStorage.setItem(
            "smartCivicIdentifierType",
            "phone"
        );

        sessionStorage.setItem(
            "smartCivicPassword",
            pass
        );

        sessionStorage.removeItem("smartCivicEmail");

        window.location.href = "roles.html";

    }

}


// ---------- Registration Form ----------

form.addEventListener("submit", function (e) {

    e.preventDefault();

    if (!otpSent) {

        sendOtp();

    }

    else if (!verified) {

        if (otpEl.value.trim() === "") {

            otpErrorMsg.textContent =
                "Enter the OTP and click Verify.";

        } else {

            verifyOtp();

        }

    }

    else {

        register();

    }

});


// ---------- Initial Setup ----------

setPasswordLocked(true);

resendOtpBtn.disabled = true;
