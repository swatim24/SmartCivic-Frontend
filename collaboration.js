
/* =========================================
   SMART CIVIC - COLLABORATION JS
   MySQL Messages + Actual File Upload
   Live Message Counts for All Reports
========================================= */

document.addEventListener("DOMContentLoaded", function () {

   const API_URL = "https://smartcivic-backend-production.up.railway.app";

    const MEMBERS_KEY = "smartCivicMembers";
    const LAST_REPORT_KEY = "smartCivicLastDiscussion";

    const EDIT_LIMIT_MINUTES = 30;
    const DELETE_EVERYONE_LIMIT_MINUTES = 15;
    const MAX_FILE_SIZE = 10 * 1024 * 1024;

    const ALLOWED_FILE_TYPES = [
        "pdf", "doc", "docx", "txt",
        "jpg", "jpeg", "png"
    ];

    // =====================================
    // GET HTML ELEMENTS
    // =====================================

    const discussionList = document.getElementById("discussionList");
    const discussionSearch = document.getElementById("discussionSearch");
    const discussionCount = document.getElementById("discussionCount");

    const conversationEmpty = document.getElementById("conversationEmpty");
    const conversationContent = document.getElementById("conversationContent");

    const selectedReportTitle = document.getElementById("selectedReportTitle");
    const selectedReportId = document.getElementById("selectedReportId");
    const selectedReportedDate = document.getElementById("selectedReportedDate");
    const selectedLocation = document.getElementById("selectedLocation");
    const selectedPriority = document.getElementById("selectedPriority");

    const participantCount = document.getElementById("participantCount");

    const citizenInputsList = document.getElementById("collabCitizenInputs");
    const citizenInputCount = document.getElementById("collabCitizenInputCount");

    const conversationMessages = document.getElementById("conversationMessages");
    const messageComposer = document.getElementById("messageComposer");
    const citizenMessageNotice = document.getElementById("citizenMessageNotice");

    const messageInput = document.getElementById("messageInput");
    const sendMessageBtn = document.getElementById("sendMessageBtn");
    const messageAttachment = document.getElementById("messageAttachment");
    const attachmentName = document.getElementById("attachmentName");

    const contextLocationName = document.getElementById("contextLocationName");
    const contextPhotoSection = document.getElementById("contextPhotoSection");
    const contextPhoto = document.getElementById("contextPhoto");
    const reportedByBox = document.getElementById("reportedByBox");
    const openLocationBtn = document.getElementById("openLocationBtn");

    const contextStatus = document.getElementById("contextStatus");
    const contextProgressText = document.getElementById("contextProgressText");
    const contextProgressBar = document.getElementById("contextProgressBar");

    const viewReportBtn = document.getElementById("viewReportBtn");
    const reportModal = document.getElementById("reportModal");
    const closeReportModal = document.getElementById("closeReportModal");
    const reportModalDetails = document.getElementById("reportModalDetails");

    // =====================================
    // USER DETAILS
    // =====================================

    const userName = window.SmartCivic.getName();
    const userRole = window.SmartCivic.getRole();
    const isCitizen = window.SmartCivic.isCitizen();

    function getCurrentUserId() {

        if (window.SmartCivic.getUserId) {
            return window.SmartCivic.getUserId();
        }

        return null;

    }

    // =====================================
    // APPLICATION DATA
    // =====================================

    let complaints = [];
    let selectedComplaint = null;
    let collaborationMessages = [];
    let citizenInputs = [];
    let editingKey = null;
    let pendingDelete = null;

    let messagesByIssue = {};

    // =====================================
    // API HELPER
    // =====================================

    async function apiRequest(url, options = {}) {

        const response = await fetch(API_URL + url, {
            credentials: "include",
            ...options
        });

        let result = {};

        try {
            result = await response.json();
        } catch (error) {
            result = {};
        }

        if (!response.ok) {
            throw new Error(result.message || "Something went wrong.");
        }

        return result;

    }

    // =====================================
    // LOAD REPORTS
    // =====================================

    async function loadData() {

        try {

            const result = await apiRequest("/reports/all");

            complaints = Array.isArray(result)
                ? result
                : Array.isArray(result.reports)
                    ? result.reports
                    : [];

        } catch (error) {

            console.error("Unable to load reports:", error);

            complaints = [];

            window.SmartCivic.toast(
                "Unable to load reports. Please check that you are logged in and the backend is running.",
                "error"
            );

        }

    }

    // =====================================
    // LOAD MESSAGES FOR ONE REPORT
    // =====================================

    async function loadMessages(issueId) {

        try {

            const result = await apiRequest(
                "/collaboration/" + encodeURIComponent(issueId) + "/messages"
            );

            const messages = Array.isArray(result.messages)
                ? result.messages
                : [];

            messagesByIssue[String(issueId)] = messages;

            if (
                selectedComplaint &&
                String(getIssueId(selectedComplaint)) === String(issueId)
            ) {
                collaborationMessages = messages;
            }

        } catch (error) {

            console.error(
                "Unable to load collaboration messages for issue:",
                issueId,
                error
            );

            messagesByIssue[String(issueId)] = [];

            if (
                selectedComplaint &&
                String(getIssueId(selectedComplaint)) === String(issueId)
            ) {
                collaborationMessages = [];
            }

            throw error;

        }

    }

    // =====================================
    // LOAD ALL REPORT MESSAGE COUNTS
    // =====================================

    async function loadAllMessageCounts() {

        messagesByIssue = {};

        const reportsWithIds = complaints.filter(function (report) {
            return getIssueId(report) !== null;
        });

        await Promise.all(
            reportsWithIds.map(async function (report) {

                const issueId = getIssueId(report);

                try {

                    const result = await apiRequest(
                        "/collaboration/" +
                        encodeURIComponent(issueId) +
                        "/messages"
                    );

                    messagesByIssue[String(issueId)] =
                        Array.isArray(result.messages)
                            ? result.messages
                            : [];

                } catch (error) {

                    console.error(
                        "Unable to load message count for report:",
                        issueId,
                        error
                    );

                    messagesByIssue[String(issueId)] = [];

                }

            })
        );

        if (selectedComplaint) {

            const selectedIssueId = getIssueId(selectedComplaint);

            collaborationMessages =
                messagesByIssue[String(selectedIssueId)] || [];

        }

    }

    // =====================================
    // GET MESSAGE COUNT FOR A REPORT
    // =====================================

    function getMessageCount(report) {

        const issueId = getIssueId(report);

        if (issueId === null) {
            return 0;
        }

        const messages = messagesByIssue[String(issueId)];

        return Array.isArray(messages) ? messages.length : 0;

    }

    // =====================================
    // LOAD CITIZEN QUESTIONS & SUGGESTIONS
    // =====================================

    async function loadCitizenInputs() {

        try {

            const result = await apiRequest("/citizen-inputs");

            citizenInputs = Array.isArray(result)
                ? result
                : Array.isArray(result.inputs)
                    ? result.inputs
                    : Array.isArray(result.citizen_inputs)
                        ? result.citizen_inputs
                        : [];

        } catch (error) {

            console.error("Unable to load citizen inputs:", error);

            citizenInputs = [];

            window.SmartCivic.toast(
                "Unable to load citizen questions and suggestions.",
                "error"
            );

        }

    }

    // =====================================
    // MEMBER DIRECTORY
    // =====================================

    function readMembers() {

        try {

            const data = JSON.parse(
                localStorage.getItem(MEMBERS_KEY) || "{}"
            );

            return data && typeof data === "object" ? data : {};

        } catch (error) {

            return {};

        }

    }

    function memberKey(name) {

        return String(name || "").trim().toLowerCase();

    }

    function buildPublicCard() {

        return {
            name: userName,
            role: userRole,
            photo: window.SmartCivic.getPhoto
                ? window.SmartCivic.getPhoto()
                : ""
        };

    }

    function displayRole(role) {

        const names = {
            "Students": "Student",
            "Research Scholars": "Research Scholar",
            "Faculty Members": "Faculty Member"
        };

        return names[role] || role || "User";

    }

    function rememberCurrentUser() {

        try {

            const members = readMembers();

            members[memberKey(userName)] = buildPublicCard();

            localStorage.setItem(
                MEMBERS_KEY,
                JSON.stringify(members)
            );

        } catch (error) {
            // Continue without saved photos.
        }

    }

    // =====================================
    // HELPER FUNCTIONS
    // =====================================

    function getReportId(report) {

        if (!report) return "";

        if (report.report_id || report.reportId) {
            return String(report.report_id || report.reportId);
        }

        if (report.id || report.complaintId) {
            return String(report.id || report.complaintId);
        }

        if (report.issue_id !== undefined && report.issue_id !== null) {
            return "SC-" + String(report.issue_id).padStart(4, "0");
        }

        return "";

    }

    function getIssueId(report) {

        if (!report) return null;

        if (report.issue_id !== undefined && report.issue_id !== null) {
            return Number(report.issue_id);
        }

        if (
            report.id !== undefined &&
            report.id !== null &&
            /^\d+$/.test(String(report.id))
        ) {
            return Number(report.id);
        }

        if (
            report.complaintId !== undefined &&
            /^\d+$/.test(String(report.complaintId))
        ) {
            return Number(report.complaintId);
        }

        return null;

    }

    function getReportedDate(report) {

        if (!report) return "";

        return (
            report.created_at ||
            report.createdAt ||
            report.reportedDate ||
            report.date ||
            ""
        );

    }

    function getReportPhoto(report) {

        if (!report) return "";

        const photo = report.photo || report.image_path || "";

        if (!photo) return "";

        if (/^https?:\/\//i.test(photo)) {
            return photo;
        }

        return API_URL + "/" + String(photo).replace(/^\/+/, "");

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

    function formatDate(dateValue) {

        if (!dateValue) return "";

        const date = new Date(dateValue);

        if (isNaN(date.getTime())) return "";

        return date.toLocaleDateString("en-IN", {
            day: "2-digit",
            month: "short",
            year: "numeric"
        });

    }

    function formatTime(dateValue) {

        const date = new Date(dateValue);

        if (isNaN(date.getTime())) return "";

        return date.toLocaleTimeString("en-IN", {
            hour: "2-digit",
            minute: "2-digit"
        });

    }

    function getStatusClass(status) {

        return String(status || "Pending")
            .toLowerCase()
            .replace(/\s+/g, "-");

    }

    function getInitials(name) {

        return String(name || "U")
            .trim()
            .split(/\s+/)
            .slice(0, 2)
            .map(function (word) {
                return word.charAt(0);
            })
            .join("")
            .toUpperCase();

    }

    function withinMinutes(item, minutes) {

        const created = new Date(item.createdAt).getTime();

        if (isNaN(created)) return false;

        return (Date.now() - created) <= minutes * 60 * 1000;

    }

    function getReportMessages(reportId) {

        const report = complaints.find(function (item) {
            return getReportId(item) === String(reportId);
        });

        if (!report) return [];

        const issueId = getIssueId(report);

        return messagesByIssue[String(issueId)] || [];

    }

    function isOwner(item) {

        const currentId = getCurrentUserId();

        if (
            currentId !== null &&
            currentId !== undefined &&
            item.user_id !== null &&
            item.user_id !== undefined
        ) {
            return String(item.user_id) === String(currentId);
        }

        return String(item.author || "") === String(userName);

    }

    function refreshIcons() {

        if (window.lucide) {
            window.lucide.createIcons();
        }

    }

    // =====================================
    // RENDER DISCUSSION LIST
    // =====================================

    function renderDiscussions(searchText = "") {

        const search = searchText.trim().toLowerCase();

        const filteredReports = complaints.filter(function (report) {

            const reportId = getReportId(report).toLowerCase();
            const title = String(report.title || "").toLowerCase();
            const location = String(report.location || "").toLowerCase();

            return (
                reportId.includes(search) ||
                title.includes(search) ||
                location.includes(search)
            );

        });

        discussionCount.textContent = filteredReports.length;

        if (filteredReports.length === 0) {

            discussionList.innerHTML = `
                <p class="discussion-empty">
                    No discussions found.
                </p>
            `;

            return;

        }

        discussionList.innerHTML = filteredReports.map(function (report) {

            const reportId = getReportId(report);

            const issueId = getIssueId(report);

            const messages = messagesByIssue[String(issueId)] || [];

            const last = messages.length > 0
                ? messages[messages.length - 1]
                : null;

            const lastMessage = last
                ? (last.deleted
                    ? "This message was deleted"
                    : last.content)
                : "Open discussion to view messages.";

            const isActive = selectedComplaint &&
                getReportId(selectedComplaint) === reportId;

            const count = getMessageCount(report);

            const countLabel = count === 1
                ? "1 message"
                : count + " messages";

            return `
                <div
                    class="discussion-item ${isActive ? "active" : ""}"
                    data-report-id="${escapeHTML(reportId)}"
                    tabindex="0"
                    role="button"
                >

                    <div class="discussion-item-top">

                        <span class="discussion-item-id">
                            ${escapeHTML(reportId || "Report ID unavailable")}
                        </span>

                        <span class="discussion-item-count">
                            ${countLabel}
                        </span>

                    </div>

                    <h3>
                        ${escapeHTML(report.title || "Untitled report")}
                    </h3>

                    <p>
                        ${escapeHTML(lastMessage)}
                    </p>

                </div>
            `;

        }).join("");

    }

    // =====================================
    // SELECT DISCUSSION
    // =====================================

    async function selectDiscussion(reportId) {

        selectedComplaint = complaints.find(function (report) {

            return getReportId(report) === String(reportId);

        });

        if (!selectedComplaint) return;

        const issueId = getIssueId(selectedComplaint);

        if (!issueId) {

            window.SmartCivic.toast(
                "The database issue ID is unavailable for this report.",
                "error"
            );

            return;

        }

        try {

            localStorage.setItem(
                LAST_REPORT_KEY,
                String(reportId)
            );

        } catch (error) {
            // Not important.
        }

        conversationEmpty.hidden = true;
        conversationContent.hidden = false;

        renderSelectedReport();

        conversationMessages.innerHTML = `
            <p class="message-empty">Loading messages...</p>
        `;

        await Promise.all([
            loadMessages(issueId),
            loadCitizenInputs()
        ]);

        renderSelectedReport();
        renderDiscussions(discussionSearch.value);

    }

    // =====================================
    // SELECTED REPORT INFORMATION
    // =====================================

    function renderSelectedReport() {

        if (!selectedComplaint) return;

        const report = selectedComplaint;

        const reportId = getReportId(report);
        const reportedDate = formatDate(getReportedDate(report));

        selectedReportTitle.textContent =
            report.title || "Untitled report";

        selectedReportId.textContent =
            "Report ID: " + (reportId || "Not available");

        if (selectedReportedDate) {
            selectedReportedDate.textContent =
                reportedDate || "Not available";
        }

        selectedLocation.textContent =
            report.location || "Location unavailable";

        selectedPriority.textContent =
            report.priority || "Normal";

        selectedPriority.className =
            "priority-label " +
            String(report.priority || "Normal").toLowerCase();

        renderParticipants(reportId);
        renderCitizenInputs(reportId);
        renderMessages(reportId);

        if (isCitizen) {

            messageComposer.hidden = true;
            citizenMessageNotice.hidden = false;

        } else {

            messageComposer.hidden = false;
            citizenMessageNotice.hidden = true;

        }

        renderIssueContext(report);

    }

    // =====================================
    // PARTICIPANTS
    // =====================================

    function renderParticipants(reportId) {

        const messages = getReportMessages(reportId);

        const participants = new Set();

        messages.forEach(function (message) {

            if (message.author) {
                participants.add(message.author);
            }

        });

        participantCount.textContent = participants.size;

    }

    // =====================================
    // CITIZEN INPUTS
    // READ-ONLY DISPLAY FROM MYSQL
    // =====================================

    function renderCitizenInputs(reportId) {

        const issueId = getIssueId(selectedComplaint);

        const reportInputs = citizenInputs.filter(function (input) {

            return String(input.issue_id) === String(issueId);

        });

        citizenInputCount.textContent = reportInputs.length;

        if (reportInputs.length === 0) {

            citizenInputsList.innerHTML = `
                <p>No questions or suggestions yet.</p>
            `;

            return;

        }

        citizenInputsList.innerHTML = reportInputs.map(function (input) {

            return `
                <article class="collab-citizen-card">

                    <div class="collab-citizen-card-header">

                        <strong>
                            ${escapeHTML(input.input_type || "Question / Suggestion")}
                        </strong>

                        <small>
                            ${escapeHTML(input.full_name || "Citizen")}
                        </small>

                    </div>

                    <p>
                        ${escapeHTML(input.message || "")}
                    </p>

                    <small>
                        ${escapeHTML(formatDate(input.created_at))}
                    </small>

                </article>
            `;

        }).join("");

    }

    // =====================================
    // WHATSAPP-STYLE DELETE CONFIRMATION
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
                            Delete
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

        if (action === "delete-me") {

            title.textContent = "Delete message?";
            message.textContent =
                "Do you want to delete this message for yourself?";

            confirmButton.textContent = "Delete for me";

        } else {

            title.textContent = "Delete message for everyone?";
            message.textContent =
                "Are you sure you want to delete this message for everyone?";

            confirmButton.textContent = "Delete for everyone";

        }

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

        const item = collaborationMessages.find(function (entry) {
            return String(entry.id) === String(id);
        });

        if (!item || !isOwner(item) || item.deleted) {

            closeDeleteConfirmation();

            return;

        }

        if (action === "delete-all") {

            if (!withinMinutes(item, DELETE_EVERYONE_LIMIT_MINUTES)) {

                closeDeleteConfirmation();

                window.SmartCivic.toast(
                    "Delete for everyone time is over (15 minutes).",
                    "error"
                );

                return;

            }

        }

        const confirmButton = document.getElementById("confirmDeleteBtn");

        confirmButton.disabled = true;

        try {

            if (action === "delete-me") {

                await apiRequest(
                    "/collaboration/messages/" +
                    encodeURIComponent(id) +
                    "/hide",
                    {
                        method: "POST"
                    }
                );

            } else if (action === "delete-all") {

                await apiRequest(
                    "/collaboration/messages/" +
                    encodeURIComponent(id) +
                    "/delete",
                    {
                        method: "DELETE"
                    }
                );

            } else {

                closeDeleteConfirmation();

                return;

            }

            closeDeleteConfirmation();

            editingKey = null;

            await refreshCurrentReport();

        } catch (error) {

            closeDeleteConfirmation();

            window.SmartCivic.toast(
                error.message,
                "error"
            );

        } finally {

            confirmButton.disabled = false;

        }

    }

    // =====================================
    // MESSAGE MENU
    // =====================================

    function menuHTML(kind, item) {

        const id = escapeHTML(item.id);

        const editButton = withinMinutes(item, EDIT_LIMIT_MINUTES)
            ? `
                <button type="button" data-action="edit"
                        data-kind="${kind}" data-id="${id}">
                    <i data-lucide="pencil"></i> Edit
                </button>
            `
            : "";

        const deleteEveryoneButton =
            withinMinutes(item, DELETE_EVERYONE_LIMIT_MINUTES)
                ? `
                    <button type="button" data-action="delete-all"
                            class="danger"
                            data-kind="${kind}" data-id="${id}">
                        <i data-lucide="trash-2"></i> Delete for everyone
                    </button>
                `
                : "";

        return `
            <div class="item-menu">

                <button type="button" class="item-menu-btn"
                        data-menu-toggle title="Options">
                    <i data-lucide="more-vertical"></i>
                </button>

                <div class="item-menu-dropdown" hidden>

                    ${editButton}

                    <button type="button" data-action="delete-me"
                            data-kind="${kind}" data-id="${id}">
                        <i data-lucide="eye-off"></i> Delete for me
                    </button>

                    ${deleteEveryoneButton}

                </div>

            </div>
        `;

    }

    function editBoxHTML(kind, id, text) {

        return `
            <div class="item-edit-box">

                <textarea rows="3" data-edit-input>${escapeHTML(text)}</textarea>

                <div class="item-edit-actions">

                    <button type="button" data-action="cancel"
                            data-kind="${kind}" data-id="${escapeHTML(id)}">
                        Cancel
                    </button>

                    <button type="button" data-action="save" class="primary"
                            data-kind="${kind}" data-id="${escapeHTML(id)}">
                        Save
                    </button>

                </div>

            </div>
        `;

    }

    // =====================================
    // RENDER CONVERSATION MESSAGES
    // =====================================

    function renderMessages(reportId) {

        const messages = getReportMessages(reportId);

        if (messages.length === 0) {

            conversationMessages.innerHTML = `
                <p class="message-empty">
                    No messages yet. Start the discussion.
                </p>
            `;

            renderParticipants(reportId);

            return;

        }

        conversationMessages.innerHTML = messages.map(function (message) {

            const role = displayRole(message.role || "Stakeholder");

            const isEditing = editingKey === "msg:" + message.id;

            const canManage = isOwner(message) &&
                !message.deleted &&
                !isEditing;

            const attachmentHTML =
                (message.attachmentName && !message.deleted)
                    ? `
                        <div class="message-attachment">

                            <i data-lucide="paperclip"></i>

                            <span>
                                ${escapeHTML(message.attachmentName)}
                            </span>

                            ${
                                message.downloadUrl
                                    ? `
                                        <a
                                            href="${API_URL}${escapeHTML(message.downloadUrl)}"
                                            class="attachment-download"
                                            target="_blank"
                                            rel="noopener"
                                            title="Download attachment"
                                        >
                                            <i data-lucide="download"></i>
                                            Download
                                        </a>
                                    `
                                    : ""
                            }

                        </div>
                    `
                    : "";

            let bubbleHTML;

            if (message.deleted) {

                bubbleHTML = `
                    <div class="message-bubble deleted-text">
                        This message was deleted
                    </div>
                `;

            } else if (isEditing) {

                bubbleHTML = editBoxHTML("msg", message.id, message.content);

            } else {

                bubbleHTML = `
                    <div class="message-bubble">
                        ${escapeHTML(message.content || "")}
                        ${message.edited ? '<span class="edited-label">Edited</span>' : ""}
                    </div>
                `;

            }

            return `
                <article class="message-item">

                    <div class="message-avatar">
                        ${escapeHTML(getInitials(message.author))}
                    </div>

                    <div class="message-content">

                        <div class="message-header">

                            <strong>
                                ${escapeHTML(message.author)}
                            </strong>

                            <span class="message-role">
                                ${escapeHTML(role)}
                            </span>

                            <span class="message-time">
                                ${escapeHTML(formatTime(message.createdAt))}
                            </span>

                            ${canManage ? menuHTML("msg", message) : ""}

                        </div>

                        ${bubbleHTML}

                        ${attachmentHTML}

                    </div>

                </article>
            `;

        }).join("");

        renderParticipants(reportId);
        refreshIcons();

    }

    // =====================================
    // REFRESH CURRENT REPORT
    // =====================================

    async function refreshCurrentReport() {

        if (!selectedComplaint) return;

        const issueId = getIssueId(selectedComplaint);
        const reportId = getReportId(selectedComplaint);

        await loadMessages(issueId);

        renderCitizenInputs(reportId);
        renderMessages(reportId);

        renderDiscussions(discussionSearch.value);

    }

    // =====================================
    // EDIT / DELETE MESSAGE ACTIONS
    // =====================================

    async function handleItemAction(button) {

        const action = button.dataset.action;
        const kind = button.dataset.kind;
        const id = button.dataset.id;

        if (kind !== "msg") return;

        const key = "msg:" + id;

        closeAllMenus();

        const item = collaborationMessages.find(function (entry) {

            return String(entry.id) === String(id);

        });

        if (!item || !isOwner(item) || item.deleted) return;

        if (action === "edit") {

            if (!withinMinutes(item, EDIT_LIMIT_MINUTES)) {

                window.SmartCivic.toast(
                    "Edit time is over (30 minutes).",
                    "error"
                );

                return;

            }

            editingKey = key;
            renderMessages(getReportId(selectedComplaint));
            return;

        }

        if (action === "cancel") {

            editingKey = null;
            renderMessages(getReportId(selectedComplaint));
            return;

        }

        if (action === "save") {

            if (!withinMinutes(item, EDIT_LIMIT_MINUTES)) {

                editingKey = null;
                renderMessages(getReportId(selectedComplaint));

                window.SmartCivic.toast(
                    "Edit time is over (30 minutes).",
                    "error"
                );

                return;

            }

            const box = button.closest(".item-edit-box");
            const newText = box.querySelector("[data-edit-input]").value.trim();

            if (!newText) {

                window.SmartCivic.toast(
                    "Please enter some text.",
                    "error"
                );

                return;

            }

            try {

                await apiRequest(
                    "/collaboration/messages/" + encodeURIComponent(id),
                    {
                        method: "PUT",
                        headers: {
                            "Content-Type": "application/json"
                        },
                        body: JSON.stringify({
                            message: newText
                        })
                    }
                );

                editingKey = null;

                await refreshCurrentReport();

                window.SmartCivic.toast(
                    "Message updated successfully."
                );

            } catch (error) {

                window.SmartCivic.toast(
                    error.message,
                    "error"
                );

            }

            return;

        }

        // =====================================
        // DELETE FOR ME - SHOW CONFIRMATION
        // =====================================

        if (action === "delete-me") {

            openDeleteConfirmation("delete-me", id);

            return;

        }

        // =====================================
        // DELETE FOR EVERYONE - SHOW CONFIRMATION
        // =====================================

        if (action === "delete-all") {

            if (!withinMinutes(item, DELETE_EVERYONE_LIMIT_MINUTES)) {

                window.SmartCivic.toast(
                    "Delete for everyone time is over (15 minutes).",
                    "error"
                );

                return;

            }

            openDeleteConfirmation("delete-all", id);

            return;

        }

    }

    function handleMenuClick(event) {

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

        const button = event.target.closest("[data-action]");

        if (button) {
            handleItemAction(button);
        }

    }

    function closeAllMenus() {

        document.querySelectorAll(".item-menu-dropdown").forEach(function (menu) {

            menu.hidden = true;

        });

    }

    conversationMessages.addEventListener("click", handleMenuClick);

    document.addEventListener("click", function (event) {

        if (!event.target.closest(".item-menu")) {
            closeAllMenus();
        }

    });

    // =====================================
    // SEND MESSAGE + ACTUAL FILE UPLOAD
    // =====================================

    async function sendMessage() {

        if (isCitizen) {

            window.SmartCivic.toast(
                "Citizens cannot send collaboration messages.",
                "error"
            );

            return;

        }

        if (!selectedComplaint) {

            window.SmartCivic.toast(
                "Please select a discussion first.",
                "error"
            );

            return;

        }

        const issueId = getIssueId(selectedComplaint);

        const content = messageInput.value.trim();
        const file = messageAttachment.files[0];

        if (!content && !file) {

            window.SmartCivic.toast(
                "Please enter a message or attach a file.",
                "error"
            );

            return;

        }

        if (file) {

            const extension = file.name.includes(".")
                ? file.name.split(".").pop().toLowerCase()
                : "";

            if (!ALLOWED_FILE_TYPES.includes(extension)) {

                window.SmartCivic.toast(
                    "Only PDF, DOC, DOCX, TXT, JPG, JPEG and PNG files are allowed.",
                    "error"
                );

                return;

            }

            if (file.size === 0) {

                window.SmartCivic.toast(
                    "The selected file is empty.",
                    "error"
                );

                return;

            }

            if (file.size > MAX_FILE_SIZE) {

                window.SmartCivic.toast(
                    "File size cannot exceed 10 MB.",
                    "error"
                );

                return;

            }

        }

        const formData = new FormData();

        formData.append("message", content);

        if (file) {
            formData.append("attachment", file);
        }

        sendMessageBtn.disabled = true;

        try {

            await apiRequest(
                "/collaboration/" + encodeURIComponent(issueId) + "/messages",
                {
                    method: "POST",
                    body: formData
                }
            );

            rememberCurrentUser();

            messageInput.value = "";
            messageAttachment.value = "";
            attachmentName.textContent = "";

            await refreshCurrentReport();

            window.SmartCivic.notifyEvent(
                "newMessage",
                getReportId(selectedComplaint)
            );

            window.SmartCivic.toast(
                "Message sent successfully."
            );

        } catch (error) {

            console.error("Send message error:", error);

            window.SmartCivic.toast(
                error.message || "Unable to send the message.",
                "error"
            );

        } finally {

            sendMessageBtn.disabled = false;

        }

    }

    sendMessageBtn.addEventListener("click", sendMessage);

    // =====================================
    // ATTACHMENT DISPLAY
    // =====================================

    messageAttachment.addEventListener("change", function () {

        const file = this.files[0];

        attachmentName.textContent = file
            ? file.name
            : "";

    });

    // =====================================
    // DISCUSSION SEARCH
    // =====================================

    discussionSearch.addEventListener("input", function () {

        renderDiscussions(this.value);

    });

    // =====================================
    // DISCUSSION CLICK
    // =====================================

    discussionList.addEventListener("click", function (event) {

        const item = event.target.closest(".discussion-item");

        if (!item) return;

        selectDiscussion(item.dataset.reportId);

    });

    discussionList.addEventListener("keydown", function (event) {

        if (event.key !== "Enter" && event.key !== " ") return;

        const item = event.target.closest(".discussion-item");

        if (!item) return;

        event.preventDefault();

        selectDiscussion(item.dataset.reportId);

    });

    // =====================================
    // ISSUE CONTEXT
    // =====================================

    let stakeholderCards = {};

    function renderIssueContext(report) {

        const location = String(report.location || "").trim();

        const status = report.status || "Pending";

        const progress = Math.max(
            0,
            Math.min(100, Number(report.progress) || 0)
        );

        stakeholderCards = {};

        const photoUrl = getReportPhoto(report);

        if (photoUrl) {

            contextPhoto.src = photoUrl;
            contextPhotoSection.hidden = false;

        } else {

            contextPhoto.removeAttribute("src");
            contextPhotoSection.hidden = true;

        }

        contextLocationName.textContent =
            location || "Location unavailable";

        openLocationBtn.disabled = !location;

        openLocationBtn.onclick = function () {

            if (location) openMapModal(location);

        };

        contextStatus.textContent = status;

        contextStatus.className =
            "context-status " + getStatusClass(status);

        contextProgressText.textContent = progress + "%";

        contextProgressBar.style.width = progress + "%";

        renderReportedBy(report);

        refreshIcons();

    }

    // =====================================
    // MAP POP-UP
    // =====================================

    function ensureMapModal() {

        if (document.getElementById("mapModal")) return;

        document.body.insertAdjacentHTML("beforeend", `
            <div class="map-overlay" id="mapModal">
                <div class="map-card">

                    <div class="map-card-header">
                        <div>
                            <h3>Reported Location</h3>
                            <p id="mapModalPlace"></p>
                        </div>
                        <button type="button" class="map-close" data-close-map aria-label="Close">&times;</button>
                    </div>

                    <div class="map-frame" id="mapModalFrame"></div>

                    <a id="mapModalOpen" class="map-open-link" target="_blank" rel="noopener">
                        Open in Google Maps
                    </a>

                </div>
            </div>
        `);

        const modal = document.getElementById("mapModal");

        function closeMap() {

            modal.classList.remove("show");

            document.getElementById("mapModalFrame").innerHTML = "";

        }

        modal.addEventListener("click", function (event) {

            if (
                event.target === modal ||
                event.target.closest("[data-close-map]")
            ) {
                closeMap();
            }

        });

        document.addEventListener("keydown", function (event) {

            if (event.key === "Escape") closeMap();

        });

    }

    function openMapModal(location) {

        ensureMapModal();

        const query = encodeURIComponent(location);

        document.getElementById("mapModalPlace").textContent = location;

        document.getElementById("mapModalFrame").innerHTML = `
            <iframe
                title="Reported location map"
                src="https://www.google.com/maps?q=${query}&output=embed"
                loading="lazy"
                referrerpolicy="no-referrer-when-downgrade">
            </iframe>
        `;

        document.getElementById("mapModalOpen").href =
            "https://www.google.com/maps/search/?api=1&query=" + query;

        document.getElementById("mapModal").classList.add("show");

    }

    // =====================================
    // PERSON ROW
    // =====================================

    function personRowHTML(card, cardKey) {

        stakeholderCards[cardKey] = card;

        const avatarStyle = card.photo
            ? ` style="background-image:url('${escapeHTML(card.photo)}');background-size:cover;background-position:center;"`
            : "";

        return `
            <button type="button" class="stakeholder-item"
                    data-person="${escapeHTML(cardKey)}"
                    title="View details">

                <div class="stakeholder-avatar"${avatarStyle}>
                    ${card.photo ? "" : escapeHTML(getInitials(card.name))}
                </div>

                <div class="stakeholder-details">

                    <strong>${escapeHTML(card.name)}</strong>

                    <span class="stakeholder-role">
                        ${escapeHTML(card.role)}
                    </span>

                    ${card.contribution
                        ? `<span class="stakeholder-note">${escapeHTML(card.contribution)}</span>`
                        : ""}

                </div>

            </button>
        `;

    }

    // =====================================
    // REPORTED BY
    // =====================================

    function renderReportedBy(report) {

        const name = report.reportedBy || "Unknown";

        const key = memberKey(name);

        const saved = readMembers()[key] || {};

        const card = {

            name: name,

            role: displayRole(
                report.reporterRole || saved.role || "Citizen"
            ),

            photo: saved.photo || "",

            contribution: "",

            reported: true

        };

        reportedByBox.innerHTML = personRowHTML(
            card,
            "reporter:" + key
        );

    }

    // =====================================
    // PERSON CARD
    // =====================================

    document.querySelector(".issue-context-panel").addEventListener(
        "click",
        function (event) {

            const item = event.target.closest("[data-person]");

            if (!item) return;

            const card = stakeholderCards[
                item.getAttribute("data-person")
            ];

            if (card) openPersonCard(card);

        }
    );

    function ensurePersonModal() {

        if (document.getElementById("personModal")) return;

        document.body.insertAdjacentHTML("beforeend", `
            <div class="person-overlay" id="personModal">
                <div class="person-card" id="personCard"></div>
            </div>
        `);

        const modal = document.getElementById("personModal");

        modal.addEventListener("click", function (event) {

            if (
                event.target === modal ||
                event.target.closest("[data-close-person]")
            ) {
                modal.classList.remove("show");
            }

        });

        document.addEventListener("keydown", function (event) {

            if (event.key === "Escape") {
                modal.classList.remove("show");
            }

        });

    }

    function openPersonCard(card) {

        ensurePersonModal();

        const photoStyle = card.photo
            ? ` style="background-image:url('${escapeHTML(card.photo)}');background-size:cover;background-position:center;"`
            : "";

        document.getElementById("personCard").innerHTML = `
            <button type="button" class="person-close" data-close-person aria-label="Close">&times;</button>

            <div class="person-photo"${photoStyle}>
                ${card.photo ? "" : escapeHTML(getInitials(card.name))}
            </div>

            <h3>${escapeHTML(card.name)}</h3>

            <span class="person-role">${escapeHTML(card.role)}</span>

            ${card.reported
                ? '<div><span class="reported-badge">Reported this problem</span></div>'
                : ""}

            ${card.contribution
                ? `<p class="person-contribution">${escapeHTML(card.contribution)}</p>`
                : ""}
        `;

        document.getElementById("personModal").classList.add("show");

    }

    // =====================================
    // VIEW REPORT
    // =====================================

    viewReportBtn.addEventListener("click", function () {

        if (!selectedComplaint) return;

        const report = selectedComplaint;

        const reportId = getReportId(report);

        const reportedDate = formatDate(getReportedDate(report));

        const details = [

            {
                label: "Report ID",
                value: reportId || "Not available"
            },

            {
                label: "Title",
                value: report.title || "Not available"
            },

            {
                label: "Category",
                value: report.category || "Not available"
            },

            {
                label: "Priority",
                value: report.priority || "Normal"
            },

            {
                label: "Status",
                value: report.status || "Pending"
            },

            {
                label: "Location",
                value: report.location || "Not available"
            },

            {
                label: "Description",
                value: report.description || "Not available"
            },

            {
                label: "Reported Date",
                value: reportedDate || "Not available"
            }

        ];

        reportModalDetails.innerHTML = details.map(function (detail) {

            return `
                <div class="report-detail-item">

                    <span>${escapeHTML(detail.label)}</span>

                    <p>${escapeHTML(detail.value)}</p>

                </div>
            `;

        }).join("");

        const photoUrl = getReportPhoto(report);

        if (photoUrl) {

            reportModalDetails.innerHTML += `
                <div class="report-detail-item">

                    <span>Uploaded Photo</span>

                    <img
                        src="${escapeHTML(photoUrl)}"
                        class="report-detail-photo"
                        alt="Complaint photo"
                    >

                </div>
            `;

        }

        reportModal.hidden = false;

    });

    // =====================================
    // CLOSE REPORT MODAL
    // =====================================

    closeReportModal.addEventListener("click", function () {

        reportModal.hidden = true;

    });

    reportModal.addEventListener("click", function (event) {

        if (event.target === reportModal) {
            reportModal.hidden = true;
        }

    });

    document.addEventListener("keydown", function (event) {

        if (event.key === "Escape") {
            reportModal.hidden = true;
            closeDeleteConfirmation();
        }

    });

    // =====================================
    // INITIAL SETUP
    // =====================================

    async function initializeCollaboration() {

        await loadData();

        rememberCurrentUser();

        await loadAllMessageCounts();

        renderDiscussions();

        if (complaints.length > 0) {

            let lastId = "";

            try {

                lastId = localStorage.getItem(LAST_REPORT_KEY) || "";

            } catch (error) {

                lastId = "";

            }

            const requestedId =
                new URLSearchParams(window.location.search).get("reportId") ||
                lastId;

            const requested = complaints.find(function (report) {

                return getReportId(report) === requestedId;

            });

            await selectDiscussion(
                getReportId(requested || complaints[0])
            );

        }

        refreshIcons();

    }

    initializeCollaboration();

});
