// --------------------------------------------------
// SMART CIVIC AUTHENTICATION SESSION
// --------------------------------------------------

const BACKEND_URL = "https://smartcivic-backend-production.up.railway.app";


// --------------------------------------------------
// CHECK WHETHER USER IS LOGGED IN
// --------------------------------------------------

async function checkLoginSession() {

    try {

        const response = await fetch(
            BACKEND_URL + "/auth/status",
            {
                method: "GET",
                credentials: "include"
            }
        );

        if (!response.ok) {

            localStorage.setItem(
                "smartCivicLoggedOut",
                "true"
            );

            window.location.replace("login.html");
            return;
        }

        const result = await response.json();

        if (!result.authenticated) {

            localStorage.setItem(
                "smartCivicLoggedOut",
                "true"
            );

            window.location.replace("login.html");
            return;
        }

        // Save authenticated user information
        localStorage.setItem(
            "smartCivicRole",
            result.role
        );

        localStorage.setItem(
            "smartCivicHasAccount",
            "true"
        );

        localStorage.removeItem("smartCivicLoggedOut");

        sessionStorage.setItem(
            "smartCivicUserId",
            result.user_id
        );

        sessionStorage.setItem(
            "smartCivicFullName",
            result.full_name || ""
        );

        // Update saved profile information
        let profile = {};

        try {

            profile = JSON.parse(
                localStorage.getItem("smartCivicProfile") || "{}"
            );

        } catch (error) {

            profile = {};
        }

        profile.fullName = result.full_name || "User";
        profile.role = result.role;
        profile.email = result.email || "";
        profile.phone = result.phone || "";

        localStorage.setItem(
            "smartCivicProfile",
            JSON.stringify(profile)
        );

    } catch (error) {

        console.error("Session check failed:", error);

        window.location.replace("login.html");
    }
}


// --------------------------------------------------
// LOGOUT USER
// --------------------------------------------------

document.addEventListener(
    "click",
    async function (event) {

        const logoutButton = event.target.closest("#confirmLogout");

        if (!logoutButton) {
            return;
        }

        event.preventDefault();
        event.stopPropagation();
        event.stopImmediatePropagation();

        if (logoutButton.disabled) {
            return;
        }

        logoutButton.disabled = true;
        logoutButton.textContent = "Logging out...";

        try {

            const response = await fetch(
                BACKEND_URL + "/logout",
                {
                    method: "POST",
                    credentials: "include"
                }
            );

            if (!response.ok) {
                throw new Error("Server logout failed.");
            }

            // Remember that the account exists
            localStorage.setItem(
                "smartCivicHasAccount",
                "true"
            );

            // Remember that the user has logged out
            localStorage.setItem(
                "smartCivicLoggedOut",
                "true"
            );

            // Clear temporary session information
            sessionStorage.clear();

            // Redirect to login page
            window.location.replace("login.html");

        } catch (error) {

            console.error("Logout Error:", error);

            logoutButton.disabled = false;
            logoutButton.textContent = "Yes, Logout";

            alert(
                "Unable to log out. Please check whether the backend is running and try again."
            );
        }

    },
    true
);


// --------------------------------------------------
// START SESSION CHECK
// --------------------------------------------------

checkLoginSession();