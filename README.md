# ResumeIntel

AI-powered resume analyzer that evaluates candidate-role fit using **Gemini structured outputs**, **plain-English reasoning**, and **optional live web search grounding**.

**Live Demo:** [resume-intel-dun.vercel.app](https://resume-intel-dun.vercel.app)

---

## Key Features

- **Conceptual Matching (Not Keyword Counting):** Uses `gemini-3.5-flash-lite` with strict **Pydantic JSON schemas** to evaluate technical depth, ATS compatibility, job match, and skill gaps without inflating scores.
- **Optional Job Description (Search Grounding + Fallback):** Users can paste a JD or leave it blank—when blank, the backend uses **Google Search Grounding** to look up real-world role requirements for the target company, with an automatic fallback if free-tier search quotas are hit.
- **Automated LLM Eval Suite (`backend/eval.py`):** Runs synthetic test cases (strong match, weak match, partial match) against the production prompt and asserts:
  - Valid Pydantic schema adherence
  - Realistic score calibration within expected bounds
  - Zero contradictions (no skill listed in both `matched_skills` and `missing_skills`)
  - Actionable output (3 targeted improvements)

---

## Tech Stack

- **Frontend:** HTML, CSS, Vanilla JavaScript (hosted on **Vercel**)
- **Backend:** Python, Flask, `google-genai`, Pydantic, `pypdf`, Gunicorn (hosted on **Render**)

---

## Local Setup

1. Clone the repository and install dependencies:
   ```bash
   pip install -r requirements.txt
  
  
---

*Note: Started as a college team prototype; I rebuilt the backend from scratch with Gemini structured outputs, added Google Search grounding with fallback handling, and built the automated `eval.py` test suite.*