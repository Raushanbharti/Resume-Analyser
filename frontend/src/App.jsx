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

const ACCENT_PALETTES = [
  { id: "sky", label: "Electric Sky", primary: "#38bdf8", secondary: "#2563eb" },
  { id: "cyan", label: "Cyan Pulse", primary: "#22d3ee", secondary: "#0284c7" },
  { id: "indigo", label: "Indigo Nova", primary: "#818cf8", secondary: "#4f46e5" },
];

const RESUME_TEMPLATES = [
  { id: "modern-executive", label: "Modern Executive" },
  { id: "clean-ats", label: "Clean ATS Minimal" },
  { id: "tech-accent", label: "Creative Tech Accent" },
];

const HISTORY_STORAGE_KEY = "ai_resume_analyser_history_v1";
const CUSTOMIZER_STORAGE_KEY = "ai_resume_analyser_customizer_v1";

const DEFAULT_CUSTOMIZER = {
  accentId: "sky",
  compactMode: false,
  showKpiStrip: true,
  showRecentSidebar: true,
  showKeywordChips: true,
  showRolesSection: true,
};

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

function loadCustomizerFromStorage() {
  try {
    const raw = localStorage.getItem(CUSTOMIZER_STORAGE_KEY);
    if (!raw) return DEFAULT_CUSTOMIZER;
    const parsed = JSON.parse(raw);
    return { ...DEFAULT_CUSTOMIZER, ...(parsed || {}) };
  } catch {
    return DEFAULT_CUSTOMIZER;
  }
}

function AnimatedAtsCircle({ targetScore, scoreMeta, palette }) {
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
            <stop offset="0%" stopColor={palette?.primary || scoreMeta.startColor} />
            <stop offset="100%" stopColor={palette?.secondary || scoreMeta.endColor} />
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

function SectionCard({
  title,
  subtitle,
  items,
  accentClass,
  badgeClass,
  dotClass,
  compactMode = false,
  checkable = false,
  checkedIndices = [],
  onToggleCheck = null,
}) {
  const safeItems = Array.isArray(items) && items.length > 0 ? items : ["No specific items returned."];

  return (
    <div
      className={`bg-[#0b152d]/85 backdrop-blur-md ${
        compactMode ? "p-4 rounded-xl" : "p-5 sm:p-6 rounded-2xl"
      } shadow-lg border border-blue-800/50 border-t-4 ${accentClass}`}
    >
      <div className="flex items-start justify-between gap-3 mb-3">
        <div>
          <h3 className="text-base font-bold text-slate-100">{title}</h3>
          {subtitle && <p className="text-xs text-slate-400 mt-0.5">{subtitle}</p>}
        </div>
        <span className={`text-xs font-semibold px-2.5 py-0.5 rounded-full border ${badgeClass}`}>
          {checkable ? `${checkedIndices.length}/${safeItems.length}` : safeItems.length}
        </span>
      </div>
      <ul className={compactMode ? "space-y-1.5 text-xs text-slate-300" : "space-y-2.5 text-sm text-slate-300"}>
        {safeItems.map((item, idx) => {
          const isChecked = checkable && checkedIndices.includes(idx);
          return (
            <li
              key={idx}
              onClick={checkable && onToggleCheck ? () => onToggleCheck(idx) : undefined}
              className={`flex items-start gap-2.5 leading-relaxed ${
                checkable ? "cursor-pointer select-none rounded-lg p-1.5 hover:bg-[#0e1b38]/70 transition" : ""
              }`}
            >
              {checkable ? (
                <span
                  className={`mt-0.5 h-4 w-4 rounded border flex items-center justify-center text-[10px] font-bold shrink-0 ${
                    isChecked
                      ? "bg-sky-500/25 border-sky-400 text-sky-200"
                      : "bg-[#081022] border-blue-700/70 text-transparent"
                  }`}
                >
                  ✓
                </span>
              ) : (
                <span className={`mt-1.5 h-1.5 w-1.5 rounded-full shrink-0 ${dotClass}`} />
              )}
              <span className={isChecked ? "line-through text-slate-400" : ""}>{item}</span>
            </li>
          );
        })}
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

  // Interactive Customizer & Dashboard Controls
  const [customizerOpen, setCustomizerOpen] = useState(false);
  const [customizer, setCustomizer] = useState(() => loadCustomizerFromStorage());
  const [insightQuery, setInsightQuery] = useState("");
  const [compareMode, setCompareMode] = useState(false);
  const [compareIds, setCompareIds] = useState([]);
  const [completedTips, setCompletedTips] = useState([]);

  // 5-Feature Resume Builder State inside 3-Line Menu Bottom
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

  useEffect(() => {
    try {
      localStorage.setItem(CUSTOMIZER_STORAGE_KEY, JSON.stringify(customizer));
    } catch {
      // Ignore storage errors
    }
  }, [customizer]);

  const activePalette = useMemo(
    () => ACCENT_PALETTES.find((p) => p.id === customizer.accentId) || ACCENT_PALETTES[0],
    [customizer.accentId]
  );

  const toggleCustomizerOption = (key) => {
    setCustomizer((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const toggleTipCompleted = (idx) => {
    setCompletedTips((prev) =>
      prev.includes(idx) ? prev.filter((i) => i !== idx) : [...prev, idx]
    );
  };

  const toggleCompareScan = (id) => {
    setCompareIds((prev) => {
      if (prev.includes(id)) return prev.filter((item) => item !== id);
      if (prev.length >= 2) return [prev[1], id];
      return [...prev, id];
    });
  };

  const comparedScans = useMemo(() => {
    return compareIds
      .map((id) => historyRecords.find((h) => h.id === id))
      .filter(Boolean);
  }, [compareIds, historyRecords]);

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
    setCompletedTips([]);
    setMenuOpen(false);
    setTimeout(() => {
      const el = document.getElementById("results-section");
      if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 60);
  };

  const handleDeleteHistoryItem = (id, e) => {
    e.stopPropagation();
    const updated = historyRecords.filter((item) => item.id !== id);
    setCompareIds((prev) => prev.filter((cid) => cid !== id));
    persistHistory(updated);
  };

  const handleClearHistory = () => {
    persistHistory([]);
    setCompareIds([]);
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
    setCompletedTips([]);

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

  const isAnalyzingUntilOutput = loading;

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
    setInsightQuery("");
    setCompletedTips([]);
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

  const filteredRoles = useMemo(() => {
    const q = insightQuery.trim().toLowerCase();
    if (!q) return recommendedRoles;
    return recommendedRoles.filter((r) => {
      const roleMatch = (r.role || "").toLowerCase().includes(q);
      const reasonMatch = (r.match_reason || "").toLowerCase().includes(q);
      const skillMatch =
        Array.isArray(r.matched_skills) &&
        r.matched_skills.some((s) => (s || "").toLowerCase().includes(q));
      return roleMatch || reasonMatch || skillMatch;
    });
  }, [recommendedRoles, insightQuery]);

  const filteredKeywords = useMemo(() => {
    const q = insightQuery.trim().toLowerCase();
    if (!q) return missingKeywords;
    return missingKeywords.filter((kw) => (kw || "").toLowerCase().includes(q));
  }, [missingKeywords, insightQuery]);

  const filterListByQuery = (arr) => {
    if (!Array.isArray(arr)) return [];
    const q = insightQuery.trim().toLowerCase();
    if (!q) return arr;
    return arr.filter((item) => (item || "").toLowerCase().includes(q));
  };

  const avgHistoryScore = useMemo(() => {
    if (!historyRecords.length) return null;
    const sum = historyRecords.reduce(
      (acc, cur) => acc + (typeof cur?.result?.ats_score === "number" ? cur.result.ats_score : 0),
      0
    );
    return Math.round(sum / historyRecords.length);
  }, [historyRecords]);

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
  const activeTemplateLabel =
    RESUME_TEMPLATES.find((t) => t.id === selectedTemplate)?.label || "Modern Executive";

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

      {/* Top Dashboard Command Bar */}
      <header className="bg-[#060d1f]/90 backdrop-blur-md border-b border-blue-900/60 sticky top-0 z-40">
        <div className="max-w-6xl mx-auto px-4 py-3.5 flex items-center justify-between gap-3">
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
              <div className="h-9 w-9 rounded-xl bg-gradient-to-br from-blue-600/30 to-sky-400/20 border border-sky-400/35 text-sky-300 font-bold text-sm flex items-center justify-center">
                AI
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h1 className="text-base sm:text-lg font-bold tracking-tight leading-none text-white">
                    Resume <span className="text-sky-400">Workspace</span>
                  </h1>
                  <span className="hidden sm:inline-flex items-center gap-1.5 text-[10px] font-semibold px-2 py-0.5 rounded-full bg-sky-500/10 text-sky-300 border border-sky-400/25">
                    <span className="h-1.5 w-1.5 rounded-full bg-sky-400 animate-pulse" />
                    {isAnalyzingUntilOutput ? "Analyzing" : "Custom Dashboard"}
                  </span>
                </div>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  {activeThemeLabel} • {activePalette.label}
                </p>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {!menuOpen && (
              <button
                type="button"
                onClick={() => setCustomizerOpen((prev) => !prev)}
                className={`text-xs font-semibold px-3 py-1.5 rounded-lg border transition cursor-pointer ${
                  customizerOpen
                    ? "bg-blue-600 text-white border-sky-300/60"
                    : "bg-[#0b152d] hover:bg-[#102045] text-sky-200 border-blue-800/70"
                }`}
              >
                {customizerOpen ? "Hide Customizer" : "Customize UI"}
              </button>
            )}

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
        </div>
      </header>

      {/* Blurred Backdrop + Exclusive 3-Line Menu Overlay */}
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
                placeholder="Optional: paste projects, internships, or skills to
