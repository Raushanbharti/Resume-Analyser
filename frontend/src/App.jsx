import { useState } from "react";
import axios from "axios";

function AnalysisListCard({ title, items, accentClass }) {
  const safeItems = Array.isArray(items) && items.length > 0 ? items : ["No specific items returned."];

  return (
    <div className={`bg-white p-6 rounded-2xl shadow-sm border border-slate-200 border-l-4 ${accentClass}`}>
      <h3 className="text-base font-semibold text-slate-900 mb-3">{title}</h3>
      <ul className="space-y-2 text-sm text-slate-700 list-disc list-inside">
        {safeItems.map((item, idx) => (
          <li key={idx} className="leading-relaxed">
            {item}
          </li>
        ))}
      </ul>
    </div>
  );
}

export default function App() {
  const [file, setFile] = useState(null);
  const [fileName, setFileName] = useState("");
  const [jobDescription, setJobDescription] = useState("");
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  const handleFileChange = (e) => {
    const selected = e.target.files?.[0];
    setErrorMsg("");
    if (!selected) return;

    if (selected.type !== "application/pdf" && !selected.name.toLowerCase().endsWith(".pdf")) {
      setErrorMsg("Please select a valid PDF resume.");
      setFile(null);
      setFileName("");
      return;
    }

    setFile(selected);
    setFileName(selected.name);
  };

  const handleAnalyze = async (e) => {
    e.preventDefault();
    setErrorMsg("");

    if (!file) {
      setErrorMsg("Please upload a PDF resume first.");
      return;
    }

    const formData = new FormData();
    formData.append("file", file);
    formData.append("job_description", jobDescription);

    setLoading(true);
    setResult(null);

    try {
      const baseUrl = (import.meta.env.VITE_API_URL || "http://localhost:8000").replace(/\/+$/, "");
      const response = await axios.post(`${baseUrl}/analyze`, formData, {
        headers: { "Content-Type": "multipart/form-data" },
        timeout: 90000,
      });
      setResult(response.data);
    } catch (err) {
      const apiDetail = err?.response?.data?.detail;
      if (apiDetail) {
        setErrorMsg(apiDetail);
      } else if (err?.code === "ECONNABORTED") {
        setErrorMsg("Request timed out. If Render free tier was sleeping, please try again.");
      } else {
        setErrorMsg("Could not reach the backend server. Check VITE_API_URL and Render status.");
      }
    } finally {
      setLoading(false);
    }
  };

  const score = typeof result?.ats_score === "number" ? result.ats_score : 0;
  const scoreBadgeClass =
    score >= 80
      ? "bg-emerald-100 text-emerald-800 border-emerald-200"
      : score >= 50
        ? "bg-amber-100 text-amber-800 border-amber-200"
        : "bg-rose-100 text-rose-800 border-rose-200";

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <header className="bg-white border-b border-slate-200 sticky top-0 z-10">
        <div className="max-w-5xl mx-auto px-4 py-4 flex items-center justify-between">
          <h1 className="text-xl font-bold tracking-tight">
            AI <span className="text-blue-600">Resume Analyser</span>
          </h1>
          <span className="text-xs font-medium px-2.5 py-1 rounded-full bg-blue-50 text-blue-700">
            ATS &amp; JD Check
          </span>
        </div>
      </header>

      <main className="flex-1 max-w-5xl w-full mx-auto px-4 py-8 space-y-8">
        <form
          onSubmit={handleAnalyze}
          className="bg-white p-6 sm:p-8 rounded-2xl shadow-sm border border-slate-200 space-y-6"
        >
          <div>
            <label className="block text-sm font-semibold text-slate-800 mb-2">
              Resume PDF
            </label>
            <label className="flex flex-col items-center justify-center w-full h-32 border-2 border-dashed border-slate-300 hover:border-blue-500 hover:bg-blue-50/40 rounded-xl cursor-pointer transition px-4 text-center">
              <span className="text-sm font-medium text-slate-700">
                {fileName ? fileName : "Tap to choose your PDF resume"}
              </span>
              <span className="text-xs text-slate-500 mt-1">PDF format only</span>
              <input
                type="file"
                accept=".pdf,application/pdf"
                onChange={handleFileChange}
                className="hidden"
              />
            </label>
          </div>

          <div>
            <label htmlFor="jd" className="block text-sm font-semibold text-slate-800 mb-2">
              Job Description (Optional)
            </label>
            <textarea
              id="jd"
              rows="5"
              value={jobDescription}
              onChange={(e) => setJobDescription(e.target.value)}
              placeholder="Paste the job description here for tailored keyword and role matching..."
              className="w-full p-3.5 text-sm rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            />
          </div>

          {errorMsg && (
            <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-sm text-rose-700">
              {errorMsg}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3.5 px-6 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-60 disabled:cursor-not-allowed text-white font-semibold text-sm transition cursor-pointer"
          >
            {loading
              ? "Analyzing resume... (Free backend may take ~30s to wake up)"
              : "Analyze Resume"}
          </button>
        </form>

        {result && (
          <section className="space-y-6 animate-fade-in">
            <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div>
                <h2 className="text-lg font-bold text-slate-900">ATS Match Score</h2>
                <p className="text-sm text-slate-600 mt-0.5">
                  Estimated alignment with ATS screening and target role details.
                </p>
              </div>
              <div
                className={`self-start sm:self-auto px-5 py-3 rounded-2xl border text-2xl font-extrabold ${scoreBadgeClass}`}
              >
                {score}
                <span className="text-sm font-semibold opacity-75">/100</span>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <AnalysisListCard
                title="Strengths"
                items={result.strengths}
                accentClass="border-l-emerald-500"
              />
              <AnalysisListCard
                title="Weaknesses"
                items={result.weaknesses}
                accentClass="border-l-amber-500"
              />
              <AnalysisListCard
                title="Missing Keywords"
                items={result.missing_keywords}
                accentClass="border-l-rose-500"
              />
              <AnalysisListCard
                title="Improvement Tips"
                items={result.improvement_tips}
                accentClass="border-l-blue-500"
              />
            </div>
          </section>
        )}
      </main>

      <footer className="border-t border-slate-200 bg-white py-4 text-center text-xs text-slate-500">
        AI Resume Analyser • FastAPI + Gemini + Render + Vercel
      </footer>
    </div>
  );
}
