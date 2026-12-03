import json
import os
import fitz  # PyMuPDF
from dotenv import load_dotenv
from fastapi import FastAPI, File, Form, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from google import genai
from google.genai import types
from pydantic import BaseModel

load_dotenv()

GEMINI_API_KEY = os.getenv("GEMINI_API_KEY")
if not GEMINI_API_KEY:
    raise RuntimeError("GEMINI_API_KEY environment variable is missing.")

app = FastAPI(title="AI Resume Analyser API")

allowed_origins_env = os.getenv("ALLOWED_ORIGINS", "*")
allowed_origins = (
    ["*"]
    if allowed_origins_env.strip() == "*"
    else [origin.strip() for origin in allowed_origins_env.split(",") if origin.strip()]
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

client = genai.Client(api_key=GEMINI_API_KEY)


class RecommendedRole(BaseModel):
    role: str
    match_reason: str
    matched_skills: list[str]


class ResumeAnalysis(BaseModel):
    ats_score: int
    strengths: list[str]
    weaknesses: list[str]
    missing_keywords: list[str]
    improvement_tips: list[str]
    recommended_roles: list[RecommendedRole]


def extract_text_from_pdf(pdf_bytes: bytes) -> str:
    try:
        doc = fitz.open(stream=pdf_bytes, filetype="pdf")
    except Exception as exc:
        raise HTTPException(status_code=400, detail="Invalid or corrupted PDF file.") from exc

    pages_text = []
    for page in doc:
        page_text = page.get_text("text").strip()
        if page_text:
            pages_text.append(page_text)
    doc.close()
    return "\n\n".join(pages_text)


def build_prompt(job_description: str, resume_text: str | None = None) -> str:
    jd_text = job_description.strip() or "General Software / Tech Role"
    resume_section = (
        f"Resume Text:\n{resume_text[:25000]}"
        if resume_text
        else "Resume is attached as a PDF document (including scanned or image-based pages). Read all visible text carefully."
    )

    return f"""
You are an experienced ATS (Applicant Tracking System) evaluator, career advisor, and technical recruiter.
Analyze the candidate's resume against the target role / job description.

Job Description / Target Role:
{jd_text}

{resume_section}

Evaluate clearly and practically:
- ats_score: integer from 0 to 100 reflecting alignment, clarity, impact, and keywords.
- strengths: concrete strong points in the resume.
- weaknesses: gaps, vague phrasing, missing metrics, or formatting/clarity issues.
- missing_keywords: important skills, tools, or role terms missing or under-represented for the target role.
- improvement_tips: specific, actionable edits the candidate can make right now.
- recommended_roles: 3 to 5 realistic job roles that fit the candidate's demonstrated skills, projects, and experience. Each item must include:
  * role: job title
  * match_reason: concise explanation of why the candidate's skills fit this role
  * matched_skills: specific skills or tools from the resume that support this recommendation
"""


@app.get("/")
def health_check():
    return {"status": "ok", "message": "AI Resume Analyser Backend is running"}


@app.post("/analyze", response_model=ResumeAnalysis)
async def analyze_resume(
    file: UploadFile = File(...),
    job_description: str = Form(""),
):
    filename = (file.filename or "").lower()
    if file.content_type not in ("application/pdf", "application/octet-stream") and not filename.endswith(".pdf"):
        raise HTTPException(status_code=400, detail="Only PDF files are supported.")

    pdf_bytes = await file.read()
    if not pdf_bytes:
        raise HTTPException(status_code=400, detail="Uploaded PDF file is empty.")

    extracted_text = extract_text_from_pdf(pdf_bytes)

    if extracted_text.strip():
        contents = build_prompt(job_description, resume_text=extracted_text)
    else:
        pdf_part = types.Part.from_bytes(
            data=pdf_bytes,
            mime_type="application/pdf",
        )
        contents = [pdf_part, build_prompt(job_description, resume_text=None)]

    model_name = os.getenv("GEMINI_MODEL", "gemini-3.5-flash-lite")

    try:
        response = client.models.generate_content(
            model=model_name,
            contents=contents,
            config=types.GenerateContentConfig(
                response_mime_type="application/json",
                response_schema=ResumeAnalysis,
                temperature=0.2,
            ),
        )
    except Exception as exc:
        raise HTTPException(status_code=502, detail=f"AI service error: {str(exc)}") from exc

    try:
        if response.parsed is not None:
            parsed = response.parsed
            if isinstance(parsed, ResumeAnalysis):
                return parsed
            return ResumeAnalysis.model_validate(parsed)

        raw_text = (response.text or "").strip()
        return ResumeAnalysis.model_validate(json.loads(raw_text))
    except Exception as exc:
        raise HTTPException(status_code=500, detail="Failed to parse structured analysis from AI.") from exc
