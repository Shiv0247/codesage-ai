document.addEventListener("DOMContentLoaded", function () {

    // ==========================================
    // LOGOUT
    // ==========================================

    const logoutBtn = document.getElementById("logoutBtn");

    if (logoutBtn) {
        logoutBtn.addEventListener("click", function () {
            const confirmLogout = confirm("Are you sure you want to logout?");

            if (!confirmLogout) return;

            localStorage.removeItem("access_token");
            localStorage.removeItem("refresh_token");

            window.location.href = "/login/";
        });
    }


    // ==========================================
    // DASHBOARD ELEMENTS
    // ==========================================

    const analyzeBtn = document.getElementById("analyzeBtn");
    const language = document.getElementById("language");
    const sourceCode = document.getElementById("source_code");
    const reviewStatus = document.getElementById("reviewStatus");
    const reviewDashboard = document.getElementById("reviewDashboard");

    const complexityBtn = document.getElementById("complexityBtn");
    const complexityStatus = document.getElementById("complexityStatus");
    const complexityResults = document.getElementById("complexityResults");

    const refreshHistoryBtn = document.getElementById("refreshHistoryBtn");
    const historyStatus = document.getElementById("historyStatus");
    const historyTableBody = document.getElementById("historyTableBody");

    const historySearch = document.getElementById("historySearch");
    const languageFilter = document.getElementById("languageFilter");
    const statusFilter = document.getElementById("statusFilter");
    const clearHistoryFilters = document.getElementById("clearHistoryFilters");

    let allReviews = [];


    // ==========================================
    // JWT TOKEN REFRESH
    // ==========================================

    async function refreshAccessToken() {

        const refreshToken = localStorage.getItem("refresh_token");

        if (!refreshToken) {
            throw new Error("Please login again.");
        }

        const response = await fetch("/api/auth/token/refresh/", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                refresh: refreshToken
            })
        });

        const data = await response.json();

        if (!response.ok) {
            localStorage.removeItem("access_token");
            localStorage.removeItem("refresh_token");
            throw new Error("Session expired. Please login again.");
        }

        localStorage.setItem("access_token", data.access);

        return data.access;
    }


    // ==========================================
    // AI CODE REVIEW API
    // ==========================================

    async function analyzeCode(token) {

        return await fetch("/api/reviews/analyze/", {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "Authorization": "Bearer " + token
            },
            body: JSON.stringify({
                title: "Dashboard Code Review",
                language: language.value,
                source_code: sourceCode.value.trim()
            })
        });
    }


    // ==========================================
    // CODE COMPLEXITY API
    // ==========================================

    async function analyzeComplexity(token) {

        return await fetch("/api/reviews/complexity/", {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "Authorization": "Bearer " + token
            },
            body: JSON.stringify({
                language: language.value,
                source_code: sourceCode.value.trim()
            })
        });
    }


    // ==========================================
    // AI REVIEW DISPLAY FUNCTIONS
    // ==========================================

    function displayScore(score) {

        const safeScore = Math.max(
            0,
            Math.min(100, Number(score) || 0)
        );

        document.getElementById("qualityScore").textContent =
            safeScore + "/100";

        document.getElementById("qualityProgress").style.width =
            safeScore + "%";
    }


    function displayStatistics(findings) {

        document.getElementById("totalFindings").textContent =
            findings.length;

        const countSeverity = (severity) =>
            findings.filter(item =>
                String(item.severity || "").toLowerCase() === severity
            ).length;

        document.getElementById("highCount").textContent =
            countSeverity("high");

        document.getElementById("mediumCount").textContent =
            countSeverity("medium");

        document.getElementById("lowCount").textContent =
            countSeverity("low");
    }


    function displaySummary(summary) {

        document.getElementById("aiOverview").textContent =
            summary?.overview || "No summary available.";

        const keyPoints = document.getElementById("keyPoints");

        keyPoints.replaceChildren();

        (summary?.key_points || []).forEach(point => {

            const li = document.createElement("li");
            li.textContent = point;

            keyPoints.appendChild(li);
        });
    }


    function displayFindings(findings) {

        const container =
            document.getElementById("findingsContainer");

        container.replaceChildren();

        if (!findings.length) {
            container.textContent = "No issues detected.";
            return;
        }

        findings.forEach(finding => {

            const card = document.createElement("div");
            card.className = "finding-card";

            const title = document.createElement("h4");

            title.textContent =
                `${finding.category || "Issue"} - Line ${finding.line_number ?? "N/A"}`;

            const severity = document.createElement("span");

            const severityValue =
                String(finding.severity || "unknown").toLowerCase();

            severity.className = "severity " + severityValue;
            severity.textContent = severityValue.toUpperCase();

            const description = document.createElement("p");

            description.textContent =
                finding.description || "No description available.";

            const suggestion = document.createElement("p");

            suggestion.textContent =
                "Suggestion: " +
                (finding.suggestion || "No suggestion available.");

            card.append(title, severity, description, suggestion);

            container.appendChild(card);
        });
    }


    function displaySuggestions(suggestions) {

        const container =
            document.getElementById("suggestionsContainer");

        container.replaceChildren();

        if (!suggestions || !suggestions.length) {
            container.textContent =
                "No code improvements available.";
            return;
        }

        suggestions.forEach((item, index) => {

            const card = document.createElement("div");
            card.className = "suggestion-card";

            const heading = document.createElement("h4");

            heading.textContent =
                "Improved Code " + (index + 1);

            const explanation = document.createElement("p");

            explanation.textContent =
                item.explanation || "AI code improvement.";

            const code = document.createElement("pre");
            const codeContent = document.createElement("code");

            codeContent.textContent =
                item.improved_code || "";

            code.appendChild(codeContent);

            const copyButton = document.createElement("button");

            copyButton.type = "button";
            copyButton.textContent = "Copy Improved Code";

            copyButton.addEventListener("click", async function () {

                try {
                    await navigator.clipboard.writeText(
                        item.improved_code || ""
                    );

                    copyButton.textContent = "Copied!";

                } catch (error) {
                    copyButton.textContent = "Copy failed";
                }
            });

            card.append(
                heading,
                explanation,
                code,
                copyButton
            );

            container.appendChild(card);
        });
    }


    function displayResults(result) {

        const summary = result.summary || {};
        const findings = result.findings || [];
        const suggestions = result.suggestions || [];

        reviewDashboard.hidden = false;

        displayScore(summary.quality_score);
        displayStatistics(findings);
        displaySummary(summary);
        displayFindings(findings);
        displaySuggestions(suggestions);

        reviewStatus.textContent =
            "Review completed successfully. Review ID: " + result.id;
    }


    // ==========================================
    // CODE COMPLEXITY DISPLAY
    // ==========================================

    function displayComplexity(data) {

        document.getElementById("totalLines").textContent =
            data.total_lines ?? 0;

        document.getElementById("codeLines").textContent =
            data.code_lines ?? 0;

        document.getElementById("functionCount").textContent =
            data.functions ?? 0;

        document.getElementById("classCount").textContent =
            data.classes ?? 0;

        document.getElementById("branchCount").textContent =
            data.branches ?? 0;

        document.getElementById("loopCount").textContent =
            data.loops ?? 0;

        document.getElementById("estimatedComplexity").textContent =
            data.estimated_complexity ?? 0;

        document.getElementById("complexityRating").textContent =
            data.complexity_rating ?? "Unknown";

        complexityResults.hidden = false;

        complexityStatus.textContent =
            "Complexity analysis completed successfully.";
    }


    // ==========================================
    // AI CODE REVIEW BUTTON
    // ==========================================

    analyzeBtn.addEventListener("click", async function () {

        const code = sourceCode.value.trim();

        if (!code) {
            alert("Please enter your source code.");
            return;
        }

        analyzeBtn.disabled = true;
        analyzeBtn.textContent = "Analyzing...";

        reviewStatus.textContent =
            "AI is reviewing your code...";

        reviewDashboard.hidden = true;

        try {

            let token = localStorage.getItem("access_token");

            if (!token) {
                throw new Error("Please login first.");
            }

            let response = await analyzeCode(token);

            if (response.status === 401) {
                token = await refreshAccessToken();
                response = await analyzeCode(token);
            }

            const result = await response.json();

            if (!response.ok) {
                throw new Error(
                    result.detail ||
                    result.error ||
                    JSON.stringify(result)
                );
            }

            displayResults(result);

            await loadReviewHistory();

        } catch (error) {

            reviewStatus.textContent =
                "Review failed: " + error.message;

        } finally {

            analyzeBtn.disabled = false;
            analyzeBtn.textContent = "Analyze Code";
        }
    });


    // ==========================================
    // COMPLEXITY ANALYSIS BUTTON
    // ==========================================

    complexityBtn.addEventListener("click", async function () {

        const code = sourceCode.value.trim();

        if (!code) {
            alert("Please enter your source code.");
            return;
        }

        if (language.value !== "python") {
            complexityStatus.textContent =
                "Complexity analysis currently supports Python only.";

            complexityResults.hidden = true;
            return;
        }

        complexityBtn.disabled = true;
        complexityBtn.textContent = "Analyzing Complexity...";

        complexityStatus.textContent =
            "Analyzing code complexity...";

        complexityResults.hidden = true;

        try {

            let token = localStorage.getItem("access_token");

            if (!token) {
                throw new Error("Please login first.");
            }

            let response = await analyzeComplexity(token);

            if (response.status === 401) {
                token = await refreshAccessToken();
                response = await analyzeComplexity(token);
            }

            const result = await response.json();

            if (!response.ok) {
                throw new Error(
                    result.detail ||
                    result.error ||
                    JSON.stringify(result)
                );
            }

            if (!result || typeof result !== "object") {
                throw new Error("Invalid complexity API response.");
            }

            const analysisData = result.analysis || result;

            displayComplexity(analysisData);

        } catch (error) {

            complexityStatus.textContent =
                "Complexity analysis failed: " + error.message;

        } finally {

            complexityBtn.disabled = false;
            complexityBtn.textContent = "Analyze Complexity";
        }
    });


    // ==========================================
    // FETCH CODE REVIEW HISTORY
    // ==========================================

    async function fetchReviewHistory(token) {

        return await fetch("/api/reviews/history/", {
            method: "GET",
            headers: {
                "Content-Type": "application/json",
                "Authorization": "Bearer " + token
            }
        });
    }


    // ==========================================
    // DISPLAY REVIEW HISTORY
    // ==========================================

    function displayReviewHistory(reviews) {

        historyTableBody.replaceChildren();

        if (!reviews || reviews.length === 0) {
            historyStatus.textContent =
                "No previous code reviews found.";
            return;
        }

        const searchText = historySearch.value.toLowerCase().trim();
        const selectedLanguage = languageFilter.value;
        const selectedStatus = statusFilter.value;

        const filteredReviews = reviews.filter(review => {

            const matchesTitle =
                (review.title || "").toLowerCase().includes(searchText);

            const matchesLanguage =
                !selectedLanguage || review.language === selectedLanguage;

            const matchesStatus =
                !selectedStatus || review.status === selectedStatus;

            return matchesTitle && matchesLanguage && matchesStatus;
        });

        if (filteredReviews.length === 0) {
            historyStatus.textContent =
                "No matching reviews found.";
            return;
        }

        filteredReviews.forEach(review => {

            const row = document.createElement("tr");

            const idCell = document.createElement("td");
            const detailButton = document.createElement("button");

            detailButton.type = "button";
            detailButton.textContent = review.id;

            detailButton.addEventListener("click", function () {
                loadReviewDetail(review.id);
            });

            idCell.appendChild(detailButton);
            row.appendChild(idCell);

            const values = [
                review.title,
                review.language,
                review.status,
                review.findings_count,
                review.quality_score !== null &&
                review.quality_score !== undefined
                    ? review.quality_score + "/100"
                    : "Not available",
                review.created_at
                    ? new Date(review.created_at).toLocaleString()
                    : "Not available"
            ];

            values.forEach(value => {

                const cell = document.createElement("td");
                cell.textContent = value ?? "Not available";

                row.appendChild(cell);
            });

            // Action buttons
            const actionCell = document.createElement("td");

            // Download PDF button
            const pdfButton = document.createElement("button");

            pdfButton.type = "button";
            pdfButton.textContent = "Download PDF";

            pdfButton.addEventListener("click", function () {
                downloadReviewPDF(review.id);
            });

            // Delete button
            const deleteButton = document.createElement("button");

            deleteButton.type = "button";
            deleteButton.textContent = "Delete";

            deleteButton.addEventListener("click", function () {
                deleteReview(review.id);
            });

            actionCell.appendChild(pdfButton);
            actionCell.appendChild(deleteButton);

            row.appendChild(actionCell);

            historyTableBody.appendChild(row);
        });

        historyStatus.textContent =
            "Showing " + filteredReviews.length +
            " of " + reviews.length + " review(s).";
    }


    // ==========================================
    // SEVERITY DISTRIBUTION CHART
    // ==========================================

    function displaySeverityChart(reviews) {

        const chart = document.getElementById("severityChart");

        if (!chart) return;

        const counts = {
            high: 0,
            medium: 0,
            low: 0
        };

        reviews.forEach(review => {

            const findings = Array.isArray(review.findings)
                ? review.findings
                : [];

            findings.forEach(finding => {

                const severity = String(
                    finding.severity || ""
                ).toLowerCase();

                if (Object.prototype.hasOwnProperty.call(counts, severity)) {
                    counts[severity]++;
                }
            });
        });

        const total =
            counts.high + counts.medium + counts.low;

        chart.replaceChildren();

        if (total === 0) {
            chart.textContent =
                "No severity data available.";
            return;
        }

        const severityTypes = [
            { name: "High", key: "high" },
            { name: "Medium", key: "medium" },
            { name: "Low", key: "low" }
        ];

        severityTypes.forEach(item => {

            const count = counts[item.key];
            const percentage = (count / total) * 100;

            const row = document.createElement("div");
            row.className = "severity-chart-row";

            const label = document.createElement("span");
            label.className = "severity-chart-label";
            label.textContent = item.name;

            const track = document.createElement("div");
            track.className = "severity-chart-track";

            const fill = document.createElement("div");
            fill.className = "severity-chart-fill " + item.key;
            fill.style.width = percentage + "%";

            const value = document.createElement("span");
            value.className = "severity-chart-value";
            value.textContent =
                count + " (" + Math.round(percentage) + "%)";

            track.appendChild(fill);
            row.append(label, track, value);

            chart.appendChild(row);
        });

        const totalLabel = document.createElement("p");
        totalLabel.className = "severity-chart-total";
        totalLabel.textContent = "Total Findings: " + total;

        chart.appendChild(totalLabel);
    }


    // ==========================================
    // DASHBOARD ANALYTICS
    // ==========================================

    function updateDashboardAnalytics(reviews) {

        const totalReviews = reviews.length;

        const completedReviews = reviews.filter(review =>
            review.status === "completed"
        ).length;

        const totalFindings = reviews.reduce((total, review) => {
            return total + (Number(review.findings_count) || 0);
        }, 0);

        const scores = reviews
            .filter(review =>
                review.quality_score !== null &&
                review.quality_score !== undefined
            )
            .map(review => Number(review.quality_score))
            .filter(score => Number.isFinite(score));

        const averageScore = scores.length > 0
            ? Math.round(
                scores.reduce((total, score) => total + score, 0) /
                scores.length
            )
            : 0;

        document.getElementById("analyticsTotalReviews").textContent =
            totalReviews;

        document.getElementById("analyticsAverageScore").textContent =
            averageScore + "/100";

        document.getElementById("analyticsCompletedReviews").textContent =
            completedReviews;

        document.getElementById("analyticsTotalFindings").textContent =
            totalFindings;
    }


    // ==========================================
    // REVIEW QUALITY CHART
    // ==========================================

    function displayQualityChart(reviews) {

        const chart = document.getElementById("qualityChart");

        if (!chart) return;

        const scoredReviews = reviews
            .filter(review =>
                review.quality_score !== null &&
                review.quality_score !== undefined &&
                Number.isFinite(Number(review.quality_score))
            )
            .slice(0, 8);

        chart.replaceChildren();

        if (scoredReviews.length === 0) {
            chart.textContent =
                "No quality score data available.";
            return;
        }

        scoredReviews.forEach(review => {

            const score = Math.max(
                0,
                Math.min(100, Number(review.quality_score) || 0)
            );

            const row = document.createElement("div");
            row.className = "quality-chart-row";

            const label = document.createElement("span");
            label.className = "quality-chart-label";
            label.textContent = "Review #" + review.id;

            const track = document.createElement("div");
            track.className = "quality-chart-track";

            const fill = document.createElement("div");
            fill.className = "quality-chart-fill";
            fill.style.width = score + "%";

            const scoreLabel = document.createElement("span");
            scoreLabel.className = "quality-chart-score";
            scoreLabel.textContent = score + "/100";

            track.appendChild(fill);
            row.append(label, track, scoreLabel);

            chart.appendChild(row);
        });
    }


    // ==========================================
    // RECENT ACTIVITY TIMELINE
    // ==========================================

    function displayRecentActivity(reviews) {

        const container = document.getElementById("recentActivity");

        if (!container) return;

        container.replaceChildren();

        if (!reviews || reviews.length === 0) {
            container.textContent = "No recent activities found.";
            return;
        }

        const recentReviews = [...reviews]
            .sort((a, b) =>
                new Date(b.created_at) - new Date(a.created_at)
            )
            .slice(0, 5);

        recentReviews.forEach(review => {

            const item = document.createElement("div");
            item.className = "activity-item";

            const marker = document.createElement("div");
            marker.className = "activity-marker";

            const content = document.createElement("div");
            content.className = "activity-content";

            const title = document.createElement("h4");
            title.textContent =
                review.title || "Code Review #" + review.id;

            const details = document.createElement("p");
            details.textContent =
                "Review #" + review.id +
                " | " + (review.language || "Unknown language");

            const status = document.createElement("span");
            status.className =
                "activity-status " + (review.status || "unknown");

            status.textContent =
                (review.status || "Unknown").toUpperCase();

            const score = document.createElement("p");
            score.textContent =
                "Quality Score: " +
                (review.quality_score !== null &&
                 review.quality_score !== undefined
                    ? review.quality_score + "/100"
                    : "Not available");

            const findings = document.createElement("p");
            findings.textContent =
                "Findings: " + (review.findings_count ?? 0);

            const date = document.createElement("small");
            date.textContent = review.created_at
                ? new Date(review.created_at).toLocaleString()
                : "Date not available";

            content.append(
                title,
                details,
                status,
                score,
                findings,
                date
            );

            item.append(marker, content);
            container.appendChild(item);
        });
    }


    // ==========================================
    // LOAD REVIEW HISTORY
    // ==========================================

    async function loadReviewHistory() {

        historyStatus.textContent =
            "Loading review history...";

        historyTableBody.replaceChildren();

        refreshHistoryBtn.disabled = true;

        try {

            let token = localStorage.getItem("access_token");

            if (!token) {
                throw new Error("Please login first.");
            }

            let response = await fetchReviewHistory(token);

            if (response.status === 401) {
                token = await refreshAccessToken();
                response = await fetchReviewHistory(token);
            }

            const data = await response.json();

            if (!response.ok) {
                throw new Error(
                    data.detail ||
                    data.error ||
                    "Unable to load review history."
                );
            }

            allReviews = Array.isArray(data)
                ? data
                : (data.results || []);

            displayReviewHistory(allReviews);
            updateDashboardAnalytics(allReviews);
            displayQualityChart(allReviews);
            displaySeverityChart(allReviews);
            displayRecentActivity(allReviews);

        } catch (error) {

            historyStatus.textContent =
                "History loading failed: " + error.message;

        } finally {

            refreshHistoryBtn.disabled = false;
        }
    }


    // ==========================================
    // SEARCH AND FILTER EVENTS
    // ==========================================

    refreshHistoryBtn.addEventListener("click", loadReviewHistory);

    historySearch.addEventListener("input", function () {
        displayReviewHistory(allReviews);
    });

    languageFilter.addEventListener("change", function () {
        displayReviewHistory(allReviews);
    });

    statusFilter.addEventListener("change", function () {
        displayReviewHistory(allReviews);
    });

    clearHistoryFilters.addEventListener("click", function () {

        historySearch.value = "";
        languageFilter.value = "";
        statusFilter.value = "";

        displayReviewHistory(allReviews);
    });


    // ==========================================
    // INDIVIDUAL CODE REVIEW DETAILS
    // ==========================================

    async function loadReviewDetail(reviewId) {

        const detailSection =
            document.getElementById("reviewDetailSection");

        const detailStatus =
            document.getElementById("detailStatus");

        const detailContent =
            document.getElementById("reviewDetailContent");

        detailSection.hidden = false;
        detailContent.hidden = true;

        detailStatus.textContent =
            "Loading review details...";

        try {

            let token = localStorage.getItem("access_token");

            if (!token) {
                throw new Error("Please login first.");
            }

            let response = await fetch(
                `/api/reviews/${reviewId}/`,
                {
                    method: "GET",
                    headers: {
                        "Authorization": "Bearer " + token
                    }
                }
            );

            if (response.status === 401) {

                token = await refreshAccessToken();

                response = await fetch(
                    `/api/reviews/${reviewId}/`,
                    {
                        method: "GET",
                        headers: {
                            "Authorization": "Bearer " + token
                        }
                    }
                );
            }

            const data = await response.json();

            if (!response.ok) {
                throw new Error(
                    data.detail ||
                    data.error ||
                    "Unable to load review."
                );
            }

            document.getElementById("detailId").textContent =
                data.id;

            document.getElementById("detailTitle").textContent =
                data.title;

            document.getElementById("detailLanguage").textContent =
                data.language;

            document.getElementById("detailReviewStatus").textContent =
                data.status;

            const summary = data.summary || {};

            document.getElementById("detailQualityScore").textContent =
                (summary.quality_score ?? 0) + "/100";

            document.getElementById("detailOverview").textContent =
                summary.overview || "No overview available.";

            document.getElementById("detailSourceCode").textContent =
                data.source_code || "No source code available.";

            const findingsContainer =
                document.getElementById("detailFindings");

            findingsContainer.replaceChildren();

            if (data.findings && data.findings.length > 0) {

                data.findings.forEach(finding => {

                    const item = document.createElement("div");

                    const heading = document.createElement("h4");
                    heading.textContent =
                        (finding.category || "Finding") +
                        " - " +
                        (finding.severity || "Unknown");

                    const description = document.createElement("p");
                    description.textContent =
                        finding.description || "";

                    const suggestion = document.createElement("p");
                    suggestion.textContent =
                        "Suggestion: " + (finding.suggestion || "");

                    item.append(heading, description, suggestion);

                    findingsContainer.appendChild(item);
                });

            } else {

                findingsContainer.textContent =
                    "No findings available.";
            }

            const suggestionsContainer =
                document.getElementById("detailSuggestions");

            suggestionsContainer.replaceChildren();

            if (data.suggestions && data.suggestions.length > 0) {

                data.suggestions.forEach(suggestion => {

                    const item = document.createElement("div");

                    const explanation = document.createElement("p");
                    explanation.textContent =
                        suggestion.explanation || "";

                    const code = document.createElement("pre");
                    const codeContent = document.createElement("code");

                    codeContent.textContent =
                        suggestion.improved_code || "";

                    code.appendChild(codeContent);

                    item.append(explanation, code);

                    suggestionsContainer.appendChild(item);
                });

            } else {

                suggestionsContainer.textContent =
                    "No improved code suggestions available.";
            }

            detailStatus.textContent =
                "Review details loaded successfully.";

            detailContent.hidden = false;

            detailSection.scrollIntoView({
                behavior: "smooth",
                block: "start"
            });

        } catch (error) {

            detailStatus.textContent =
                "Unable to load review details: " + error.message;
        }
    }


    // ==========================================
    // DOWNLOAD CODE REVIEW PDF
    // ==========================================

    async function downloadReviewPDF(reviewId) {

        try {

            let token = localStorage.getItem("access_token");

            if (!token) {
                throw new Error("Please login first.");
            }

            let response = await fetch(
                `/api/reviews/${reviewId}/pdf/`,
                {
                    method: "GET",
                    headers: {
                        "Authorization": "Bearer " + token
                    }
                }
            );

            // Refresh access token if expired.
            if (response.status === 401) {

                token = await refreshAccessToken();

                response = await fetch(
                    `/api/reviews/${reviewId}/pdf/`,
                    {
                        method: "GET",
                        headers: {
                            "Authorization": "Bearer " + token
                        }
                    }
                );
            }

            if (!response.ok) {

                let errorMessage = "Unable to download PDF report.";

                try {
                    const errorData = await response.json();

                    errorMessage =
                        errorData.detail ||
                        errorData.error ||
                        errorMessage;

                } catch (parseError) {
                    // Use the default error message.
                }

                throw new Error(errorMessage);
            }

            // Convert the response into a downloadable PDF.
            const pdfBlob = await response.blob();
            const downloadUrl = URL.createObjectURL(pdfBlob);

            const link = document.createElement("a");

            link.href = downloadUrl;
            link.download = `codesage_review_${reviewId}.pdf`;

            document.body.appendChild(link);
            link.click();
            link.remove();

            // Clean up the temporary download URL.
            window.setTimeout(function () {
                URL.revokeObjectURL(downloadUrl);
            }, 1000);

        } catch (error) {

            alert("PDF Download Error: " + error.message);
        }
    }


    // ==========================================
    // DELETE CODE REVIEW
    // ==========================================

    async function deleteReview(reviewId) {

        const confirmDelete = confirm(
            "Are you sure you want to delete Review ID " +
            reviewId + "?"
        );

        if (!confirmDelete) return;

        try {

            let token = localStorage.getItem("access_token");

            if (!token) {
                throw new Error("Please login first.");
            }

            let response = await fetch(
                `/api/reviews/${reviewId}/delete/`,
                {
                    method: "DELETE",
                    headers: {
                        "Authorization": "Bearer " + token
                    }
                }
            );

            if (response.status === 401) {

                token = await refreshAccessToken();

                response = await fetch(
                    `/api/reviews/${reviewId}/delete/`,
                    {
                        method: "DELETE",
                        headers: {
                            "Authorization": "Bearer " + token
                        }
                    }
                );
            }

            const data = await response.json();

            if (!response.ok) {
                throw new Error(
                    data.detail ||
                    data.error ||
                    "Delete failed."
                );
            }

            alert(data.message || "Code review deleted successfully.");

            await loadReviewHistory();

            document.getElementById("reviewDetailSection").hidden = true;

        } catch (error) {

            alert("Unable to delete review: " + error.message);
        }
    }


    // ==========================================
    // INITIAL DASHBOARD LOAD
    // ==========================================

    loadReviewHistory();

});


// ==========================================
// PROFILE COMPLETION
// ==========================================

async function loadDashboardProfile() {

    const token = localStorage.getItem("access_token");

    if (!token) {
        return;
    }

    try {

        const response = await fetch("/api/auth/profile/", {
            method: "GET",
            headers: {
                "Authorization": "Bearer " + token
            }
        });

        if (response.status === 401) {
            console.error("Profile authentication failed.");
            return;
        }

        if (!response.ok) {
            throw new Error("Unable to load profile.");
        }

        const data = await response.json();

        // Display username
        document.getElementById(
            "dashboardProfileUsername"
        ).textContent = data.username || "User";

        // Display email
        document.getElementById(
            "dashboardProfileEmail"
        ).textContent = data.email || "No email available";

        // Profile image elements
        const profileImage = document.getElementById(
            "dashboardProfileImage"
        );

        const profilePlaceholder = document.getElementById(
            "dashboardProfilePlaceholder"
        );

        // Display profile image
        if (data.profile_image) {

            profileImage.src = data.profile_image;
            profileImage.hidden = false;
            profilePlaceholder.style.display = "none";

            profileImage.onerror = function () {
                profileImage.hidden = true;
                profilePlaceholder.style.display = "flex";
            };

        } else {

            profileImage.hidden = true;
            profilePlaceholder.style.display = "flex";
        }

        // Calculate profile completion
        const fields = [
            data.username,
            data.email,
            data.phone,
            data.bio,
            data.profile_image
        ];

        const completedFields = fields.filter(function (value) {
            return value && String(value).trim() !== "";
        }).length;

        const totalFields = fields.length;

        const percentage = Math.round(
            (completedFields / totalFields) * 100
        );

        // Update percentage
        document.getElementById(
            "profileCompletionPercentage"
        ).textContent = percentage + "%";

        // Update progress bar
        document.getElementById(
            "profileCompletionBar"
        ).style.width = percentage + "%";

        // Update completion message
        let message;

        if (percentage === 100) {

            message = "Excellent! Your profile is complete.";

        } else {

            message =
                "You have completed " +
                completedFields +
                " out of " +
                totalFields +
                " profile fields. Complete the remaining fields.";
        }

        document.getElementById(
            "profileCompletionMessage"
        ).textContent = message;

    } catch (error) {

        console.error("Profile Error:", error);

        document.getElementById(
            "profileCompletionMessage"
        ).textContent =
            "Unable to load profile completion.";
    }
}


// Load profile when dashboard opens
document.addEventListener(
    "DOMContentLoaded",
    loadDashboardProfile
);