
// --------------------------------------------------
// SMART CIVIC PROFILE REGISTRATION
// MOBILE OTP ONLY
// --------------------------------------------------

const role = localStorage.getItem("smartCivicRole") || "Citizen";

const roleTitle = document.getElementById("roleTitle");
const roleFields = document.getElementById("roleFields");
const profileForm = document.getElementById("profileForm");
const message = document.getElementById("message");

const emailInput = document.getElementById("email");
const phoneInput = document.getElementById("phone");

const stateInput = document.getElementById("state");
const districtInput = document.getElementById("district");
const districtList = document.getElementById("districtList");

// --------------------------------------------------
// CHECK VERIFIED REGISTRATION DETAILS
// --------------------------------------------------

const registrationPhone =
    sessionStorage.getItem("smartCivicPhone") || "";

const registrationContact =
    sessionStorage.getItem("smartCivicContact") || "";

const registrationType =
    sessionStorage.getItem("smartCivicIdentifierType") || "";

const registrationPassword =
    sessionStorage.getItem("smartCivicPassword") || "";

if (
    !registrationPhone ||
    !registrationContact ||
    !registrationPassword ||
    registrationType !== "phone"
) {
    window.location.replace("index.html");
    throw new Error("Mobile registration verification required.");
}

// --------------------------------------------------
// PAGE TITLE AND MOBILE NUMBER
// --------------------------------------------------

roleTitle.textContent = role + " Personal Details";

phoneInput.value = registrationPhone;
phoneInput.readOnly = true;
phoneInput.required = true;

// --------------------------------------------------
// MESSAGE FUNCTION
// --------------------------------------------------

function showMessage(text, color = "red") {
    message.textContent = text;
    message.style.color = color;
}

// --------------------------------------------------
// ADD INPUT FIELDS DYNAMICALLY
// --------------------------------------------------

function addField(
    label,
    name,
    type = "text",
    required = true,
    options = []
) {
    const wrapper = document.createElement("div");

    const fieldLabel = document.createElement("label");
    fieldLabel.textContent =
        label + (required ? " *" : " (Optional)");

    let field;

    if (type === "select") {
        field = document.createElement("select");

        const firstOption = document.createElement("option");
        firstOption.value = "";
        firstOption.textContent = "Select " + label;

        field.appendChild(firstOption);

        options.forEach(option => {
            const item = document.createElement("option");
            item.value = option;
            item.textContent = option;
            field.appendChild(item);
        });

    } else {
        field = document.createElement("input");
        field.type = type;
        field.placeholder = "Enter " + label;
    }

    field.name = name;
    field.required = required;

    wrapper.appendChild(fieldLabel);
    wrapper.appendChild(field);

    roleFields.appendChild(wrapper);

    return field;
}

// --------------------------------------------------
// ADD SECTION HEADINGS
// --------------------------------------------------

function addSection(title) {
    const heading = document.createElement("h3");
    heading.textContent = title;
    roleFields.appendChild(heading);
}

// --------------------------------------------------
// CITIZEN DETAILS
// --------------------------------------------------

if (role.toLowerCase() === "citizen") {

    addSection("Citizen Identity Details");

    const aadhaarInput = addField(
        "Aadhaar Card Number",
        "aadhaarNumber",
        "text",
        false
    );

    aadhaarInput.maxLength = 12;
    aadhaarInput.minLength = 12;
    aadhaarInput.inputMode = "numeric";
    aadhaarInput.pattern = "[0-9]{12}";
    aadhaarInput.placeholder = "Enter 12-digit Aadhaar number";

    const panInput = addField(
        "PAN Card Number",
        "panNumber",
        "text",
        false
    );

    panInput.maxLength = 10;
    panInput.minLength = 10;
    panInput.pattern = "[A-Z]{5}[0-9]{4}[A-Z]";
    panInput.placeholder = "Enter PAN number";

    panInput.addEventListener("input", function () {
        this.value = this.value.toUpperCase();
    });
}

// --------------------------------------------------
// ACADEMIA DETAILS
// --------------------------------------------------

const academiaRoles = [
    "Students",
    "Research Scholars",
    "Faculty Members",
    "Other Academic Staff"
];

if (academiaRoles.includes(role)) {

    addSection("Academic Details");

    if (role === "Students") {

        addField("College Name", "college");
        addField("USN ID", "studentId");
        addField("Course", "course");
        addField("Branch", "department");
        addField("Current Year of Study", "year");
        addField("Skills", "skills");
        addField("Area of Interest", "interest", "text", false);
    }

    if (role === "Research Scholars") {

        addField("College / University Name", "college");
        addField("Research Scholar ID", "researchId");
        addField("Research Programme", "programme");
        addField("Research Department / Field", "department");
        addField("Research Area / Topic", "researchTopic");
        addField("Research Area of Interest", "interest", "text", false);
        addField("Research Skills", "skills");
        addField("Research Supervisor Name", "supervisor");
        addField("Expected Year of Completion", "completionYear", "number");
    }

    if (role === "Faculty Members") {

        addField("College / University Name", "college");
        addField("Faculty / Employee ID", "employeeId");
        addField("Highest Qualification", "qualification");
        addField("Department", "department");

        const designationField = addField(
            "Designation",
            "designation",
            "select",
            true,
            [
                "Professor",
                "Associate Professor",
                "Assistant Professor",
                "Lecturer",
                "HOD (Head of Department)",
                "Dean",
                "Other"
            ]
        );

        const otherJobWrapper = document.createElement("div");

        const otherJobLabel = document.createElement("label");
        otherJobLabel.textContent = "Enter Your Job Role *";

        const otherJobInput = document.createElement("input");
        otherJobInput.type = "text";
        otherJobInput.name = "otherJobRole";
        otherJobInput.placeholder = "Enter Your Job Role";
        otherJobInput.disabled = true;

        otherJobWrapper.appendChild(otherJobLabel);
        otherJobWrapper.appendChild(otherJobInput);

        roleFields.appendChild(otherJobWrapper);
        otherJobWrapper.style.display = "none";

        designationField.addEventListener("change", function () {

            const isOther = this.value === "Other";

            otherJobWrapper.style.display =
                isOther ? "block" : "none";

            otherJobInput.disabled = !isOther;
            otherJobInput.required = isOther;

            if (!isOther) {
                otherJobInput.value = "";
            }
        });

        addField("Areas of Expertise", "expertise", "text", false);
        addField("Research Interest", "researchInterest", "text", false);
        addField("Years of Experience", "experience", "number", false);
        addField("Skills", "skills");
    }

    if (role === "Other Academic Staff") {

        addField("College / University Name", "college");
        addField("Department / Office", "department");

        addField(
            "Job Role",
            "jobRole",
            "select",
            true,
            [
                "Lab Assistant",
                "Librarian",
                "Office Staff",
                "Administrative Staff",
                "Other"
            ]
        );
    }
}

// --------------------------------------------------
// INDUSTRY DETAILS
// --------------------------------------------------

if (role === "Industry") {

    addSection("Industry Details");

    addField("Company Name", "company");
    addField("Company Email Address", "companyEmail", "email");
    addField("Employee ID", "employeeId");

    addField(
        "Industry Type",
        "industryType",
        "select",
        true,
        [
            "IT",
            "Manufacturing",
            "Construction",
            "Healthcare",
            "Education",
            "Other"
        ]
    );

    addField("Job Designation", "designation");
    addField("Department", "department");
    addField("Areas of Expertise", "expertise", "text", false);
    addField("Technical Skills", "skills");
    addField("Years of Experience", "experience", "number", false);
}

// --------------------------------------------------
// GOVERNMENT DETAILS
// --------------------------------------------------

if (role === "Government") {

    addSection("Government Details");

    addField("Government Department Name", "govDepartment");
    addField("Organization / Office Name", "office");
    addField("Official Email Address", "officialEmail", "email");
    addField("Employee ID", "employeeId");
    addField("Designation", "designation");
    addField("Department / Division", "division");
    addField("Area of Responsibility", "responsibility");
    addField("Expertise / Skills", "skills", "text", false);
    addField("Years of Experience", "experience", "number", false);
}

// --------------------------------------------------
// KARNATAKA DISTRICT SUGGESTIONS
// --------------------------------------------------

const districts = [
    "Bagalkot", "Ballari", "Belagavi", "Bengaluru Rural",
    "Bengaluru Urban", "Bidar", "Chamarajanagar", "Chikkaballapur",
    "Chikkamagaluru", "Chitradurga", "Dakshina Kannada",
    "Davanagere", "Dharwad", "Gadag", "Hassan", "Haveri",
    "Kalaburagi", "Kodagu", "Kolar", "Koppal", "Mandya",
    "Mysuru", "Raichur", "Ramanagara", "Shivamogga",
    "Tumakuru", "Udupi", "Uttara Kannada", "Vijayapura",
    "Yadgir", "Vijayanagara"
];

function updateDistrictSuggestions() {

    districtList.innerHTML = "";

    if (stateInput.value.trim().toLowerCase() === "karnataka") {

        districts.forEach(name => {

            const option = document.createElement("option");
            option.value = name;

            districtList.appendChild(option);
        });
    }
}

stateInput.addEventListener("change", function () {

    districtInput.value = "";
    updateDistrictSuggestions();
});

// --------------------------------------------------
// PHONE NORMALIZATION
// --------------------------------------------------

function normalizePhone(phone) {

    let digits = String(phone).replace(/\D/g, "");

    if (digits.length === 12 && digits.startsWith("91")) {
        digits = digits.substring(2);
    }

    return digits;
}

// --------------------------------------------------
// SUBMIT PERSONAL DETAILS TO FLASK BACKEND
// --------------------------------------------------

profileForm.addEventListener("submit", async function (e) {

    e.preventDefault();

    const email = emailInput.value.trim().toLowerCase();
    const phone = normalizePhone(phoneInput.value);

    // Validate email. Email OTP is not required.

    if (!email || !emailInput.checkValidity()) {

        showMessage("Please enter a valid email address.");
        emailInput.focus();
        return;
    }

    // Validate mobile number.

    if (!/^[6-9][0-9]{9}$/.test(phone)) {

        showMessage("Please enter a valid 10-digit Indian mobile number.");
        return;
    }

    // Confirm mobile number matches registration.

    if (phone !== normalizePhone(registrationPhone)) {

        showMessage("Your verified mobile number cannot be changed.");
        return;
    }

    if (!registrationPassword) {

        showMessage("Registration password is missing. Please register again.");
        return;
    }

    showMessage("Submitting your details...", "blue");

    const formData = new FormData(this);
    const details = Object.fromEntries(formData.entries());

    // Personal details

    details.fullName =
        document.getElementById("fullName").value.trim();

    details.email = email;
    details.phone = phone;

    details.country = "India";

    details.houseAddress =
        document.getElementById("houseAddress").value.trim();

    details.locality =
        document.getElementById("locality").value.trim();

    details.city =
        document.getElementById("city").value.trim();

    details.state = stateInput.value.trim();
    details.district = districtInput.value.trim();

    details.pinCode =
        document.getElementById("pinCode").value.trim();

    details.password = registrationPassword;
    details.role = role;

    // Only mobile number was verified during registration.

    details.registrationContact = registrationPhone;
    details.registrationIdentifierType = "phone";

    // Convert optional number fields.

    ["experience", "completionYear"].forEach(function (field) {

        if (details[field] !== undefined) {

            details[field] = details[field] === ""
                ? null
                : Number(details[field]);
        }
    });

    try {

        const response = await fetch(
        "https://smartcivic-backend-production.up.railway.app/register"    ,
            {
                method: "POST",
                credentials: "include",

                headers: {
                    "Content-Type": "application/json"
                },

                body: JSON.stringify(details)
            }
        );

        const result = await response.json();

        if (response.ok) {

            const savedProfile = { ...details };

            delete savedProfile.password;
            delete savedProfile.aadhaarNumber;
            delete savedProfile.panNumber;
            delete savedProfile.registrationContact;
            delete savedProfile.registrationIdentifierType;

            localStorage.setItem(
                "smartCivicProfile",
                JSON.stringify(savedProfile)
            );

            localStorage.setItem("smartCivicRole", role);
            localStorage.setItem("smartCivicHasAccount", "true");

            localStorage.removeItem("smartCivicLoggedOut");

            // Clear temporary registration details.

            sessionStorage.removeItem("smartCivicEmail");
            sessionStorage.removeItem("smartCivicPhone");
            sessionStorage.removeItem("smartCivicContact");
            sessionStorage.removeItem("smartCivicIdentifierType");
            sessionStorage.removeItem("smartCivicPassword");

            // PERSONAL DETAILS SUCCESS MESSAGE

            showMessage(
                "Personal details submitted successfully!",
                "green"
            );

            setTimeout(function () {

                window.location.replace("dashboard.html");

            }, 1000);

        } else {

            showMessage(
                result.message || "Registration failed. Please try again."
            );
        }

    } catch (error) {

        console.error("Registration Error:", error);

        showMessage(
            "Unable to connect to the backend. Please try again."
        );
    }
});
