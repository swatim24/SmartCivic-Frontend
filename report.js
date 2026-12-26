
/* =========================================
   SMART CIVIC - REPORT.JS
   AI Automatic Category Detection
   Matching Report Count Priority
   AI Duplicate Report Detection
   Backend + MySQL Integration
========================================= */

document.addEventListener("DOMContentLoaded", function () {

    // =====================================
    // GET ELEMENTS
    // =====================================

    const getElement = (id) => document.getElementById(id);

    const reportForm = getElement("reportForm");

    const titleInput = getElement("title");
    const descriptionInput = getElement("description");
    const locationInput = getElement("location");
    const photoInput = getElement("photo");

    const categoryInput = getElement("category");
    const categoryButtons = document.querySelectorAll(".category-option");

    const categorySuggestion = getElement("categorySuggestion");
    const suggestionText = getElement("suggestionText");
    const aiCategoryPreview = getElement("aiCategory");

    // Smart Assistance priority elements
    const aiMatchingReports = getElement("aiMatchingReports");
    const aiCountPriority = getElement("aiCountPriority");
    const aiFinalPriority = getElement("aiFinalPriority");

    const charCount = getElement("charCount");
    const fileLabel = getElement("fileLabel");

    const formStage = getElement("formStage");
    const reviewStage = getElement("reviewStage");
    const submittedStage = getElement("submittedStage");

    const editDetailsButton = getElement("editDetails");
    const submitReportButton = getElement("submitReport");

    const trackReportButton = getElement("trackReport");
    const newReportButton = getElement("newReport");
    const copyReportIdButton = getElement("copyReportId");

    const reviewBackButton = getElement("reviewBackButton");

    const API_URL = "https://smartcivic-backend-production.up.railway.app";

    // =====================================
    // AI ANALYSIS STATE
    // =====================================

    let detectedCategory = "";
    let detectedPriority = "";

    let matchingReportCount = 1;

    let isDuplicateDetected = false;
    let matchedMainReportId = "";

    let selectedCategory = "";

    let submittedReportId = "";
    let trackingReportId = "";

    let isDuplicateSubmission = false;

    let isAnalyzing = false;
    let isSubmitting = false;

    let autoAnalysisTimer = null;
    let analysisRequestId = 0;

    let analyzedDetails = "";

    // =====================================
    // CATEGORY MAP
    // =====================================

    const categoryMap = {
        "Road": "Roads",
        "Electricity": "Electricity",
        "Water": "Water Supply",
        "Waste Management": "Waste Management",
        "Streetlight": "Streetlight",
        "Drainage": "Drainage",
        "Public Safety": "Public Safety",
        "Environment": "Environment",
        "Other": "Other"
    };

    // =====================================
    // CATEGORY ICONS
    // =====================================

    const categoryIcons = {
        "Road": "🛣️",
        "Roads": "🛣️",
        "Electricity": "⚡",
        "Water": "💧",
        "Water Supply": "💧",
        "Waste Management": "🗑️",
        "Streetlight": "💡",
        "Drainage": "🌧️",
        "Public Safety": "🚨",
        "Environment": "🌳",
        "Other": "📌"
    };

    function getCategoryDisplay(category) {
        const icon = categoryIcons[category] || "📌";
        return icon + " " + category;
    }

    // =====================================
    // COUNT-BASED PRIORITY
    // =====================================

    function getReportCountPriority(count) {

        count = Number(count) || 1;

        if (count >= 6) {
            return "High";
        }

        if (count >= 3) {
            return "Medium";
        }

        return "Low";
    }

    function calculateFinalPriority(reportCount) {
        return getReportCountPriority(reportCount);
    }

    // =====================================
    // PRIORITY COLOR MANAGEMENT
    // =====================================

    function updatePriorityColors(priority) {

        const priorityClass =
            "priority-" + String(priority || "").toLowerCase();

        const allPriorityClasses = [
            "priority-low",
            "priority-medium",
            "priority-high"
        ];

        if (
            !allPriorityClasses.includes(priorityClass)
        ) {
            return;
        }

        if (aiCountPriority) {

            aiCountPriority.classList.remove(
                ...allPriorityClasses
            );

            aiCountPriority.classList.add(priorityClass);
        }

        if (aiFinalPriority) {

            const finalPriorityContainer =
                aiFinalPriority.closest(".priority-final-result");

            if (finalPriorityContainer) {

                finalPriorityContainer.classList.remove(
                    ...allPriorityClasses
                );

                finalPriorityContainer.classList.add(
                    priorityClass
                );

            } else {

                aiFinalPriority.classList.remove(
                    ...allPriorityClasses
                );

                aiFinalPriority.classList.add(
                    priorityClass
                );
            }
        }
    }

    function clearPriorityColors() {

        const allPriorityClasses = [
            "priority-low",
            "priority-medium",
            "priority-high"
        ];

        if (aiCountPriority) {

            aiCountPriority.classList.remove(
                ...allPriorityClasses
            );
        }

        if (aiFinalPriority) {

            aiFinalPriority.classList.remove(
                ...allPriorityClasses
            );

            const finalPriorityContainer =
                aiFinalPriority.closest(".priority-final-result");

            if (finalPriorityContainer) {

                finalPriorityContainer.classList.remove(
                    ...allPriorityClasses
                );
            }
        }
    }

    // =====================================
    // SMART ASSISTANCE DISPLAY
    // =====================================

    function displayPriorityAnalysis(result) {

        const reportCount = Math.max(
            1,
            Number(
                result.total_reports ??
                result.matching_reports ??
                1
            )
        );

        matchingReportCount = reportCount;

        // Priority is calculated ONLY from report count.
        detectedPriority = calculateFinalPriority(reportCount);

        isDuplicateDetected =
            result.is_duplicate === true;

        matchedMainReportId =
            result.main_report_id || "";

        const countPriority =
            getReportCountPriority(reportCount);

        // Matching report count
        if (aiMatchingReports) {

            aiMatchingReports.textContent =
                reportCount +
                (reportCount === 1 ? " report" : " reports");
        }

        // Count-based priority
        if (aiCountPriority) {
            aiCountPriority.textContent = countPriority;
        }

        // Final priority
        if (aiFinalPriority) {
            aiFinalPriority.textContent = detectedPriority;
        }

        // Apply priority colors
        updatePriorityColors(detectedPriority);

        // Category Detection must show ONLY the category.
        if (aiCategoryPreview) {

            const categoryToDisplay =
                categoryMap[detectedCategory] || detectedCategory;

            aiCategoryPreview.textContent =
                getCategoryDisplay(categoryToDisplay);
        }
    }

    function clearPriorityDisplay() {

        if (aiMatchingReports) {
            aiMatchingReports.textContent = "—";
        }

        if (aiCountPriority) {
            aiCountPriority.textContent = "—";
        }

        if (aiFinalPriority) {
            aiFinalPriority.textContent = "—";
        }

        clearPriorityColors();
    }

    // =====================================
    // DISABLE MANUAL CATEGORY SELECTION
    // =====================================

    categoryButtons.forEach(function (button) {

        button.disabled = true;
        button.style.pointerEvents = "none";
        button.style.cursor = "not-allowed";

        button.setAttribute("aria-disabled", "true");
        button.setAttribute("tabindex", "-1");
        button.setAttribute("aria-pressed", "false");

        button.addEventListener("click", function (event) {
            event.preventDefault();
            event.stopImmediatePropagation();
        }, true);
    });

    // =====================================
    // ICON REFRESH
    // =====================================

    function refreshIcons() {

        if (window.lucide) {
            window.lucide.createIcons();
        }
    }

    // =====================================
    // TOAST
    // =====================================

    function showToast(message, type) {

        if (
            window.SmartCivic &&
            typeof window.SmartCivic.toast === "function"
        ) {
            window.SmartCivic.toast(message, type);
        } else {
            alert(message);
        }
    }

    // =====================================
    // AI CATEGORY SELECTION
    // =====================================

    function selectCategory(category) {

        if (!category) {
            return;
        }

        selectedCategory = category;

        if (categoryInput) {
            categoryInput.value = category;
        }

        categoryButtons.forEach(function (button) {

            const isSelected =
                button.dataset.category === category;

            button.classList.toggle("active", isSelected);
            button.classList.toggle("selected", isSelected);

            button.setAttribute(
                "aria-pressed",
                isSelected ? "true" : "false"
            );

            button.disabled = true;
            button.style.pointerEvents = "none";
            button.style.cursor = "not-allowed";
            button.setAttribute("aria-disabled", "true");
        });

        if (categorySuggestion) {
            categorySuggestion.hidden = false;
        }

        if (suggestionText) {
            suggestionText.textContent = category;
        }

        const statusElement = categorySuggestion
            ? categorySuggestion.querySelector(".ai-status")
            : null;

        if (statusElement) {
            statusElement.innerHTML =
                '<i data-lucide="check-circle"></i> AI selected';
        }

        refreshIcons();
    }

    // =====================================
    // CHARACTER COUNT
    // =====================================

    if (descriptionInput && charCount) {

        descriptionInput.addEventListener("input", function () {
            charCount.textContent =
                descriptionInput.value.length;
        });
    }

    // =====================================
    // AI ANALYSIS REQUEST
    // =====================================

    async function analyzeReport() {

        const title = titleInput.value.trim();
        const description = descriptionInput.value.trim();

        const location = locationInput
            ? locationInput.value.trim()
            : "";

        if (!title || !description) {
            throw new Error(
                "Please enter problem title and description."
            );
        }

        const response = await fetch(
            API_URL + "/reports/analyze",
            {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                credentials: "include",
                body: JSON.stringify({
                    title: title,
                    description: description,
                    location: location
                })
            }
        );

        let result;

        try {
            result = await response.json();
        } catch (error) {
            throw new Error(
                "Invalid response received from AI server."
            );
        }

        if (!response.ok) {
            throw new Error(
                result.message ||
                "AI analysis failed. Please try again."
            );
        }

        if (!result.category) {
            throw new Error(
                "AI did not return a valid category."
            );
        }

        const allowedCategories = [
            "Road",
            "Electricity",
            "Water",
            "Waste Management",
            "Streetlight",
            "Drainage",
            "Public Safety",
            "Environment",
            "Other"
        ];

        if (!allowedCategories.includes(result.category)) {
            throw new Error(
                "AI returned an unsupported category."
            );
        }

        const reportCount = Math.max(
            1,
            Number(
                result.total_reports ??
                result.matching_reports ??
                1
            )
        );

        // Ignore severity-based priority.
        result.total_reports = reportCount;
        result.priority = calculateFinalPriority(reportCount);

        return result;
    }

    // =====================================
    // CLEAR OLD AI RESULT WHEN EDITING
    // =====================================

    function clearAIResult() {

        clearTimeout(autoAnalysisTimer);

        analysisRequestId++;

        detectedCategory = "";
        detectedPriority = "";

        matchingReportCount = 1;

        selectedCategory = "";
        analyzedDetails = "";

        isDuplicateDetected = false;
        matchedMainReportId = "";

        if (categoryInput) {
            categoryInput.value = "";
        }

        categoryButtons.forEach(function (button) {

            button.classList.remove("active", "selected");
            button.setAttribute("aria-pressed", "false");

            button.disabled = true;
            button.style.pointerEvents = "none";
            button.style.cursor = "not-allowed";
            button.setAttribute("aria-disabled", "true");
        });

        if (categorySuggestion) {
            categorySuggestion.hidden = true;
        }

        if (suggestionText) {
            suggestionText.textContent = "Not detected";
        }

        if (aiCategoryPreview) {
            aiCategoryPreview.textContent =
                "Waiting for problem details...";
        }

        clearPriorityDisplay();

        scheduleAutoAnalysis();
    }

    // =====================================
    // AUTOMATIC AI ANALYSIS
    // =====================================

    function scheduleAutoAnalysis() {

        clearTimeout(autoAnalysisTimer);

        const title = titleInput.value.trim();
        const description = descriptionInput.value.trim();

        if (title.length < 3 || description.length < 10) {

            if (aiCategoryPreview) {
                aiCategoryPreview.textContent =
                    "Enter problem title and description for AI detection.";
            }

            return;
        }

        const currentRequestId = analysisRequestId;

        autoAnalysisTimer = setTimeout(async function () {

            const detailsKey =
                title + "|" +
                description + "|" +
                (locationInput ? locationInput.value.trim() : "");

            if (aiCategoryPreview) {
                aiCategoryPreview.textContent =
                    "AI is analyzing the problem and matching reports...";
            }

            try {

                const result = await analyzeReport();

                if (currentRequestId !== analysisRequestId) {
                    return;
                }

                if (
                    titleInput.value.trim() !== title ||
                    descriptionInput.value.trim() !== description
                ) {
                    return;
                }

                const matchingCategory =
                    categoryMap[result.category];

                if (!matchingCategory) {
                    throw new Error(
                        "AI category does not match an available category."
                    );
                }

                detectedCategory = result.category;
                analyzedDetails = detailsKey;

                selectCategory(matchingCategory);

                displayPriorityAnalysis(result);

            } catch (error) {

                if (currentRequestId !== analysisRequestId) {
                    return;
                }

                console.error(
                    "Automatic AI detection error:",
                    error
                );

                if (aiCategoryPreview) {
                    aiCategoryPreview.textContent =
                        "AI detection failed. Please try again.";
                }

                clearPriorityDisplay();

                console.error(error.message || error);
            }

        }, 1000);
    }

    // =====================================
    // INPUT EVENTS
    // =====================================

    if (titleInput) {
        titleInput.addEventListener("input", clearAIResult);
    }

    if (descriptionInput) {
        descriptionInput.addEventListener("input", clearAIResult);
    }

    if (locationInput) {
        locationInput.addEventListener("input", clearAIResult);
    }

    // =====================================
    // PHOTO UPLOAD
    // =====================================

    if (photoInput) {

        photoInput.addEventListener("change", function () {

            const file = photoInput.files[0];

            if (!file) {
                if (fileLabel) {
                    fileLabel.textContent = "No file selected";
                }
                return;
            }

            const allowedTypes = [
                "image/jpeg",
                "image/png"
            ];

            if (!allowedTypes.includes(file.type)) {

                showToast(
                    "Please upload JPG, JPEG or PNG image only.",
                    "error"
                );

                photoInput.value = "";

                if (fileLabel) {
                    fileLabel.textContent = "No file selected";
                }

                return;
            }

            if (file.size > 3 * 1024 * 1024) {

                showToast(
                    "Photo size should not exceed 3 MB.",
                    "error"
                );

                photoInput.value = "";

                if (fileLabel) {
                    fileLabel.textContent = "No file selected";
                }

                return;
            }

            if (fileLabel) {
                fileLabel.textContent =
                    "Selected: " + file.name;
            }
        });
    }

    // =====================================
    // SHOW REVIEW PAGE
    // =====================================

    function showReview() {

        const title = titleInput.value.trim();
        const description = descriptionInput.value.trim();
        const location = locationInput.value.trim();

        if (!detectedCategory || !detectedPriority) {

            showToast(
                "AI analysis is not completed.",
                "error"
            );

            return;
        }

        const reviewTitle = getElement("reviewTitle");
        const reviewDescription = getElement("reviewDescription");
        const reviewCategory = getElement("reviewCategory");
        const reviewLocation = getElement("reviewLocation");
        const reviewPriority = getElement("reviewPriority");
        const reviewConfidence = getElement("reviewConfidence");
        const priorityExplanation = getElement("priorityExplanation");
        const reviewCategoryPreview = getElement("reviewCategoryPreview");
        const similarReportMessage = getElement("similarReportMessage");

        const categoryToDisplay =
            categoryMap[detectedCategory];

        if (reviewTitle) {
            reviewTitle.textContent = title;
        }

        if (reviewDescription) {
            reviewDescription.textContent = description;
        }

        if (reviewCategory) {
            reviewCategory.textContent =
                getCategoryDisplay(categoryToDisplay);
        }

        if (reviewLocation) {
            reviewLocation.textContent = location;
        }

        if (reviewPriority) {
            reviewPriority.textContent =
                detectedPriority + " Priority";
        }

        if (reviewConfidence) {
            reviewConfidence.textContent = "AI analyzed";
        }

        if (priorityExplanation) {
            priorityExplanation.textContent =
                "Matching reports: " + matchingReportCount +
                ". Priority is calculated only from the number of matching reports. " +
                "Current report-count priority: " +
                getReportCountPriority(matchingReportCount) +
                ". Final priority: " + detectedPriority + ".";
        }

        if (reviewCategoryPreview) {
            reviewCategoryPreview.textContent =
                getCategoryDisplay(categoryToDisplay);
        }

        if (similarReportMessage) {

            if (isDuplicateDetected) {

                similarReportMessage.textContent =
                    "A matching problem was detected. " +
                    "Main Report ID: " +
                    (matchedMainReportId || "Available after submission") +
                    ". Matching submissions: " +
                    matchingReportCount + ".";

            } else {

                similarReportMessage.textContent =
                    "No matching existing report was detected. " +
                    "This may be the first report for this problem.";
            }
        }

        if (aiCategoryPreview) {
            aiCategoryPreview.textContent =
                getCategoryDisplay(categoryToDisplay);
        }

        if (formStage) {
            formStage.hidden = true;
        }

        if (reviewStage) {
            reviewStage.hidden = false;
        }

        if (submittedStage) {
            submittedStage.hidden = true;
        }

        updateProgress(2);

        window.scrollTo({
            top: 0,
            behavior: "smooth"
        });

        refreshIcons();
    }

    // =====================================
    // FORM SUBMIT - AI ANALYSIS AND REVIEW
    // =====================================

    if (reportForm) {

        reportForm.addEventListener("submit", async function (event) {

            event.preventDefault();

            if (!reportForm.checkValidity()) {
                reportForm.reportValidity();
                return;
            }

            if (isAnalyzing) {
                return;
            }

            isAnalyzing = true;

            clearTimeout(autoAnalysisTimer);

            const continueButton =
                reportForm.querySelector('button[type="submit"]');

            const originalButtonHTML =
                continueButton ? continueButton.innerHTML : "";

            if (continueButton) {
                continueButton.disabled = true;
                continueButton.textContent = "AI analyzing...";
            }

            try {

                const currentTitle = titleInput.value.trim();
                const currentDescription = descriptionInput.value.trim();
                const currentLocation = locationInput.value.trim();

                const currentDetails =
                    currentTitle + "|" +
                    currentDescription + "|" +
                    currentLocation;

                if (
                    !detectedCategory ||
                    !detectedPriority ||
                    analyzedDetails !== currentDetails
                ) {

                    const requestId = ++analysisRequestId;

                    const result = await analyzeReport();

                    if (requestId !== analysisRequestId) {
                        throw new Error(
                            "Problem details changed. Please continue again."
                        );
                    }

                    if (
                        titleInput.value.trim() !== currentTitle ||
                        descriptionInput.value.trim() !== currentDescription ||
                        locationInput.value.trim() !== currentLocation
                    ) {
                        throw new Error(
                            "Problem details changed. Please continue again."
                        );
                    }

                    detectedCategory = result.category;

                    const matchingCategory =
                        categoryMap[result.category];

                    if (!matchingCategory) {
                        throw new Error(
                            "Unable to match the AI category with the available categories."
                        );
                    }

                    analyzedDetails = currentDetails;

                    selectCategory(matchingCategory);
                    displayPriorityAnalysis(result);
                }

                const finalCategory =
                    categoryMap[detectedCategory];

                if (!finalCategory) {
                    throw new Error(
                        "AI category is not available."
                    );
                }

                selectCategory(finalCategory);

                showReview();

                showToast(
                    "AI analysis completed successfully!",
                    "success"
                );

            } catch (error) {

                console.error("AI analysis error:", error);

                showToast(
                    error.message ||
                    "Unable to analyze your report.",
                    "error"
                );

            } finally {

                isAnalyzing = false;

                if (continueButton) {
                    continueButton.disabled = false;
                    continueButton.innerHTML = originalButtonHTML;
                }

                refreshIcons();
            }
        });
    }

    // =====================================
    // EDIT DETAILS AND BACK BUTTON
    // =====================================

    function goBackToForm() {

        if (reviewStage) {
            reviewStage.hidden = true;
        }

        if (submittedStage) {
            submittedStage.hidden = true;
        }

        if (formStage) {
            formStage.hidden = false;
        }

        updateProgress(1);

        window.scrollTo({
            top: 0,
            behavior: "smooth"
        });
    }

    if (editDetailsButton) {
        editDetailsButton.addEventListener("click", goBackToForm);
    }

    if (reviewBackButton) {
        reviewBackButton.addEventListener("click", goBackToForm);
    }

    // =====================================
    // READ PHOTO AND RESIZE
    // =====================================

    function readPhoto(file) {

        return new Promise(function (resolve, reject) {

            if (!file) {
                resolve("");
                return;
            }

            const reader = new FileReader();

            reader.onerror = function () {
                reject(new Error("Unable to read uploaded photo."));
            };

            reader.onload = function () {

                const image = new Image();

                image.onerror = function () {
                    reject(new Error("Unable to open the uploaded photo."));
                };

                image.onload = function () {

                    const maxSize = 1024;

                    const scale = Math.min(
                        1,
                        maxSize / Math.max(image.width, image.height)
                    );

                    const canvas = document.createElement("canvas");

                    canvas.width = Math.round(image.width * scale);
                    canvas.height = Math.round(image.height * scale);

                    const context = canvas.getContext("2d");

                    if (!context) {
                        reject(new Error("Unable to process uploaded photo."));
                        return;
                    }

                    context.fillStyle = "#ffffff";

                    context.fillRect(
                        0,
                        0,
                        canvas.width,
                        canvas.height
                    );

                    context.drawImage(
                        image,
                        0,
                        0,
                        canvas.width,
                        canvas.height
                    );

                    resolve(
                        canvas.toDataURL("image/jpeg", 0.8)
                    );
                };

                image.src = reader.result;
            };

            reader.readAsDataURL(file);
        });
    }

    // =====================================
    // DUPLICATE REPORT MESSAGE
    // =====================================

    function showDuplicateSubmissionMessage(result) {

        if (!submittedStage) {
            return;
        }

        let messageElement =
            getElement("duplicateSubmissionMessage");

        if (!messageElement) {

            messageElement = document.createElement("div");

            messageElement.id = "duplicateSubmissionMessage";
            messageElement.className = "duplicate-submission-message";

            messageElement.setAttribute("role", "status");

            const submittedIdElement = getElement("submittedId");

            if (
                submittedIdElement &&
                submittedIdElement.parentElement
            ) {

                submittedIdElement.parentElement.insertAdjacentElement(
                    "afterend",
                    messageElement
                );

            } else {

                submittedStage.appendChild(messageElement);
            }
        }

        if (result.is_duplicate) {

            isDuplicateSubmission = true;

            const mainReportId =
                result.main_report_id || trackingReportId;

            messageElement.textContent =
                "Already reported – linked to " +
                mainReportId +
                ". Your original report " +
                submittedReportId +
                " is saved. Track the consolidated main report using the Track Report button.";

            messageElement.hidden = false;

        } else {

            isDuplicateSubmission = false;

            messageElement.textContent = "";
            messageElement.hidden = true;
        }
    }

    // =====================================
    // SAVE REPORT TO FLASK AND MYSQL
    // =====================================

    async function saveComplaint() {

        if (isSubmitting) {
            return;
        }

        const title = titleInput.value.trim();
        const description = descriptionInput.value.trim();
        const location = locationInput.value.trim();
        const photo = photoInput ? photoInput.files[0] : null;

        if (!title || !description || !location) {
            showToast(
                "Please fill all required details.",
                "error"
            );
            return;
        }

        if (!detectedCategory || !detectedPriority) {
            showToast(
                "AI analysis is missing. Please analyze your report again.",
                "error"
            );
            goBackToForm();
            return;
        }

        const aiSelectedCategory =
            categoryMap[detectedCategory];

        if (!aiSelectedCategory) {
            showToast(
                "AI category is missing. Please analyze your report again.",
                "error"
            );
            goBackToForm();
            return;
        }

        selectedCategory = aiSelectedCategory;

        if (categoryInput) {
            categoryInput.value = aiSelectedCategory;
        }

        isSubmitting = true;

        if (submitReportButton) {
            submitReportButton.disabled = true;
        }

        const originalButtonHTML =
            submitReportButton ? submitReportButton.innerHTML : "";

        if (submitReportButton) {
            submitReportButton.textContent = "Submitting...";
        }

        try {

            const photoData = await readPhoto(photo);

            const response = await fetch(
                API_URL + "/reports",
                {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json"
                    },
                    credentials: "include",
                    body: JSON.stringify({
                        title: title,
                        description: description,
                        location: location,
                        category: aiSelectedCategory,
                        photo: photoData
                    })
                }
            );

            let result;

            try {
                result = await response.json();
            } catch (error) {
                throw new Error(
                    "Invalid response received from server."
                );
            }

            if (!response.ok) {
                throw new Error(
                    result.message ||
                    "Unable to submit your report."
                );
            }

            submittedReportId = result.report_id;

            if (!submittedReportId && result.issue_id) {
                submittedReportId =
                    "SC-" +
                    String(result.issue_id).padStart(6, "0");
            }

            if (!submittedReportId) {
                throw new Error(
                    "Report was saved, but the server did not return a report ID."
                );
            }

            isDuplicateSubmission =
                result.is_duplicate === true;

            trackingReportId = isDuplicateSubmission
                ? (result.main_report_id || submittedReportId)
                : submittedReportId;

            matchingReportCount = Math.max(
                1,
                Number(result.total_reports ?? 1)
            );

            detectedPriority =
                calculateFinalPriority(matchingReportCount);

            const submittedId = getElement("submittedId");

            if (submittedId) {
                submittedId.textContent = submittedReportId;
            }

            showDuplicateSubmissionMessage(result);

            if (formStage) {
                formStage.hidden = true;
            }

            if (reviewStage) {
                reviewStage.hidden = true;
            }

            if (submittedStage) {
                submittedStage.hidden = false;
            }

            updateProgress(3);
            updateComplaintCount();

            if (
                window.SmartCivic &&
                typeof window.SmartCivic.notifyEvent === "function"
            ) {
                window.SmartCivic.notifyEvent(
                    "reportSubmitted",
                    submittedReportId
                );
            }

            if (isDuplicateSubmission) {
                showToast(
                    "Your report is saved and linked to an existing civic issue.",
                    "success"
                );
            } else {
                showToast(
                    "Your report has been submitted successfully!",
                    "success"
                );
            }

            window.scrollTo({
                top: 0,
                behavior: "smooth"
            });

            refreshIcons();

        } catch (error) {

            console.error("Report submission error:", error);

            showToast(
                error.message ||
                "Unable to submit your report. Please try again.",
                "error"
            );

        } finally {

            isSubmitting = false;

            if (submitReportButton) {
                submitReportButton.disabled = false;
                submitReportButton.innerHTML = originalButtonHTML;
            }

            refreshIcons();
        }
    }

    if (submitReportButton) {

        submitReportButton.addEventListener(
            "click",
            function (event) {
                event.preventDefault();
                saveComplaint();
            }
        );
    }

    // =====================================
    // COPY REPORT ID
    // =====================================

    function copyText(text) {

        if (navigator.clipboard && window.isSecureContext) {
            return navigator.clipboard.writeText(text);
        }

        return new Promise(function (resolve, reject) {

            const area = document.createElement("textarea");

            area.value = text;
            area.setAttribute("readonly", "");

            area.style.position = "fixed";
            area.style.opacity = "0";

            document.body.appendChild(area);

            area.select();

            let copied = false;

            try {
                copied = document.execCommand("copy");
            } catch (error) {
                copied = false;
            }

            area.remove();

            copied
                ? resolve()
                : reject(new Error("Copy failed"));
        });
    }

    const copyButtonHTML =
        copyReportIdButton ? copyReportIdButton.innerHTML : "";

    let copyResetTimer;

    if (copyReportIdButton) {

        copyReportIdButton.addEventListener(
            "click",
            function () {

                if (!submittedReportId) {
                    return;
                }

                function showCopyState(label, className) {

                    clearTimeout(copyResetTimer);

                    copyReportIdButton.classList.remove(
                        "copied",
                        "copy-failed"
                    );

                    if (className) {
                        copyReportIdButton.classList.add(className);
                    }

                    copyReportIdButton.innerHTML =
                        '<i data-lucide="' +
                        (className === "copied" ? "check" : "copy") +
                        '"></i> ' + label;

                    refreshIcons();

                    copyResetTimer = setTimeout(function () {

                        copyReportIdButton.classList.remove(
                            "copied",
                            "copy-failed"
                        );

                        copyReportIdButton.innerHTML = copyButtonHTML;

                        refreshIcons();

                    }, 1800);
                }

                copyText(submittedReportId)

                    .then(function () {
                        showCopyState("Copied!", "copied");
                    })

                    .catch(function () {
                        showCopyState("Copy failed", "copy-failed");
                    });
            }
        );
    }

    // =====================================
    // TRACK REPORT
    // =====================================

    if (trackReportButton) {

        trackReportButton.addEventListener(
            "click",
            function () {

                const reportToTrack =
                    trackingReportId || submittedReportId;

                if (reportToTrack) {

                    window.location.href =
                        "complaints.html?reportId=" +
                        encodeURIComponent(reportToTrack);

                } else {

                    window.location.href = "complaints.html";
                }
            }
        );
    }

    // =====================================
    // CREATE NEW REPORT
    // =====================================

    if (newReportButton) {

        newReportButton.addEventListener(
            "click",
            function () {

                reportForm.reset();

                clearTimeout(autoAnalysisTimer);

                analysisRequestId++;

                detectedCategory = "";
                detectedPriority = "";

                matchingReportCount = 1;
                selectedCategory = "";
                analyzedDetails = "";

                isDuplicateDetected = false;
                matchedMainReportId = "";

                submittedReportId = "";
                trackingReportId = "";

                isDuplicateSubmission = false;

                const duplicateMessage =
                    getElement("duplicateSubmissionMessage");

                if (duplicateMessage) {
                    duplicateMessage.textContent = "";
                    duplicateMessage.hidden = true;
                }

                if (categoryInput) {
                    categoryInput.value = "";
                }

                categoryButtons.forEach(function (button) {

                    button.classList.remove("active", "selected");

                    button.setAttribute("aria-pressed", "false");

                    button.disabled = true;
                    button.style.pointerEvents = "none";
                    button.style.cursor = "not-allowed";
                    button.setAttribute("aria-disabled", "true");
                });

                if (categorySuggestion) {
                    categorySuggestion.hidden = true;
                }

                if (suggestionText) {
                    suggestionText.textContent = "Not detected";
                }

                if (aiCategoryPreview) {
                    aiCategoryPreview.textContent =
                        "Waiting for problem details...";
                }

                clearPriorityDisplay();

                if (charCount) {
                    charCount.textContent = "0";
                }

                if (fileLabel) {
                    fileLabel.textContent = "No file selected";
                }

                if (submittedStage) {
                    submittedStage.hidden = true;
                }

                if (reviewStage) {
                    reviewStage.hidden = true;
                }

                if (formStage) {
                    formStage.hidden = false;
                }

                updateProgress(1);

                window.scrollTo({
                    top: 0,
                    behavior: "smooth"
                });

                refreshIcons();
            }
        );
    }

    // =====================================
    // PROGRESS STEPS
    // =====================================

    function updateProgress(currentStep) {

        const steps =
            document.querySelectorAll(".report-step");

        steps.forEach(function (step, index) {

            step.classList.remove("active", "completed");

            if (index + 1 < currentStep) {
                step.classList.add("completed");
            } else if (index + 1 === currentStep) {
                step.classList.add("active");
            }
        });

        const dot1 = getElement("dot1");
        const dot2 = getElement("dot2");
        const dot3 = getElement("dot3");

        const line1 = getElement("line1");
        const line2 = getElement("line2");

        if (dot1) {
            dot1.textContent = currentStep > 1 ? "✓" : "1";
        }

        if (dot2) {
            dot2.textContent = currentStep > 2 ? "✓" : "2";
        }

        if (dot3) {
            dot3.textContent = "3";
        }

        if (line1) {
            line1.style.background =
                currentStep > 1 ? "#1762ff" : "#e3e9f2";
        }

        if (line2) {
            line2.style.background =
                currentStep > 2 ? "#1762ff" : "#e3e9f2";
        }
    }

    // =====================================
    // SIDEBAR COMPLAINT COUNT
    // =====================================

    function updateComplaintCount() {

        if (
            window.SmartCivic &&
            typeof window.SmartCivic.updateSidebarCounts === "function"
        ) {
            window.SmartCivic.updateSidebarCounts();
        }
    }

    // =====================================
    // INITIAL SETUP
    // =====================================

    clearPriorityDisplay();

    updateProgress(1);
    updateComplaintCount();

    refreshIcons();

});
