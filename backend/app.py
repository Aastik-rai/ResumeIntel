import os
from dotenv import load_dotenv
from flask import Flask, request, jsonify
from flask_cors import CORS
from pypdf import PdfReader
from pydantic import BaseModel, Field
from google import genai

# 1. Load API key from .env and initialize Flask + Gemini client
load_dotenv()
app = Flask(__name__)
CORS(app)  # Allows your frontend HTML/JS to call this backend
client = genai.Client(api_key=os.getenv("GEMINI_API_KEY"))


# 2. Define the exact JSON structure the AI MUST return (Structured Output)
class Improvement(BaseModel):
    title: str = Field(description="Short 3-5 word action title")
    detail: str = Field(description="Specific advice based on this resume and JD")


class ResumeAnalysis(BaseModel):
    overall_score: int = Field(description="Realistic 0-100 match score")
    verdict_label: str = Field(description="Short label: Weak Match, Fair Match, Good Match, or Strong Match")
    ats_score: int = Field(description="0-100 score for formatting and clarity")
    job_match_score: int = Field(description="0-100 score for alignment with JD requirements")
    skills_match_score: int = Field(description="0-100 score for technical skill overlap")
    plain_english_reasoning: str = Field(description="2-3 honest sentences explaining WHY this score was given")
    matched_skills: list[str] = Field(description="Skills/concepts present in both resume and JD")
    missing_skills: list[str] = Field(description="Important JD requirements missing from the resume")
    improvements: list[Improvement] = Field(description="Exactly 3 specific, actionable improvements")


def extract_text_from_pdf(file_storage) -> str:
    reader = PdfReader(file_storage)
    return "\n".join(page.extract_text() or "" for page in reader.pages)


# 3. Single API endpoint to analyze the resume
@app.route("/analyze", methods=["POST"])
def analyze_resume():
    if "resume" not in request.files:
        return jsonify({"error": "No resume file uploaded"}), 400

    resume_file = request.files["resume"]
    company = request.form.get("company", "the target company")
    role = request.form.get("role", "the target role")
    job_description = request.form.get("job_description", "")

    resume_text = extract_text_from_pdf(resume_file)

    prompt = f"""
    You are a brutally honest technical recruiter evaluating a candidate for {role} at {company}.
    Compare the resume against the job description. Do not inflate scores or give generic advice.
    Focus on conceptual match (e.g., RAG, LLM evals, backend systems), not just exact keyword matching.

    JOB DESCRIPTION:
    {job_description}

    RESUME:
    {resume_text}
    """

    # Call Gemini with Structured Outputs enforced
    response = client.models.generate_content(
        model="gemini-3.5-flash-lite",
        contents=prompt,
        config={
            "response_mime_type": "application/json",
            "response_json_schema": ResumeAnalysis.model_json_schema(),
        },
    )

    # Validate the JSON against our Pydantic schema and return it
    result = ResumeAnalysis.model_validate_json(response.text)
    return jsonify(result.model_dump())


if __name__ == "__main__":
    app.run(debug=True, port=5000)