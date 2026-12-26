
/* =========================================
   SMART CIVIC - MY PROFILE JS
   Photo Upload, Personal Details, My Reports
   AI Duplicate Report Integration
========================================= */

(function () {

    const SC = window.SmartCivic;

    const details = SC.getProfile();
    const role = SC.getRole();
    const name = SC.getName();

    const API_URL = "https://smartcivic-backend-production.up.railway.app";

    // ---------- HEADER ----------

    document.getElementById("profileName").textContent = name;
    document.getElementById("profileRole").textContent = role;

    // ---------- PROFILE PHOTO ----------

    const photoInput = document.getElementById("photoInput");
    const removePhotoBtn = document.getElementById("removePhotoBtn");
    const photoMessage = document.getElementById("photoMessage");

    function showPhotoMessage(text, isError) {
        photoMessage.textContent = text;
        photoMessage.style.color = isError ? "#dc2626" : "#059669";
    }

    function updatePhotoButtons() {
        removePhotoBtn.hidden = !SC.getPhoto();
    }

    function openPhotoPicker() {
        photoInput.click();
    }

    document.getElementById("changePhotoBtn")
        .addEventListener("click", openPhotoPicker);

    document.getElementById("changePhotoLink")
        .addEventListener("click", openPhotoPicker);

    document.getElementById("profileAvatar")
        .addEventListener("click", openPhotoPicker);

    photoInput.addEventListener("change", function () {

        const file = photoInput.files[0];

        if (!file) return;

        SC.setPhoto(file)
            .then(function () {
                showPhotoMessage("Profile photo updated.", false);
                updatePhotoButtons();
            })
            .catch(function (error) {
                showPhotoMessage(error.message, true);
            })
            .finally(function () {
                photoInput.value = "";
            });

    });

    removePhotoBtn.addEventListener("click", function () {
        SC.removePhoto();
        showPhotoMessage("Profile photo removed.", false);
        updatePhotoButtons();
    });

    updatePhotoButtons();

    // ---------- PERSONAL DETAILS ----------

    const container = document.getElementById("profileDetails");

    if (Object.keys(details).length === 0) {

        container.textContent =
            "No profile details found. Please complete your profile.";

    } else {

        Object.entries(details).forEach(([key, value]) => {

            if (
                value === "" ||
                value === null ||
                value === undefined
            ) return;

            const item = document.createElement("div");
            item.className = "detail-item";

            const label = document.createElement("p");

            label.textContent = key
                .replace(/([A-Z])/g, " $1")
                .replace(/^./, char => char.toUpperCase());

            const content = document.createElement("h3");

            content.textContent = Array.isArray(value)
                ? value.join(", ")
                : String(value);

            item.append(label, content);
            container.appendChild(item);

        });

    }

    // ---------- MY REPORTS ----------

    function formatDate(value) {

        if (!value) return "";

        const date = new Date(value);

        if (isNaN(date.getTime())) return "";

        return date.toLocaleDateString("en-IN", {
            day: "numeric",
            month: "short",
            year: "numeric"
        });

    }

    function renderMyReports(reports) {

        const list = document.getElementById("myReportsList");

        document.getElementById("myReportsCount").textContent =
            reports.length;

        if (reports.length === 0) {

            list.innerHTML =
                '<p class="my-reports-empty">' +
                'You have not reported any problems yet. ' +
                '<a href="report.html">Report a problem</a>' +
                '</p>';

            return;
        }

        list.innerHTML = reports.map(function (report) {

            // Original report ID belongs to this citizen.

            const originalId = report.report_id ||
                ("SC-" + String(report.issue_id).padStart(6, "0"));

            // Duplicate reports use the main report for tracking.

            const isDuplicate = report.is_duplicate === true;

            const mainReportId = report.main_report_id || originalId;

            const trackingId = isDuplicate
                ? mainReportId
                : originalId;

            // Use main issue status for duplicate tracking.

            const status = (
                isDuplicate && report.main_status
                    ? report.main_status
                    : report.status
            ) || "Pending";

            const statusClass = status
                .toLowerCase()
                .replace(/\s+/g, "-");

            const createdAt = formatDate(report.created_at);

            const duplicateMessage = isDuplicate
                ? (
                    '<div class="my-report-duplicate-message">' +
                        '<span>Already reported</span>' +
                        ' – linked to ' +
                        '<strong>' +
                            SC.escapeHTML(mainReportId) +
                        '</strong>' +
                        '<p>Your original report is saved. Track the main consolidated issue.</p>' +
                    '</div>'
                )
                : '';

            return (

                '<a class="my-report-item" href="complaints.html?reportId=' +
                    encodeURIComponent(trackingId) + '">' +

                    '<div class="my-report-main">' +

                        '<span class="my-report-id">' +
                            SC.escapeHTML(originalId) +
                        '</span>' +

                        '<h3>' +
                            SC.escapeHTML(report.title || "Untitled report") +
                        '</h3>' +

                        '<p>' +
                            SC.escapeHTML(report.category || "Other") +
                            ' &middot; ' +
                            SC.escapeHTML(report.location || "Location not provided") +
                            (createdAt
                                ? ' &middot; ' + createdAt
                                : '') +
                        '</p>' +

                        duplicateMessage +

                    '</div>' +

                    '<span class="my-report-status ' + statusClass + '">' +
                        SC.escapeHTML(status) +
                    '</span>' +

                '</a>'

            );

        }).join("");

    }

    // ---------- FETCH REPORTS FROM MYSQL ----------

    async function loadMyReports() {

        const list = document.getElementById("myReportsList");

        list.innerHTML =
            '<p class="my-reports-empty">Loading your reports...</p>';

        try {

            const response = await fetch(
                API_URL + "/reports",
                {
                    method: "GET",
                    credentials: "include"
                }
            );

            const result = await response.json();

            if (!response.ok) {

                if (response.status === 401) {

                    list.textContent =
                        "Please log in to view your reports.";

                    return;

                }

                throw new Error(
                    result.message || "Unable to load your reports."
                );

            }

            renderMyReports(result.reports || []);

        } catch (error) {

            console.error("My Reports loading error:", error);

            list.innerHTML =
                '<p class="my-reports-empty">' +
                'Unable to load your reports. Please refresh the page.' +
                '</p>';

        }

    }

    loadMyReports();

    // ---------- SCROLL TO MY REPORTS ----------

    if (window.location.hash === "#myReports") {

        document.getElementById("myReports").scrollIntoView();

    }

})();
