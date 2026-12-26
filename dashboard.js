
/* =========================================================
   SMART CIVIC - DASHBOARD.JS
   Database-connected dashboard
   Academia AI Report Recommendations
========================================================= */

const SC = window.SmartCivic;
const API_URL = "https://smartcivic-backend-production.up.railway.app";

let allComplaints = [];

function getComplaints() {
    return allComplaints;
}

/* ---------- unified workflow status ---------- */

function getStage(item) {
    const stage = Number(
        item.stage ??
        item.current_stage ??
        item.currentStage ??
        0
    );

    return Number.isInteger(stage) && stage >= 1 && stage <= 9
        ? stage
        : 0;
}

function getStatusLabel(item) {
    const stage = getStage(item);

    if (stage) {
        if (stage >= 9) return "Resolved";
        if (stage >= 6 && stage <= 7) return "Final Verification";
        if (stage === 8) return "In Progress";
        if (stage >= 2) return "In Progress";
        return "Pending";
    }

    const status = String(item.status || "Pending")
        .toLowerCase()
        .replace(/[_-]+/g, " ")
        .trim();

    if (status === "resolved") return "Resolved";

    if (
        status === "under review" ||
        status === "final verification"
    ) {
        return "Final Verification";
    }

    if (
        status === "in progress" ||
        status === "needs improvement"
    ) {
        return "In Progress";
    }

    return "Pending";
}

function getStatus(item) {
    return getStatusLabel(item)
        .toLowerCase()
        .replace(/[\s_]+/g, "-");
}

function getCreated(item) {
    return item.created_at || item.createdAt || item.date || "";
}

function getResolved(item) {
    return item.resolved_at || item.resolvedAt || "";
}

function parseDatabaseDate(value) {
    if (!value) return null;

    const normalized = String(value).replace(" ", "T");
    const date = new Date(normalized);

    return isNaN(date.getTime()) ? null : date;
}

function getReportId(item) {
    return item.report_id ||
        item.reportId ||
        item.id ||
        ("SC-" + String(item.issue_id || "").padStart(6, "0"));
}

/* ---------- Academia recommendation helpers ---------- */

function isRecommended(item) {
    return item.is_recommended === true ||
        item.is_recommended === 1 ||
        item.is_recommended === "true";
}

function getMatchScore(item) {
    const score = Number(item.match_score);

    if (!Number.isFinite(score)) return 0;

    return Math.max(0, Math.min(100, Math.round(score)));
}

/* ---------- greeting + name ---------- */

function showWelcome() {
    const hour = new Date().getHours();

    const greeting =
        hour < 12 ? "Good morning" :
        hour < 17 ? "Good afternoon" : "Good evening";

    const greetingElement = document.getElementById("greeting");
    const nameElement = document.getElementById("welcomeName");

    if (greetingElement) {
        greetingElement.textContent = greeting;
    }

    if (nameElement) {
        nameElement.textContent =
            SC && typeof SC.getName === "function"
                ? SC.getName()
                : "User";
    }
}

/* ---------- statistics ---------- */

function formatDuration(milliseconds) {
    const hours = milliseconds / 3600000;

    if (hours < 1) {
        return Math.max(1, Math.round(hours * 60)) + " min";
    }

    if (hours < 24) {
        return hours.toFixed(1) + " hrs";
    }

    return (hours / 24).toFixed(1) + " days";
}

function updateAverageTime(complaints) {

    const times = complaints
        .filter(item => getStatus(item) === "resolved")
        .map(item => {

            const createdDate = parseDatabaseDate(getCreated(item));
            const resolvedDate = parseDatabaseDate(getResolved(item));

            if (!createdDate || !resolvedDate) {
                return null;
            }

            return resolvedDate.getTime() - createdDate.getTime();
        })
        .filter(value =>
            value !== null &&
            Number.isFinite(value) &&
            value >= 0
        );

    const averageTime = times.length
        ? times.reduce((total, time) => total + time, 0) / times.length
        : null;

    const averageElement = document.getElementById("averageTime");

    if (averageElement) {
        averageElement.textContent =
            averageTime !== null
                ? formatDuration(averageTime)
                : "--";
    }
}

function updateStatistics() {

    const complaints = getComplaints();

    const count = status =>
        complaints.filter(item => getStatus(item) === status).length;

    const totalElement = document.getElementById("totalComplaints");
    const pendingElement = document.getElementById("pendingComplaints");
    const progressElement = document.getElementById("progressComplaints");
    const resolvedElement = document.getElementById("resolvedComplaints");

    if (totalElement) {
        totalElement.textContent = complaints.length;
    }

    if (pendingElement) {
        pendingElement.textContent = count("pending");
    }

    if (progressElement) {
        progressElement.textContent = count("in-progress");
    }

    if (resolvedElement) {
        resolvedElement.textContent = count("resolved");
    }

    const sidebarCount = document.getElementById("sidebarComplaintCount");

    if (sidebarCount) {
        sidebarCount.textContent = complaints.length;
    }

    updateAverageTime(complaints);
}

/* ---------- categories ---------- */

const categories = [
    "Roads",
    "Water Supply",
    "Electricity",
    "Waste Management",
    "Public Safety",
    "Environment",
    "Other"
];

const categoryColors = [
    "#2563eb",
    "#06b6d4",
    "#f59e0b",
    "#10b981",
    "#ef4444",
    "#84cc16",
    "#94a3b8"
];

function normalizeCategory(value) {

    const text = String(value || "").toLowerCase();

    if (text.includes("road")) return "Roads";
    if (text.includes("water")) return "Water Supply";
    if (text.includes("electric")) return "Electricity";
    if (text.includes("waste") || text.includes("garbage")) {
        return "Waste Management";
    }
    if (text.includes("safety")) return "Public Safety";
    if (text.includes("environment")) return "Environment";

    return "Other";
}

/* ---------- recent reports ---------- */

function updateRecentReports(selectedCategory = "") {

    let complaints = getComplaints().slice();

    // Preserve AI recommendation ranking when the backend
    // supplies recommendation information.
    const hasRecommendations = complaints.some(
        item => Object.prototype.hasOwnProperty.call(
            item,
            "is_recommended"
        )
    );

    if (hasRecommendations) {

        complaints.sort((a, b) => {

            const recommendedDifference =
                Number(isRecommended(b)) - Number(isRecommended(a));

            if (recommendedDifference !== 0) {
                return recommendedDifference;
            }

            return getMatchScore(b) - getMatchScore(a);
        });

    } else {

        complaints.sort(
            (a, b) =>
                new Date(getCreated(b)) - new Date(getCreated(a))
        );
    }

    if (selectedCategory) {
        complaints = complaints.filter(
            item => normalizeCategory(item.category) === selectedCategory
        );
    }

    const tbody = document.getElementById("recentReports");

    if (!tbody) return;

    if (complaints.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="4" class="empty-row">
                    No reports found.
                </td>
            </tr>`;
        return;
    }

    tbody.innerHTML = "";

    complaints.slice(0, 4).forEach(item => {

        const row = document.createElement("tr");

        const titleCell = document.createElement("td");

        const title = document.createElement("span");
        title.className = "report-title";
        title.textContent = item.title || "Untitled report";

        titleCell.appendChild(title);

        // Show recommendation label only for matched reports.
        if (isRecommended(item)) {

            const recommendation = document.createElement("span");

            recommendation.textContent = "✨ Recommended for You";

            recommendation.style.display = "inline-block";
            recommendation.style.marginLeft = "8px";
            recommendation.style.marginTop = "5px";
            recommendation.style.padding = "4px 8px";
            recommendation.style.background = "#ecfdf5";
            recommendation.style.color = "#047857";
            recommendation.style.borderRadius = "6px";
            recommendation.style.fontSize = "11px";
            recommendation.style.fontWeight = "600";

            titleCell.appendChild(recommendation);

            const matchPercentage = document.createElement("span");

            matchPercentage.textContent =
                getMatchScore(item) + "% match";

            matchPercentage.style.display = "block";
            matchPercentage.style.marginTop = "4px";
            matchPercentage.style.color = "#059669";
            matchPercentage.style.fontSize = "11px";
            matchPercentage.style.fontWeight = "600";

            titleCell.appendChild(matchPercentage);
        }

        const subtitle = document.createElement("span");
        subtitle.className = "report-subtitle";
        subtitle.textContent =
            getReportId(item) + " · " +
            (item.location || "Location not provided");

        titleCell.appendChild(subtitle);

        const categoryCell = document.createElement("td");
        categoryCell.textContent = item.category || "Other";

        const priorityCell = document.createElement("td");

        const priority = document.createElement("span");
        priority.className = "priority priority-" +
            String(item.priority || "Medium").toLowerCase();

        priority.textContent = item.priority || "Medium";
        priorityCell.appendChild(priority);

        const statusCell = document.createElement("td");

        const statusLabel = getStatusLabel(item);
        const status = document.createElement("span");

        status.className = "status status-" +
            statusLabel.toLowerCase().replace(/\s+/g, "-");

        status.textContent = statusLabel;

        statusCell.appendChild(status);

        row.append(titleCell, categoryCell, priorityCell, statusCell);

        row.style.cursor = "pointer";
        row.title = "Open complaint details";

        row.addEventListener("click", () => {
            window.location.href =
                "complaints.html?reportId=" +
                encodeURIComponent(getReportId(item));
        });

        tbody.appendChild(row);
    });
}

/* ---------- category chart ---------- */

let categoryChart;
let activityChart;

function updateCategoryChart() {

    const complaints = getComplaints();

    const categoryCounts = categories.map(category =>
        complaints.filter(
            item => normalizeCategory(item.category) === category
        ).length
    );

    const totalElement = document.getElementById("categoryTotal");

    if (totalElement) {
        totalElement.textContent = complaints.length;
    }

    const ctx = document.getElementById("categoryChart");
    const legend = document.getElementById("categoryLegend");

    if (categoryChart) {
        categoryChart.destroy();
        categoryChart = null;
    }

    if (typeof Chart !== "undefined" && ctx) {

        categoryChart = new Chart(ctx, {
            type: "doughnut",

            data: {
                labels: categories,

                datasets: [{
                    data: categoryCounts,
                    backgroundColor: categoryColors,
                    borderWidth: 0,
                    hoverOffset: 6
                }]
            },

            options: {
                responsive: true,
                maintainAspectRatio: false,
                cutout: "65%",

                plugins: {
                    legend: { display: false },
                    tooltip: { enabled: true }
                },

                onClick: (event, elements) => {
                    if (elements.length) {
                        selectCategory(categories[elements[0].index]);
                    }
                }
            }
        });
    }

    if (!legend) return;

    legend.innerHTML = "";

    categories.forEach((category, index) => {

        const button = document.createElement("button");
        button.className = "category-item";

        const name = document.createElement("span");
        name.className = "category-name";

        const dot = document.createElement("span");
        dot.className = "category-color";
        dot.style.background = categoryColors[index];

        name.append(dot, document.createTextNode(category));

        const percentage = complaints.length
            ? Math.round(categoryCounts[index] / complaints.length * 100)
            : 0;

        const amount = document.createElement("strong");
        amount.textContent = percentage + "%";

        button.append(name, amount);

        button.addEventListener("click", () => {
            selectCategory(category);
        });

        legend.appendChild(button);
    });
}

function selectCategory(category) {

    updateRecentReports(category);

    const hint = document.getElementById("categoryHint");

    if (hint) {
        hint.textContent =
            "Showing recent reports in " + category +
            ". Click View all to see the complaints page.";
    }
}

/* ---------- activity chart ---------- */

function getActivityData(period) {

    const complaints = getComplaints();
    const now = new Date();

    const buckets = [];

    if (period === "year") {

        for (let month = 0; month <= now.getMonth(); month++) {

            const start = new Date(now.getFullYear(), month, 1);

            buckets.push({
                label: start.toLocaleDateString("en-IN", {
                    month: "short"
                }),
                start,
                end: new Date(now.getFullYear(), month + 1, 1)
            });
        }

    } else if (period === "3weeks") {

        for (let week = 2; week >= 0; week--) {

            const end = new Date(now);
            end.setDate(now.getDate() - week * 7 + 1);
            end.setHours(0, 0, 0, 0);

            const start = new Date(end);
            start.setDate(end.getDate() - 7);

            buckets.push({
                label: "Week " + (3 - week),
                start,
                end
            });
        }

    } else {

        for (let i = 5; i >= 0; i--) {

            const start = new Date(
                now.getFullYear(),
                now.getMonth() - i,
                1
            );

            const end = new Date(
                start.getFullYear(),
                start.getMonth() + 1,
                1
            );

            buckets.push({
                label: start.toLocaleDateString("en-IN", {
                    month: "short"
                }),
                start,
                end
            });
        }
    }

    const labels = [];
    const reported = [];
    const resolved = [];

    buckets.forEach(bucket => {

        const items = complaints.filter(item => {

            const created = getCreated(item);

            if (!created) return false;

            const date = parseDatabaseDate(created);

            return date &&
                date >= bucket.start &&
                date < bucket.end;
        });

        labels.push(bucket.label);
        reported.push(items.length);

        resolved.push(
            items.filter(item => getStatus(item) === "resolved").length
        );
    });

    return { labels, reported, resolved };
}

function updateActivityChart(period = "6") {

    const data = getActivityData(period);
    const ctx = document.getElementById("activityChart");

    if (activityChart) {
        activityChart.destroy();
        activityChart = null;
    }

    if (typeof Chart === "undefined" || !ctx) return;

    activityChart = new Chart(ctx, {

        type: "line",

        data: {
            labels: data.labels,

            datasets: [
                {
                    label: "Reported",
                    data: data.reported,
                    borderColor: "#1762ff",
                    backgroundColor: "rgba(23,98,255,0.10)",
                    fill: true,
                    tension: 0.4,
                    pointRadius: 3
                },

                {
                    label: "Resolved",
                    data: data.resolved,
                    borderColor: "#10b981",
                    backgroundColor: "rgba(16,185,129,0.08)",
                    fill: false,
                    tension: 0.4,
                    pointRadius: 3
                }
            ]
        },

        options: {
            responsive: true,
            maintainAspectRatio: false,

            plugins: {
                legend: { display: false }
            },

            scales: {
                y: {
                    beginAtZero: true,
                    ticks: { precision: 0 },
                    grid: { color: "#edf2f8" }
                },

                x: {
                    grid: { display: false }
                }
            }
        }
    });
}

/* ---------- notifications card ---------- */

function renderNotificationCard(notifications) {

    const list = document.getElementById("recentNotifications");
    const countElement = document.getElementById("newNotificationCount");

    if (!list) return;

    const unread = notifications.filter(item => !item.read).length;

    if (countElement) {
        countElement.textContent = unread + " new";
    }

    if (!notifications.length) {
        list.innerHTML =
            '<p class="empty-notification">No recent updates.</p>';
        return;
    }

    list.innerHTML = "";

    notifications.slice(-3).reverse().forEach(item => {

        const entry = document.createElement("div");
        entry.className = "notification-item";
        entry.style.cursor = "pointer";

        entry.addEventListener("click", () => {
            if (SC && typeof SC.openNotificationDetails === "function") {
                SC.openNotificationDetails(item.id);
            }
        });

        const icon = document.createElement("div");
        icon.className = "notification-icon green";
        icon.innerHTML = '<i data-lucide="bell"></i>';

        const content = document.createElement("div");

        const heading = document.createElement("h4");
        heading.textContent = item.title || "New update";

        const message = document.createElement("p");
        message.textContent = item.message || "";

        const time = document.createElement("small");

        time.textContent =
            SC && typeof SC.timeAgo === "function"
                ? SC.timeAgo(item.createdAt) || item.time || ""
                : item.time || "";

        content.append(heading, message, time);
        entry.append(icon, content);

        list.appendChild(entry);
    });

    if (window.lucide) {
        window.lucide.createIcons();
    }
}

/* ---------- fetch reports from MySQL ---------- */

async function loadDashboardReports() {

    const tbody = document.getElementById("recentReports");

    if (tbody) {
        tbody.innerHTML = `
            <tr>
                <td colspan="4" class="empty-row">
                    Loading reports...
                </td>
            </tr>`;
    }

    try {

        const response = await fetch(API_URL + "/reports/all", {
            method: "GET",
            credentials: "include",
            headers: {
                "Accept": "application/json"
            }
        });

        let result = {};

        const responseText = await response.text();

        try {
            result = responseText ? JSON.parse(responseText) : {};
        } catch (parseError) {
            throw new Error(
                "The backend returned an invalid response. Check the Flask terminal."
            );
        }

        if (!response.ok) {

            if (response.status === 401) {
                throw new Error(
                    "Your login session is not active. Please log out and log in again."
                );
            }

            throw new Error(
                result.message ||
                "Unable to load reports. Server status: " + response.status
            );
        }

        if (!Array.isArray(result.reports)) {

            console.error(
                "Unexpected /reports/all response:",
                result
            );

            throw new Error(
                "The backend response does not contain a reports list. Check the Flask /reports/all route."
            );
        }

        allComplaints = result.reports;

        updateStatistics();
        updateRecentReports();
        updateCategoryChart();

        const periodSelect = document.getElementById("periodSelect");

        updateActivityChart(
            periodSelect ? periodSelect.value : "6"
        );

        console.log(
            "Dashboard reports loaded:",
            allComplaints.length
        );

        console.log(
            "Recommended reports:",
            allComplaints.filter(isRecommended).length
        );

    } catch (error) {

        console.error(
            "Dashboard reports loading error:",
            error
        );

        allComplaints = [];

        updateStatistics();
        updateRecentReports();
        updateCategoryChart();
        updateActivityChart();

        if (tbody) {
            tbody.innerHTML = `
                <tr>
                    <td colspan="4" class="empty-row">
                        ${error.message || "Unable to load reports."}
                    </td>
                </tr>`;
        }
    }
}

/* ---------- page events ---------- */

const periodSelect = document.getElementById("periodSelect");

if (periodSelect) {
    periodSelect.addEventListener("change", event => {
        updateActivityChart(event.target.value);
    });
}

const categoryMoreButton = document.getElementById("categoryMoreBtn");

if (categoryMoreButton) {
    categoryMoreButton.addEventListener("click", () => {

        const hint = document.getElementById("categoryHint");

        if (hint) {
            hint.textContent =
                "Select a category in the legend or chart to filter recent reports.";
        }
    });
}

document.querySelectorAll(".stat-card[data-status]").forEach(card => {

    card.style.cursor = "pointer";

    card.addEventListener("click", function () {

        window.location.href =
            "complaints.html?status=" +
            encodeURIComponent(this.dataset.status);
    });
});

/* ---------- start dashboard ---------- */

showWelcome();

if (SC && typeof SC.onNotificationsChange === "function") {
    SC.onNotificationsChange(renderNotificationCard);
}

loadDashboardReports();

if (window.lucide) {
    window.lucide.createIcons();
}
