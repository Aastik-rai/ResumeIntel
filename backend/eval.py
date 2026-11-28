import os
from dotenv import load_dotenv
from google import genai
from app import ResumeAnalysis  # Reuses your exact Pydantic schema

load_dotenv()
client = genai.Client(api_key=os.getenv("GEMINI_API_KEY"))

# Test cases with expected score ranges
TEST_CASES = [
    {
        "name": "Strong Match (Backend + LLM Engineer)",
        "role": "AI Software Engineer",
        "company": "Elip AI",
        "jd": "Looking for a Python engineer with PostgreSQL, Docker, RAG pipelines, and LLM evals.",
        "resume": "Software Engineer. 2 years building Python/FastAPI backends with PostgreSQL and Docker. Built a production RAG pipeline and automated LLM eval suite.",
        "min_score": 75,
        "max_score": 100,
    },
    {
        "name": "Weak Match (Completely Unrelated Role)",
        "role": "AI Software Engineer",
        "company": "Elip AI",
        "jd": "Looking for a Python engineer with PostgreSQL, Docker, RAG pipelines, and LLM evals.",
        "resume": "Digital Marketing Intern. Managed Instagram ads, SEO blogs, and Canva graphics for local cafes.",
        "min_score": 0,
        "max_score": 25,
    },
    {
        "name": "Partial Match (CS Student with Basics)",
        "role": "Software Engineer Intern",
        "company": "Elip AI",
        "jd": "Python, SQL, Docker, LLM prompting, and live side projects.",
        "resume": "B.Tech CS student. Knows C++, JavaScript, basic Python. Built a live Flask resume analyzer using Gemini API. No Docker or SQL yet.",
        "min_score": 30,
        "max_score": 65,
    },
]


def run_evals():
    passed = 0

    for case in TEST_CASES:
        prompt = f"""
        You are a brutally honest technical recruiter evaluating a candidate for {case['role']} at {case['company']}.
        Compare the resume against the job description. Do not inflate scores or give generic advice.
        Never list the same skill in both matched_skills and missing_skills.

        JOB DESCRIPTION:
        {case['jd']}

        RESUME:
        {case['resume']}
        """

        response = client.models.generate_content(
            model="gemini-3.5-flash-lite",
            contents=prompt,
            config={
                "response_mime_type": "application/json",
                "response_json_schema": ResumeAnalysis.model_json_schema(),
            },
        )

        result = ResumeAnalysis.model_validate_json(response.text)

        # Assertions (The actual eval checks)
        score_ok = case["min_score"] <= result.overall_score <= case["max_score"]
        matched_set = {s.lower() for s in result.matched_skills}
        missing_set = {s.lower() for s in result.missing_skills}
        no_contradiction = len(matched_set.intersection(missing_set)) == 0
        improvements_ok = len(result.improvements) == 3

        all_passed = score_ok and no_contradiction and improvements_ok
        status = "PASS ✅" if all_passed else "FAIL ❌"
        if all_passed:
            passed += 1

        print(f"[{status}] {case['name']}")
        print(f"   Score: {result.overall_score}/100 (Expected {case['min_score']}-{case['max_score']}) | Verdict: {result.verdict_label}")
        if not no_contradiction:
            print(f"   Contradiction found: {matched_set.intersection(missing_set)}")
        print()

    print(f"Eval Summary: {passed}/{len(TEST_CASES)} test cases passed.")


if __name__ == "__main__":
    run_evals()