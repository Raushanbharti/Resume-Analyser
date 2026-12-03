import os
import fitz  # PyMuPDF
from fastapi import FastAPI, UploadFile, File, Form
from fastapi.middleware.cors import CORSMiddleware
from google import genai
from dotenv import load_dotenv

load_dotenv()

app = FastAPI()

# Frontend (Vercel) se requests allow karne ke liye CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Production mein apna Vercel URL daalein
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

client = genai.Client(api_key=os.getenv("GEMINI_API_KEY"))

def extract_text_from_pdf(pdf_bytes):
    doc = fitz.open(stream=pdf_bytes, filetype="pdf")
    text = ""
    for page in doc:
        text += page.get_text()
    return text

@app.get("/")
def home():
    return {"status": "AI Resume Analyser Backend is Running"}

@app.post("/analyze")
async def analyze_resume(
    file: UploadFile = File(...),
    job_description: str = Form("")
):
    pdf_bytes = await file.read()
    resume_text = extract_text_from_pdf(pdf_bytes)

    prompt = f"""
    Act as an expert ATS (Applicant Tracking System) and Technical Recruiter.
    Analyze the following resume against the provided job description (if any).
    
    Resume Text:
    {resume_text}
    
    Job Description:
    {job_description if job_description else "General Software/Tech Role"}
    
    Provide output strictly in JSON format with these keys:
    - "ats_score": integer (0-100)
    - "strengths": list of strings
    - "weaknesses": list of strings
    - "missing_keywords": list of strings
    - "improvement_tips": list of actionable strings
    """

    response = client.models.generate_content(
        model="gemini-2.5-flash",
        contents=prompt,
        config={"response_mime_type": "application/json"}
    )

    return {"analysis": response.text}
