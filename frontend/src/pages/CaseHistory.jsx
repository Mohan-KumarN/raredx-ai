import { useState, useEffect, useCallback, useRef } from "react";
import { useNavigate } from "react-router-dom";
import Sidebar from "../components/Sidebar";
import Topbar from "../components/Topbar";
import toast from "react-hot-toast";

const API = "http://localhost:8000";

// ── Helpers ──────────────────────────────────────────────────────
const Skeleton = ({ w = "100%", h = 16, r = 6 }) => (
  <div style={{ width: w, height: h, borderRadius: r, background: "linear-gradient(90deg,#f1f5f9 25%,#e2e8f0 50%,#f1f5f9 75%)", backgroundSize: "200% 100%", animation: "shimmer 1.5s infinite" }} />
);

function AnimatedNumber({ value, suffix = "" }) {
  const [display, setDisplay] = useState(0);
  useEffect(() => {
    const target = parseFloat(value) || 0;
    const steps  = 30;
    const step   = target / steps;
    let current  = 0;
    let count    = 0;
    const t = setInterval(() => {
      count++;
      current += step;
      if (count >= steps) { setDisplay(target); clearInterval(t); }
      else setDisplay(Math.floor(current * 10) / 10);
    }, 30);
    return () => clearInterval(t);
  }, [value]);
  return <span>{display}{suffix}</span>;
}

const STATUS_CONFIG = {
  approved:  { bg: "#dcfce7", color: "#15803d", dot: "#16a34a", label: "Approved"  },
  pending:   { bg: "#fef3c7", color: "#92400e", dot: "#f59e0b", label: "Pending"   },
  reviewing: { bg: "#e0f2fe", color: "#0369a1", dot: "#0ea5e9", label: "Reviewing" },
  analyzing: { bg: "#ede9fe", color: "#5b21b6", dot: "#8b5cf6", label: "Analyzing" },
  rejected:  { bg: "#fee2e2", color: "#991b1b", dot: "#ef4444", label: "Rejected"  },
  escalated: { bg: "#fae8ff", color: "#6b21a8", dot: "#a855f7", label: "Escalated" },
  critical:  { bg: "#fee2e2", color: "#7f1d1d", dot: "#dc2626", label: "Critical"  },
  reviewed:  { bg: "#e0f2fe", color: "#0369a1", dot: "#0ea5e9", label: "Reviewed"  },
};

const PRIORITY_CONFIG = {
  critical: { bg: "#fee2e2", color: "#991b1b", label: "CRITICAL" },
  high:     { bg: "#fef3c7", color: "#92400e", label: "HIGH"     },
  medium:   { bg: "#e0f2fe", color: "#0369a1", label: "MEDIUM"   },
  low:      { bg: "#dcfce7", color: "#15803d", label: "LOW"      },
};

function StatusBadge({ status }) {
  const s = STATUS_CONFIG[status] || STATUS_CONFIG.pending;
  return (
    <span style={{ display: "inline-flex", alignItems: "center", gap: 5, padding: "4px 10px", borderRadius: 100, background: s.bg, color: s.color, fontSize: 11, fontWeight: 600, whiteSpace: "nowrap" }}>
      <div style={{ width: 6, height: 6, borderRadius: "50%", background: s.dot }} />{s.label}
    </span>
  );
}

function PriorityBadge({ priority }) {
  const p = PRIORITY_CONFIG[priority] || PRIORITY_CONFIG.low;
  return <span style={{ fontSize: 9, fontWeight: 800, padding: "2px 7px", borderRadius: 4, background: p.bg, color: p.color, letterSpacing: 0.5 }}>{p.label}</span>;
}

// ── Case Detail Modal ─────────────────────────────────────────────
function CaseModal({ caseId, onClose, token, onStatusChange }) {
  const [detail,  setDetail]  = useState(null);
  const [loading, setLoading] = useState(true);
  const [tab,     setTab]     = useState("overview");
  const [notes,   setNotes]   = useState("");
  const [saving,  setSaving]  = useState(false);
  const [rejecting, setRejecting] = useState(false);
  const [rejectReason, setRejectReason] = useState("");
  const headers = { "Content-Type": "application/json", Authorization: `Bearer ${token}` };

  useEffect(() => {
    fetch(`${API}/cases/history/${caseId}`, { headers })
      .then(r => r.json())
      .then(d => { setDetail(d); setNotes(d.clinician_notes || ""); setLoading(false); })
      .catch(() => setLoading(false));
  }, [caseId]);

  const handleStatus = async (status, reason = "") => {
    try {
      const res = await fetch(`${API}/cases/history/${caseId}/status`, {
        method: "PUT", headers,
        body: JSON.stringify({ status, reason, notes }),
      });
      const data = await res.json();
      if (data.success) {
        toast.success(`Case ${status} successfully!`);
        setDetail(d => ({ ...d, status, approved: status === "approved" }));
        onStatusChange();
        if (status === "rejected") setRejecting(false);
      }
    } catch { toast.error("Failed to update status"); }
  };

  const saveNotes = async () => {
    setSaving(true);
    try {
      const res = await fetch(`${API}/cases/history/${caseId}/notes`, {
        method: "PUT", headers,
        body: JSON.stringify({ notes }),
      });
      const data = await res.json();
      if (data.success) toast.success("Notes saved!");
    } catch { toast.error("Failed to save notes"); }
    finally { setSaving(false); }
  };

  const TABS = ["overview","ai-analysis","timeline","notes","audit"];

  return (
    <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.5)", zIndex: 1000, display: "flex", alignItems: "center", justifyContent: "center", padding: 20, backdropFilter: "blur(4px)" }}
      onClick={e => e.target === e.currentTarget && onClose()}>
      <div style={{ background: "var(--surface)", borderRadius: 20, width: "min(900px,95vw)", maxHeight: "90vh", overflow: "hidden", display: "flex", flexDirection: "column", boxShadow: "0 25px 60px rgba(0,0,0,0.2)" }}>

        {/* Modal Header */}
        <div style={{ padding: "20px 28px", borderBottom: "1px solid var(--border)", display: "flex", justifyContent: "space-between", alignItems: "center", background: "var(--surface)" }}>
          <div>
            {loading ? <Skeleton w={200} h={24} /> : (
              <>
                <div style={{ fontFamily: "Syne, sans-serif", fontWeight: 700, fontSize: 20, color: "var(--text)" }}>{detail?.disease || "Unknown Disease"}</div>
                <div style={{ fontSize: 12, color: "var(--text3)", marginTop: 3, fontFamily: "monospace" }}>{detail?.case_id} · {detail?.orpha_code}</div>
              </>
            )}
          </div>
          <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
            {detail && <StatusBadge status={detail.status} />}
            <button onClick={onClose} style={{ width: 32, height: 32, borderRadius: 8, border: "1px solid var(--border)", background: "var(--surface2)", cursor: "pointer", fontSize: 16, display: "flex", alignItems: "center", justifyContent: "center", color: "var(--text2)" }}>✕</button>
          </div>
        </div>

        {/* Tabs */}
        <div style={{ display: "flex", gap: 0, borderBottom: "1px solid var(--border)", background: "var(--surface)", padding: "0 28px", overflowX: "auto" }}>
          {TABS.map(t => (
            <button key={t} onClick={() => setTab(t)} style={{ padding: "12px 20px", border: "none", background: "transparent", cursor: "pointer", fontSize: 13, fontWeight: tab === t ? 700 : 400, color: tab === t ? "var(--primary)" : "var(--text2)", borderBottom: tab === t ? "2px solid var(--primary)" : "2px solid transparent", whiteSpace: "nowrap", transition: "all 0.2s", textTransform: "capitalize" }}>
              {t === "ai-analysis" ? "AI Analysis" : t.charAt(0).toUpperCase() + t.slice(1)}
            </button>
          ))}
        </div>

        {/* Modal Body */}
        <div style={{ flex: 1, overflowY: "auto", padding: "24px 28px" }}>
          {loading ? (
            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              {[...Array(5)].map((_, i) => <Skeleton key={i} h={20} w={`${80 - i * 10}%`} />)}
            </div>
          ) : !detail ? (
            <div style={{ textAlign: "center", padding: 40, color: "var(--text3)" }}>Case not found</div>
          ) : (
            <>
              {/* ── OVERVIEW ── */}
              {tab === "overview" && (
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 20 }}>
                  <div>
                    <div style={{ fontWeight: 700, fontSize: 14, color: "var(--text)", marginBottom: 14, paddingBottom: 8, borderBottom: "1px solid var(--border)" }}>Case Information</div>
                    {[
                      { label: "Case ID",       value: detail.case_id, mono: true },
                      { label: "ORPHA Code",    value: detail.orpha_code || "N/A", mono: true },
                      { label: "Primary Diagnosis", value: detail.disease },
                      { label: "Confidence",    value: `${detail.confidence}%` },
                      { label: "Status",        value: <StatusBadge status={detail.status} /> },
                      { label: "Priority",      value: <PriorityBadge priority={detail.priority} /> },
                      { label: "Onset Age",     value: detail.onset_age },
                      { label: "Family History",value: detail.family_history ? "✅ Positive" : "❌ Negative" },
                      { label: "Created",       value: detail.created_at },
                    ].map(item => (
                      <div key={item.label} style={{ display: "flex", justifyContent: "space-between", padding: "8px 0", borderBottom: "1px solid var(--border)" }}>
                        <span style={{ fontSize: 12, color: "var(--text3)" }}>{item.label}</span>
                        <span style={{ fontSize: 12, fontWeight: 600, color: "var(--text)", fontFamily: item.mono ? "monospace" : "inherit" }}>{item.value}</span>
                      </div>
                    ))}
                  </div>
                  <div>
                    <div style={{ fontWeight: 700, fontSize: 14, color: "var(--text)", marginBottom: 14, paddingBottom: 8, borderBottom: "1px solid var(--border)" }}>Confirmed Symptoms</div>
                    {detail.symptoms.length === 0 ? (
                      <div style={{ color: "var(--text3)", fontSize: 13 }}>No symptoms recorded</div>
                    ) : (
                      <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                        {detail.symptoms.map(s => (
                          <span key={s} style={{ fontSize: 12, padding: "5px 12px", borderRadius: 100, background: "#dcfce7", color: "#15803d", fontWeight: 500, border: "1px solid #86efac" }}>{s}</span>
                        ))}
                      </div>
                    )}

                    {/* Confidence Gauge */}
                    <div style={{ marginTop: 24, padding: 20, background: detail.confidence >= 70 ? "#f0fdf4" : detail.confidence >= 40 ? "#fefce8" : "#fff1f2", borderRadius: 12, border: `1px solid ${detail.confidence >= 70 ? "#86efac" : detail.confidence >= 40 ? "#fde68a" : "#fca5a5"}` }}>
                      <div style={{ fontSize: 12, color: "var(--text3)", marginBottom: 8 }}>AI Confidence Score</div>
                      <div style={{ fontFamily: "Syne, sans-serif", fontWeight: 800, fontSize: 40, color: detail.confidence >= 70 ? "#16a34a" : detail.confidence >= 40 ? "#f59e0b" : "#ef4444" }}>
                        {detail.confidence}%
                      </div>
                      <div style={{ height: 8, background: "#e2e8f0", borderRadius: 4, marginTop: 10 }}>
                        <div style={{ height: "100%", width: `${detail.confidence}%`, background: detail.confidence >= 70 ? "#16a34a" : detail.confidence >= 40 ? "#f59e0b" : "#ef4444", borderRadius: 4, transition: "width 1s" }} />
                      </div>
                      <div style={{ fontSize: 11, color: "var(--text3)", marginTop: 6 }}>
                        {detail.confidence >= 70 ? "High confidence — recommend confirmatory tests" : detail.confidence >= 40 ? "Moderate confidence — additional workup needed" : "Low confidence — more symptoms required"}
                      </div>
                    </div>
                  </div>

                  {/* Action Buttons */}
                  <div style={{ gridColumn: "1 / -1", borderTop: "1px solid var(--border)", paddingTop: 16 }}>
                    <div style={{ fontWeight: 700, fontSize: 14, color: "var(--text)", marginBottom: 12 }}>Actions</div>
                    {rejecting ? (
                      <div style={{ background: "#fff1f2", border: "1px solid #fca5a5", borderRadius: 12, padding: 16 }}>
                        <div style={{ fontSize: 13, fontWeight: 600, color: "#991b1b", marginBottom: 10 }}>Rejection Reason</div>
                        <input value={rejectReason} onChange={e => setRejectReason(e.target.value)} placeholder="Enter reason for rejection..." style={{ width: "100%", padding: "10px 14px", borderRadius: 8, border: "1px solid #fca5a5", fontSize: 13, outline: "none", marginBottom: 10, color: "var(--text)" }} />
                        <div style={{ display: "flex", gap: 8 }}>
                          <button onClick={() => handleStatus("rejected", rejectReason)} style={{ padding: "10px 20px", background: "#ef4444", color: "white", border: "none", borderRadius: 8, fontWeight: 700, fontSize: 13, cursor: "pointer" }}>Confirm Rejection</button>
                          <button onClick={() => setRejecting(false)} style={{ padding: "10px 20px", background: "var(--surface2)", color: "var(--text2)", border: "1px solid var(--border)", borderRadius: 8, fontSize: 13, cursor: "pointer" }}>Cancel</button>
                        </div>
                      </div>
                    ) : (
                      <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                        {detail.status !== "approved" && (
                          <button onClick={() => handleStatus("approved")} style={{ padding: "10px 20px", background: "var(--primary)", color: "white", border: "none", borderRadius: 10, fontWeight: 700, fontSize: 13, cursor: "pointer" }}>
                            ✅ Approve
                          </button>
                        )}
                        {detail.status !== "rejected" && (
                          <button onClick={() => setRejecting(true)} style={{ padding: "10px 20px", background: "#fee2e2", color: "#991b1b", border: "1px solid #fca5a5", borderRadius: 10, fontWeight: 700, fontSize: 13, cursor: "pointer" }}>
                            ❌ Reject
                          </button>
                        )}
                        {detail.status !== "escalated" && (
                          <button onClick={() => handleStatus("escalated")} style={{ padding: "10px 20px", background: "#fae8ff", color: "#6b21a8", border: "1px solid #d8b4fe", borderRadius: 10, fontWeight: 700, fontSize: 13, cursor: "pointer" }}>
                            ⚠️ Escalate
                          </button>
                        )}
                        {detail.status !== "reviewing" && (
                          <button onClick={() => handleStatus("reviewing")} style={{ padding: "10px 20px", background: "#e0f2fe", color: "#0369a1", border: "1px solid #bae6fd", borderRadius: 10, fontWeight: 700, fontSize: 13, cursor: "pointer" }}>
                            🔍 Mark Reviewing
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* ── AI ANALYSIS ── */}
              {tab === "ai-analysis" && (
                <div>
                  <div style={{ fontWeight: 700, fontSize: 14, color: "var(--text)", marginBottom: 16 }}>Top-5 Differential Diagnoses</div>
                  {detail.top5.length === 0 ? (
                    <div style={{ padding: 32, textAlign: "center", color: "var(--text3)" }}>No AI analysis available</div>
                  ) : detail.top5.map((d, i) => {
                    const conf = Math.round(d.confidence * 100);
                    const clr  = conf >= 70 ? "#16a34a" : conf >= 40 ? "#f59e0b" : "#ef4444";
                    return (
                      <div key={i} style={{ display: "flex", alignItems: "center", gap: 14, padding: "14px 0", borderBottom: i < detail.top5.length - 1 ? "1px solid var(--border)" : "none" }}>
                        <div style={{ width: 32, height: 32, borderRadius: 8, background: i === 0 ? "var(--primary)" : "var(--surface2)", display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 800, fontSize: 13, color: i === 0 ? "white" : "var(--text2)", flexShrink: 0 }}>#{i+1}</div>
                        <div style={{ flex: 1 }}>
                          <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 4 }}>
                            <span style={{ fontSize: 14, fontWeight: i === 0 ? 700 : 500, color: "var(--text)" }}>{d.disease}</span>
                            {i === 0 && <span style={{ fontSize: 10, fontWeight: 700, color: "white", background: "var(--primary)", padding: "2px 8px", borderRadius: 100 }}>TOP</span>}
                          </div>
                          <div style={{ fontSize: 11, color: "var(--text3)", fontFamily: "monospace" }}>{d.orpha_code}</div>
                          <div style={{ height: 4, background: "var(--surface2)", borderRadius: 2, marginTop: 6 }}>
                            <div style={{ height: "100%", width: `${conf}%`, background: clr, borderRadius: 2 }} />
                          </div>
                        </div>
                        <div style={{ textAlign: "center", flexShrink: 0 }}>
                          <div style={{ fontSize: 16, fontWeight: 700, color: clr }}>{conf}%</div>
                          <div style={{ fontSize: 10, padding: "2px 8px", borderRadius: 100, background: conf >= 70 ? "#dcfce7" : conf >= 40 ? "#fef3c7" : "#fee2e2", color: clr, fontWeight: 600 }}>
                            {conf >= 70 ? "High" : conf >= 40 ? "Moderate" : "Low"}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* ── TIMELINE ── */}
              {tab === "timeline" && (
                <div>
                  <div style={{ fontWeight: 700, fontSize: 14, color: "var(--text)", marginBottom: 20 }}>Case Timeline</div>
                  <div style={{ position: "relative" }}>
                    <div style={{ position: "absolute", left: 15, top: 0, bottom: 0, width: 2, background: "var(--border)" }} />
                    {detail.timeline.map((event, i) => {
                      const icons = { case_created: "📋", analysis_started: "🤖", status_changed_to_approved: "✅", status_changed_to_rejected: "❌", status_changed_to_escalated: "⚠️", status_changed_to_reviewing: "🔍", case_approved: "✅", default: "📌" };
                      const icon  = icons[event.action] || icons.default;
                      return (
                        <div key={i} style={{ display: "flex", gap: 16, marginBottom: 20, paddingLeft: 8 }}>
                          <div style={{ width: 32, height: 32, borderRadius: "50%", background: "var(--surface)", border: "2px solid var(--primary)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 14, flexShrink: 0, zIndex: 1 }}>
                            {icon}
                          </div>
                          <div style={{ flex: 1, padding: "10px 16px", background: "var(--surface2)", borderRadius: 10, border: "1px solid var(--border)" }}>
                            <div style={{ fontSize: 13, fontWeight: 600, color: "var(--text)", marginBottom: 4, textTransform: "capitalize" }}>
                              {event.action.replace(/_/g, " ")}
                            </div>
                            <div style={{ fontSize: 12, color: "var(--text2)", marginBottom: 4 }}>{event.details}</div>
                            <div style={{ display: "flex", gap: 16, fontSize: 11, color: "var(--text3)" }}>
                              <span>🕐 {event.timestamp}</span>
                              <span>👤 {event.actor}</span>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* ── NOTES ── */}
              {tab === "notes" && (
                <div>
                  <div style={{ fontWeight: 700, fontSize: 14, color: "var(--text)", marginBottom: 16 }}>Clinician Notes</div>
                  <textarea
                    value={notes}
                    onChange={e => setNotes(e.target.value)}
                    placeholder="Add clinical observations, differential diagnosis thoughts, next steps..."
                    style={{ width: "100%", height: 200, padding: 16, background: "var(--surface2)", border: "1px solid var(--border)", borderRadius: 12, fontSize: 13, color: "var(--text)", outline: "none", resize: "vertical", fontFamily: "Inter, sans-serif", lineHeight: 1.6 }}
                    onFocus={e => e.target.style.borderColor = "var(--primary)"}
                    onBlur={e => e.target.style.borderColor = "var(--border)"}
                  />
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: 12 }}>
                    <span style={{ fontSize: 12, color: "var(--text3)" }}>{notes.length} characters</span>
                    <button onClick={saveNotes} disabled={saving} style={{ padding: "10px 24px", background: saving ? "var(--surface2)" : "var(--primary)", color: saving ? "var(--text3)" : "white", border: "none", borderRadius: 10, fontWeight: 700, fontSize: 13, cursor: saving ? "wait" : "pointer" }}>
                      {saving ? "Saving..." : "💾 Save Notes"}
                    </button>
                  </div>
                </div>
              )}

              {/* ── AUDIT ── */}
              {tab === "audit" && (
                <div>
                  <div style={{ fontWeight: 700, fontSize: 14, color: "var(--text)", marginBottom: 16 }}>Audit Log</div>
                  {detail.timeline.length === 0 ? (
                    <div style={{ padding: 32, textAlign: "center", color: "var(--text3)" }}>No audit records found</div>
                  ) : (
                    <table style={{ width: "100%", borderCollapse: "collapse" }}>
                      <thead>
                        <tr style={{ background: "var(--surface2)" }}>
                          {["Action","Details","Actor","Timestamp"].map(h => (
                            <th key={h} style={{ padding: "10px 14px", fontSize: 10, fontWeight: 700, color: "var(--text3)", textAlign: "left", textTransform: "uppercase", letterSpacing: 0.5 }}>{h}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {detail.timeline.map((log, i) => (
                          <tr key={i} style={{ borderBottom: "1px solid var(--border)" }}>
                            <td style={{ padding: "10px 14px", fontSize: 12, fontWeight: 600, color: "var(--text)", textTransform: "capitalize" }}>{log.action.replace(/_/g," ")}</td>
                            <td style={{ padding: "10px 14px", fontSize: 12, color: "var(--text2)", maxWidth: 200 }}>{log.details}</td>
                            <td style={{ padding: "10px 14px", fontSize: 12, color: "var(--text3)" }}>{log.actor}</td>
                            <td style={{ padding: "10px 14px", fontSize: 11, color: "var(--text3)", fontFamily: "monospace" }}>{log.timestamp}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}

// ── Main CaseHistory Page ─────────────────────────────────────────
export default function CaseHistory() {
  const navigate = useNavigate();
  const token    = localStorage.getItem("token");
  const headers  = { Authorization: `Bearer ${token}` };

  const [cases,       setCases]       = useState([]);
  const [stats,       setStats]       = useState(null);
  const [loading,     setLoading]     = useState(true);
  const [statsLoading,setStatsLoading]= useState(true);
  const [total,       setTotal]       = useState(0);
  const [totalPages,  setTotalPages]  = useState(1);
  const [page,        setPage]        = useState(1);
  const [search,      setSearch]      = useState("");
  const [status,      setStatus]      = useState("all");
  const [dateRange,   setDateRange]   = useState("all");
  const [sortBy,      setSortBy]      = useState("created_at");
  const [sortDir,     setSortDir]     = useState("desc");
  const [minConf,     setMinConf]     = useState(0);
  const [maxConf,     setMaxConf]     = useState(100);
  const [selected,    setSelected]    = useState([]);
  const [modalCaseId, setModalCaseId] = useState(null);
  const [delConfirm,  setDelConfirm]  = useState(null);
  const [filterOpen,  setFilterOpen]  = useState(false);
  const searchRef = useRef(null);

  const fetchStats = useCallback(async () => {
    try {
      const res  = await fetch(`${API}/cases/history/stats`, { headers });
      const data = await res.json();
      setStats(data);
    } catch (e) { console.error(e); }
    finally { setStatsLoading(false); }
  }, []);

  const fetchCases = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        page, limit: 10, search, status,
        date_range: dateRange, sort_by: sortBy, sort_dir: sortDir,
        min_conf: minConf, max_conf: maxConf,
      });
      const res  = await fetch(`${API}/cases/history?${params}`, { headers });
      const data = await res.json();
      setCases(data.cases || []);
      setTotal(data.total || 0);
      setTotalPages(data.total_pages || 1);
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  }, [page, search, status, dateRange, sortBy, sortDir, minConf, maxConf]);

  useEffect(() => { fetchStats(); const t = setInterval(fetchStats, 30000); return () => clearInterval(t); }, [fetchStats]);
  useEffect(() => { fetchCases(); }, [fetchCases]);

  // Debounced search
  useEffect(() => {
    const t = setTimeout(() => { setPage(1); fetchCases(); }, 400);
    return () => clearTimeout(t);
  }, [search]);

  const handleDelete = async (caseId) => {
    try {
      const res = await fetch(`${API}/cases/history/${caseId}`, { method: "DELETE", headers });
      const data = await res.json();
      if (data.success) {
        toast.success("Case deleted");
        setDelConfirm(null);
        fetchCases();
        fetchStats();
      }
    } catch { toast.error("Delete failed"); }
  };

  const exportCSV = async () => {
    try {
      const params = new URLSearchParams({ search, status, date_range: dateRange });
      const res    = await fetch(`${API}/cases/history/export/csv?${params}`, { headers });
      const blob   = await res.blob();
      const url    = URL.createObjectURL(blob);
      const a      = document.createElement("a");
      a.href = url; a.download = `raredx-cases-${new Date().toISOString().split("T")[0]}.csv`;
      a.click();
      toast.success("CSV exported!");
    } catch { toast.error("Export failed"); }
  };

  const exportPDF = () => {
    const html = `<!DOCTYPE html><html><head><title>RareDx Case History</title>
    <style>body{font-family:Arial,sans-serif;font-size:12px;margin:40px}
    h1{color:#16a34a;font-size:22px;margin-bottom:4px}
    .sub{color:#64748b;font-size:11px;margin-bottom:24px}
    table{width:100%;border-collapse:collapse}
    th{background:#f1f5f9;padding:10px;text-align:left;font-size:10px;text-transform:uppercase;color:#64748b;letter-spacing:.5px}
    td{padding:10px;border-bottom:1px solid #e2e8f0;font-size:12px}
    .badge{padding:2px 8px;border-radius:100px;font-size:10px;font-weight:700}
    .approved{background:#dcfce7;color:#15803d}.pending{background:#fef3c7;color:#92400e}
    .critical{background:#fee2e2;color:#991b1b}
    @media print{body{margin:20px}}</style></head><body>
    <h1>RareDx AI — Case History Report</h1>
    <div class="sub">Generated: ${new Date().toLocaleString()} · Total: ${total} cases · Filter: ${status === "all" ? "All" : status}</div>
    <table><thead><tr><th>Case ID</th><th>Disease</th><th>Confidence</th><th>Status</th><th>Priority</th><th>Date</th></tr></thead>
    <tbody>${cases.map(c => `<tr>
      <td style="font-family:monospace;color:#16a34a">${c.case_id}</td>
      <td><strong>${c.disease}</strong></td>
      <td><strong style="color:${c.confidence>=70?"#16a34a":c.confidence>=40?"#f59e0b":"#ef4444"}">${c.confidence}%</strong></td>
      <td><span class="badge ${c.status}">${c.status}</span></td>
      <td>${c.priority.toUpperCase()}</td>
      <td>${c.date}</td>
    </tr>`).join("")}</tbody></table>
    <div style="margin-top:20px;font-size:10px;color:#94a3b8;border-top:1px solid #e2e8f0;padding-top:12px">
    RareDx AI · Multi-Agent Rare Disease Diagnosis System · Confidential</div>
    </body></html>`;
    const w = window.open("", "_blank");
    w.document.write(html); w.document.close(); w.focus();
    setTimeout(() => w.print(), 500);
    toast.success("PDF opened — press Ctrl+P to save!");
  };

  const toggleSelect = (id) => setSelected(s => s.includes(id) ? s.filter(x => x !== id) : [...s, id]);
  const toggleAll    = () => setSelected(selected.length === cases.length ? [] : cases.map(c => c.id));
  const clearFilters = () => { setSearch(""); setStatus("all"); setDateRange("all"); setMinConf(0); setMaxConf(100); setPage(1); };
  const hasFilters   = search || status !== "all" || dateRange !== "all" || minConf > 0 || maxConf < 100;

  const statCards = [
    { icon: "📋", label: "Total Cases",     value: stats?.total_cases    || 0,    suffix: "",  color: "#16a34a", bg: "#dcfce7", change: `+${stats?.week_cases || 0} this week` },
    { icon: "✅", label: "Approved",        value: stats?.approved_cases  || 0,    suffix: "",  color: "#0ea5e9", bg: "#e0f2fe", change: null },
    { icon: "⏳", label: "Pending Review",  value: stats?.pending_review  || 0,    suffix: "",  color: "#f59e0b", bg: "#fef3c7", change: null },
    { icon: "🎯", label: "Avg Confidence",  value: stats?.avg_confidence  || 0,    suffix: "%", color: "#8b5cf6", bg: "#ede9fe", change: null },
  ];

  return (
    <div style={{ display: "flex", minHeight: "100vh", background: "var(--bg)" }}>
      <style>{`
        @keyframes shimmer{0%{background-position:200% 0}100%{background-position:-200% 0}}
        @keyframes fadeIn{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}
        .row-hover:hover{background:var(--surface2)!important;cursor:pointer}
        .action-btn{padding:5px 10px;border-radius:6px;border:1px solid var(--border);background:var(--surface);font-size:11px;cursor:pointer;font-weight:500;color:var(--text2);transition:all .15s}
        .action-btn:hover{border-color:var(--primary);color:var(--primary)}
      `}</style>

      <Sidebar />
      <div style={{ marginLeft: "var(--sidebar-w)", flex: 1, display: "flex", flexDirection: "column" }}>
        <Topbar title="Case History" actions={
          <div style={{ display: "flex", gap: 8 }}>
            <button onClick={exportCSV} className="action-btn" style={{ display: "flex", alignItems: "center", gap: 5 }}>📥 CSV</button>
            <button onClick={exportPDF} className="action-btn" style={{ display: "flex", alignItems: "center", gap: 5 }}>📄 PDF</button>
            <button className="btn-primary" onClick={() => navigate("/new-case")}>+ New Case</button>
          </div>
        } />

        <div style={{ padding: "24px 28px", flex: 1 }}>

          {/* ── Header ── */}
          <div style={{ marginBottom: 24 }}>
            <h1 style={{ fontFamily: "Syne, sans-serif", fontWeight: 800, fontSize: 26, color: "var(--text)", marginBottom: 4 }}>Case History</h1>
            <p style={{ fontSize: 13, color: "var(--text2)" }}>Complete case management · {total} cases in database</p>
          </div>

          {/* ── Stats Cards ── */}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: 14, marginBottom: 24 }}>
            {statCards.map((c, i) => (
              <div key={i} className="card" style={{ padding: 20, animation: "fadeIn .4s ease forwards", animationDelay: `${i*0.05}s`, transition: "transform .2s" }}
                onMouseEnter={e => e.currentTarget.style.transform = "translateY(-2px)"}
                onMouseLeave={e => e.currentTarget.style.transform = "none"}>
                <div style={{ width: 40, height: 40, borderRadius: 10, background: c.bg, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 18, marginBottom: 12 }}>{c.icon}</div>
                {statsLoading ? <Skeleton h={28} w="60%" r={4} /> : (
                  <div style={{ fontFamily: "Syne, sans-serif", fontWeight: 800, fontSize: 28, color: c.color }}>
                    <AnimatedNumber value={c.value} suffix={c.suffix} />
                  </div>
                )}
                <div style={{ fontSize: 12, color: "var(--text2)", marginTop: 4 }}>{c.label}</div>
                {c.change && <div style={{ fontSize: 11, color: "#16a34a", marginTop: 4, fontWeight: 600 }}>{c.change}</div>}
              </div>
            ))}
          </div>

          {/* ── Filter Bar ── */}
          <div className="card" style={{ padding: "14px 20px", marginBottom: 16 }}>
            <div style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center" }}>
              {/* Search */}
              <div style={{ position: "relative", flex: 1, minWidth: 200 }}>
                <span style={{ position: "absolute", left: 10, top: "50%", transform: "translateY(-50%)", fontSize: 13, color: "var(--text3)" }}>🔍</span>
                <input ref={searchRef} value={search} onChange={e => setSearch(e.target.value)} placeholder="Search case ID, disease, symptoms..."
                  style={{ width: "100%", padding: "9px 10px 9px 30px", background: "var(--surface2)", border: "1px solid var(--border)", borderRadius: 8, fontSize: 13, outline: "none", color: "var(--text)" }}
                  onFocus={e => e.target.style.borderColor = "var(--primary)"}
                  onBlur={e => e.target.style.borderColor = "var(--border)"} />
              </div>

              {/* Status */}
              <select value={status} onChange={e => { setStatus(e.target.value); setPage(1); }}
                style={{ padding: "9px 12px", background: "var(--surface2)", border: "1px solid var(--border)", borderRadius: 8, fontSize: 13, color: "var(--text)", outline: "none", cursor: "pointer" }}>
                {["all","approved","pending","reviewing","analyzing","rejected","escalated","critical"].map(s => (
                  <option key={s} value={s}>{s === "all" ? "All Status" : s.charAt(0).toUpperCase() + s.slice(1)}</option>
                ))}
              </select>

              {/* Date Range */}
              <select value={dateRange} onChange={e => { setDateRange(e.target.value); setPage(1); }}
                style={{ padding: "9px 12px", background: "var(--surface2)", border: "1px solid var(--border)", borderRadius: 8, fontSize: 13, color: "var(--text)", outline: "none", cursor: "pointer" }}>
                {[["all","All Time"],["7d","Last 7 Days"],["30d","Last 30 Days"],["90d","Last 90 Days"]].map(([v,l]) => (
                  <option key={v} value={v}>{l}</option>
                ))}
              </select>

              {/* Advanced toggle */}
              <button onClick={() => setFilterOpen(o => !o)}
                style={{ padding: "9px 14px", background: filterOpen ? "var(--primary-light)" : "var(--surface2)", border: filterOpen ? "1px solid var(--primary)" : "1px solid var(--border)", borderRadius: 8, fontSize: 13, cursor: "pointer", color: filterOpen ? "var(--primary)" : "var(--text2)", fontWeight: 500 }}>
                ⚙️ Advanced
              </button>

              {/* Sort */}
              <select value={sortDir} onChange={e => setSortDir(e.target.value)}
                style={{ padding: "9px 12px", background: "var(--surface2)", border: "1px solid var(--border)", borderRadius: 8, fontSize: 13, color: "var(--text)", outline: "none", cursor: "pointer" }}>
                <option value="desc">Newest First</option>
                <option value="asc">Oldest First</option>
              </select>

              {hasFilters && (
                <button onClick={clearFilters} style={{ padding: "9px 14px", background: "#fee2e2", color: "#991b1b", border: "1px solid #fca5a5", borderRadius: 8, fontSize: 13, cursor: "pointer", fontWeight: 600 }}>
                  ✕ Clear Filters
                </button>
              )}
            </div>

            {/* Advanced filters */}
            {filterOpen && (
              <div style={{ marginTop: 14, paddingTop: 14, borderTop: "1px solid var(--border)", display: "flex", gap: 16, alignItems: "center", flexWrap: "wrap" }}>
                <div>
                  <div style={{ fontSize: 11, color: "var(--text3)", fontWeight: 600, marginBottom: 6, textTransform: "uppercase", letterSpacing: 0.5 }}>
                    Confidence Range: {minConf}% — {maxConf}%
                  </div>
                  <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
                    <input type="range" min={0} max={100} value={minConf} onChange={e => setMinConf(+e.target.value)}
                      style={{ width: 100 }} />
                    <span style={{ fontSize: 12, color: "var(--text2)" }}>to</span>
                    <input type="range" min={0} max={100} value={maxConf} onChange={e => setMaxConf(+e.target.value)}
                      style={{ width: 100 }} />
                  </div>
                </div>
              </div>
            )}

            {/* Filter chips */}
            {hasFilters && (
              <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginTop: 10 }}>
                {search && <span style={{ fontSize: 11, padding: "3px 10px", borderRadius: 100, background: "#e0f2fe", color: "#0369a1", fontWeight: 600 }}>🔍 "{search}"</span>}
                {status !== "all" && <span style={{ fontSize: 11, padding: "3px 10px", borderRadius: 100, background: "#dcfce7", color: "#15803d", fontWeight: 600 }}>Status: {status}</span>}
                {dateRange !== "all" && <span style={{ fontSize: 11, padding: "3px 10px", borderRadius: 100, background: "#ede9fe", color: "#5b21b6", fontWeight: 600 }}>📅 {dateRange}</span>}
                {(minConf > 0 || maxConf < 100) && <span style={{ fontSize: 11, padding: "3px 10px", borderRadius: 100, background: "#fef3c7", color: "#92400e", fontWeight: 600 }}>Conf: {minConf}-{maxConf}%</span>}
              </div>
            )}
          </div>

          {/* ── Bulk Actions ── */}
          {selected.length > 0 && (
            <div style={{ background: "var(--primary)", borderRadius: 10, padding: "10px 20px", marginBottom: 14, display: "flex", alignItems: "center", gap: 12, animation: "fadeIn .2s" }}>
              <span style={{ fontSize: 13, fontWeight: 600, color: "white" }}>{selected.length} cases selected</span>
              <button onClick={() => { exportCSV(); setSelected([]); }} style={{ padding: "6px 14px", background: "rgba(255,255,255,0.2)", color: "white", border: "1px solid rgba(255,255,255,0.3)", borderRadius: 6, fontSize: 12, cursor: "pointer" }}>Export Selected</button>
              <button onClick={() => setSelected([])} style={{ padding: "6px 14px", background: "rgba(255,255,255,0.1)", color: "white", border: "1px solid rgba(255,255,255,0.2)", borderRadius: 6, fontSize: 12, cursor: "pointer" }}>Clear Selection</button>
            </div>
          )}

          {/* ── Table ── */}
          <div className="card" style={{ overflow: "hidden", marginBottom: 16 }}>
            <div style={{ overflowX: "auto" }}>
              <table style={{ width: "100%", borderCollapse: "collapse" }}>
                <thead>
                  <tr style={{ background: "var(--surface2)", borderBottom: "1px solid var(--border)" }}>
                    <th style={{ padding: "12px 16px", width: 40 }}>
                      <input type="checkbox" checked={selected.length === cases.length && cases.length > 0} onChange={toggleAll} style={{ cursor: "pointer" }} />
                    </th>
                    {["Case ID","Disease","Confidence","Symptoms","Status","Priority","Date","Actions"].map(h => (
                      <th key={h} style={{ padding: "12px 14px", fontSize: 10, fontWeight: 700, color: "var(--text3)", textAlign: "left", textTransform: "uppercase", letterSpacing: 0.5, whiteSpace: "nowrap" }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {loading ? [...Array(5)].map((_, i) => (
                    <tr key={i} style={{ borderBottom: "1px solid var(--border)" }}>
                      {[...Array(9)].map((_, j) => (
                        <td key={j} style={{ padding: "14px 16px" }}><Skeleton h={14} w={j === 0 ? 80 : j === 1 ? 140 : 60} /></td>
                      ))}
                    </tr>
                  )) : cases.length === 0 ? (
                    <tr><td colSpan={9}>
                      <div style={{ padding: "48px 32px", textAlign: "center" }}>
                        <div style={{ fontSize: 40, marginBottom: 12 }}>🔍</div>
                        <div style={{ fontFamily: "Syne, sans-serif", fontWeight: 700, fontSize: 16, color: "var(--text)", marginBottom: 8 }}>No Cases Found</div>
                        <div style={{ fontSize: 13, color: "var(--text2)", marginBottom: 16 }}>
                          {hasFilters ? "Try adjusting your filters" : "No cases in database yet"}
                        </div>
                        {hasFilters && <button onClick={clearFilters} style={{ padding: "10px 20px", background: "var(--primary)", color: "white", border: "none", borderRadius: 8, cursor: "pointer", fontWeight: 600 }}>Clear Filters</button>}
                      </div>
                    </td></tr>
                  ) : cases.map((c, i) => (
                    <tr key={c.id} className="row-hover" style={{ borderBottom: "1px solid var(--border)", background: selected.includes(c.id) ? "var(--primary-light)" : "transparent", transition: "background .15s" }}>
                      <td style={{ padding: "12px 16px" }}>
                        <input type="checkbox" checked={selected.includes(c.id)} onChange={() => toggleSelect(c.id)} onClick={e => e.stopPropagation()} style={{ cursor: "pointer" }} />
                      </td>
                      <td style={{ padding: "12px 14px" }} onClick={() => setModalCaseId(c.id)}>
                        <span style={{ fontSize: 12, fontWeight: 700, color: "var(--primary)", fontFamily: "monospace" }}>{c.case_id}</span>
                      </td>
                      <td style={{ padding: "12px 14px" }} onClick={() => setModalCaseId(c.id)}>
                        <div style={{ fontSize: 13, fontWeight: 600, color: "var(--text)", maxWidth: 180 }}>{c.disease}</div>
                        {c.orpha_code && <div style={{ fontSize: 10, color: "var(--text3)", fontFamily: "monospace" }}>{c.orpha_code}</div>}
                      </td>
                      <td style={{ padding: "12px 14px" }} onClick={() => setModalCaseId(c.id)}>
                        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                          <div style={{ width: 56, height: 5, background: "var(--surface2)", borderRadius: 3 }}>
                            <div style={{ height: "100%", width: `${c.confidence}%`, background: c.confidence >= 70 ? "#16a34a" : c.confidence >= 40 ? "#f59e0b" : "#ef4444", borderRadius: 3 }} />
                          </div>
                          <span style={{ fontSize: 12, fontWeight: 700, color: c.confidence >= 70 ? "#16a34a" : c.confidence >= 40 ? "#f59e0b" : "#ef4444" }}>{c.confidence}%</span>
                        </div>
                      </td>
                      <td style={{ padding: "12px 14px" }} onClick={() => setModalCaseId(c.id)}>
                        <div style={{ display: "flex", flexWrap: "wrap", gap: 4, maxWidth: 160 }}>
                          {c.symptoms.slice(0, 2).map(s => (
                            <span key={s} style={{ fontSize: 10, padding: "2px 6px", borderRadius: 4, background: "var(--surface2)", color: "var(--text2)" }}>{s}</span>
                          ))}
                          {c.symptoms.length > 2 && <span style={{ fontSize: 10, color: "var(--text3)" }}>+{c.symptoms.length - 2}</span>}
                        </div>
                      </td>
                      <td style={{ padding: "12px 14px" }} onClick={() => setModalCaseId(c.id)}>
                        <StatusBadge status={c.status} />
                      </td>
                      <td style={{ padding: "12px 14px" }} onClick={() => setModalCaseId(c.id)}>
                        <PriorityBadge priority={c.priority} />
                      </td>
                      <td style={{ padding: "12px 14px", fontSize: 12, color: "var(--text3)" }} onClick={() => setModalCaseId(c.id)}>
                        {c.date}
                      </td>
                      <td style={{ padding: "12px 14px" }}>
                        <div style={{ display: "flex", gap: 4 }}>
                          <button className="action-btn" onClick={() => setModalCaseId(c.id)} title="View Details">👁</button>
                          {c.status !== "approved" && (
                            <button className="action-btn" title="Approve"
                              style={{ color: "#16a34a", borderColor: "#86efac", background: "#f0fdf4" }}
                              onClick={async () => {
                                const res  = await fetch(`${API}/cases/history/${c.id}/status`, { method: "PUT", headers: { ...headers, "Content-Type": "application/json" }, body: JSON.stringify({ status: "approved" }) });
                                const data = await res.json();
                                if (data.success) { toast.success("Approved!"); fetchCases(); fetchStats(); }
                              }}>✅</button>
                          )}
                          <button className="action-btn" title="Delete"
                            style={{ color: "#ef4444", borderColor: "#fca5a5", background: "#fff1f2" }}
                            onClick={() => setDelConfirm(c.id)}>🗑</button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            <div style={{ padding: "12px 20px", borderTop: "1px solid var(--border)", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <span style={{ fontSize: 13, color: "var(--text2)" }}>
                Showing {Math.min((page-1)*10+1, total)}–{Math.min(page*10, total)} of {total} cases
              </span>
              <div style={{ display: "flex", gap: 6 }}>
                <button onClick={() => setPage(1)} disabled={page === 1} style={{ padding: "5px 10px", borderRadius: 6, border: "1px solid var(--border)", background: "var(--surface)", fontSize: 12, cursor: page===1?"not-allowed":"pointer", opacity: page===1?0.4:1, color: "var(--text)" }}>«</button>
                <button onClick={() => setPage(p => Math.max(1, p-1))} disabled={page===1} style={{ padding: "5px 12px", borderRadius: 6, border: "1px solid var(--border)", background: "var(--surface)", fontSize: 12, cursor: page===1?"not-allowed":"pointer", opacity: page===1?0.4:1, color: "var(--text)" }}>‹ Prev</button>
                {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                  const p = Math.min(Math.max(page - 2, 1) + i, totalPages);
                  return (
                    <button key={p} onClick={() => setPage(p)} style={{ padding: "5px 10px", borderRadius: 6, border: page===p ? "1px solid var(--primary)" : "1px solid var(--border)", background: page===p ? "var(--primary)" : "var(--surface)", color: page===p ? "white" : "var(--text)", fontSize: 12, cursor: "pointer", fontWeight: page===p?700:400, minWidth: 34 }}>
                      {p}
                    </button>
                  );
                })}
                <button onClick={() => setPage(p => Math.min(totalPages, p+1))} disabled={page===totalPages} style={{ padding: "5px 12px", borderRadius: 6, border: "1px solid var(--border)", background: "var(--surface)", fontSize: 12, cursor: page===totalPages?"not-allowed":"pointer", opacity: page===totalPages?0.4:1, color: "var(--text)" }}>Next ›</button>
                <button onClick={() => setPage(totalPages)} disabled={page===totalPages} style={{ padding: "5px 10px", borderRadius: 6, border: "1px solid var(--border)", background: "var(--surface)", fontSize: 12, cursor: page===totalPages?"not-allowed":"pointer", opacity: page===totalPages?0.4:1, color: "var(--text)" }}>»</button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ── Delete Confirmation ── */}
      {delConfirm && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.5)", zIndex: 1001, display: "flex", alignItems: "center", justifyContent: "center" }}>
          <div style={{ background: "var(--surface)", borderRadius: 16, padding: 28, width: 360, boxShadow: "0 20px 50px rgba(0,0,0,0.2)" }}>
            <div style={{ fontSize: 32, textAlign: "center", marginBottom: 12 }}>🗑️</div>
            <div style={{ fontFamily: "Syne, sans-serif", fontWeight: 700, fontSize: 18, color: "var(--text)", textAlign: "center", marginBottom: 8 }}>Delete Case?</div>
            <div style={{ fontSize: 13, color: "var(--text2)", textAlign: "center", marginBottom: 24 }}>This action cannot be undone. All diagnosis data will be permanently deleted.</div>
            <div style={{ display: "flex", gap: 10 }}>
              <button onClick={() => setDelConfirm(null)} style={{ flex: 1, padding: 12, background: "var(--surface2)", border: "1px solid var(--border)", borderRadius: 10, fontSize: 14, cursor: "pointer", color: "var(--text2)", fontWeight: 500 }}>Cancel</button>
              <button onClick={() => handleDelete(delConfirm)} style={{ flex: 1, padding: 12, background: "#ef4444", color: "white", border: "none", borderRadius: 10, fontSize: 14, cursor: "pointer", fontWeight: 700 }}>Delete</button>
            </div>
          </div>
        </div>
      )}

      {/* ── Case Detail Modal ── */}
      {modalCaseId && (
        <CaseModal
          caseId={modalCaseId}
          token={token}
          onClose={() => setModalCaseId(null)}
          onStatusChange={() => { fetchCases(); fetchStats(); }}
        />
      )}
    </div>
  );
}
