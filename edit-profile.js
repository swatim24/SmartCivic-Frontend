
(function () {

    const BACKEND_URL = "https://smartcivic-backend-production.up.railway.app";

    document.addEventListener("DOMContentLoaded", function () {

        const form = document.getElementById("editProfileForm");

        if (!form) {
            console.error("Edit profile form not found.");
            return;
        }

        const message = document.getElementById("message");
        const saveButton = document.getElementById("saveButton");

        const fullName = document.getElementById("fullName");
        const email = document.getElementById("email");
        const phone = document.getElementById("phone");

        const country = document.getElementById("country");
        const houseAddress = document.getElementById("houseAddress");
        const locality = document.getElementById("locality");
        const city = document.getElementById("city");
        const state = document.getElementById("state");
        const district = document.getElementById("district");
        const pinCode = document.getElementById("pinCode");

        const academicSection = document.getElementById(
            "academicDetailsSection"
        );

        const academicFields = document.getElementById(
            "academicFields"
        );


        // --------------------------------------------------
        // MESSAGE DISPLAY
        // --------------------------------------------------

        function showMessage(text, success = false) {

            message.textContent = text;

            message.style.color = success ? "green" : "red";
        }


        // --------------------------------------------------
        // MOBILE NUMBER IS READ-ONLY
        // --------------------------------------------------

        phone.readOnly = true;
        email.readOnly = false;


        // --------------------------------------------------
        // ACADEMIA ROLE LIST
        // --------------------------------------------------

        const academiaRoles = [
            "students",
            "research scholars",
            "research scholar",
            "faculty members",
            "faculty member",
            "other academic staff"
        ];


        // --------------------------------------------------
        // CREATE ACADEMIC INPUT FIELD
        // --------------------------------------------------

        function addAcademicField(
            label,
            name,
            type = "text",
            required = false,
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

                options.forEach(function (option) {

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
            field.id = "academic_" + name;
            field.required = required;

            wrapper.appendChild(fieldLabel);
            wrapper.appendChild(field);

            academicFields.appendChild(wrapper);

            return field;
        }


        // --------------------------------------------------
        // CREATE ACADEMIC FIELDS BASED ON ROLE
        // --------------------------------------------------

        function createAcademicFields(role) {

            const normalizedRole = String(role || "")
                .trim()
                .toLowerCase();

            academicFields.innerHTML = "";

            if (!academiaRoles.includes(normalizedRole)) {

                academicSection.hidden = true;
                return;

            }

            academicSection.hidden = false;


            // STUDENTS
            // ----------------------------------------------

            if (normalizedRole === "students") {

                addAcademicField(
                    "College Name",
                    "college",
                    "text",
                    true
                );

                addAcademicField(
                    "USN ID",
                    "studentId",
                    "text",
                    true
                );

                addAcademicField(
                    "Course",
                    "course",
                    "text",
                    true
                );

                addAcademicField(
                    "Branch",
                    "department",
                    "text",
                    true
                );

                addAcademicField(
                    "Current Year of Study",
                    "year",
                    "text",
                    true
                );

                addAcademicField(
                    "Skills",
                    "skills",
                    "text",
                    true
                );

                addAcademicField(
                    "Area of Interest",
                    "interest",
                    "text",
                    false
                );

            }


            // RESEARCH SCHOLARS
            // ----------------------------------------------

            if (
                normalizedRole === "research scholars" ||
                normalizedRole === "research scholar"
            ) {

                addAcademicField(
                    "College / University Name",
                    "college",
                    "text",
                    true
                );

                addAcademicField(
                    "Research Scholar ID",
                    "researchId",
                    "text",
                    true
                );

                addAcademicField(
                    "Research Programme",
                    "programme",
                    "text",
                    true
                );

                addAcademicField(
                    "Research Department / Field",
                    "department",
                    "text",
                    true
                );

                addAcademicField(
                    "Research Area / Topic",
                    "researchTopic",
                    "text",
                    true
                );

                addAcademicField(
                    "Research Area of Interest",
                    "interest",
                    "text",
                    false
                );

                addAcademicField(
                    "Research Skills",
                    "skills",
                    "text",
                    true
                );

                addAcademicField(
                    "Research Supervisor Name",
                    "supervisor",
                    "text",
                    true
                );

                addAcademicField(
                    "Expected Year of Completion",
                    "completionYear",
                    "number",
                    true
                );

            }


            // FACULTY MEMBERS
            // ----------------------------------------------

            if (
                normalizedRole === "faculty members" ||
                normalizedRole === "faculty member"
            ) {

                addAcademicField(
                    "College / University Name",
                    "college",
                    "text",
                    true
                );

                addAcademicField(
                    "Highest Qualification",
                    "qualification",
                    "text",
                    true
                );

                addAcademicField(
                    "Department",
                    "department",
                    "text",
                    true
                );

                const designationField = addAcademicField(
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

                const otherJobField = addAcademicField(
                    "Enter Your Job Role",
                    "otherJobRole",
                    "text",
                    false
                );

                function updateOtherJobVisibility() {

                    const isOther =
                        designationField.value === "Other";

                    otherJobField.parentElement.style.display =
                        isOther ? "block" : "none";

                    if (!isOther) {
                        otherJobField.value = "";
                    }
                }

                designationField.addEventListener(
                    "change",
                    updateOtherJobVisibility
                );

                addAcademicField(
                    "Areas of Expertise",
                    "expertise",
                    "text",
                    false
                );

                addAcademicField(
                    "Research Interest",
                    "researchInterest",
                    "text",
                    false
                );

                addAcademicField(
                    "Years of Experience",
                    "experience",
                    "number",
                    false
                );

                addAcademicField(
                    "Skills",
                    "skills",
                    "text",
                    true
                );

            }


            // OTHER ACADEMIC STAFF
            // ----------------------------------------------

            if (normalizedRole === "other academic staff") {

                addAcademicField(
                    "College / University Name",
                    "college",
                    "text",
                    true
                );

                addAcademicField(
                    "Department / Office",
                    "department",
                    "text",
                    true
                );

                addAcademicField(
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
        // LOAD EXISTING PROFILE
        // --------------------------------------------------

        async function loadProfile() {

            try {

                const response = await fetch(
                    BACKEND_URL + "/profile",
                    {
                        method: "GET",
                        credentials: "include"
                    }
                );

                const data = await response.json();

                if (!response.ok) {

                    throw new Error(
                        data.message || "Unable to load profile."
                    );

                }


                // PERSONAL DETAILS

                fullName.value = data.full_name || "";
                email.value = data.email || "";
                phone.value = data.phone || "";

                country.value = data.country || "";
                houseAddress.value = data.house_address || "";
                locality.value = data.locality || "";
                city.value = data.city || "";
                state.value = data.state || "";
                district.value = data.district || "";
                pinCode.value = data.pin_code || "";


                // CREATE ROLE-SPECIFIC ACADEMIC FIELDS

                createAcademicFields(data.role);


                // LOAD EXISTING ACADEMIC VALUES

                const academicMappings = [
                    "college",
                    "studentId",
                    "course",
                    "department",
                    "year",
                    "researchId",
                    "programme",
                    "researchTopic",
                    "interest",
                    "skills",
                    "supervisor",
                    "completionYear",
                    "qualification",
                    "designation",
                    "otherJobRole",
                    "expertise",
                    "researchInterest",
                    "experience",
                    "jobRole"
                ];

                academicMappings.forEach(function (fieldName) {

                    const field = academicFields.querySelector(
                        '[name="' + fieldName + '"]'
                    );

                    if (field && data[fieldName] !== undefined) {

                        field.value = data[fieldName] ?? "";

                    }

                });


                // HANDLE FACULTY OTHER DESIGNATION

                const designationField =
                    academicFields.querySelector(
                        '[name="designation"]'
                    );

                if (designationField) {

                    designationField.dispatchEvent(
                        new Event("change")
                    );

                }

            } catch (error) {

                showMessage(error.message);

            }

        }


        // --------------------------------------------------
        // SAVE PROFILE
        // --------------------------------------------------

        form.addEventListener("submit", async function (event) {

            event.preventDefault();

            if (!form.checkValidity()) {

                form.reportValidity();
                return;

            }

            saveButton.disabled = true;

            showMessage("Saving your profile...", true);

            try {

                const profileData = {

                    fullName: fullName.value.trim(),
                    email: email.value.trim(),

                    // Keep existing verified mobile number
                    phone: phone.value.trim(),

                    country: country.value.trim(),
                    houseAddress: houseAddress.value.trim(),
                    locality: locality.value.trim(),
                    city: city.value.trim(),
                    state: state.value.trim(),
                    district: district.value.trim(),
                    pinCode: pinCode.value.trim()

                };


                // COLLECT ACADEMIC DETAILS

                const academicInputs =
                    academicFields.querySelectorAll(
                        "input, select"
                    );

                academicInputs.forEach(function (field) {

                    if (!field.disabled) {

                        profileData[field.name] =
                            field.value.trim();

                    }

                });


                const response = await fetch(
                    BACKEND_URL + "/profile",
                    {
                        method: "PUT",
                        credentials: "include",
                        headers: {
                            "Content-Type": "application/json"
                        },
                        body: JSON.stringify(profileData)
                    }
                );

                const data = await response.json();

                if (!response.ok) {

                    throw new Error(
                        data.message || "Unable to update profile."
                    );

                }


                // UPDATE LOCAL PROFILE INFORMATION

                let savedProfile = {};

                try {

                    savedProfile = JSON.parse(
                        localStorage.getItem(
                            "smartCivicProfile"
                        ) || "{}"
                    );

                } catch (error) {

                    savedProfile = {};

                }

                Object.assign(savedProfile, profileData);

                localStorage.setItem(
                    "smartCivicProfile",
                    JSON.stringify(savedProfile)
                );


                showMessage(
                    "Personal details are submitted successfully.",
                    true
                );

                setTimeout(function () {

                    window.location.href = "my-profile.html";

                }, 1000);


            } catch (error) {

                showMessage(error.message);

            } finally {

                saveButton.disabled = false;

            }

        });


        // --------------------------------------------------
        // INITIALIZE
        // --------------------------------------------------

        loadProfile();

    });

})();
