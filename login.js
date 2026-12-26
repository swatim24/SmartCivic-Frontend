
// --------------------------------------------------
// SMART CIVIC LOGIN
// --------------------------------------------------

const BACKEND_URL = "https://smartcivic-backend-production.up.railway.app";


// --------------------------------------------------
// SHOW / HIDE PASSWORD
// --------------------------------------------------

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


// --------------------------------------------------
// SAVE AUTHENTICATED USER DETAILS
// --------------------------------------------------

function saveUserDetails(result, phone) {

    localStorage.setItem("smartCivicRole", result.role);
    localStorage.setItem("smartCivicHasAccount", "true");

    localStorage.removeItem("smartCivicLoggedOut");

    sessionStorage.setItem("smartCivicUserId", result.user_id);
    sessionStorage.setItem("smartCivicFullName", result.full_name || "");

    var savedProfile = {};

    try {
        savedProfile = JSON.parse(
            localStorage.getItem("smartCivicProfile") || "{}"
        );
    } catch (error) {
        savedProfile = {};
    }

    savedProfile.fullName = result.full_name || "User";
    savedProfile.role = result.role;
    savedProfile.phone = phone;

    // Keep the email already saved in the profile.
    localStorage.setItem(
        "smartCivicProfile",
        JSON.stringify(savedProfile)
    );

    // Remember only the mobile number, never the password.
    if (document.getElementById("remember").checked) {

        localStorage.setItem(
            "smartCivicRememberedContact",
            phone
        );

    } else {

        localStorage.removeItem("smartCivicRememberedContact");
    }
}


// --------------------------------------------------
// CHECK EXISTING LOGIN SESSION
// --------------------------------------------------

async function checkExistingSession() {

    try {

        var response = await fetch(
            BACKEND_URL + "/auth/status",
            {
                method: "GET",
                credentials: "include"
            }
        );

        if (!response.ok) {
            return;
        }

        var result = await response.json();

        if (result.authenticated) {

            saveUserDetails(
                result,
                result.phone || ""
            );

            window.location.replace("dashboard.html");
        }

    } catch (error) {

        console.error("Session check error:", error);
    }
}


// --------------------------------------------------
// LOGIN USING MOBILE NUMBER ONLY
// --------------------------------------------------

document.getElementById("loginForm").addEventListener(
    "submit",
    async function (e) {

        e.preventDefault();

        var error = document.getElementById("errorMsg");

        var phone = document.getElementById("phone")
            .value.trim();

        var password = document.getElementById("password").value;

        error.textContent = "";

        if (!phone || !password) {

            error.textContent =
                "Please enter your mobile number and password.";

            return;
        }

        if (!/^[0-9]{10}$/.test(phone)) {

            error.textContent =
                "Please enter a valid 10-digit mobile number.";

            return;
        }

        if (password.length < 8) {

            error.textContent =
                "Password must contain at least 8 characters.";

            return;
        }

        try {

            var response = await fetch(
                BACKEND_URL + "/login",
                {
                    method: "POST",

                    credentials: "include",

                    headers: {
                        "Content-Type": "application/json"
                    },

                    body: JSON.stringify({
                        phone: phone,
                        password: password
                    })
                }
            );

            var result = await response.json();

            if (response.ok) {

                saveUserDetails(result, phone);

                error.textContent = "";

                window.location.replace("dashboard.html");

            } else {

                error.textContent =
                    result.message || "Login failed. Please try again.";
            }

        } catch (err) {

            console.error("Login Error:", err);

            error.textContent =
                "Unable to connect to the backend. Please try again.";
        }
    }
);


// --------------------------------------------------
// RESTORE REMEMBERED MOBILE NUMBER
// --------------------------------------------------

(function () {

    var rememberedContact = localStorage.getItem(
        "smartCivicRememberedContact"
    );

    if (rememberedContact) {

        document.getElementById("phone").value =
            rememberedContact;

        document.getElementById("remember").checked = true;
    }

})();


// --------------------------------------------------
// INITIAL SESSION CHECK
// --------------------------------------------------

checkExistingSession();
