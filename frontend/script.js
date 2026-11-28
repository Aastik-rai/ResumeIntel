// ===============================
// ResumeIntel Frontend
// ===============================

const companyInput = document.getElementById("company");
const roleInput = document.getElementById("role");
const jobDescriptionInput = document.getElementById("job-description");
const resumeInput = document.getElementById("resume");
const uploadArea = document.querySelector(".upload-area");
const analyzeButton = document.getElementById("analyze-btn");
const resultsSection = document.getElementById("results");
const newAnalysisButton = document.getElementById("new-analysis-btn");
const navAnalyzeButton = document.getElementById("nav-analyze-btn");

// Points to your local Flask backend (change back to Render URL when you deploy)
const API_URL = "https://resumeintel.onrender.com";

const allowedTypes = [
    "application/pdf",
    "application/msword",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
];

// ===============================
// HANDLE RESUME FILE
// ===============================

function handleResumeFile(file) {
    if (!file) return;

    if (!allowedTypes.includes(file.type)) {
        alert("Please upload a PDF, DOC, or DOCX file.");
        resumeInput.value = "";
        return;
    }

    const uploadText = uploadArea.querySelector("strong");
    const uploadDescription = uploadArea.querySelector("p");

    uploadText.textContent = file.name;
    uploadDescription.textContent = "Resume selected successfully ✓";
    uploadArea.style.borderColor = "#635bff";
    uploadArea.style.background = "#f6f5ff";
}

resumeInput.addEventListener("change", function () {
    handleResumeFile(this.files[0]);
});

uploadArea.addEventListener("dragover", function (event) {
    event.preventDefault();
    uploadArea.style.borderColor = "#635bff";
    uploadArea.style.background = "#f6f5ff";
});

uploadArea.addEventListener("dragleave", function () {
    uploadArea.style.borderColor = "#cdd2df";
    uploadArea.style.background = "#fafaff";
});

uploadArea.addEventListener("drop", function (event) {
    event.preventDefault();
    uploadArea.style.borderColor = "#cdd2df";
    uploadArea.style.background = "#fafaff";

    const file = event.dataTransfer.files[0];
    if (!file) return;

    if (!allowedTypes.includes(file.type)) {
        alert("Please upload a PDF, DOC, or DOCX file.");
        return;
    }

    const dataTransfer = new DataTransfer();
    dataTransfer.items.add(file);
    resumeInput.files = dataTransfer.files;
    handleResumeFile(file);
});

// ===============================
// UPDATE RESULTS
// ===============================

function updateResults(company, role, resume, data) {
    // Target Information
    document.getElementById("result-company").textContent = company;
    document.getElementById("result-role").textContent = role;
    document.getElementById("result-resume").textContent = resume.name;

    // Scores from Structured JSON
    const overallScore = Number(data.overall_score) || 0;
    const fitScore = Number(data.job_match_score) || 0;
    const skillsScore = Number(data.skills_match_score) || 0;
    const atsScore = Number(data.ats_score) || 0;

    // Overall Score & Circle
    document.getElementById("overall-score").textContent = overallScore.toFixed(0);
    const circumference = 327;
    const offset = circumference - (overallScore / 100) * circumference;
    document.querySelector(".score-progress").style.strokeDashoffset = offset;

    // Job Match
    document.getElementById("match-score").textContent = fitScore.toFixed(0) + "%";
    document.getElementById("match-progress").style.width = fitScore + "%";

    // Skills Match
    document.getElementById("skills-score").textContent = skillsScore.toFixed(0) + "%";
    document.getElementById("skills-progress").style.width = skillsScore + "%";

    // ATS Score
    document.getElementById("ats-score").textContent = Math.round(atsScore) + "%";
    document.getElementById("ats-progress").style.width = atsScore + "%";

    // Plain-English Reasoning (Replaces old hardcoded text)
    const overallMessage = document.getElementById("overall-message");
    overallMessage.textContent = data.plain_english_reasoning || "Analysis complete.";

    // Missing Skills
    const keywordList = document.querySelector(".keyword-list");
    keywordList.innerHTML = "";

    if (data.missing_skills && data.missing_skills.length > 0) {
        data.missing_skills.forEach(function (skill) {
            const span = document.createElement("span");
            span.textContent = skill;
            keywordList.appendChild(span);
        });
    } else {
        const span = document.createElement("span");
        span.textContent = "No missing skills 🎉";
        keywordList.appendChild(span);
    }

    // Matched Skills (Resume Strengths)
    const resultList = document.querySelector(".result-list");
    resultList.innerHTML = "";

    if (data.matched_skills && data.matched_skills.length > 0) {
        data.matched_skills.forEach(function (skill) {
            const li = document.createElement("li");
            const check = document.createElement("span");
            check.textContent = "✓";
            li.appendChild(check);
            li.appendChild(document.createTextNode(" Strong match in " + skill));
            resultList.appendChild(li);
        });
    } else {
        const li = document.createElement("li");
        li.innerHTML = "<span>!</span> No direct matching skills found.";
        resultList.appendChild(li);
    }

    // Dynamic Verdict Label (e.g., "Weak Match", "Strong Match")
    document.getElementById("verdict-label").textContent =
        data.verdict_label || "Analysis Complete";

    // Dynamic Subtitles for ATS, Job Match, and Skills Match
    document.getElementById("ats-message").textContent =
        atsScore >= 75
            ? "Your resume is well structured for ATS systems."
            : atsScore >= 50
            ? "Decent structure, though formatting could be cleaner."
            : "Formatting or clarity issues may hurt ATS parsing.";

    document.getElementById("match-message").textContent =
        fitScore >= 75
            ? "Strong alignment with the selected job requirements."
            : fitScore >= 50
            ? "Partial alignment; some core requirements are missing."
            : "Low alignment with the core requirements of this role.";

    document.getElementById("skills-message").textContent =
        skillsScore >= 75
            ? "Most important technical skills are present."
            : skillsScore >= 50
            ? "Some key technical skills match, with notable gaps."
            : "Missing several key technical skills for this role.";

    // Dynamic Recommended Improvements
    const recommendationList = document.querySelector(".recommendation-list");
    recommendationList.innerHTML = "";

    if (data.improvements && data.improvements.length > 0) {
        data.improvements.forEach(function (item, index) {
            const div = document.createElement("div");
            div.className = "recommendation-item";
            div.innerHTML = `
                <span>0${index + 1}</span>
                <div>
                    <strong>${item.title}</strong>
                    <p>${item.detail}</p>
                </div>
            `;
            recommendationList.appendChild(div);
        });
    }
}

// ===============================
// ANALYZE BUTTON
// ===============================

analyzeButton.addEventListener("click", async function (event) {
    event.preventDefault();

    const company = companyInput.value.trim();
    const role = roleInput.value.trim();
    const jobDescription = jobDescriptionInput.value.trim();
    const resume = resumeInput.files[0];

    if (!company) {
        alert("Please enter the target company.");
        companyInput.focus();
        return;
    }
    if (!role) {
        alert("Please enter the target role.");
        roleInput.focus();
        return;
    }
    if (!jobDescription) {
        alert("Please paste the job description.");
        jobDescriptionInput.focus();
        return;
    }
    if (!resume) {
        alert("Please upload your resume.");
        return;
    }

    analyzeButton.disabled = true;
    analyzeButton.innerHTML = "Analyzing Resume <span>...</span>";

    try {
        const formData = new FormData();
        formData.append("company", company);
        formData.append("role", role);
        formData.append("job_description", jobDescription);
        formData.append("resume", resume);

        const response = await fetch(`${API_URL}/analyze`, {
            method: "POST",
            body: formData
        });

        const data = await response.json();
        console.log("BACKEND DATA:", data);

        if (!response.ok) {
            throw new Error(data.error || data.message || "Analysis failed.");
        }

        updateResults(company, role, resume, data);

        analyzeButton.innerHTML = "Analysis Complete ✓";
        document.querySelector(".hero").style.display = "none";
        resultsSection.classList.add("active");
        resultsSection.scrollIntoView({ behavior: "smooth", block: "start" });

    } catch (error) {
        console.error("Analysis Error:", error);
        alert("Error: " + error.message);
        analyzeButton.disabled = false;
        analyzeButton.innerHTML = "Analyze Resume <span>→</span>";
        return;
    }

    analyzeButton.disabled = false;
});

// ===============================
// ANALYZE ANOTHER RESUME & NAV
// ===============================

newAnalysisButton.addEventListener("click", function () {
    resultsSection.classList.remove("active");
    document.querySelector(".hero").style.display = "block";

    companyInput.value = "";
    roleInput.value = "";
    jobDescriptionInput.value = "";
    resumeInput.value = "";

    const uploadText = uploadArea.querySelector("strong");
    const uploadDescription = uploadArea.querySelector("p");
    uploadText.textContent = "Drop your resume here";
    uploadDescription.textContent = "PDF, DOC or DOCX";
    uploadArea.style.borderColor = "#cdd2df";
    uploadArea.style.background = "#fafaff";

    analyzeButton.disabled = false;
    analyzeButton.innerHTML = "Analyze Resume <span>→</span>";
    window.scrollTo({ top: 0, behavior: "smooth" });
});

uploadArea.addEventListener("click", function (event) {
    if (event.target !== resumeInput) {
        resumeInput.click();
    }
});

navAnalyzeButton.addEventListener("click", function () {
    document.getElementById("analyzer").scrollIntoView({
        behavior: "smooth",
        block: "center"
    });
});
