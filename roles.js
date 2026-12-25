
// --------------------------------------------------
// SMART CIVIC ROLE SELECTION
// --------------------------------------------------

// Get page elements
var academiaWrap = document.getElementById("academiaWrap");
var academiaCard = document.getElementById("academiaCard");
var academiaMenu = document.getElementById("academiaMenu");
var selectedMsg = document.getElementById("selectedMsg");


// --------------------------------------------------
// CHECK MOBILE REGISTRATION DETAILS
// --------------------------------------------------

var registrationContact =
    sessionStorage.getItem("smartCivicContact");

var registrationType =
    sessionStorage.getItem("smartCivicIdentifierType");

var registrationPhone =
    sessionStorage.getItem("smartCivicPhone");

var registrationPassword =
    sessionStorage.getItem("smartCivicPassword");

var registrationReady =
    registrationContact &&
    registrationPhone &&
    registrationPassword &&
    registrationType === "phone";

if (!registrationReady) {

    var alreadyRegistered =
        localStorage.getItem("smartCivicHasAccount") === "true";

    var loggedOut =
        localStorage.getItem("smartCivicLoggedOut") === "true";

    if (alreadyRegistered || loggedOut) {

        window.location.replace("login.html");

    } else {

        window.location.replace("index.html");
    }

    throw new Error("Mobile registration verification required.");
}


// --------------------------------------------------
// ACADEMIA DROPDOWN
// --------------------------------------------------

academiaCard.addEventListener("click", function (event) {

    event.stopPropagation();

    var isOpen = academiaMenu.classList.toggle("show");

    academiaCard.classList.toggle("open", isOpen);

    academiaCard.setAttribute("aria-expanded", isOpen);
});


// --------------------------------------------------
// CLOSE DROPDOWN WHEN CLICKING OUTSIDE
// --------------------------------------------------

document.addEventListener("click", function (event) {

    if (!academiaWrap.contains(event.target)) {

        academiaMenu.classList.remove("show");

        academiaCard.classList.remove("open");

        academiaCard.setAttribute("aria-expanded", "false");
    }
});


// --------------------------------------------------
// VALID ROLE OPTIONS
// --------------------------------------------------

var allowedRoles = [
    "Citizen",
    "Students",
    "Research Scholars",
    "Faculty Members",
    "Industry",
    "Government"
];


// --------------------------------------------------
// SELECT ROLE AND OPEN PROFILE REGISTRATION
// --------------------------------------------------

document.querySelectorAll("[data-role]").forEach(function (button) {

    button.addEventListener("click", function () {

        var selectedRole = button.dataset.role;

        if (!allowedRoles.includes(selectedRole)) {

            selectedMsg.textContent = "Please select a valid role.";

            return;
        }

        // Save selected role
        localStorage.setItem(
            "smartCivicRole",
            selectedRole
        );

        selectedMsg.textContent =
            selectedRole + " selected successfully!";

        // Open personal details page
        window.location.href = "profile.html";
    });
});
