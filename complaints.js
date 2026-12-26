/* =========================================
   SMART CIVIC - COMPLAINTS.JS
   Database-connected complaints page
========================================= */

document.addEventListener("DOMContentLoaded", function () {

    // =====================================
    // GET HTML ELEMENTS
    // =====================================

    const complaintList = document.getElementById("complaintList");
    const complaintsCount = document.getElementById("complaintsCount");

    const complaintSearch = document.getElementById("complaintSearch");
    const sortComplaints = document.getElementById("sortComplaints");

    const statusFilters = document.querySelectorAll(".status-filter");

    const categoryFilter = document.getElementById("categoryFilter");
    const priorityFilter = document.getElementById("priorityFilter");

    const moreFiltersButton = document.getElementById("moreFiltersButton");
    const extraFilters = document.getElementById("extraFilters");

    const detailsEmptyState = document.getElementById("detailsEmptyState");
    const complaintDetailsContent = document.getElementById("complaintDetailsContent");

    const statusUpdateBox = document.getElementById("statusUpdateBox");
    const statusButtons = document.getElementById("statusButtons");
    const actionPanel = document.getElementById("actionPanel");
    const solutionArea = document.getElementById("solutionArea");
    const resolutionSteps = document.getElementById("resolutionSteps");
    const trackSection = document.getElementById("trackSection");
    const trackComplaintBtn = document.getElementById("trackComplaintBtn");
    const trackComplaintLabel = document.getElementById("trackComplaintLabel");
    const confirmOverlay = document.getElementById("confirmOverlay");

    // CITIZEN QUESTIONS & SUGGESTIONS

    const citizenInputsList = document.getElementById("citizenInputsList");
    const citizenInputCount = document.getElementById("citizenInputCount");

    const toggleCitizenInput = document.getElementById("toggleCitizenInput");
    const citizenInputForm = document.getElementById("citizenInputForm");

    const citizenInputText = document.getElementById("citizenInputText");
    const submitCitizenInput = document.getElementById("submitCitizenInput");

    // TIME LIMITS

    const EDIT_LIMIT_MINUTES = 30;
    const DELETE_EVERYONE_LIMIT_MINUTES = 15;

    const STORAGE_KEY = "smartCivicReports";

    const API_URL = "https://smartcivic-backend-production.up.railway.app";

    let complaints = [];
    let citizenInputs = [];

    let selectedComplaintId = "";
    let trackOpen = false;
    let openPanel = "";
    let editingInputId = null;
    let pendingDelete = null;

    const pageParams = new URLSearchParams(window.location.search);

    let activeStatus = pageParams.get("status") || "All";

    const requestedReportId = pageParams.get("reportId");


    // =====================================
    // LOAD COMPLAINTS FROM MYSQL
    // =====================================

    async function loadComplaints() {

        try {

            const response = await fetch(API_URL + "/reports/all", {
                method: "GET",
                credentials: "include"
            });

            const result = await response.json();

            if (!response.ok) {
                throw new Error(result.message || "Unable to load complaints.");
            }

            complaints = Array.isArray(result.reports)
                ? result.reports
                : [];

            localStorage.setItem(
                STORAGE_KEY,
                JSON.stringify(complaints)
            );

            return true;

        } catch (error) {

            console.error("Unable to load complaints:", error);

            complaints = [];

            window.SmartCivic.toast(
                "Unable to load complaints. Please check the backend and login.",
                "error"
            );

            return false;

        }

    }


    // =====================================
    // LOAD CITIZEN INPUTS FROM MYSQL
    // =====================================

    async function loadCitizenInputs() {

        try {

            const response = await fetch(
                API_URL + "/citizen-inputs",
                {
                    method: "GET",
                    credentials: "include"
                }
            );

            const result = await response.json();

            if (!response.ok) {
                throw new Error(
                    result.message || "Unable to load citizen inputs."
                );
            }

            citizenInputs = Array.isArray(result.inputs)
                ? result.inputs.map(function (item) {

                    return {
                        id: String(item.input_id),
                        userId: item.user_id,
                        issueId: item.issue_id,
                        type: item.input_type,
                        author: item.full_name,
                        content: item.message,
                        createdAt: item.created_at,
                        edited: false
                    };

                })
                : [];

            return true;

        } catch (error) {

            console.error("Unable to load citizen inputs:", error);

            citizenInputs = [];

            window.SmartCivic.toast(
                "Unable to load citizen questions and suggestions.",
                "error"
            );

            return false;

        }

    }


    // =====================================
    // SAVE LOCAL COMPLAINT CACHE
    // =====================================

    function saveComplaints() {

        try {

            localStorage.setItem(
                STORAGE_KEY,
                JSON.stringify(complaints)
            );

            return true;

        } catch (error) {

            window.SmartCivic.toast(
                "Unable to save complaint details.",
                "error"
            );

            return false;

        }

    }


    // =====================================
    // HELPER FUNCTIONS
    // =====================================

    function getReportId(complaint) {

        if (complaint.report_id) return String(complaint.report_id);

        if (complaint.reportId) return String(complaint.reportId);

        if (complaint.id) return String(complaint.id);

        if (complaint.complaintId) return String(complaint.complaintId);

        if (complaint.issue_id) {
            return "SC-" + String(complaint.issue_id).padStart(6, "0");
        }

        return "";

    }

        function getPriority(complaint) {

        const priority = String(
            complaint.priority || "Medium"
        ).trim().toLowerCase();

        if (priority === "high") return "High";
        if (priority === "low") return "Low";
        if (priority === "medium" || priority === "normal") return "Medium";

        return "Medium";

    }


    // =====================================
    // NINE RESOLUTION STAGES
    // =====================================

    const STAGES = [
        { n: 1, title: "Report submitted" },
        { n: 2, title: "Problem selected" },
        { n: 3, title: "Draft created" },
        { n: 4, title: "Solution developed" },
        { n: 5, title: "Solution submitted" },
        { n: 6, title: "Under review" },
        { n: 7, title: "Approved" },
        { n: 8, title: "Needs improvement" },
        { n: 9, title: "Resolved" }
    ];


    function stageTitle(n) {

        return STAGES[n - 1]
            ? STAGES[n - 1].title
            : "Unknown stage";

    }


    function statusForStage(n) {

        if (n >= 9) return "Resolved";

        if (n >= 6 && n <= 7) return "Final Verification";

        if (n >= 2) return "In Progress";

        return "Pending";

    }


    function getStage(complaint) {

        const saved = Number(complaint.stage);

        if (saved >= 1 && saved <= 9) return saved;

        const status = String(complaint.status || "")
            .trim()
            .toLowerCase();

        if (status === "resolved") return 9;

        if (status === "under review" || status === "final verification") {
            return 6;
        }

        if (status === "in progress") return 2;

        return 1;

    }


    function getStatus(complaint) {

        const stage = getStage(complaint);

        return statusForStage(stage);

    }


    // =====================================
    // ROLE PERMISSIONS
    // =====================================

    function getRoleGroup() {

        const role = String(
            window.SmartCivic.getRole() || ""
        ).trim().toLowerCase();

        if (role === "citizen") return "citizen";

        if (role === "government") return "government";

        if (role === "industry") return "industry";

        return "academia";

    }


    function isSolver() {

        const group = getRoleGroup();

        return group === "academia" || group === "industry";

    }


    function isGovernment() {

        return getRoleGroup() === "government";

    }
    // =====================================
// ACADEMIA AI RECOMMENDATIONS
// =====================================

function isAcademiaUser() {

    const role = String(
        window.SmartCivic.getRole() || ""
    ).trim().toLowerCase();

    return [
        "academia",
        "student",
        "students",
        "research scholar",
        "research scholars",
        "faculty member",
        "faculty members",
        "other academic staff"
    ].includes(role);

}

function isRecommended(complaint) {

    return (
        complaint.is_recommended === true ||
        complaint.is_recommended === 1 ||
        String(complaint.is_recommended).toLowerCase() === "true" ||
        String(complaint.is_recommended) === "1"
    );

}

function getMatchScore(complaint) {

    const score = Number(complaint.match_score);

    if (!Number.isFinite(score)) return 0;

    return Math.max(0, Math.min(100, Math.round(score)));

}


    function formatDateTime(value) {

        if (!value) return "";

        const date = new Date(value);

        if (isNaN(date.getTime())) return "";

        return date.toLocaleString("en-IN", {
            day: "numeric",
            month: "short",
            year: "numeric",
            hour: "numeric",
            minute: "2-digit"
        });

    }


    function getLog(complaint) {

        return Array.isArray(complaint.stageLog)
            ? complaint.stageLog
            : [];

    }


    function lastLogFor(complaint, n) {

        const log = getLog(complaint).filter(function (entry) {
            return Number(entry.stage) === n;
        });

        return log.length ? log[log.length - 1] : null;

    }


    
function visitedStages(complaint) {

    const currentStage = getStage(complaint);
    const log = getLog(complaint);

    // Find the latest Needs Improvement stage.
    const lastImprovementIndex = log
        .map(function (entry) {
            return Number(entry.stage);
        })
        .lastIndexOf(8);

    // Start a new revision after Needs Improvement.
    const currentRevisionLog = lastImprovementIndex >= 0
        ? log.slice(lastImprovementIndex + 1)
        : log;

    // Only Report submitted is completed initially.
    const visited = new Set([1]);

    // Problem selected is completed only from Stage 2 onward.
    if (currentStage >= 2) {
        visited.add(2);
    }

    currentRevisionLog.forEach(function (entry) {

        const stageNumber = Number(entry.stage);

        if (stageNumber >= 3 && stageNumber <= 6) {
            visited.add(stageNumber);
        }

        if (stageNumber === 7) {
            visited.add(7);
        }

        if (stageNumber === 9) {
            visited.add(9);
        }

    });

    // Include the current revision's completed stages.
    if (currentStage >= 3 && currentStage <= 6) {

        for (let n = 3; n <= currentStage; n++) {
            visited.add(n);
        }

    }

    if (currentStage === 7) {
        visited.add(7);
    }

    if (currentStage === 9) {
        visited.add(7);
        visited.add(9);
    }

    return visited;

}



    function getDate(complaint) {

        const dateValue =
            complaint.created_at ||
            complaint.createdAt ||
            complaint.date;

        if (!dateValue) return new Date(0);

        const date = new Date(dateValue);

        return isNaN(date.getTime()) ? new Date(0) : date;

    }


    function formatDate(dateValue) {

        const date = new Date(dateValue);

        if (isNaN(date.getTime())) return "Date unavailable";

        return date.toLocaleDateString("en-IN", {
            day: "numeric",
            month: "short",
            year: "numeric"
        });

    }


    function escapeHTML(value) {

        return String(value ?? "").replace(/[&<>"']/g, function (character) {

            const entities = {
                "&": "&amp;",
                "<": "&lt;",
                ">": "&gt;",
                '"': "&quot;",
                "'": "&#039;"
            };

            return entities[character];

        });

    }


    function getCategoryClass(category) {

        const value = String(category || "").toLowerCase();

        if (value.includes("electric")) return "electricity";
        if (value.includes("waste")) return "waste";
        if (value.includes("environment")) return "environment";
        if (value.includes("water")) return "water";
        if (value.includes("safety")) return "safety";

        return "";

    }


    function getCategoryIcon(category) {

    const value = String(category || "").toLowerCase();

    if (value.includes("road")) return "road";
    if (value.includes("water")) return "droplets";
    if (value.includes("electric")) return "zap";
    if (value.includes("waste")) return "recycle";
    if (value.includes("safety")) return "shield-check";
    if (value.includes("environment")) return "trees";

    return "shapes";

    }


    function getStatusClass(status) {

        return String(status || "")
            .toLowerCase()
            .replace(/\s+/g, "-");

    }


    function refreshIcons() {

        if (window.lucide) {
            window.lucide.createIcons();
        }

    }


    // =====================================
    // UPDATE SIDEBAR COUNTS
    // =====================================

    function updateSidebarCounts() {

        const countElement =
            document.getElementById("sidebarComplaintCount");

        const resolvedElement =
            document.getElementById("communityResolved");

        if (countElement) {
            countElement.textContent = complaints.length;
        }

        if (resolvedElement) {

            const resolvedCount = complaints.filter(function (complaint) {
                return getStatus(complaint) === "Resolved";
            }).length;

            resolvedElement.textContent = resolvedCount;

        }

    }


    // =====================================
    // SORT COMPLAINTS
    // =====================================

    function sortComplaintData(data) {

        const sortValue = sortComplaints.value;

        const sortedData = [...data];

        if (sortValue === "newest") {

            sortedData.sort(function (a, b) {
                return getDate(b) - getDate(a);
            });

        } else if (sortValue === "oldest") {

            sortedData.sort(function (a, b) {
                return getDate(a) - getDate(b);
            });

        } else if (sortValue === "priority") {

            const priorityOrder = {
                "High": 1,
                "Medium": 2,
                "Low": 3
            };

            sortedData.sort(function (a, b) {

                const priorityA = priorityOrder[getPriority(a)];
                const priorityB = priorityOrder[getPriority(b)];

                if (priorityA !== priorityB) {
                    return priorityA - priorityB;
                }

                return getDate(b) - getDate(a);

            });

        }

        return sortedData;

    }


    // =====================================
    // FILTER COMPLAINTS
    // =====================================

    function getFilteredComplaints() {

        const searchText =
            complaintSearch.value.trim().toLowerCase();

        const selectedCategory = categoryFilter.value;
        const selectedPriority = priorityFilter.value;

        let filtered = complaints.filter(function (complaint) {

            const title = String(complaint.title || "").toLowerCase();
            const reportId = getReportId(complaint).toLowerCase();
            const location = String(complaint.location || "").toLowerCase();
            const description = String(complaint.description || "").toLowerCase();

            const matchesSearch =
                !searchText ||
                title.includes(searchText) ||
                reportId.includes(searchText) ||
                location.includes(searchText) ||
                description.includes(searchText);

            const matchesStatus =
                activeStatus === "All" ||
                getStatus(complaint) === activeStatus;

            const matchesCategory =
                selectedCategory === "All" ||
                complaint.category === selectedCategory;

            const matchesPriority =
                selectedPriority === "All" ||
                getPriority(complaint) === selectedPriority;

            return (
                matchesSearch &&
                matchesStatus &&
                matchesCategory &&
                matchesPriority
            );

        });

              // Apply the user's selected sorting first.
        filtered = sortComplaintData(filtered);

        // Academia users see recommended reports first.
        // All reports remain visible.
        if (isAcademiaUser()) {

            filtered.sort(function (a, b) {

                const recommendedA = isRecommended(a);
                const recommendedB = isRecommended(b);

                if (recommendedA !== recommendedB) {
                    return recommendedB - recommendedA;
                }

                return getMatchScore(b) - getMatchScore(a);

            });

        }

        return filtered;

    }



    // =====================================
    // DISPLAY COMPLAINT LIST
    // =====================================

    function renderComplaints() {

        const filteredComplaints = getFilteredComplaints();

        complaintsCount.textContent = filteredComplaints.length;

        if (filteredComplaints.length === 0) {

            complaintList.innerHTML = `
                <div class="complaints-empty-state">
                    <i data-lucide="file-text"></i>
                    <h3>No complaints found</h3>
                    <p>
                        No complaints match your search or selected filters.
                    </p>
                </div>
            `;

            refreshIcons();

            return;

        }

        complaintList.innerHTML = filteredComplaints.map(function (complaint) {

            const reportId = getReportId(complaint);
            const priority = getPriority(complaint);
            const status = getStatus(complaint);
            const category = complaint.category || "Other";

            const categoryClass = getCategoryClass(category);

            const selectedClass =
                selectedComplaintId === reportId ? "selected" : "";

            return `

                <div class="complaint-list-item ${selectedClass}"
                     data-report-id="${escapeHTML(reportId)}">

                    <div class="complaint-list-icon ${categoryClass}">
                        <i data-lucide="${getCategoryIcon(category)}"></i>
                    </div>

                    <div class="complaint-list-main">

                        <div class="complaint-list-top">

                            <div class="complaint-list-meta">

                                <span class="complaint-report-id">
                                    ${escapeHTML(reportId)}
                                </span>

                                <span class="priority-badge ${priority.toLowerCase()}">
                                    ${escapeHTML(priority)}
                                </span>

                            </div>

                            <span class="status-badge ${getStatusClass(status)}">
                                ${escapeHTML(status)}
                            </span>

                        </div>

                        <h3>
    ${escapeHTML(complaint.title || "Untitled complaint")}
</h3>

${isAcademiaUser() && isRecommended(complaint) ? `
    <div style="margin-top:6px; display:flex; gap:8px; flex-wrap:wrap;">
        <span style="background:#e8f5e9; color:#237a3b; padding:4px 9px; border-radius:12px; font-size:11px; font-weight:600;">
            ✨ Recommended for You
        </span>

        <span style="background:#e8f0fe; color:#2457a7; padding:4px 9px; border-radius:12px; font-size:11px; font-weight:600;">
            ${getMatchScore(complaint)}% match
        </span>
    </div>
` : ""}

                        <div class="complaint-list-details">

                            <span>
                                <i data-lucide="map-pin"></i>
                                ${escapeHTML(complaint.location || "Location unavailable")}
                            </span>

                            <span>${escapeHTML(category)}</span>

                            <span>${formatDate(getDate(complaint))}</span>

                        </div>

                    </div>

                    <i data-lucide="arrow-right"
                       class="complaint-list-arrow"></i>

                </div>

            `;

        }).join("");

        refreshIcons();

    }


    // =====================================
    // CITIZEN QUESTIONS & SUGGESTIONS
    // MYSQL VERSION
    // =====================================

    function inputWithin(input, minutes) {

        const created = new Date(input.createdAt).getTime();

        if (isNaN(created)) return false;

        return (Date.now() - created) <= minutes * 60 * 1000;

    }


    function isInputOwner(input) {

        return String(input.author || "") ===
            String(window.SmartCivic.getName());

    }


    function selectCitizenInputType() {

        if (!citizenInputForm) return;

        citizenInputForm.hidden = !citizenInputForm.hidden;

        if (citizenInputForm.hidden && citizenInputText) {
            citizenInputText.value = "";
        }

    }

        function renderCitizenInputs(complaint) {

        if (!citizenInputsList) return;

        if (!complaint) {

            citizenInputsList.innerHTML = "";

            if (citizenInputCount) {
                citizenInputCount.textContent = "0";
            }

            return;

        }

        const issueId = Number(complaint.issue_id);

        // The backend already filters messages hidden by the logged-in user.

        const complaintInputs = citizenInputs.filter(function (input) {

            return Number(input.issueId) === issueId;

        });

        if (citizenInputCount) {
            citizenInputCount.textContent = complaintInputs.length;
        }

        if (complaintInputs.length === 0) {

            citizenInputsList.innerHTML = `
                <p class="empty-input-message">
                    No questions or suggestions yet.
                </p>
            `;

            return;

        }

        citizenInputsList.innerHTML = complaintInputs.map(function (input) {

            const typeClass = "general";

            const isEditing =
                String(editingInputId) === String(input.id);

            const canManage =
                getRoleGroup() === "citizen" &&
                isInputOwner(input) &&
                !isEditing;

            let bodyHTML;

            if (isEditing) {

                bodyHTML = `
                    <div class="item-edit-box">

                        <textarea rows="3" data-edit-input>${escapeHTML(input.content)}</textarea>

                        <div class="item-edit-actions">
                            <button type="button" data-input-action="cancel"
                                    data-id="${escapeHTML(input.id)}">Cancel</button>
                            <button type="button" class="primary" data-input-action="save"
                                    data-id="${escapeHTML(input.id)}">Save</button>
                        </div>

                    </div>
                `;

            } else {

                bodyHTML = `
                    <p class="citizen-input-message">
                        ${escapeHTML(input.content)}
                        ${input.edited ? '<span class="edited-label">Edited</span>' : ""}
                    </p>
                `;

            }

            const menuHTML = canManage ? `
                <div class="item-menu">

                    <button type="button" class="item-menu-btn"
                            data-menu-toggle title="Options">
                        <i data-lucide="more-vertical"></i>
                    </button>

                    <div class="item-menu-dropdown" hidden>

                        ${inputWithin(input, EDIT_LIMIT_MINUTES) ? `
                        <button type="button" data-input-action="edit"
                                data-id="${escapeHTML(input.id)}">
                            <i data-lucide="pencil"></i> Edit
                        </button>` : ""}

                        <button type="button" data-input-action="delete-me"
                                data-id="${escapeHTML(input.id)}">
                            <i data-lucide="eye-off"></i> Delete for me
                        </button>

                        ${inputWithin(input, DELETE_EVERYONE_LIMIT_MINUTES) ? `
                        <button type="button" class="danger" data-input-action="delete-all"
                                data-id="${escapeHTML(input.id)}">
                            <i data-lucide="trash-2"></i> Delete for everyone
                        </button>` : ""}

                    </div>

                </div>
            ` : "";

            return `
                <div class="citizen-input-item">

                    <div class="citizen-input-item-header">

                        <div class="citizen-input-user">

                            <span class="citizen-input-type ${typeClass}">
                                ${escapeHTML(input.type || "Suggestion / Question")}
                            </span>

                            <strong>
                                ${escapeHTML(input.author || "Citizen")}
                            </strong>

                        </div>

                        <div class="citizen-input-right">

                            <small class="citizen-input-date">
                                ${formatDate(input.createdAt)}
                            </small>

                            ${menuHTML}

                        </div>

                    </div>

                    ${bodyHTML}

                </div>
            `;

        }).join("");

        refreshIcons();

    }


    function refreshCitizenInputs() {

        const current = complaints.find(function (item) {
            return getReportId(item) === selectedComplaintId;
        });

        renderCitizenInputs(current);

    }


    function closeAllMenus() {

        document.querySelectorAll(".item-menu-dropdown").forEach(function (menu) {
            menu.hidden = true;
        });

    }


    // =====================================
    // WHATSAPP-STYLE DELETE CONFIRMATION
    // SAME DESIGN AS COLLABORATION PAGE
    // =====================================

    function ensureDeleteConfirmationModal() {

        if (document.getElementById("deleteConfirmationModal")) {
            return;
        }

        const style = document.createElement("style");

        style.id = "deleteConfirmationStyles";

        style.textContent = `
            .delete-confirm-overlay {
                position: fixed;
                inset: 0;
                background: rgba(0, 0, 0, 0.55);
                display: flex;
                align-items: center;
                justify-content: center;
                padding: 20px;
                z-index: 99999;
            }

            .delete-confirm-overlay[hidden] {
                display: none !important;
            }

            .delete-confirm-box {
                width: 100%;
                max-width: 390px;
                background: #ffffff;
                border-radius: 14px;
                padding: 24px;
                box-shadow: 0 12px 40px rgba(0, 0, 0, 0.25);
                animation: deleteConfirmAppear 0.18s ease-out;
            }

            @keyframes deleteConfirmAppear {
                from {
                    opacity: 0;
                    transform: scale(0.94);
                }
                to {
                    opacity: 1;
                    transform: scale(1);
                }
            }

            .delete-confirm-title {
                margin: 0 0 12px;
                font-size: 18px;
                font-weight: 700;
                color: #202c33;
            }

            .delete-confirm-text {
                margin: 0 0 24px;
                font-size: 14px;
                line-height: 1.6;
                color: #54656f;
            }

            .delete-confirm-actions {
                display: flex;
                justify-content: flex-end;
                gap: 10px;
                flex-wrap: wrap;
            }

            .delete-confirm-actions button {
                border: none;
                border-radius: 8px;
                padding: 10px 16px;
                font-size: 13px;
                font-weight: 600;
                cursor: pointer;
            }

            .delete-confirm-cancel {
                background: #edf0f2;
                color: #34434b;
            }

            .delete-confirm-submit {
                background: #d93025;
                color: #ffffff;
            }

            .delete-confirm-actions button:disabled {
                opacity: 0.6;
                cursor: not-allowed;
            }
        `;

        document.head.appendChild(style);

        document.body.insertAdjacentHTML("beforeend", `
            <div
                class="delete-confirm-overlay"
                id="deleteConfirmationModal"
                hidden
            >
                <div
                    class="delete-confirm-box"
                    role="dialog"
                    aria-modal="true"
                    aria-labelledby="deleteConfirmTitle"
                >
                    <h3
                        class="delete-confirm-title"
                        id="deleteConfirmTitle"
                    >
                        Confirm deletion
                    </h3>

                    <p
                        class="delete-confirm-text"
                        id="deleteConfirmText"
                    ></p>

                    <div class="delete-confirm-actions">

                        <button
                            type="button"
                            class="delete-confirm-cancel"
                            id="cancelDeleteBtn"
                        >
                            Cancel
                        </button>

                        <button
                            type="button"
                            class="delete-confirm-submit"
                            id="confirmDeleteBtn"
                        >
                            Confirm Delete
                        </button>

                    </div>
                </div>
            </div>
        `);

        document.getElementById("cancelDeleteBtn")
            .addEventListener("click", closeDeleteConfirmation);

        document.getElementById("confirmDeleteBtn")
            .addEventListener("click", confirmPendingDelete);

        document.getElementById("deleteConfirmationModal")
            .addEventListener("click", function (event) {

                if (event.target === this) {
                    closeDeleteConfirmation();
                }

            });

    }


    function openDeleteConfirmation(action, id) {

        ensureDeleteConfirmationModal();

        pendingDelete = {
            action: action,
            id: String(id)
        };

        const title = document.getElementById("deleteConfirmTitle");
        const message = document.getElementById("deleteConfirmText");
        const confirmButton = document.getElementById("confirmDeleteBtn");

        title.textContent = "Confirm deletion";

        if (action === "delete-me") {

            message.textContent =
                "Do you want to delete this question/suggestion for yourself?";

        } else {

            message.textContent =
                "Are you sure you want to delete this question/suggestion for everyone?";

        }

        confirmButton.textContent = "Confirm Delete";

        confirmButton.disabled = false;

        document.getElementById("deleteConfirmationModal").hidden = false;

    }


        function closeDeleteConfirmation() {

        const modal = document.getElementById("deleteConfirmationModal");

        if (modal) {
            modal.hidden = true;
        }

        pendingDelete = null;

    }


    async function confirmPendingDelete() {

        if (!pendingDelete) return;

        const action = pendingDelete.action;
        const id = pendingDelete.id;

        const input = citizenInputs.find(function (entry) {
            return String(entry.id) === String(id);
        });

        if (
            getRoleGroup() !== "citizen" ||
            !input ||
            !isInputOwner(input)
        ) {

            closeDeleteConfirmation();

            return;

        }

        if (action === "delete-all") {

            if (!inputWithin(input, DELETE_EVERYONE_LIMIT_MINUTES)) {

                closeDeleteConfirmation();

                window.SmartCivic.toast(
                    "Delete for everyone time is over (" +
                    DELETE_EVERYONE_LIMIT_MINUTES +
                    " minutes).",
                    "error"
                );

                return;

            }

        }

        const confirmButton = document.getElementById("confirmDeleteBtn");

        confirmButton.disabled = true;

        try {

            if (action === "delete-me") {

                const response = await fetch(
                    API_URL + "/citizen-inputs/" +
                    encodeURIComponent(input.id) + "/hide",
                    {
                        method: "POST",
                        credentials: "include"
                    }
                );

                const result = await response.json();

                if (!response.ok) {
                    throw new Error(
                        result.message || "Unable to hide this message."
                    );
                }

                closeDeleteConfirmation();

                editingInputId = null;

                await loadCitizenInputs();

                refreshCitizenInputs();

                window.SmartCivic.toast(
                    "Deleted for you."
                );

            } else if (action === "delete-all") {

                const response = await fetch(
                    API_URL + "/citizen-inputs/" + encodeURIComponent(input.id),
                    {
                        method: "DELETE",
                        credentials: "include"
                    }
                );

                const result = await response.json();

                if (!response.ok) {
                    throw new Error(
                        result.message || "Unable to delete your message."
                    );
                }

                closeDeleteConfirmation();

                editingInputId = null;

                await loadCitizenInputs();

                refreshCitizenInputs();

                window.SmartCivic.toast(
                    "Message deleted for everyone."
                );

            } else {

                closeDeleteConfirmation();

            }

        } catch (error) {

            closeDeleteConfirmation();

            console.error("Citizen input delete error:", error);

            window.SmartCivic.toast(
                error.message || "Unable to delete your message.",
                "error"
            );

        } finally {

            confirmButton.disabled = false;

        }

    }


    // =====================================
    // EDIT / DELETE CITIZEN QUESTIONS
    // =====================================

    async function handleInputAction(button) {

        const action = button.dataset.inputAction;
        const id = button.dataset.id;

        closeAllMenus();

        if (getRoleGroup() !== "citizen") return;

        if (action === "edit") {

            const target = citizenInputs.find(function (entry) {
                return String(entry.id) === String(id);
            });

            if (
                !target ||
                !isInputOwner(target) ||
                !inputWithin(target, EDIT_LIMIT_MINUTES)
            ) {

                refreshCitizenInputs();

                window.SmartCivic.toast(
                    "Edit time is over (" + EDIT_LIMIT_MINUTES + " minutes).",
                    "error"
                );

                return;

            }

            editingInputId = id;
            refreshCitizenInputs();

            return;

        }

        if (action === "cancel") {

            editingInputId = null;
            refreshCitizenInputs();

            return;

        }

        const input = citizenInputs.find(function (entry) {
            return String(entry.id) === String(id);
        });

        if (!input || !isInputOwner(input)) return;

        if (action === "save") {

            if (!inputWithin(input, EDIT_LIMIT_MINUTES)) {

                editingInputId = null;
                refreshCitizenInputs();

                window.SmartCivic.toast(
                    "Edit time is over (" + EDIT_LIMIT_MINUTES + " minutes).",
                    "error"
                );

                return;

            }

            const newText = button.closest(".item-edit-box")
                .querySelector("[data-edit-input]").value.trim();

            if (!newText) {

                window.SmartCivic.toast(
                    "Please enter some text.",
                    "error"
                );

                return;

            }

            if (newText === String(input.content || "")) {

                editingInputId = null;
                refreshCitizenInputs();

                return;

            }

            try {

                const response = await fetch(
                    API_URL + "/citizen-inputs/" + encodeURIComponent(input.id),
                    {
                        method: "PUT",
                        credentials: "include",
                        headers: {
                            "Content-Type": "application/json"
                        },
                        body: JSON.stringify({
                            message: newText
                        })
                    }
                );

                const result = await response.json();

                if (!response.ok) {
                    throw new Error(
                        result.message || "Unable to update your message."
                    );
                }

                editingInputId = null;

                await loadCitizenInputs();

                refreshCitizenInputs();

                window.SmartCivic.toast(
                    "Message updated successfully."
                );

            } catch (error) {

                console.error("Citizen input update error:", error);

                window.SmartCivic.toast(
                    error.message || "Unable to update your message.",
                    "error"
                );

            }

            return;

        }


        // =====================================
        // DELETE FOR ME - SHOW CONFIRMATION
        // =====================================

        if (action === "delete-me") {

            openDeleteConfirmation("delete-me", input.id);

            return;

        }


        // =====================================
        // DELETE FOR EVERYONE - SHOW CONFIRMATION
        // =====================================

        if (action === "delete-all") {

            if (!inputWithin(input, DELETE_EVERYONE_LIMIT_MINUTES)) {

                refreshCitizenInputs();

                window.SmartCivic.toast(
                    "Delete for everyone time is over (" +
                    DELETE_EVERYONE_LIMIT_MINUTES +
                    " minutes).",
                    "error"
                );

                return;

            }

            openDeleteConfirmation("delete-all", input.id);

            return;

        }

    }


    if (citizenInputsList) {

        citizenInputsList.addEventListener("click", function (event) {

            const toggle = event.target.closest("[data-menu-toggle]");

            if (toggle) {

                const dropdown = toggle.parentElement.querySelector(
                    ".item-menu-dropdown"
                );

                const wasHidden = dropdown.hidden;

                closeAllMenus();

                dropdown.hidden = !wasHidden;

                return;

            }

            const button = event.target.closest("[data-input-action]");

            if (button) {
                handleInputAction(button);
            }

        });

    }


    document.addEventListener("click", function (event) {

        if (!event.target.closest(".item-menu")) {
            closeAllMenus();
        }

    });


    // =====================================
    // SHOW COMPLAINT DETAILS
    // =====================================

    function showComplaintDetails(complaint) {

        if (!complaint) {

            detailsEmptyState.hidden = false;
            complaintDetailsContent.hidden = true;

            renderCitizenInputs(null);

            if (citizenInputForm) {
                citizenInputForm.hidden = true;
            }

            return;

        }

        detailsEmptyState.hidden = true;
        complaintDetailsContent.hidden = false;

        updateCitizenInputPermission();

        renderCitizenInputs(complaint);

        const status = getStatus(complaint);
        const priority = getPriority(complaint);
        const category = complaint.category || "Other";
        const reportId = getReportId(complaint);

        const location =
            complaint.location ||
            complaint.address ||
            "Location unavailable";

        const reportIdElement =
            document.getElementById("detailsReportId");

        if (reportIdElement) {
            reportIdElement.textContent = reportId || "ID unavailable";
        }

        document.getElementById("detailsTitle").textContent =
            complaint.title || "Untitled complaint";

        document.getElementById("detailsDescription").textContent =
            complaint.description || "No description provided.";

        const statusElement =
            document.getElementById("detailsStatus");

        if (statusElement) {

            statusElement.textContent = status;

            statusElement.className =
                "details-status " + getStatusClass(status);

        }

        const priorityElement =
            document.getElementById("detailsPriority");

        if (priorityElement) {

            priorityElement.textContent = priority;

            priorityElement.className =
                "details-priority " + priority.toLowerCase();

        }

        const categoryElement =
            document.getElementById("detailsCategory");

        if (categoryElement) {
            categoryElement.textContent = category;
        }

        const locationElement =
            document.getElementById("detailsLocation");

        if (locationElement) {
            locationElement.textContent = location;
        }

        // Uploaded photo.

        const photoSection =
            document.getElementById("detailsPhotoSection");

        const photoImage =
            document.getElementById("detailsPhoto");

        if (photoSection && photoImage) {

            const imagePath =
                complaint.image_path ||
                complaint.photo ||
                "";

            if (imagePath) {

                photoSection.hidden = false;

                photoImage.src = imagePath.startsWith("http")
                    ? imagePath
                    : API_URL + "/" + imagePath.replace(/^\/+/, "");

            } else {

                photoSection.hidden = true;
                photoImage.removeAttribute("src");

            }

        }

        renderTracking(complaint);

        refreshIcons();

    }

        // =====================================
    // SELECT COMPLAINT
    // =====================================

    function selectComplaint(reportId) {

        const complaint = complaints.find(function (item) {
            return getReportId(item) === String(reportId);
        });

        if (!complaint) return;

        if (selectedComplaintId !== reportId) {

            trackOpen = reportId === requestedReportId;
            openPanel = "";

        }

        selectedComplaintId = reportId;

        showComplaintDetails(complaint);

        renderComplaints();

    }


    // =====================================
    // CITIZEN INPUT BUTTON EVENTS
    // =====================================

    if (toggleCitizenInput) {

        toggleCitizenInput.addEventListener("click", function () {

            if (!window.SmartCivic.isCitizen()) return;

            selectCitizenInputType();

        });

    }


    const cancelCitizenInput =
        document.getElementById("cancelCitizenInput");

    if (cancelCitizenInput) {

        cancelCitizenInput.addEventListener("click", function () {

            citizenInputText.value = "";

            citizenInputForm.hidden = true;

        });

    }


    // =====================================
    // SUBMIT CITIZEN INPUT TO MYSQL
    // =====================================

    if (submitCitizenInput) {

        submitCitizenInput.addEventListener("click", async function () {

            if (!window.SmartCivic.isCitizen()) {

                window.SmartCivic.toast(
                    "Only citizens can submit questions or suggestions.",
                    "error"
                );

                return;

            }

            if (!selectedComplaintId) {

                window.SmartCivic.toast(
                    "Please select a complaint first.",
                    "error"
                );

                return;

            }

            const content = citizenInputText.value.trim();

            if (!content) {

                window.SmartCivic.toast(
                    "Please enter your question or suggestion.",
                    "error"
                );

                return;

            }

            const selectedComplaint = complaints.find(function (item) {
                return getReportId(item) === selectedComplaintId;
            });

            if (!selectedComplaint || !selectedComplaint.issue_id) {

                window.SmartCivic.toast(
                    "Complaint database ID is missing.",
                    "error"
                );

                return;

            }

            submitCitizenInput.disabled = true;

            try {

                const response = await fetch(
                    API_URL + "/citizen-inputs",
                    {
                        method: "POST",
                        credentials: "include",
                        headers: {
                            "Content-Type": "application/json"
                        },
                        body: JSON.stringify({
                            input_type: "Suggestion / Question",
                            message: content,
                            issue_id: Number(selectedComplaint.issue_id)
                        })
                    }
                );

                const result = await response.json();

                if (!response.ok) {
                    throw new Error(
                        result.message || "Unable to submit your message."
                    );
                }

                citizenInputText.value = "";

                if (citizenInputForm) {
                    citizenInputForm.hidden = true;
                }

                await loadCitizenInputs();

                renderCitizenInputs(selectedComplaint);

                window.SmartCivic.toast(
                    "Your input has been submitted successfully."
                );

                window.SmartCivic.notifyEvent(
                    "citizenInput",
                    selectedComplaintId
                );

            } catch (error) {

                console.error("Citizen input submission error:", error);

                window.SmartCivic.toast(
                    error.message || "Unable to submit your message.",
                    "error"
                );

            } finally {

                submitCitizenInput.disabled = false;

            }

        });

    }


    // =====================================
    // COMPLAINT LIST CLICK
    // =====================================

    if (complaintList) {

        complaintList.addEventListener("click", function (event) {

            const complaintItem =
                event.target.closest(".complaint-list-item");

            if (!complaintItem) return;

            selectComplaint(complaintItem.dataset.reportId);

        });

    }


    // =====================================
    // SEARCH
    // =====================================

    if (complaintSearch) {

        complaintSearch.addEventListener("input", function () {
            renderComplaints();
        });

    }


    // =====================================
    // SORTING
    // =====================================

    if (sortComplaints) {

        sortComplaints.addEventListener("change", function () {
            renderComplaints();
        });

    }


    // =====================================
    // STATUS FILTERS
    // =====================================

    statusFilters.forEach(function (button) {

        button.addEventListener("click", function () {

            statusFilters.forEach(function (item) {
                item.classList.remove("active");
            });

            button.classList.add("active");

            activeStatus = button.dataset.status || "All";

            renderComplaints();

        });

    });


    // =====================================
    // CATEGORY AND PRIORITY FILTERS
    // =====================================

    if (categoryFilter) {
        categoryFilter.addEventListener("change", renderComplaints);
    }

    if (priorityFilter) {
        priorityFilter.addEventListener("change", renderComplaints);
    }


    // =====================================
    // MORE FILTERS
    // =====================================

    if (moreFiltersButton && extraFilters) {

        moreFiltersButton.addEventListener("click", function () {
            extraFilters.hidden = !extraFilters.hidden;
        });

    }


    // =====================================
    // CURRENT COMPLAINT
    // =====================================

    function currentComplaint() {

        return complaints.find(function (item) {
            return getReportId(item) === selectedComplaintId;
        });

    }


    // =====================================
    // SAVE WORKFLOW STAGE TO MYSQL
    // =====================================

    async function saveStageToDatabase(complaint, stage, remarks) {

        const response = await fetch(
            API_URL + "/reports/" + complaint.issue_id + "/updates",
            {
                method: "POST",
                credentials: "include",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    stage: stage,
                    remarks: remarks || ""
                })
            }
        );

        const result = await response.json();

        if (!response.ok) {
            throw new Error(
                result.message || "Unable to update report progress."
            );
        }

        await loadComplaints();

        const updatedComplaint = complaints.find(function (item) {
            return Number(item.issue_id) === Number(complaint.issue_id);
        });

        if (updatedComplaint) {
            Object.assign(complaint, updatedComplaint);
        }

        return result;

    }


    // =====================================
    // LOCAL COMMIT / REFRESH
    // =====================================

    function commit(complaint, toastMessage, eventKey) {

        saveComplaints();

        openPanel = "";

        showComplaintDetails(complaint);

        renderComplaints();

        updateSidebarCounts();

        if (toastMessage) {
            window.SmartCivic.toast(toastMessage);
        }

        if (eventKey) {

            window.SmartCivic.notifyEvent(
                eventKey,
                getReportId(complaint)
            );

        }

    }


    function denied(message) {

        window.SmartCivic.toast(message, "error");

    }


    // =====================================
    // STATUS BUTTONS
    // =====================================

    function renderStatusButtons(complaint) {

        if (!statusUpdateBox) return;

        const stage = getStage(complaint);

        const group = getRoleGroup();

        statusUpdateBox.hidden = group === "citizen";

        if (group === "citizen") return;

        let buttons = [];
        let hint = "";

        if (isSolver()) {

            buttons = [

                {
                    key: "pending",
                    label: "Pending",
                    active: stage === 1,
                    disabled: true
                },

                {
                    key: "progress",
                    label: "In Progress",
                    active: stage >= 2,
                    disabled: stage !== 1
                }

            ];

            hint = stage === 1
                ? "Click In Progress to start working on this problem."
                : "";

        } else {

            buttons = [

                {
                    key: "pending",
                    label: "Pending",
                    active: stage < 6,
                    disabled: true
                },

                {
                    key: "verification",
                    label: "Final verification",
                    active: stage >= 6,
                    disabled: stage !== 5
                }

            ];

            hint = stage < 5
                ? "Final verification opens after Academia / Industry submit a solution."
                : (stage === 5
                    ? "A solution is submitted. Click Final verification to start the review."
                    : "");

        }

        statusButtons.innerHTML = buttons.map(function (button) {

            return '<button type="button" class="status-seg-btn' +
                (button.active ? " active" : "") +
                '" data-key="' + button.key + '"' +
                (button.disabled ? " disabled" : "") +
                ">" + button.label + "</button>";

        }).join("") + (hint
            ? '<p class="status-hint">' + escapeHTML(hint) + "</p>"
            : "");

        renderActionPanel(complaint);

    }


    // =====================================
    // ACTION PANEL
    // =====================================

    function renderActionPanel(complaint) {

        const stage = getStage(complaint);

        let html = "";

        if (stage === 9) {

            html = '<p class="locked-note">Resolved on ' +
                escapeHTML(formatDateTime(
                    complaint.resolved_at ||
                    complaint.resolvedAt ||
                    (lastLogFor(complaint, 9) || {}).at
                )) +
                ". The status is now locked.</p>";

        } else if (isGovernment()) {

            if (stage === 6) {

                html = '<p class="status-hint">Click "Confirmation" in Resolution progress to approve the solution or ask for improvement.</p>';

            } else if (stage === 7) {

                html = '<button type="button" class="btn-resolve" data-act="resolve">Mark as Resolved</button>';

            } else if (stage === 8) {

                html = '<p class="status-hint">Waiting for Academia / Industry to resubmit the revised solution.</p>';

            }

        } else if (isSolver()) {

            if (openPanel === "solution" && (stage === 4 || stage === 8)) {

                const previous = complaint.solution
                    ? complaint.solution.text
                    : "";

                html =
                    '<div class="action-form">' +
                        '<label for="solutionText">' +
                            (stage === 8 ? "Revised solution" : "Your solution") +
                        "</label>" +
                        '<textarea id="solutionText" rows="5" placeholder="Describe your solution and how it can be implemented...">' +
                            escapeHTML(previous) +
                        "</textarea>" +
                        '<div class="action-row">' +
                            '<button type="button" class="btn-light" data-act="solution-cancel">Cancel</button>' +
                            '<button type="button" class="btn-main" data-act="solution-submit">' +
                                (stage === 8 ? "Resubmit solution" : "Submit solution") +
                            "</button>" +
                        "</div>" +
                    "</div>";

            } else if (stage === 8) {

                html =
                    '<p class="status-hint">Government requested improvements. Read the feedback below, then edit and resubmit your solution.</p>' +
                    '<button type="button" class="btn-main" data-act="edit-solution">Edit Solution</button>';

            } else if (stage === 4) {

                html = '<button type="button" class="btn-main" data-act="open-solution">Submit Solution</button>';

            } else if (stage >= 2 && stage <= 3) {

                html = '<p class="status-hint">Next step: click "' +
                    escapeHTML(stageTitle(stage + 1)) +
                    '" in Resolution progress below.</p>';

            } else if (stage >= 5 && stage <= 7) {

                html = '<p class="status-hint">Waiting for Government. Steps 6 to 8 are updated by Government.</p>';

            }

        }

        actionPanel.innerHTML = html;

    }


    // =====================================
    // SOLUTION AND GOVERNMENT FEEDBACK
    // VISIBLE TO ALL ROLES
    // =====================================

    function renderSolutionArea(complaint) {

        if (!solutionArea) return;

        let html = "";

        if (complaint.solution && complaint.solution.text) {

            html +=
                '<div class="info-card">' +
                    "<h4>Submitted solution</h4>" +
                    "<p>" + escapeHTML(complaint.solution.text) + "</p>" +
                    "<small>" +
                        escapeHTML(complaint.solution.by || "") +
                        (complaint.solution.at
                            ? " · " + escapeHTML(formatDateTime(complaint.solution.at))
                            : "") +
                    "</small>" +
                "</div>";

        }

        const feedbackUpdates = Array.isArray(complaint.updates)
            ? complaint.updates.filter(function (update) {
                return Number(update.stage) === 8 && update.remarks;
            })
            : [];

        if (feedbackUpdates.length) {

            html +=
                '<div class="info-card warning">' +
                    "<h4>Government feedback</h4>" +

                    feedbackUpdates.map(function (item) {

                        return "<p>" +
                            escapeHTML(item.remarks) +
                            "</p><small>" +
                            escapeHTML(formatDateTime(item.updated_at)) +
                            "</small>";

                    }).join("") +

                "</div>";

        }

        solutionArea.innerHTML = html;

    }


    // =====================================
    // NINE-STEP RESOLUTION PROGRESS
    // =====================================

    function nextClickable(complaint, n) {

        const stage = getStage(complaint);

        if (stage === 9) return false;

        if (isSolver()) {

            // Restart the workflow after Needs Improvement.
            if (stage === 8) {
                return n === 3;
            }

            return stage <= 4 &&
                n === stage + 1 &&
                n <= 5;

        }

        if (isGovernment()) {

            if (stage === 5) return n === 6;

            if (stage === 6) return n === 7;

            if (stage === 7) return n === 9;

        }

        return false;

    }


    function stepNote(complaint, n, done) {

        if (!done) return "Waiting";

        if (n === 1) {

            return formatDateTime(getDate(complaint)) ||
                "Report submitted";

        }

        const entry = lastLogFor(complaint, n);

        let note = entry
            ? formatDateTime(entry.at)
            : "Completed";

        if (n === 9) {

            const when =
                complaint.resolved_at ||
                complaint.resolvedAt ||
                (entry && entry.at);

            note = "Resolved on " + formatDateTime(when);

        }

        return note;

    }


    function renderSteps(complaint) {

        const stage = getStage(complaint);

        const visited = visitedStages(complaint);

        const shown = [1, 2, 3, 4, 5, 6, 7, 9];

        resolutionSteps.innerHTML = shown.map(function (n, index) {

            let title = stageTitle(n);

            let done = visited.has(n);

            let current = n === stage && stage < 9;

            let warning = false;

            let note = "";

            if (n === 7) {

                title = "Confirmation";

                done = stage === 7 || stage === 9;
                current = stage === 7 || stage === 8;
                warning = stage === 8;

                if (done) {

                    const result = stage === 8
                        ? "Needs improvement"
                        : "Approved";

                    const entry = lastLogFor(
                        complaint,
                        stage === 8 ? 8 : 7
                    );

                    note = result +
                        (entry
                            ? " · " + formatDateTime(entry.at)
                            : "");

                }

            } else {

                note = stepNote(complaint, n, done);

            }

            const clickable = nextClickable(complaint, n);

            let inline = "";

            if (n === 7 && isGovernment() && stage === 6) {

                if (openPanel === "feedback") {

                    inline =
                        '<div class="step-actions action-form">' +
                            '<label for="feedbackText">Reason for improvement</label>' +
                            '<textarea id="feedbackText" rows="4" placeholder="Enter reason for improvement..."></textarea>' +
                            '<div class="action-row">' +
                                '<button type="button" class="btn-light" data-act="feedback-cancel">Cancel</button>' +
                                '<button type="button" class="btn-main" data-act="feedback-submit">Submit feedback</button>' +
                            "</div>" +
                        "</div>";

                } else if (openPanel === "decision") {

                    inline =
                        '<div class="step-actions">' +
                            '<div class="action-row">' +
                                '<button type="button" class="btn-approve" data-act="approve">Approved</button>' +
                                '<button type="button" class="btn-improve" data-act="improve">Needs Improvement</button>' +
                            "</div>" +
                        "</div>";

                }

            }

            const classes = ["timeline-item"];

            if (done) classes.push("completed");

            if (current) {
                classes.push(warning ? "warning" : "active");
            }

            if (clickable) {
                classes.push("clickable");
            }

            if (!done && !note) {
                note = "Waiting";
            }

            if (clickable && !done) {
                note = "Click to update";
            }

            return '<div class="' + classes.join(" ") +
                '" data-step="' + n + '">' +
                '<span class="timeline-dot"></span>' +
                "<div><h4>" + (index + 1) + ") " + title +
                "</h4><p>" + escapeHTML(note) +
                "</p>" + inline + "</div>" +
                "</div>";

        }).join("");

    }


    function renderTracking(complaint) {

        trackSection.hidden = !trackOpen;

        trackComplaintBtn.classList.toggle("open", trackOpen);

        trackComplaintLabel.textContent = trackOpen
            ? "Hide tracking"
            : "Track Complaint";

        renderStatusButtons(complaint);

        renderSolutionArea(complaint);

        renderSteps(complaint);

    }


    // =====================================
    // ADVANCE ACADEMIA / INDUSTRY STAGE
    // =====================================

    async function advanceSolver(complaint, n) {

        if (!isSolver()) return;

        try {

            await saveStageToDatabase(complaint, n);

            const updatedComplaint = currentComplaint() || complaint;

            commit(
                updatedComplaint,
                '"' + stageTitle(n) + '" updated successfully.',
                "progressUpdated"
            );

        } catch (error) {

            console.error("Solver stage update error:", error);

            denied(error.message);

        }

    }


    // =====================================
    // SUBMIT SOLUTION TO MYSQL
    // =====================================

    async function submitSolution(complaint) {

        const box = document.getElementById("solutionText");

        const text = box ? box.value.trim() : "";

        if (!text) {
            denied("Please write your solution before submitting.");
            return;
        }

        if (!complaint.issue_id) {
            denied("Report ID is missing. Unable to submit the solution.");
            return;
        }

        const stage = getStage(complaint);

        if (stage !== 4 && stage !== 8) {
            denied("Solution cannot be submitted at this stage.");
            return;
        }

        try {

            const response = await fetch(
                API_URL + "/reports/" + complaint.issue_id + "/solutions",
                {
                    method: "POST",
                    credentials: "include",
                    headers: {
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify({
                        description: text
                    })
                }
            );

            const result = await response.json();

            if (!response.ok) {
                throw new Error(
                    result.message || "Unable to save the solution."
                );
            }

            await saveStageToDatabase(complaint, 5);

            const updatedComplaint = currentComplaint() || complaint;

            commit(
                updatedComplaint,
                stage === 8
                    ? "Revised solution submitted successfully."
                    : "Solution submitted successfully.",
                stage === 8
                    ? "solutionResubmitted"
                    : "solutionSubmitted"
            );

        } catch (error) {

            console.error("Solution submission error:", error);

            denied(
                error.message || "Unable to save the solution in the database."
            );

        }

    }


    // =====================================
    // GOVERNMENT AND SOLVER ACTIONS
    // =====================================

    async function handleAction(act) {

        const complaint = currentComplaint();

        if (!complaint) return;

        const stage = getStage(complaint);

        if (stage === 9) {

            denied(
                "This problem is already Resolved and cannot be changed."
            );

            return;

        }

        if (act === "open-solution" || act === "edit-solution") {

            if (!isSolver() || (stage !== 4 && stage !== 8)) return;

            openPanel = "solution";

            renderTracking(complaint);

            return;

        }

        if (act === "solution-cancel" || act === "feedback-cancel") {

            openPanel = act === "feedback-cancel"
                ? "decision"
                : "";

            renderTracking(complaint);

            return;

        }

        if (act === "solution-submit") {

            if (isSolver()) {
                await submitSolution(complaint);
            }

            return;

        }

        if (!isGovernment()) return;

        try {

            if (act === "approve" && stage === 6) {

                await saveStageToDatabase(complaint, 7);

                const updatedComplaint = currentComplaint() || complaint;

                commit(
                    updatedComplaint,
                    "Solution approved.",
                    "solutionApproved"
                );

            }

            else if (act === "improve" && stage === 6) {

                openPanel = "feedback";

                renderTracking(complaint);

            }

            else if (act === "feedback-submit" && stage === 6) {

                const box = document.getElementById("feedbackText");

                const text = box ? box.value.trim() : "";

                if (!text) {

                    denied("Please enter the reason for improvement.");

                    return;

                }

                await saveStageToDatabase(complaint, 8, text);

                const updatedComplaint = currentComplaint() || complaint;

                commit(
                    updatedComplaint,
                    "Feedback sent to Academia / Industry.",
                    "needsImprovement"
                );

            }

            else if (act === "resolve" && stage === 7) {

                confirmOverlay.hidden = false;

            }

        } catch (error) {

            console.error("Government action error:", error);

            denied(error.message);

        }

    }


    // =====================================
    // HANDLE TIMELINE STEP CLICK
    // =====================================

    function handleStepClick(n) {

        const complaint = currentComplaint();

        if (!complaint || getRoleGroup() === "citizen") return;

        const stage = getStage(complaint);

        if (stage === 9) {

            denied(
                "This problem is already Resolved and cannot be changed."
            );

            return;

        }

        if (isSolver()) {

            if (n >= 6) {

                denied("Steps 6 to 8 are updated by Government only.");

                return;

            }

            if (n === 1) {

                denied("The report is already submitted.");

                return;

            }

            if (stage === 8 && n === 3) {

                advanceSolver(complaint, 3);

                return;

            }

            if (n <= stage) {

                denied("This step is already completed.");

                return;

            }

            if (n > stage + 1) {

                denied(
                    'Please complete "' +
                    stageTitle(stage + 1) +
                    '" first.'
                );

                return;

            }

            if (n === 5) {

                handleAction("open-solution");

                return;

            }

            advanceSolver(complaint, n);

            return;

        }

        if (n <= 5) {

            denied(
                "Steps 1 to 5 are updated by Academia and Industry."
            );

            return;

        }

        if (stage < 5) {

            denied("Wait until the solution is submitted.");

            return;

        }

        if (stage === 8) {

            denied("Waiting for the revised solution.");

            return;

        }

        if (n === 6) {

            if (stage === 5) {
                startReview(complaint);
            } else {
                denied("This step is already completed.");
            }

            return;

        }

        if (stage < 6) {

            denied('Start "Under review" first.');

            return;

        }

        if (n === 7) {

            if (stage === 6) {

                openPanel = "decision";

                renderTracking(complaint);

            } else {

                denied("The confirmation decision is already made.");

            }

            return;

        }

        if (n === 9) {

            if (stage === 7) {
                handleAction("resolve");
            } else {
                denied("Approve the solution first.");
            }

        }

    }


    // =====================================
    // GOVERNMENT START REVIEW
    // =====================================

    async function startReview(complaint) {

        if (!isGovernment() || getStage(complaint) !== 5) return;

        try {

            await saveStageToDatabase(complaint, 6);

            const updatedComplaint = currentComplaint() || complaint;

            commit(
                updatedComplaint,
                "Final verification started.",
                "reviewStarted"
            );

        } catch (error) {

            console.error("Review update error:", error);

            denied(error.message);

        }

    }


    // =====================================
    // GOVERNMENT RESOLVE REPORT
    // =====================================

    async function resolveNow() {

        const complaint = currentComplaint();

        confirmOverlay.hidden = true;

        if (
            !complaint ||
            !isGovernment() ||
            getStage(complaint) !== 7
        ) {
            return;
        }

        if (!complaint.issue_id) {

            denied("Report ID is missing.");

            return;

        }

        try {

            await saveStageToDatabase(
                complaint,
                9,
                "Report marked as Resolved."
            );

            const updatedComplaint = currentComplaint() || complaint;

            commit(
                updatedComplaint,
                "Problem marked as Resolved.",
                "problemResolved"
            );

        } catch (error) {

            console.error("Resolve error:", error);

            denied(error.message);

        }

    }


    // =====================================
    // STATUS BUTTON EVENTS
    // =====================================

    if (statusButtons) {

        statusButtons.addEventListener("click", function (event) {

            const button = event.target.closest(".status-seg-btn");

            if (!button || button.disabled) return;

            const complaint = currentComplaint();

            if (!complaint) return;

            if (
                button.dataset.key === "progress" &&
                isSolver() &&
                getStage(complaint) === 1
            ) {

                advanceSolver(complaint, 2);

            }

            if (button.dataset.key === "verification") {

                startReview(complaint);

            }

        });

    }


    // =====================================
    // ACTION PANEL EVENTS
    // =====================================

    if (actionPanel) {

        actionPanel.addEventListener("click", function (event) {

            const button = event.target.closest("[data-act]");

            if (button) {
                handleAction(button.dataset.act);
            }

        });

    }


    // =====================================
    // RESOLUTION TIMELINE EVENTS
    // =====================================

    if (resolutionSteps) {

        resolutionSteps.addEventListener("click", function (event) {

            const actionButton = event.target.closest("[data-act]");

            if (actionButton) {

                handleAction(actionButton.dataset.act);

                return;

            }

            if (event.target.closest(".step-actions")) return;

            const item = event.target.closest(".timeline-item");

            if (item) {
                handleStepClick(Number(item.dataset.step));
            }

        });

    }


    // =====================================
    // TRACK COMPLAINT BUTTON
    // =====================================

    if (trackComplaintBtn) {

        trackComplaintBtn.addEventListener("click", function () {

            const complaint = currentComplaint();

            if (!complaint) return;

            trackOpen = !trackOpen;

            renderTracking(complaint);

            refreshIcons();

        });

    }


    // =====================================
    // RESOLVE CONFIRMATION
    // =====================================

    const confirmYes = document.getElementById("confirmYes");

    const confirmNo = document.getElementById("confirmNo");

    if (confirmYes) {

        confirmYes.addEventListener("click", resolveNow);

    }

    if (confirmNo) {

        confirmNo.addEventListener("click", function () {

            confirmOverlay.hidden = true;

        });

    }


    // =====================================
    // CITIZEN INPUT PERMISSION
    // =====================================

    function updateCitizenInputPermission() {

        const inputSection =
            document.querySelector(".add-citizen-input");

        if (inputSection) {

            inputSection.hidden =
                !window.SmartCivic.isCitizen();

        }

    }


    // =====================================
    // CLOSE DELETE POPUP WITH ESCAPE
    // =====================================

    document.addEventListener("keydown", function (event) {

        if (event.key === "Escape") {
            closeDeleteConfirmation();
        }

    });


    // =====================================
    // INITIAL SETUP
    // =====================================

    async function initializeComplaintsPage() {

        // Load reports and citizen inputs from MySQL.

        await loadComplaints();

        await loadCitizenInputs();

        updateCitizenInputPermission();

        updateSidebarCounts();

        statusFilters.forEach(function (button) {

            button.classList.toggle(
                "active",
                button.dataset.status === activeStatus
            );

        });

        renderComplaints();

        showComplaintDetails(null);

        if (requestedReportId) {

            const requestedComplaint = complaints.find(function (complaint) {

                return getReportId(complaint) === requestedReportId;

            });

            if (requestedComplaint) {
                selectComplaint(requestedReportId);
            }

        }

        refreshIcons();

    }


    // Start the page.

    initializeComplaintsPage();
});