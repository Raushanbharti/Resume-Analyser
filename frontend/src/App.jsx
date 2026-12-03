import { useEffect, useMemo, useState } from "react";
import axios from "axios";

const TABS = [
  { id: "all", label: "All Insights" },
  { id: "roles", label: "Job Roles" },
  { id: "strengths", label: "Strengths" },
  { id: "keywords", label: "Missing Keywords" },
  { id: "tips", label: "Action Plan" },
];

const BG_THEMES = [
  { id: "navy-waves", label: "Deep Navy Waves" },
  { id: "aurora-nebula", label: "Aurora Nebula" },
  { id: "cyber-grid", label: "Cyber Grid Pulse" },
  { id: "cosmic-starfall", label: "Cosmic Starfall" },
  { id: "oceanic-tide", label: "Oceanic Tide" },
  { id: "solaris-eclipse", label: "Solaris Eclipse" },
];

const RESUME_TEMPLATES = [
  { id: "modern-executive", label: "Modern Executive" },
  { id: "clean-ats", label: "Clean ATS Minimal" },
  { id: "tech-accent", label: "Creative Tech Accent" },
];

const HISTORY_STORAGE_KEY = "ai_resume_analyser_history_v1";

const STARS = Array.from({ length: 40 }, (_, i) => {
  const left = ((i * 37 + 11) % 96) + 2;
  const top = ((i * 53 + 7) % 84) + 3;
  const size = i % 5 === 0 ? "h-1.5 w-1.5" : i % 2 === 0 ? "h-1 w-1" : "h-0.5 w-0.5";
  const dur = `${4.5 + (i % 6) * 1.1}s`;
  const delay = `${-((i * 0.7) % 5).toFixed(1)}s`;
  const minO = (0.18 + (i % 4) * 0.06).toFixed(2);
  const maxO = (0.7 + (i % 4) * 0.07).toFixed(2);
  const dx = `${((i % 2 === 0 ? 1 : -1) * (4 + (i % 5) * 2))}px`;
  const dy = `${-((3 + (i % 4) * 2))}px`;

  return { left: `${left}%`, top: `${top}%`, size, dur, delay, minO, maxO, dx, dy };
});

const STREAKS = [
  { top: "18%", left: "12%", width: "w-24", dur: "6.5s", delay: "0s" },
  { top: "36%", left: "58%", width: "w-32", dur: "8.2s", delay: "2.1s" },
  { top: "62%", left: "24%", width: "w-28", dur: "7.4s", delay: "4.3s" },
];

function loadHistoryFromStorage() {
  try {
    const raw = localStorage.getItem(HISTORY_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function AnimatedAtsCircle({ targetScore, scoreMeta }) {
  const [animatedScore, setAnimatedScore] = useState(0);
  const [ringReady, setRingReady] = useState(false);

  const radius = 52;
  const strokeWidth = 10;
  const circumference = 2 * Math.PI * radius;
  const displayedPercent = ringReady ? targetScore : 0;
  const dashOffset = circumference - (displayedPercent / 100) * circumference;

  useEffect(() => {
    setAnimatedScore(0);
    setRingReady(false);

    const frame = requestAnimationFrame(() => {
      setRingReady(true);
    });

    const duration = 950;
    const startTime = performance.now();
    let rafId = 0;

    const tick = (now) => {
      const elapsed = now - startTime;
      const progress = Math.min(1, elapsed / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      setAnimatedScore(Math.round(eased * targetScore));
      if (progress < 1) {
        rafId = requestAnimationFrame(tick);
      }
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(frame);
      cancelAnimationFrame(rafId);
    };
  }, [targetScore]);

  return (
    <div className="relative h-32 w-32 sm:h-36 sm:w-36 flex items-center justify-center shrink-0">
      <div
        className={`absolute inset-2 rounded-full blur-xl opacity-35 ${scoreMeta.glow}`}
        aria-hidden="true"
      />
      <svg className="h-full w-full -rotate-90" viewBox="0 0 128 128">
        <defs>
          <linearGradient id="atsCircleGradient" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={scoreMeta.startColor} />
            <stop offset="100%" stopColor={scoreMeta.endColor} />
          </linearGradient>
        </defs>

        <circle
          cx="64"
          cy="64"
          r={radius}
          fill="rgba(6, 13, 31, 0.75)"
          stroke="rgba(30, 58, 138, 0.45)"
          strokeWidth={strokeWidth}
        />

        <circle
          cx="64"
          cy="64"
          r={radius}
          fill="transparent"
          stroke="url(#atsCircleGradient)"
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={dashOffset}
          style={{
            transition: "stroke-dashoffset 1s cubic-bezier(0.22, 1, 0.36, 1)",
          }}
        />
      </svg>

      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className="text-2xl sm:text-3xl font-extrabold text-white leading-none">
          {animatedScore}
        </span>
        <span className="text-[11px] font-semibold text-sky-300 mt-1">/ 100</span>
      </div>
    </div>
  );
}

function LiveAnimatedBackground({ bgTheme, pointer, scrollY, motionEnabled }) {
  const parallaxX = motionEnabled ? (pointer.x - 50) * 0.25 : 0;
  const parallaxY = motionEnabled ? (pointer.y - 50) * 0.25 - scrollY * 0.03 : 0;

  const baseGradient =
    bgTheme === "aurora-nebula"
      ? "from-[#060b24] via-[#0c1538] to-[#050a1c]"
      : bgTheme === "cyber-grid"
        ? "from-[#040b1a] via-[#071630] to-[#040914]"
        : bgTheme === "cosmic-starfall"
          ? "from-[#030714] via-[#070f26] to-[#040712]"
          : bgTheme === "oceanic-tide"
            ? "from-[#041124] via-[#071e38] to-[#040e1d]"
            : bgTheme === "solaris-eclipse"
              ? "from-[#050818] via-[#0a1433] to-[#040712]"
              : "from-[#040916] via-[#081228] to-[#050b19]";

  const showStars =
    bgTheme === "navy-waves" ||
    bgTheme === "aurora-nebula" ||
    bgTheme === "cosmic-starfall" ||
    bgTheme === "solaris-eclipse";
  const showWaves = bgTheme === "navy-waves" || bgTheme === "oceanic-tide";

  return (
    <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden" aria-hidden="true">
      <div className={`absolute inset-0 bg-gradient-to-b ${baseGradient} transition-colors duration-500`} />

      {(bgTheme === "navy-waves" || bgTheme === "cyber-grid") && (
        <div
          className={`absolute inset-0 transition-opacity duration-500 ${
            bgTheme === "cyber-grid" ? "cyber-grid-animated opacity-80" : "navy-grid-bg opacity-65"
          }`}
          style={
            bgTheme === "navy-waves" && motionEnabled
              ? {
                  transform: `translate3d(${parallaxX * 0.18}px, ${-(scrollY * 0.05) % 38}px, 0)`,
                }
              : undefined
          }
        />
      )}

      {bgTheme === "solaris-eclipse" && (
        <div
          className="solaris-ring absolute left-1/2 top-[38%] h-72 w-72 sm:h-96 sm:w-96 rounded-full blur-2xl"
          style={{
            background:
              "conic-gradient(from 0deg, rgba(56,189,248,0.06), rgba(59,130,246,0.34), rgba(34,211,238,0.28), rgba(99,102,241,0.26), rgba(56,189,248,0.06))",
          }}
        />
      )}

      {showStars && (
        <div
          className="absolute inset-0 transition-transform duration-500 ease-out"
          style={{
            transform: motionEnabled
              ? `translate3d(${parallaxX * 0.35}px, ${parallaxY * 0.35}px, 0)`
              : "none",
          }}
        >
          {STARS.slice(0, bgTheme === "cosmic-starfall" ? 40 : 28).map((star, idx) => (
            <span
              key={idx}
              style={{
                left: star.left,
                top: star.top,
                "--dur": star.dur,
                "--delay": star.delay,
                "--min-o": star.minO,
                "--max-o": star.maxO,
                "--dx": star.dx,
                "--dy": star.dy,
              }}
              className={`absolute rounded-full ${
                bgTheme === "aurora-nebula" || bgTheme === "solaris-eclipse"
                  ? "bg-cyan-200"
                  : "bg-sky-200"
              } starfield-dot ${star.size}`}
            />
          ))}
        </div>
      )}

      {bgTheme === "cosmic-starfall" && motionEnabled && (
        <div className="absolute inset-0">
          {STREAKS.map((s, idx) => (
            <span
              key={idx}
              style={{
                top: s.top,
                left: s.left,
                "--dur": s.dur,
                "--delay": s.delay,
              }}
              className={`absolute h-[1.5px] ${s.width} rounded-full bg-gradient-to-r from-transparent via-sky-300 to-transparent shooting-streak`}
            />
          ))}
        </div>
      )}

      <div
        className="absolute h-[26rem] w-[26rem] -translate-x-1/2 -translate-y-1/2 rounded-full blur-3xl transition-all duration-500 ease-out"
        style={{
          left: `${pointer.x}%`,
          top: `${pointer.y}%`,
          opacity: motionEnabled ? 0.32 : 0.12,
          background:
            bgTheme === "aurora-nebula" || bgTheme === "solaris-eclipse"
              ? "radial-gradient(circle, rgba(34,211,238,0.34) 0%, rgba(99,102,241,0.18) 48%, transparent 74%)"
              : "radial-gradient(circle, rgba(56,189,248,0.32) 0%, rgba(37,99,235,0.14) 48%, transparent 74%)",
        }}
      />

      <div
        className={`absolute -top-24 -left-24 h-80 w-80 rounded-full blur-3xl live-orb-a ${
          bgTheme === "aurora-nebula" ? "bg-indigo-500/25" : "bg-blue-600/20"
        }`}
      />
      <div
        className={`absolute top-1/3 -right-24 h-96 w-96 rounded-full blur-3xl live-orb-b ${
          bgTheme === "oceanic-tide"
            ? "bg-teal-400/15"
            : bgTheme === "aurora-nebula"
              ? "bg-cyan-400/20"
              : "bg-sky-500/15"
        }`}
      />

      {showWaves && (
        <div
          className="absolute inset-x-0 bottom-0 h-56 sm:h-64 opacity-85 transition-transform duration-300 ease-out"
          style={{
            transform: motionEnabled
              ? `translate3d(${parallaxX * 0.25}px, 0px, 0)`
              : "none",
          }}
        >
          <svg
            viewBox="0 0 1440 320"
            preserveAspectRatio="none"
            className="absolute inset-x-0 bottom-0 h-full w-[116%] -left-[8%] wave-layer-b"
          >
            <path
              fill={
                bgTheme === "oceanic-tide"
                  ? "rgba(2, 132, 199, 0.26)"
                  : "rgba(29, 78, 216, 0.22)"
              }
              d="M0,192L48,181.3C96,171,192,149,288,160C384,171,480,213,576,218.7C672,224,768,192,864,165.3C960,139,1056,117,1152,128C1248,139,1344,181,1392,202.7L1440,224L1440,320L0,320Z"
            />
          </svg>
          <svg
            viewBox="0 0 1440 320"
            preserveAspectRatio="none"
            className="absolute inset-x-0 bottom-0 h-44 sm:h-52 w-[116%] -left-[8%] wave-layer-a"
          >
            <path
              fill={
                bgTheme === "oceanic-tide"
                  ? "rgba(45, 212, 191, 0.16)"
                  : "rgba(14, 165, 233, 0.16)"
              }
              d="M0,224L60,213.3C120,203,240,181,360,186.7C480,192,600,224,720,229.3C840,235,960,213,1080,192C1200,171,1320,149,1380,138.7L1440,128L1440,320L0,320Z"
            />
          </svg>
        </div>
      )}
    </div>
  );
}

function SectionCard({ title, subtitle, items, accentClass, badgeClass, dotClass }) {
  const safeItems = Array.isArray(items) && items.length > 0 ? items : ["No specific items returned."];

  return (
    <div
      className={`bg-[#0b152d]/85 backdrop-blur-md p-5 sm:p-6 rounded-2xl shadow-lg border border-blue-800/50 border-t-4 ${accentClass}`}
    >
      <div className="flex items-start justify-between gap-3 mb-3">
        <div>
          <h3 className="text-base font-bold text-slate-100">{title}</h3>
          {subtitle && <p className="text-xs text-slate-400 mt-0.5">{subtitle}</p>}
        </div>
        <span className={`text-xs font-semibold px-2.5 py-0.5 rounded-full border ${badgeClass}`}>
          {safeItems.length}
        </span>
      </div>
      <ul className="space-y-2.5 text-sm text-slate-300">
        {safeItems.map((item, idx) => (
          <li key={idx} className="flex items-start gap-2.5 leading-relaxed">
            <span className={`mt-1.5 h-1.5 w-1.5 rounded-full shrink-0 ${dotClass}`} />
            <span>{item}</span>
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
  const [activeTab, setActiveTab] = useState("all");
  const [copiedKey, setCopiedKey] = useState("");
  const [menuOpen, setMenuOpen] = useState(false);
  const [bgTheme, setBgTheme] = useState("solaris-eclipse");
  const [motionEnabled, setMotionEnabled] = useState(true);
  const [pointer, setPointer] = useState({ x: 50, y: 30 });
  const [scrollY, setScrollY] = useState(0);
  const [historyRecords, setHistoryRecords] = useState(() => loadHistoryFromStorage());

  const [builderName, setBuilderName] = useState("");
  const [builderRole, setBuilderRole] = useState("");
  const [builderLevel, setBuilderLevel] = useState("Fresher / Early Career");
  const [builderNotes, setBuilderNotes] = useState("");
  const [selectedTemplate, setSelectedTemplate] = useState("modern-executive");
  const [aiSummary, setAiSummary] = useState("");
  const [suggestedSkills, setSuggestedSkills] = useState([]);
  const [selectedSkills, setSelectedSkills] = useState([]);
  const [experienceSuggestions, setExperienceSuggestions] = useState([]);
  const [selectedExperience, setSelectedExperience] = useState([]);
  const [projectHighlights, setProjectHighlights] = useState([]);
  const [educationLine, setEducationLine] = useState("");
  const [generatingDraft, setGeneratingDraft] = useState(false);
  const [builderStatus, setBuilderStatus] = useState("");

  useEffect(() => {
    const onScroll = () => setScrollY(window.scrollY || 0);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const persistHistory = (nextList) => {
    setHistoryRecords(nextList);
    try {
      localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(nextList));
    } catch {
      // Ignore storage quota errors
    }
  };

  const addHistoryRecord = (resumeLabel, jdText, analysisData) => {
    const entry = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      fileName: resumeLabel || "Uploaded Resume.pdf",
      jdSummary: (jdText || "").trim().slice(0, 80),
      analyzedAt: new Date().toLocaleString([], {
        month: "short",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      }),
      result: analysisData,
    };
    const updated = [entry, ...historyRecords].slice(0, 10);
    persistHistory(updated);
  };

  const handleSelectHistory = (item) => {
    if (!item?.result) return;
    setResult(item.result);
    setFileName(item.fileName || "");
    setErrorMsg("");
    setActiveTab("all");
    setMenuOpen(false);
    setTimeout(() => {
      const el = document.getElementById("results-section");
      if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 60);
  };

  const handleDeleteHistoryItem = (id, e) => {
    e.stopPropagation();
    const updated = historyRecords.filter((item) => item.id !== id);
    persistHistory(updated);
  };

  const handleClearHistory = () => {
    persistHistory([]);
  };

  const updatePointerFromClient = (clientX, clientY) => {
    if (!motionEnabled) return;
    const width = window.innerWidth || 1;
    const height = window.innerHeight || 1;
    const x = Math.max(5, Math.min(95, (clientX / width) * 100));
    const y = Math.max(5, Math.min(95, (clientY / height) * 100));
    setPointer({ x, y });
  };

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
    setMenuOpen(false);

    if (!file) {
      setErrorMsg("Please upload a PDF resume first.");
      return;
    }

    const formData = new FormData();
    formData.append("file", file);
    formData.append("job_description", jobDescription);

    setLoading(true);
    setResult(null);
    setActiveTab("all");

    try {
      const baseUrl = (import.meta.env.VITE_API_URL || "http://localhost:8000").replace(/\/+$/, "");
      const response = await axios.post(`${baseUrl}/analyze`, formData, {
        headers: { "Content-Type": "multipart/form-data" },
        timeout: 90000,
      });
      setResult(response.data);
      addHistoryRecord(file.name, jobDescription, response.data);
      setLoading(false);
    } catch (err) {
      const apiDetail = err?.response?.data?.detail;
      if (apiDetail) {
        setErrorMsg(apiDetail);
      } else if (err?.code === "ECONNABORTED") {
        setErrorMsg("Request timed out. If Render free tier was sleeping, please try again.");
      } else {
        setErrorMsg("Could not reach the backend server. Check VITE_API_URL and Render status.");
      }
      setLoading(false);
    }
  };

  const isAnalyzingUntilOutput = loading || (Boolean(file) && !result && !errorMsg && false);

  const handleAutoCreateResume = async (e) => {
    e?.preventDefault();
    setBuilderStatus("");

    const cleanName = builderName.trim() || "Candidate Name";
    const cleanRole = builderRole.trim() || "Software Developer";

    setGeneratingDraft(true);
    try {
      const baseUrl = (import.meta.env.VITE_API_URL || "http://localhost:8000").replace(/\/+$/, "");
      const response = await axios.post(
        `${baseUrl}/generate-resume`,
        {
          full_name: cleanName,
          target_role: cleanRole,
          experience_level: builderLevel,
          raw_notes: builderNotes,
        },
        { timeout: 90000 }
      );

      const data = response.data || {};
      const skillsList = Array.isArray(data.suggested_skills) ? data.suggested_skills : [];
      const expList = Array.isArray(data.experience_bullets) ? data.experience_bullets : [];
      const projList = Array.isArray(data.project_highlights) ? data.project_highlights : [];

      setAiSummary(data.ai_summary || `${cleanRole} focused on building reliable, high-impact solutions.`);
      setSuggestedSkills(skillsList);
      setSelectedSkills(skillsList.slice(0, 6));
      setExperienceSuggestions(expList);
      setSelectedExperience(expList.slice(0, 3));
      setProjectHighlights(projList);
      setEducationLine(data.education_summary || "B.Tech / Bachelor's Degree — Relevant Coursework & Projects");
      setBuilderStatus("Resume draft, summary, and suggestions generated.");
    } catch {
      const fallbackSkills = [
        "Python",
        "JavaScript / React",
        "FastAPI / REST APIs",
        "SQL & Databases",
        "Git & GitHub",
        "Problem Solving",
      ];
      const fallbackExp = [
        `Built and deployed ${cleanRole.toLowerCase()} modules with clean architecture and measurable improvements.`,
        "Collaborated on debugging, testing, and performance optimization across core workflows.",
        "Documented technical implementations and reusable components for maintainability.",
      ];
      setAiSummary(
        `${builderLevel} candidate targeting ${cleanRole} roles, combining hands-on technical execution, clear documentation, and structured problem-solving.`
      );
      setSuggestedSkills(fallbackSkills);
      setSelectedSkills(fallbackSkills.slice(0, 4));
      setExperienceSuggestions(fallbackExp);
      setSelectedExperience(fallbackExp.slice(0, 2));
      setProjectHighlights([
        `Developed a full-stack ${cleanRole.toLowerCase()} project with structured APIs and responsive UI.`,
      ]);
      setEducationLine("Bachelor of Technology in Computer Science & Engineering");
      setBuilderStatus("Starter draft generated. Edit any section below and export.");
    } finally {
      setGeneratingDraft(false);
    }
  };

  const toggleSkillSelection = (skill) => {
    setSelectedSkills((prev) =>
      prev.includes(skill) ? prev.filter((s) => s !== skill) : [...prev, skill]
    );
  };

  const toggleExperienceSelection = (bullet) => {
    setSelectedExperience((prev) =>
      prev.includes(bullet) ? prev.filter((b) => b !== bullet) : [...prev, bullet]
    );
  };

  const getTemplatePalette = () => {
    if (selectedTemplate === "clean-ats") {
      return {
        borderHex: "#334155",
        accentHex: "#0f172a",
        badgeBg: "#f1f5f9",
        label: "Clean ATS Minimal",
      };
    }
    if (selectedTemplate === "tech-accent") {
      return {
        borderHex: "#0284c7",
        accentHex: "#0369a1",
        badgeBg: "#e0f2fe",
        label: "Creative Tech Accent",
      };
    }
    return {
      borderHex: "#1d4ed8",
      accentHex: "#1e3a8a",
      badgeBg: "#dbeafe",
      label: "Modern Executive",
    };
  };

  const buildResumeHtml = () => {
    const palette = getTemplatePalette();
    const safeName = (builderName.trim() || "Candidate Name").replace(/</g, "&lt;");
    const safeRole = (builderRole.trim() || "Target Role").replace(/</g, "&lt;");
    const safeSummary = (
      aiSummary.trim() ||
      `Motivated ${safeRole} professional delivering clean, reliable work.`
    ).replace(/</g, "&lt;");

    const skillsHtml = selectedSkills.length
      ? selectedSkills
          .map(
            (s) =>
              `<span style="display:inline-block;background:${palette.badgeBg};color:${palette.accentHex};padding:3px 9px;border-radius:12px;font-size:12px;margin:2px 4px 2px 0;">${s.replace(/</g, "&lt;")}</span>`
          )
          .join("")
      : `<span style="font-size:12px;color:#475569;">Add skills from suggestions</span>`;

    const expHtml = selectedExperience.length
      ? selectedExperience
          .map((b) => `<li style="margin-bottom:5px;">${b.replace(/</g, "&lt;")}</li>`)
          .join("")
      : `<li>Select or customize experience suggestions above.</li>`;

    const projHtml = projectHighlights.length
      ? projectHighlights
          .map((p) => `<li style="margin-bottom:5px;">${p.replace(/</g, "&lt;")}</li>`)
          .join("")
      : "";

    return `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <title>${safeName} - Resume</title>
  <style>
    body { font-family: Arial, Helvetica, sans-serif; color: #0f172a; margin: 32px; line-height: 1.5; }
    .header { border-left: 4px solid ${palette.borderHex}; padding-left: 14px; margin-bottom: 18px; }
    h1 { margin: 0; font-size: 24px; color: ${palette.accentHex}; }
    .role { font-size: 14px; font-weight: bold; color: #334155; margin-top: 2px; }
    .meta { font-size: 11px; color: #64748b; margin-top: 2px; }
    h2 { font-size: 13px; text-transform: uppercase; letter-spacing: 0.6px; color: ${palette.accentHex}; border-bottom: 1px solid #cbd5e1; padding-bottom: 4px; margin-top: 18px; }
    ul { margin: 6px 0 0 18px; padding: 0; font-size: 13px; }
    p { font-size: 13px; margin: 6px 0; }
  </style>
</head>
<body>
  <div class="header">
    <h1>${safeName}</h1>
    <div class="role">${safeRole}</div>
    <div class="meta">Template: ${palette.label} • Level: ${builderLevel.replace(/</g, "&lt;")}</div>
  </div>

  <h2>Professional Summary</h2>
  <p>${safeSummary}</p>

  <h2>Core Skills</h2>
  <div>${skillsHtml}</div>

  <h2>Experience &amp; Impact</h2>
  <ul>${expHtml}</ul>

  ${projHtml ? `<h2>Projects</h2><ul>${projHtml}</ul>` : ""}

  ${educationLine ? `<h2>Education</h2><p>${educationLine.replace(/</g, "&lt;")}</p>` : ""}
</body>
</html>`;
  };

  const handleExportDocx = () => {
    const htmlDoc = buildResumeHtml();
    const blob = new Blob(["\ufeff", htmlDoc], {
      type: "application/msword;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    const slug = (builderName.trim() || "resume").toLowerCase().replace(/[^a-z0-9]+/g, "-");
    link.href = url;
    link.download = `${slug}-resume.doc`;
    link.click();
    URL.revokeObjectURL(url);
    setBuilderStatus("DOCX/Word-compatible resume downloaded.");
  };

  const handleExportPdf = () => {
    const htmlDoc = buildResumeHtml();
    const printWin = window.open("", "_blank", "width=820,height=920");
    if (!printWin) {
      setBuilderStatus("Pop-up blocked. Allow pop-ups to save/print as PDF.");
      return;
    }
    printWin.document.open();
    printWin.document.write(htmlDoc);
    printWin.document.close();
    printWin.focus();
    setTimeout(() => {
      printWin.print();
    }, 250);
    setBuilderStatus("Opened PDF print view — choose 'Save as PDF'.");
  };

  const handleReset = () => {
    setFile(null);
    setFileName("");
    setJobDescription("");
    setResult(null);
    setErrorMsg("");
    setActiveTab("all");
    setMenuOpen(false);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const scrollToSection = (elementId, tabId = null) => {
    if (tabId && result) {
      setActiveTab(tabId);
    }
    setMenuOpen(false);
    const el = document.getElementById(elementId);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    } else {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const score = useMemo(() => {
    if (typeof result?.ats_score !== "number") return 0;
    return Math.max(0, Math.min(100, result.ats_score));
  }, [result]);

  const scoreMeta = useMemo(() => {
    if (score >= 80) {
      return {
        label: "Strong ATS Fit",
        badge: "bg-sky-500/15 text-sky-300 border-sky-400/30",
        startColor: "#38bdf8",
        endColor: "#2563eb",
        glow: "bg-sky-400",
      };
    }
    if (score >= 55) {
      return {
        label: "Moderate Fit — Needs Polish",
        badge: "bg-blue-500/15 text-blue-200 border-blue-400/30",
        startColor: "#60a5fa",
        endColor: "#6366f1",
        glow: "bg-blue-500",
      };
    }
    return {
      label: "Low Alignment — High Upside",
      badge: "bg-indigo-500/20 text-indigo-200 border-indigo-400/30",
      startColor: "#818cf8",
      endColor: "#38bdf8",
      glow: "bg-indigo-500",
    };
  }, [score]);

  const recommendedRoles = Array.isArray(result?.recommended_roles) ? result.recommended_roles : [];
  const missingKeywords = Array.isArray(result?.missing_keywords) ? result.missing_keywords : [];

  const buildReportText = () => {
    if (!result) return "";
    const fmtList = (arr) =>
      Array.isArray(arr) && arr.length ? arr.map((x) => `- ${x}`).join("\n") : "- None";

    const rolesText = recommendedRoles.length
      ? recommendedRoles
          .map((r) => {
            const skills =
              Array.isArray(r.matched_skills) && r.matched_skills.length
                ? ` (Skills: ${r.matched_skills.join(", ")})`
                : "";
            return `- **${r.role}**${skills}: ${r.match_reason}`;
          })
          .join("\n")
      : "- None";

    return [
      `# AI Resume Analysis Report`,
      fileName ? `File: ${fileName}` : "",
      `ATS Match Score: ${score}/100 (${scoreMeta.label})`,
      `\n## Recommended Job Roles\n${rolesText}`,
      `\n## Strengths\n${fmtList(result.strengths)}`,
      `\n## Weaknesses\n${fmtList(result.weaknesses)}`,
      `\n## Missing Keywords\n${fmtList(result.missing_keywords)}`,
      `\n## Improvement Tips\n${fmtList(result.improvement_tips)}`,
    ]
      .filter(Boolean)
      .join("\n");
  };

  const copyText = async (text, key) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(""), 1800);
    } catch {
      setErrorMsg("Clipboard access is blocked in this browser.");
    }
  };

  const handleDownloadReport = () => {
    const content = buildReportText();
    if (!content) return;
    const blob = new Blob([content], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "resume-analysis-report.md";
    link.click();
    URL.revokeObjectURL(url);
  };

  const activeThemeLabel = BG_THEMES.find((t) => t.id === bgTheme)?.label || "Solaris Eclipse";

  return (
    <div
      id="home-top"
      onPointerMove={(e) => updatePointerFromClient(e.clientX, e.clientY)}
      onTouchMove={(e) => {
        const touch = e.touches?.[0];
        if (touch) updatePointerFromClient(touch.clientX, touch.clientY);
      }}
      className="relative min-h-screen flex flex-col text-slate-100"
    >
      <LiveAnimatedBackground
        bgTheme={bgTheme}
        pointer={pointer}
        scrollY={scrollY}
        motionEnabled={motionEnabled}
      />

      <header className="bg-[#060d1f]/90 backdrop-blur-md border-b border-blue-900/60 sticky top-0 z-40">
        <div className="max-w-5xl mx-auto px-4 py-3.5 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMenuOpen((prev) => !prev)}
              aria-label="Toggle menu"
              aria-expanded={menuOpen}
              className="h-10 w-10 rounded-xl bg-[#0b152d] hover:bg-[#102045] border border-blue-800/70 flex flex-col items-center justify-center gap-1.5 transition cursor-pointer shrink-0"
            >
              <span
                className={`h-0.5 w-5 rounded-full bg-sky-300 transition-transform duration-200 ${
                  menuOpen ? "translate-y-2 rotate-45" : ""
                }`}
              />
              <span
                className={`h-0.5 w-5 rounded-full bg-sky-300 transition-opacity duration-200 ${
                  menuOpen ? "opacity-0" : "opacity-100"
                }`}
              />
              <span
                className={`h-0.5 w-5 rounded-full bg-sky-300 transition-transform duration-200 ${
                  menuOpen ? "-translate-y-2 -rotate-45" : ""
                }`}
              />
            </button>

            <div className="flex items-center gap-2.5">
              <div className="h-9 w-9 rounded-xl bg-blue-600/20 border border-blue-400/30 text-sky-300 font-bold text-sm flex items-center justify-center">
                AI
              </div>
              <div>
                <h1 className="text-base sm:text-lg font-bold tracking-tight leading-none text-white">
                  Resume <span className="text-sky-400">Analyser</span>
                </h1>
                <p className="text-[11px] text-slate-400 mt-0.5">{activeThemeLabel}</p>
              </div>
            </div>
          </div>

          {menuOpen ? (
            <button
              type="button"
              onClick={() => setMenuOpen(false)}
              className="text-xs font-semibold px-3.5 py-1.5 rounded-lg bg-[#101f42] hover:bg-[#172b59] border border-blue-700/50 text-sky-200 transition cursor-pointer"
            >
              Close Menu
            </button>
          ) : (
            result && (
              <button
                type="button"
                onClick={handleReset}
                className="text-xs font-semibold px-3.5 py-1.5 rounded-lg bg-[#101f42] hover:bg-[#172b59] border border-blue-700/50 text-sky-200 transition cursor-pointer"
              >
                New Check
              </button>
            )
          )}
        </div>
      </header>

      {menuOpen && (
        <div
          onClick={() => setMenuOpen(false)}
          className="fixed inset-x-0 bottom-0 top-[69px] z-30 bg-[#040916]/75 backdrop-blur-md px-4 py-5 overflow-y-auto animate-fade-in"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="max-w-3xl mx-auto bg-[#09132b]/95 border border-blue-800/70 rounded-2xl p-5 sm:p-6 shadow-2xl space-y-5"
          >
            <div className="space-y-2">
              <span className="text-xs font-bold uppercase tracking-wider text-sky-400">
                Menu Navigation
              </span>
              <nav className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => scrollToSection("home-top", "all")}
                  className="text-xs font-semibold px-3.5 py-2 rounded-xl bg-[#0e1b38] hover:bg-[#152852] border border-blue-800/60 text-sky-200 transition cursor-pointer"
                >
                  Home
                </button>
                <button
                  type="button"
                  onClick={() => scrollToSection("upload-form")}
                  className="text-xs font-semibold px-3.5 py-2 rounded-xl bg-[#0e1b38] hover:bg-[#152852] border border-blue-800/60 text-slate-200 transition cursor-pointer"
                >
                  Upload &amp; Analyze
                </button>
                {result && (
                  <>
                    <button
                      type="button"
                      onClick={() => scrollToSection("results-section", "all")}
                      className="text-xs font-semibold px-3.5 py-2 rounded-xl bg-[#0e1b38] hover:bg-[#152852] border border-blue-800/60 text-slate-200 transition cursor-pointer"
                    >
                      ATS &amp; Insights
                    </button>
                    <button
                      type="button"
                      onClick={() => scrollToSection("recommended-roles-section", "roles")}
                      className="text-xs font-semibold px-3.5 py-2 rounded-xl bg-[#0e1b38] hover:bg-[#152852] border border-blue-800/60 text-slate-200 transition cursor-pointer"
                    >
                      Job Roles
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setMenuOpen(false);
                        handleDownloadReport();
                      }}
                      className="text-xs font-semibold px-3.5 py-2 rounded-xl bg-blue-600/20 hover:bg-blue-600/30 border border-blue-400/30 text-sky-200 transition cursor-pointer"
                    >
                      Download .md
                    </button>
                  </>
                )}
                <button
                  type="button"
                  onClick={handleReset}
                  className="text-xs font-semibold px-3.5 py-2 rounded-xl bg-[#0e1b38] hover:bg-[#152852] border border-blue-800/60 text-rose-300 transition cursor-pointer"
                >
                  Reset Form
                </button>
              </nav>
            </div>

            <div className="pt-4 border-t border-blue-900/70 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold uppercase tracking-wider text-sky-400">
                  History Record ({historyRecords.length})
                </span>
                {historyRecords.length > 0 && (
                  <button
                    type="button"
                    onClick={handleClearHistory}
                    className="text-[11px] font-semibold px-2.5 py-1 rounded-lg bg-rose-950/60 hover:bg-rose-900/70 border border-rose-500/30 text-rose-200 transition cursor-pointer"
                  >
                    Clear All
                  </button>
                )}
              </div>

              {historyRecords.length === 0 ? (
                <p className="text-xs text-slate-400 bg-[#0b152d]/80 border border-blue-900/50 rounded-xl px-3.5 py-2.5">
                  No analysis history yet. Analyzed resumes will appear here automatically.
                </p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-40 overflow-y-auto pr-0.5">
                  {historyRecords.map((item) => {
                    const itemScore =
                      typeof item?.result?.ats_score === "number" ? item.result.ats_score : 0;
                    return (
                      <div
                        key={item.id}
                        role="button"
                        tabIndex={0}
                        onClick={() => handleSelectHistory(item)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" || e.key === " ") handleSelectHistory(item);
                        }}
                        className="bg-[#0b152d] hover:bg-[#112145] border border-blue-800/60 rounded-xl px-3 py-2 flex items-center justify-between gap-2 transition cursor-pointer"
                      >
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-slate-100 truncate">
                            {item.fileName}
                          </p>
                          <p className="text-[11px] text-slate-400 truncate">
                            {item.analyzedAt}
                            {item.jdSummary ? ` • ${item.jdSummary}` : ""}
                          </p>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-sky-500/15 text-sky-300 border border-sky-400/30">
                            {itemScore}%
                          </span>
                          <button
                            type="button"
                            aria-label="Delete history item"
                            onClick={(e) => handleDeleteHistoryItem(item.id, e)}
                            className="text-[11px] font-bold px-1.5 py-0.5 rounded text-slate-400 hover:text-rose-300 hover:bg-rose-950/50 transition cursor-pointer"
                          >
                            ✕
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="pt-4 border-t border-blue-900/70 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold uppercase tracking-wider text-sky-400">
                  Live Background Themes ({BG_THEMES.length})
                </span>
                <button
                  type="button"
                  onClick={() => setMotionEnabled((prev) => !prev)}
                  className="text-xs font-semibold px-2.5 py-1 rounded-lg bg-[#0e1b38] hover:bg-[#152852] border border-blue-800/60 text-sky-200 transition cursor-pointer"
                >
                  {motionEnabled ? "Animation: On" : "Animation: Off"}
                </button>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {BG_THEMES.map((theme) => {
                  const isSelected = bgTheme === theme.id;
                  return (
                    <button
                      key={theme.id}
                      type="button"
                      onClick={() => setBgTheme(theme.id)}
                      className={`text-left text-xs font-semibold px-3 py-2 rounded-xl border transition cursor-pointer ${
                        isSelected
                          ? "bg-blue-600 text-white border-sky-300/60 shadow-sm"
                          : "bg-[#0b152d] text-slate-300 border-blue-800/60 hover:bg-[#112145]"
                      }`}
                    >
                      {theme.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="pt-4 border-t border-blue-900/70 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold uppercase tracking-wider text-sky-400">
                  AI Resume Studio (5 Tools)
                </span>
                <span className="text-[11px] text-slate-400">Draft • Templates • Export</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <input
                  type="text"
                  value={builderName}
                  onChange={(e) => setBuilderName(e.target.value)}
                  placeholder="Your Full Name"
                  className="text-xs px-3 py-2 rounded-xl bg-[#0b152d] border border-blue-800/70 text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-sky-400"
                />
                <input
                  type="text"
                  value={builderRole}
                  onChange={(e) => setBuilderRole(e.target.value)}
                  placeholder="Target Role (e.g. Frontend Dev)"
                  className="text-xs px-3 py-2 rounded-xl bg-[#0b152d] border border-blue-800/70 text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-sky-400"
                />
                <select
                  value={builderLevel}
                  onChange={(e) => setBuilderLevel(e.target.value)}
                  className="text-xs px-3 py-2 rounded-xl bg-[#0b152d] border border-blue-800/70 text-slate-100 focus:outline-none focus:border-sky-400"
                >
                  <option value="Fresher / Early Career">Fresher / Early Career</option>
                  <option value="1-3 Years Experience">1-3 Years Experience</option>
                  <option value="3+ Years Experience">3+ Years Experience</option>
                </select>
              </div>

              <textarea
                rows="2"
                value={builderNotes}
                onChange={(e) => setBuilderNotes(e.target.value)}
                placeholder="Optional: paste projects, internships, or skills to tailor automatic resume..."
                className="w-full text-xs px-3 py-2 rounded-xl bg-[#0b152d] border border-blue-800/70 text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-sky-400 resize-none"
              />

              <button
                type="button"
                onClick={handleAutoCreateResume}
                disabled={generatingDraft}
                className="w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-blue-600 to-sky-500 hover:from-blue-500 hover:to-sky-400 disabled:opacity-60 text-white text-xs font-semibold transition cursor-pointer"
              >
                {generatingDraft
                  ? "Creating resume draft with AI..."
                  : "1. Create Resume Automatically"}
              </button>

              <div className="space-y-1.5">
                <span className="text-[11px] font-semibold text-slate-300">
                  2. Professional Templates
                </span>
                <div className="grid grid-cols-3 gap-2">
                  {RESUME_TEMPLATES.map((tpl) => {
                    const active = selectedTemplate === tpl.id;
                    return (
                      <button
                        key={tpl.id}
                        type="button"
                        onClick={() => setSelectedTemplate(tpl.id)}
                        className={`text-[11px] font-semibold px-2.5 py-2 rounded-xl border transition cursor-pointer ${
                          active
                            ? "bg-sky-500/20 text-sky-200 border-sky-400"
                            : "bg-[#0b152d] text-slate-300 border-blue-800/60 hover:bg-[#112145]"
                        }`}
                      >
                        {tpl.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-semibold text-slate-300">
                    3. AI-Generated Summary
                  </span>
                  {aiSummary && (
                    <button
                      type="button"
                      onClick={() => copyText(aiSummary, "ai-summary")}
                      className="text-[11px] font-semibold text-sky-400 hover:text-sky-300 cursor-pointer"
                    >
                      {copiedKey === "ai-summary" ? "Copied!" : "Copy Summary"}
                    </button>
                  )}
                </div>
                <textarea
                  rows="2"
                  value={aiSummary}
                  onChange={(e) => setAiSummary(e.target.value)}
                  placeholder="AI summary will appear here (or type your own)..."
                  className="w-full text-xs px-3 py-2 rounded-xl bg-[#0b152d] border border-blue-800/70 text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-sky-400 resize-none"
                />
              </div>

              {(suggestedSkills.length > 0 || experienceSuggestions.length > 0) && (
                <div className="space-y-2.5 bg-[#0b152d]/85 border border-blue-800/60 rounded-xl p-3">
                  <span className="block text-[11px] font-semibold text-sky-300">
                    4. Experience &amp; Skills Suggestions (Tap to include/exclude)
                  </span>

                  {suggestedSkills.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {suggestedSkills.map((skill, idx) => {
                        const included = selectedSkills.includes(skill);
                        return (
                          <button
                            key={idx}
                            type="button"
                            onClick={() => toggleSkillSelection(skill)}
                            className={`text-[11px] font-medium px-2.5 py-1 rounded-full border transition cursor-pointer ${
                              included
                                ? "bg-blue-600/30 text-sky-200 border-sky-400/50"
                                : "bg-[#081022] text-slate-400 border-blue-900/60"
                            }`}
                          >
                            {included ? "✓ " : "+ "}
                            {skill}
                          </button>
                        );
                      })}
                    </div>
                  )}

                  {experienceSuggestions.length > 0 && (
                    <div className="space-y-1.5 pt-1">
                      {experienceSuggestions.map((bullet, idx) => {
                        const included = selectedExperience.includes(bullet);
                        return (
                          <button
                            key={idx}
                            type="button"
                            onClick={() => toggleExperienceSelection(bullet)}
                            className={`w-full text-left text-[11px] px-2.5 py-1.5 rounded-lg border transition cursor-pointer ${
                              included
                                ? "bg-[#102045] text-slate-100 border-sky-400/40"
                                : "bg-[#081022]/70 text-slate-400 border-blue-900/50"
                            }`}
                          >
                            {included ? "✓ " : "+ "}
                            {bullet}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              <div className="grid grid-cols-2 gap-2 pt-1">
                <button
                  type="button"
                  onClick={handleExportPdf}
                  className="py-2.5 px-3 rounded-xl bg-[#101f42] hover:bg-[#172b59] border border-blue-700/60 text-sky-200 text-xs font-semibold transition cursor-pointer"
                >
                  5. Export PDF
                </button>
                <button
                  type="button"
                  onClick={handleExportDocx}
                  className="py-2.5 px-3 rounded-xl bg-[#101f42] hover:bg-[#172b59] border border-blue-700/60 text-sky-200 text-xs font-semibold transition cursor-pointer"
                >
                  5. Export DOCX
                </button>
              </div>

              {builderStatus && (
                <p className="text-[11px] text-sky-300 bg-sky-950/50 border border-sky-500/30 rounded-lg px-3 py-1.5">
                  {builderStatus}
                </p>
              )}
            </div>
          </div>
        </div>
      )}

      <main
        aria-hidden={menuOpen}
        className={`relative z-10 flex-1 max-w-5xl w-full mx-auto px-4 py-6 sm:py-8 space-y-6 transition-all duration-300 ${
          menuOpen
            ? "blur-md scale-[0.98] opacity-25 pointer-events-none select-none"
            : "opacity-100"
        }`}
      >
        <form
          id="upload-form"
          onSubmit={handleAnalyze}
          className="bg-[#0b152d]/85 backdrop-blur-md p-5 sm:p-7 rounded-2xl shadow-xl border border-blue-800/50 space-y-5 scroll-mt-20"
        >
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div>
              <label className="block text-sm font-semibold text-slate-200 mb-2">
                1. Upload Resume (PDF)
              </label>
              <label className="flex flex-col items-center justify-center w-full h-36 border-2 border-dashed border-blue-700/70 hover:border-sky-400 bg-[#081022]/75 hover:bg-[#0e1c3b]/90 rounded-xl cursor-pointer transition px-4 text-center">
                <span className="text-xs font-semibold uppercase tracking-wide text-sky-400 mb-1">
                  {fileName ? "Selected File" : "Choose PDF"}
                </span>
                <span className="text-sm font-medium text-slate-200 break-all line-clamp-2">
                  {fileName || "Tap to select text or scanned PDF"}
                </span>
                <span className="text-xs text-slate-400 mt-1">PDF format supported</span>
                <input
                  type="file"
                  accept=".pdf,application/pdf"
                  onChange={handleFileChange}
                  className="hidden"
                />
              </label>
            </div>

            <div>
              <div className="flex items-center justify-between mb-2">
                <label htmlFor="jd" className="text-sm font-semibold text-slate-200">
                  2. Target Job Description
                </label>
                <span className="text-xs text-slate-400">Optional</span>
              </div>
              <textarea
                id="jd"
                rows="5"
                value={jobDescription}
                onChange={(e) => setJobDescription(e.target.value)}
                placeholder="Paste role requirements, skills, or JD for tailored matching..."
                className="w-full h-36 p-3.5 text-sm rounded-xl border border-blue-800/70 bg-[#081022]/75 text-slate-100 placeholder:text-slate-500 focus:bg-[#091329] focus:outline-none focus:ring-2 focus:ring-sky-400/60 focus:border-sky-400 resize-none"
              />
            </div>
          </div>

          {errorMsg && (
            <div className="p-3.5 rounded-xl bg-rose-950/75 border border-rose-500/40 text-sm text-rose-200">
              {errorMsg}
            </div>
          )}

          <button
            type="submit"
            disabled={isAnalyzingUntilOutput}
            className={`relative overflow-hidden w-full py-3.5 px-6 rounded-xl bg-gradient-to-r from-blue-600 via-sky-500 to-blue-600 hover:from-blue-500 hover:to-sky-400 disabled:cursor-not-allowed text-white font-semibold text-sm shadow-lg shadow-blue-950/70 transition cursor-pointer ${
              isAnalyzingUntilOutput ? "analyze-btn-active ring-2 ring-sky-300/70" : ""
            }`}
          >
            {isAnalyzingUntilOutput && (
              <span
                aria-hidden="true"
                className="analyze-btn-shimmer pointer-events-none absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-transparent via-white/35 to-transparent"
              />
            )}

            <span className="relative z-10 flex items-center justify-center gap-2.5">
              {isAnalyzingUntilOutput && (
                <span
                  aria-hidden="true"
                  className="h-4 w-4 rounded-full border-2 border-white/80 border-t-transparent animate-spin shrink-0"
                />
              )}
              <span>
                {isAnalyzingUntilOutput
                  ? "Analyzing resume... Waiting for output (Render free tier may take ~30s)"
                  : "Analyze Resume"}
              </span>
            </span>
          </button>
        </form>

        {result && (
          <section id="results-section" className="space-y-6 animate-fade-in scroll-mt-20">
            <div className="bg-[#0b152d]/85 backdrop-blur-md p-5 sm:p-6 rounded-2xl shadow-xl border border-blue-800/50">
              <div className="flex flex-col sm:flex-row items-center justify-between gap-5">
                <div className="flex flex-col sm:flex-row items-center gap-5 text-center sm:text-left">
                  <AnimatedAtsCircle targetScore={score} scoreMeta={scoreMeta} />

                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
                      <h2 className="text-lg font-bold text-white">ATS Compatibility Score</h2>
                      <span
                        className={`text-xs font-semibold px-2.5 py-0.5 rounded-full border ${scoreMeta.badge}`}
                      >
                        {scoreMeta.label}
                      </span>
                    </div>
                    <p className="text-sm text-slate-400">
                      {fileName ? `Evaluated: ${fileName}` : "Resume evaluation complete."}
                    </p>
                    <p className="text-xs text-slate-400">
                      Animated radial score reflects keyword alignment, clarity, and role fit.
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-center sm:justify-end gap-2.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => copyText(buildReportText(), "full-report")}
                    className="text-xs font-semibold px-3.5 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white transition cursor-pointer"
                  >
                    {copiedKey === "full-report" ? "Copied Report!" : "Copy Full Report"}
                  </button>
                  <button
                    type="button"
                    onClick={handleDownloadReport}
                    className="text-xs font-semibold px-3.5 py-2 rounded-lg border border-blue-700/60 bg-[#101f42] hover:bg-[#172b59] text-slate-200 transition cursor-pointer"
                  >
                    Download .md Report
                  </button>
                </div>
              </div>
            </div>

            {(activeTab === "all" || activeTab === "roles") && recommendedRoles.length > 0 && (
              <div
                id="recommended-roles-section"
                className="bg-[#0b152d]/85 backdrop-blur-md p-5 sm:p-6 rounded-2xl shadow-xl border border-blue-800/50 space-y-4 scroll-mt-20"
              >
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <h3 className="text-base font-bold text-white">Recommended Job Roles</h3>
                    <p className="text-xs text-slate-400 mt-0.5">
                      Roles matched to skills and experience found in your resume
                    </p>
                  </div>
                  <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-sky-500/15 text-sky-300 border border-sky-400/30">
                    {recommendedRoles.length} Roles
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {recommendedRoles.map((item, idx) => {
                    const skills = Array.isArray(item.matched_skills) ? item.matched_skills : [];
                    return (
                      <div
                        key={idx}
                        className="bg-[#081022]/85 p-4 rounded-xl border border-blue-800/60 flex flex-col justify-between gap-3"
                      >
                        <div className="space-y-1.5">
                          <div className="flex items-start justify-between gap-2">
                            <h4 className="text-sm font-bold text-sky-300">{item.role}</h4>
                            <button
                              type="button"
                              onClick={() => copyText(item.role, `role-${idx}`)}
                              className="text-[11px] font-semibold px-2 py-0.5 rounded bg-[#102045] hover:bg-[#172d61] text-sky-200 border border-blue-700/40 transition cursor-pointer shrink-0"
                            >
                              {copiedKey === `role-${idx}` ? "Copied" : "Copy"}
                            </button>
                          </div>
                          <p className="text-xs text-slate-300 leading-relaxed">
                            {item.match_reason}
                          </p>
                        </div>

                        {skills.length > 0 && (
                          <div className="flex flex-wrap gap-1.5 pt-1">
                            {skills.map((skill, sIdx) => (
                              <span
                                key={sIdx}
                                className="text-[11px] font-medium px-2.5 py-0.5 rounded-full bg-blue-950/90 text-sky-200 border border-blue-700/40"
                              >
                                {skill}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {missingKeywords.length > 0 && (
              <div className="bg-[#0b152d]/85 backdrop-blur-md p-5 sm:p-6 rounded-2xl shadow-xl border border-blue-800/50">
                <div className="flex items-center justify-between gap-2 mb-3">
                  <div>
                    <h3 className="text-sm font-bold text-white">Quick-Add Missing Keywords</h3>
                    <p className="text-xs text-slate-400">Tap any keyword chip to copy it</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => copyText(missingKeywords.join(", "), "all-keywords")}
                    className="text-xs font-semibold text-sky-400 hover:text-sky-300 cursor-pointer"
                  >
                    {copiedKey === "all-keywords" ? "Copied all!" : "Copy all"}
                  </button>
                </div>
                <div className="flex flex-wrap gap-2">
                  {missingKeywords.map((kw, i) => (
                    <button
                      key={i}
                      type="button"
                      onClick={() => copyText(kw, `kw-${i}`)}
                      className="text-xs font-medium px-3 py-1.5 rounded-full bg-[#102045] text-sky-200 border border-blue-700/50 hover:bg-[#172c5e] transition cursor-pointer"
                    >
                      {copiedKey === `kw-${i}` ? `Copied: ${kw}` : `+ ${kw}`}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="flex items-center gap-2 overflow-x-auto pb-1">
              {TABS.map((tab) => {
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`text-xs font-semibold px-4 py-2 rounded-full whitespace-nowrap transition cursor-pointer ${
                      active
                        ? "bg-blue-600 text-white shadow-sm"
                        : "bg-[#0b152d]/90 text-slate-300 border border-blue-800/60 hover:bg-[#101f42]"
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {(activeTab === "all" || activeTab === "strengths") && (
                <SectionCard
                  title="Strengths"
                  subtitle="What already works well"
                  items={result.strengths}
                  accentClass="border-t-sky-400"
                  badgeClass="bg-sky-500/15 text-sky-300 border-sky-400/30"
                  dotClass="bg-sky-400"
                />
              )}

              {activeTab === "all" && (
                <SectionCard
                  title="Weaknesses & Gaps"
                  subtitle="Areas that can hurt screening"
                  items={result.weaknesses}
                  accentClass="border-t-indigo-400"
                  badgeClass="bg-indigo-500/15 text-indigo-200 border-indigo-400/30"
                  dotClass="bg-indigo-400"
                />
              )}

              {(activeTab === "all" || activeTab === "keywords") && (
                <SectionCard
                  title="Missing Keywords"
                  subtitle="Terms to weave in naturally"
                  items={result.missing_keywords}
                  accentClass="border-t-blue-500"
                  badgeClass="bg-blue-500/15 text-blue-200 border-blue-400/30"
                  dotClass="bg-blue-400"
                />
              )}

              {(activeTab === "all" || activeTab === "tips") && (
                <SectionCard
                  title="Actionable Improvement Tips"
                  subtitle="Concrete edits for your next draft"
                  items={result.improvement_tips}
                  accentClass="border-t-cyan-400"
                  badgeClass="bg-cyan-500/15 text-cyan-200 border-cyan-400/30"
                  dotClass="bg-cyan-400"
                />
              )}
            </div>
          </section>
        )}
      </main>

      <footer
        aria-hidden={menuOpen}
        className={`relative z-10 border-t border-blue-900/60 bg-[#060d1f]/85 backdrop-blur-md py-4 text-center text-xs text-slate-400 transition-all duration-300 ${
          menuOpen ? "blur-md opacity-20 pointer-events-none select-none" : "opacity-100"
        }`}
      >
        AI Resume Analyser • FastAPI + Gemini + Render + Vercel
      </footer>
    </div>
  );
}
