import { useState } from "react";
import axios from "axios";

// Helper Component for Result Cards
const ResultCard = ({ title, items, color }) => (
  <div className={`bg-white p-6 rounded-2xl shadow-sm border border-gray-100 ${color}`}>
    <h3 className="text-lg font-semibold text-gray-900 mb-4 border-b pb-2">{title}</h3>
    <ul className="space-y-2 text-gray-700 list-disc list-inside">
      {items.map((item, index) => (
        <li key={index} className="text-sm">{item}</li>
      ))}
    </ul>
  </div>
);

function App() {
  const [file, setFile] = useState(null);
  const [jd, setJd] = useState("");
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [fileName, setFileName] = useState("");

  const handleFileChange = (e) => {
    if (e.target.files[0]) {
      setFile(e.target.files[0]);
      setFileName(e.target.files[0].name);
    }
  };

  const handleAnalyze = async (e) => {
    e.preventDefault();
    if (!file) {
      alert("कृपया PDF रेज़्यूमे अपलोड करें।");
      return;
    }

    const formData = new FormData();
    formData.append("file", file);
    formData.append("job_description", jd);

    setLoading(true);
    setResult(null);
    
    try {
      // Vercel environment variable use karega
      const backendUrl = import.meta.env.VITE_API_URL || "http://localhost:8000";
      const res = await axios.post(`${backendUrl}/analyze`, formData, {
        headers: {
          'Content-Type': 'multipart/form-data'
        }
      });
      
      // Gemini se JSON string aayegi, use parse karein
      setResult(JSON.parse(res.data.analysis));
    } catch (err) {
      console.error("Detailed error:", err);
      alert("रेज़्यूमे एनालाइज़ करने में त्रुटि आई। सुनिश्चित करें कि backend चालू हो।");
    }
    setLoading(false);
  };

  return (
    <div className="min-h-screen bg-gray-50 text-gray-900">
      <nav className="bg-white shadow-sm sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <svg className="w-8 h-8 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"></path></svg>
            <h1 className="text-2xl font-bold text-gray-950">AI <span className='text-blue-600'>Resume Analyser</span></h1>
          </div>
          <a href="https://github.com/YOUR_GITHUB_USERNAME/ai-resume-analyser" target="_blank" rel="noopener noreferrer" className="text-sm text-gray-600 hover:text-blue-600">
            GitHub Code
          </a>
        </div>
      </nav>

      <main className="max-w-7xl mx-auto p-4 md:p-8 mt-6">
        <div className="grid md:grid-cols-1 gap-8">
          
          {/* Input Section */}
          <section className="bg-white p-6 md:p-8 rounded-3xl shadow-lg border border-gray-100">
            <h2 className="text-xl font-semibold text-gray-900 mb-6">अपनी जानकारी डालें</h2>
            <form onSubmit={handleAnalyze} className="space-y-6">
              
              {/* File Upload */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">रेज़्यूमे अपलोड करें (PDF)</label>
                <div className="flex items-center justify-center w-full">
                  <label className="flex flex-col w-full h-32 border-4 border-blue-200 border-dashed hover:bg-blue-50 hover:border-blue-400 rounded-2xl cursor-pointer transition-all">
                    <div className="flex flex-col items-center justify-center pt-5 pb-6">
                      <svg className="w-10 h-10 text-blue-400 group-hover:text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12"></path></svg>
                      <p className="pt-2 text-sm text-gray-600">{fileName ? fileName : "PDF यहाँ चुनें या ड्रैग करें"}</p>
                    </div>
                    <input type="file" accept=".pdf" onChange={handleFileChange} className="opacity-0" />
                  </label>
                </div>
              </div>

              {/* Job Description */}
              <div>
                <label htmlFor="jd" className="block text-sm font-medium text-gray-700 mb-2">जॉब डिस्क्रिप्शन (वैकल्पिक, लेकिन अनुशंसित)</label>
                <textarea
                  id="jd"
                  rows="6"
                  className="w-full p-4 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-200 focus:border-blue-400 transition resize-none text-sm"
                  placeholder="जिस जॉब के लिए अप्लाई कर रहे हैं, उसका JD यहाँ पेस्ट करें ताकि बेहतर विश्लेषण मिल सके..."
                  value={jd}
                  onChange={(e) => setJd(e.target.value)}
                />
              </div>

              {/* Submit Button */}
              <button
                type="submit"
                disabled={loading}
                className={`w-full flex items-center justify-center gap-3 bg-blue-600 text-white py-4 px-6 rounded-xl font-semibold hover:bg-blue-700 transition-all duration-200 focus:outline-none focus:ring-4 focus:ring-blue-300 ${loading ? 'opacity-60 cursor-not-allowed' : ''}`}
              >
                {loading ? (
                  <>
                    <svg className="animate-spin h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path></svg>
                    विश्लेषण (Analysis) हो रहा है... Render Server जाग रहा है, कृपया प्रतीक्षा करें।
                  </>
                ) : (
                  "रेज़्यूमे एनालाइज़ करें"
                )}
              </button>
            </form>
          </section>

          {/* Results Section */}
          {loading && (
            <div className="text-center py-12">
               <div className="inline-block h-8 w-8 animate-spin rounded-full border-4 border-solid border-blue-600 border-r-transparent motion-reduce:animate-[spin_1.5s_linear_infinite]" role="status"></div>
               <p className='mt-4 text-gray-600'>AI अपना जादू चला रहा है...</p>
            </div>
          )}

          {result && (
            <section className="space-y-8 animate-fade-in">
              {/* Score Header */}
              <div className="bg-white p-8 rounded-3xl shadow-lg border border-gray-100 flex flex-col md:flex-row items-center justify-between gap-6">
                <div>
                    <h2 className="text-2xl font-bold text-gray-950">विश्लेषण परिणाम (Analysis Result)</h2>
                    <p className="text-gray-600 mt-1">आपका रेज़्यूमे ATS और जॉब डिस्क्रिप्शन के अनुसार कितना सही है:</p>
                </div>
                <div className={`flex items-center justify-center text-5xl font-extrabold w-40 h-40 rounded-full ${result.ats_score >= 80 ? 'bg-green-100 text-green-700' : result.ats_score >= 50 ? 'bg-yellow-100 text-yellow-700' : 'bg-red-100 text-red-700'}`}>
                  {result.ats_score}<span className='text-3xl font-medium opacity-70'>/100</span>
                </div>
              </div>

              {/* Grid of Results */}
              <div className="grid md:grid-cols-2 gap-6">
                <ResultCard title="✅ खूबियां (Strengths)" items={result.strengths} color="border-l-4 border-l-green-500" />
                <ResultCard title="⚠️ सुधार की आवश्यकता (Weaknesses)" items={result.weaknesses} color="border-l-4 border-l-yellow-500" />
                <ResultCard title="🚀 गायब कीवर्ड्स (Missing Keywords)" items={result.missing_keywords} color="border-l-4 border-l-red-500" />
                <ResultCard title="💡 actionable टिप्स (Improvement Tips)" items={result.improvement_tips} color="border-l-4 border-l-blue-500" />
              </div>
            </section>
          )}
        </div>
      </main>

      <footer className="border-t mt-16 bg-white">
        <div className="max-w-7xl mx-auto px-4 py-6 text-center text-sm text-gray-600">
          Built for Devs by AI. Powered by Gemini, FastAPI, Render, & Vercel.
        </div>
      </footer>
    </div>
  );
}

export default App;
