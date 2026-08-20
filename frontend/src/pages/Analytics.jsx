import { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import Sidebar from "../components/Sidebar";
import Topbar from "../components/Topbar";
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer,
  LineChart, Line, CartesianGrid, PieChart, Pie, Cell
} from "recharts";

const API = "http://localhost:8000";

const Skeleton = ({ w = "100%", h = 16, r = 6 }) => (
  <div style={{ width: w, height: h, borderRadius: r, background: "linear-gradient(90deg,#f1f5f9 25%,#e2e8f0 50%,#f1f5f9 75%)", backgroundSize: "200% 100%", animation: "shimmer 1.5s infinite" }} />
);

function AnimatedNumber({ value, suffix = "", decimals = 0 }) {
  const [display, setDisplay] = useState(0);
  useEffect(() => {
    const target = parseFloat(value) || 0;
    const steps  = 40;
    const step   = target / steps;
    let count    = 0;
    let current  = 0;
    const t = setInterval(() => {
      count++;
      current += step;
      if (count >= steps) { setDisplay(target); clearInterval(t); }
      else setDisplay(parseFloat(current.toFixed(decimals)));
    }, 25);
    return () => clearInterval(t);
  }, [value]);
  return <span>{display}{suffix}</span>;
}

const STATUS_MAP = {
  online:   { bg: "#dcfce7", color: "#15803d", dot: "#16a34a", label: "Online"   },
  busy:     { bg: "#fef3c7", color: "#92400e", dot: "#f59e0b", label: "Busy"     },
  degraded: { bg: "#fee2e2", color: "#991b1b", dot: "#ef4444", label: "Degraded" },
  offline:  { bg: "#f1f5f9", color: "#64748b", dot: "#94a3b8", label: "Offline"  },
  no_data:  { bg: "#ede9fe", color: "#5b21b6", dot: "#8b5cf6", label: "No Data"  },
};

function StatusPill({ status }) {
  const s = STATUS_MAP[status] || STATUS_MAP.no_data;
  return (
    <span style={{ display: "inline-flex", alignItems: "center", gap: 5, padding: "3px 10px", borderRadius: 100, background: s.bg, color: s.color, fontSize: 11, fontWeight: 700 }}>
      <div style={{ width: 6, height: 6, borderRadius: "50%", background: s.dot }} />{s.label}
    </span>
  );
}

const INSIGHT_STYLES = {
  success:  { bg: "#f0fdf4", border: "#86efac", icon_bg: "#dcfce7", title_color: "#15803d" },
  warning:  { bg: "#fefce8", border: "#fde68a", icon_bg: "#fef3c7", title_color: "#92400e" },
  critical: { bg: "#fff1f2", border: "#fca5a5", icon_bg: "#fee2e2", title_color: "#991b1b" },
  info:     { bg: "#f0f9ff", border: "#bae6fd", icon_bg: "#e0f2fe", title_color: "#0369a1" },
};

const RANGES = ["7d","30d","90d","1yr"];
const RANGE_LABELS = { "7d":"Last 7 Days","30d":"Last 30 Days","90d":"Last 90 Days","1yr":"Last Year" };

export default function Analytics() {
  const navigate = useNavigate();
  const token    = localStorage.getItem("token");
  const headers  = { Authorization: `Bearer ${token}` };

  const [range,        setRange]        = useState("30d");
  const [overview,     setOverview]     = useState(null);
  const [trends,       setTrends]       = useState(null);
  const [specialties,  setSpecialties]  = useState(null);
  const [agentData,    setAgentData]    = useState(null);
  const [insights,     setInsights]     = useState(null);
  const [loading,      setLoading]      = useState(true);
  const [chartTab,     setChartTab]     = useState("cases");
  const [lastRefresh,  setLastRefresh]  = useState(new Date());

  const fetchAll = useCallback(async (r) => {
    setLoading(true);
    try {
      const [ov, tr, sp, ag, ins] = await Promise.all([
        fetch(`${API}/analytics/overview?range=${r}`,    { headers }).then(x => x.json()),
        fetch(`${API}/analytics/trends?range=${r}`,      { headers }).then(x => x.json()),
        fetch(`${API}/analytics/specialties?range=${r}`, { headers }).then(x => x.json()),
        fetch(`${API}/analytics/agents?range=${r}`,      { headers }).then(x => x.json()),
        fetch(`${API}/analytics/insights?range=${r}`,    { headers }).then(x => x.json()),
      ]);
      setOverview(ov);
      setTrends(tr);
      setSpecialties(sp);
      setAgentData(ag);
      setInsights(ins);
      setLastRefresh(new Date());
    } catch (e) {
      console.error("Analytics fetch error:", e);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAll(range);
    const t = setInterval(() => fetchAll(range), 30000);
    return () => clearInterval(t);
  }, [range, fetchAll]);

  const noData = !loading && overview && !overview.has_data;

  const overviewCards = [
    {
      icon: "🎯", label: "System Accuracy",
      value: overview?.system_accuracy || 0, suffix: "%", decimals: 1,
      color: "#16a34a", bg: "#dcfce7",
      sub: overview?.total_feedback > 0 ? `${overview.total_feedback} verified cases` : "No feedback yet",
    },
    {
      icon: "✅", label: "Cases Resolved",
      value: overview?.cases_resolved || 0, suffix: "", decimals: 0,
      color: "#0ea5e9", bg: "#e0f2fe",
      sub: `of ${overview?.total_cases || 0} total cases`,
    },
    {
      icon: "⚡", label: "Avg Time to Diagnosis",
      value: overview?.avg_time || "N/A", isString: true,
      color: "#f59e0b", bg: "#fef3c7",
      sub: "Processing time per analysis",
    },
    {
      icon: "🤖", label: "Agent Efficiency",
      value: overview?.agent_efficiency || 0, suffix: "%", decimals: 1,
      color: "#8b5cf6", bg: "#ede9fe",
      sub: "Cases with full agent participation",
    },
  ];

  return (
    <div style={{ display: "flex", minHeight: "100vh", background: "var(--bg)" }}>
      <style>{`
        @keyframes shimmer{0%{background-position:200% 0}100%{background-position:-200% 0}}
        @keyframes fadeIn{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}
        .range-btn{padding:8px 16px;border-radius:8px;border:1px solid var(--border);background:var(--surface);font-size:13px;cursor:pointer;font-weight:500;color:var(--text2);transition:all .2s}
        .range-btn.active{background:var(--primary);color:white;border-color:var(--primary);font-weight:700}
        .range-btn:hover:not(.active){border-color:var(--primary);color:var(--primary)}
      `}</style>

      <Sidebar />
      <div style={{ marginLeft: "var(--sidebar-w)", flex: 1, display: "flex", flexDirection: "column" }}>
        <Topbar title="Analytics" actions={
          <button className="btn-primary" onClick={() => navigate("/new-case")}>+ New Case</button>
        } />

        <div style={{ padding: "24px 28px", flex: 1 }}>

          {/* ── Header ── */}
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 24 }}>
            <div>
              <h1 style={{ fontFamily: "Syne, sans-serif", fontWeight: 800, fontSize: 26, color: "var(--text)", marginBottom: 4 }}>
                Diagnostics Analytics
              </h1>
              <p style={{ fontSize: 13, color: "var(--text2)" }}>
                Real-time metrics from PostgreSQL · Last refreshed {lastRefresh.toLocaleTimeString()}
              </p>
            </div>
            <div style={{ display: "flex", gap: 6 }}>
              {RANGES.map(r => (
                <button key={r} className={`range-btn${range === r ? " active" : ""}`}
                  onClick={() => setRange(r)}>
                  {RANGE_LABELS[r]}
                </button>
              ))}
            </div>
          </div>

          {/* ── No Data Banner ── */}
          {noData && (
            <div style={{ background: "#fef3c7", border: "1px solid #fcd34d", borderRadius: 12, padding: "16px 24px", marginBottom: 24, display: "flex", alignItems: "center", gap: 14 }}>
              <span style={{ fontSize: 28 }}>💡</span>
              <div>
                <div style={{ fontWeight: 700, fontSize: 14, color: "#92400e" }}>No Analytics Data Yet</div>
                <div style={{ fontSize: 13, color: "#92400e", marginTop: 2 }}>
                  Submit and analyze patient cases to see real analytics here. All metrics are calculated from actual database records.
                </div>
              </div>
              <button onClick={() => navigate("/new-case")} style={{ marginLeft: "auto", padding: "10px 20px", background: "#f59e0b", color: "white", border: "none", borderRadius: 8, fontWeight: 700, cursor: "pointer", whiteSpace: "nowrap" }}>
                + Start First Case
              </button>
            </div>
          )}

          {/* ── Overview Cards ── */}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: 14, marginBottom: 24 }}>
            {overviewCards.map((card, i) => (
              <div key={i} className="card" style={{ padding: 20, animation: `fadeIn .4s ease ${i*0.05}s both`, transition: "transform .2s" }}
                onMouseEnter={e => e.currentTarget.style.transform = "translateY(-2px)"}
                onMouseLeave={e => e.currentTarget.style.transform = "none"}>
                <div style={{ width: 42, height: 42, borderRadius: 10, background: card.bg, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 20, marginBottom: 14 }}>
                  {card.icon}
                </div>
                {loading ? <Skeleton h={32} w="60%" r={4} /> : (
                  <div style={{ fontFamily: "Syne, sans-serif", fontWeight: 800, fontSize: 32, color: card.color, marginBottom: 4 }}>
                    {card.isString ? (
                      <span>{card.value}</span>
                    ) : (
                      <AnimatedNumber value={card.value} suffix={card.suffix} decimals={card.decimals} />
                    )}
                  </div>
                )}
                <div style={{ fontSize: 13, fontWeight: 600, color: "var(--text)", marginBottom: 3 }}>{card.label}</div>
                <div style={{ fontSize: 11, color: "var(--text3)" }}>{card.sub}</div>
              </div>
            ))}
          </div>

          {/* ── Charts Row ── */}
          <div style={{ display: "grid", gridTemplateColumns: "1.8fr 1fr", gap: 16, marginBottom: 20 }}>

            {/* Trend Chart */}
            <div className="card" style={{ padding: 24 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
                <div>
                  <div style={{ fontWeight: 700, fontSize: 15, color: "var(--text)" }}>Diagnostic Trends</div>
                  <div style={{ fontSize: 12, color: "var(--text2)", marginTop: 2 }}>
                    Real case volume &amp; accuracy from database
                  </div>
                </div>
                <div style={{ display: "flex", gap: 6 }}>
                  {[["cases","Cases"],["accuracy","Accuracy %"]].map(([k,l]) => (
                    <button key={k} onClick={() => setChartTab(k)}
                      style={{ padding: "5px 12px", borderRadius: 8, border: chartTab === k ? "1px solid var(--primary)" : "1px solid var(--border)", background: chartTab === k ? "var(--primary-light)" : "var(--surface)", color: chartTab === k ? "var(--primary)" : "var(--text2)", fontSize: 12, cursor: "pointer", fontWeight: 500 }}>
                      {l}
                    </button>
                  ))}
                </div>
              </div>

              {loading ? <Skeleton h={200} /> : (
                !trends?.has_data ? (
                  <div style={{ height: 200, display: "flex", alignItems: "center", justifyContent: "center", flexDirection: "column", gap: 8 }}>
                    <div style={{ fontSize: 32 }}>📊</div>
                    <div style={{ fontSize: 13, color: "var(--text3)", fontWeight: 600 }}>No Data Available</div>
                    <div style={{ fontSize: 12, color: "var(--text3)" }}>Submit cases to see trend charts</div>
                  </div>
                ) : (
                  <ResponsiveContainer width="100%" height={200}>
                    <BarChart data={trends?.weekly || []}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
                      <XAxis dataKey="day" tick={{ fontSize: 12, fill: "#94a3b8" }} axisLine={false} tickLine={false} />
                      <YAxis tick={{ fontSize: 12, fill: "#94a3b8" }} axisLine={false} tickLine={false} />
                      <Tooltip contentStyle={{ borderRadius: 10, border: "1px solid #e2e8f0", fontSize: 12, boxShadow: "0 4px 12px rgba(0,0,0,0.08)" }} />
                      <Bar dataKey={chartTab === "cases" ? "cases" : "accuracy"}
                        fill={chartTab === "cases" ? "#16a34a" : "#0ea5e9"}
                        radius={[6,6,0,0]} maxBarSize={40} />
                    </BarChart>
                  </ResponsiveContainer>
                )
              )}
            </div>

            {/* Disease Distribution */}
            <div className="card" style={{ padding: 24 }}>
              <div style={{ fontWeight: 700, fontSize: 15, color: "var(--text)", marginBottom: 4 }}>Disease Categories</div>
              <div style={{ fontSize: 12, color: "var(--text2)", marginBottom: 16 }}>Real distribution from diagnoses</div>

              {loading ? <Skeleton h={180} /> : (
                !specialties?.has_data ? (
                  <div style={{ height: 180, display: "flex", alignItems: "center", justifyContent: "center", flexDirection: "column", gap: 8 }}>
                    <div style={{ fontSize: 28 }}>🧬</div>
                    <div style={{ fontSize: 12, color: "var(--text3)" }}>No diagnoses yet</div>
                  </div>
                ) : (
                  <>
                    <ResponsiveContainer width="100%" height={130}>
                      <PieChart>
                        <Pie data={specialties?.specialties || []} dataKey="count" nameKey="name"
                          cx="50%" cy="50%" innerRadius={35} outerRadius={60} paddingAngle={3}>
                          {(specialties?.specialties || []).map((s, i) => (
                            <Cell key={i} fill={s.color} />
                          ))}
                        </Pie>
                        <Tooltip formatter={(val, name) => [`${val} cases`, name]}
                          contentStyle={{ borderRadius: 10, border: "1px solid #e2e8f0", fontSize: 11 }} />
                      </PieChart>
                    </ResponsiveContainer>
                    <div style={{ display: "flex", flexDirection: "column", gap: 5, marginTop: 8 }}>
                      {(specialties?.specialties || []).map((s, i) => (
                        <div key={i} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: 11 }}>
                          <div style={{ display: "flex", alignItems: "center", gap: 6, color: "var(--text2)" }}>
                            <div style={{ width: 8, height: 8, borderRadius: "50%", background: s.color }} />
                            {s.name}
                          </div>
                          <div style={{ display: "flex", gap: 8 }}>
                            <span style={{ fontWeight: 700, color: "var(--text)" }}>{s.pct}%</span>
                            <span style={{ color: "var(--text3)" }}>({s.count})</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </>
                )
              )}
            </div>
          </div>

          {/* ── Volume by Specialty Bars ── */}
          {specialties?.has_data && (
            <div className="card" style={{ padding: 24, marginBottom: 20 }}>
              <div style={{ fontWeight: 700, fontSize: 15, color: "var(--text)", marginBottom: 4 }}>Volume by Disease Category</div>
              <div style={{ fontSize: 12, color: "var(--text2)", marginBottom: 20 }}>
                Case distribution across {specialties?.total || 0} total diagnoses
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
                {(specialties?.specialties || []).map((s, i) => (
                  <div key={i}>
                    <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6 }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                        <div style={{ width: 10, height: 10, borderRadius: "50%", background: s.color }} />
                        <span style={{ fontSize: 13, fontWeight: 600, color: "var(--text)" }}>{s.name}</span>
                      </div>
                      <div style={{ display: "flex", gap: 16, fontSize: 12 }}>
                        <span style={{ color: "var(--text3)" }}>{s.count} cases</span>
                        {s.accuracy > 0 && <span style={{ color: s.accuracy >= 70 ? "#16a34a" : "#f59e0b", fontWeight: 700 }}>{s.accuracy}% accurate</span>}
                        <span style={{ fontWeight: 700, color: "var(--text)" }}>{s.pct}%</span>
                      </div>
                    </div>
                    <div style={{ height: 8, background: "var(--surface2)", borderRadius: 4 }}>
                      <div style={{ height: "100%", width: `${s.pct}%`, background: s.color, borderRadius: 4, transition: "width 1s ease" }} />
                    </div>
                  </div>
                ))}
              </div>

              {/* Top Diseases */}
              {specialties?.top_diseases?.length > 0 && (
                <div style={{ marginTop: 20, paddingTop: 16, borderTop: "1px solid var(--border)" }}>
                  <div style={{ fontWeight: 600, fontSize: 13, color: "var(--text)", marginBottom: 12 }}>Top Diagnosed Conditions</div>
                  <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                    {(specialties?.top_diseases || []).map((d, i) => (
                      <div key={i} style={{ padding: "8px 14px", background: "var(--surface2)", borderRadius: 8, border: "1px solid var(--border)" }}>
                        <div style={{ fontSize: 13, fontWeight: 600, color: "var(--text)", marginBottom: 2 }}>{d.disease}</div>
                        <div style={{ fontSize: 11, color: "var(--text3)" }}>{d.count} cases · {d.pct}%</div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* ── AI Agent Performance ── */}
          <div className="card" style={{ padding: 24, marginBottom: 20 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
              <div>
                <div style={{ fontWeight: 700, fontSize: 15, color: "var(--text)" }}>AI Specialist Agent Performance</div>
                <div style={{ fontSize: 12, color: "var(--text2)", marginTop: 2 }}>
                  {agentData?.ollama_online ? "🟢 LLaMA3 Online" : "🔴 LLaMA3 Offline"} · Real metrics from agent_outputs table
                </div>
              </div>
            </div>

            {loading ? (
              <div style={{ display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: 14 }}>
                {[...Array(6)].map((_, i) => <Skeleton key={i} h={120} r={10} />)}
              </div>
            ) : (
              <div style={{ display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: 14 }}>
                {(agentData?.agents || []).map((agent, i) => (
                  <div key={i} style={{ padding: 18, background: "var(--surface2)", borderRadius: 12, border: `1px solid var(--border)`, transition: "all .2s", position: "relative", overflow: "hidden" }}
                    onMouseEnter={e => { e.currentTarget.style.borderColor = agent.color; e.currentTarget.style.transform = "translateY(-2px)"; }}
                    onMouseLeave={e => { e.currentTarget.style.borderColor = "var(--border)"; e.currentTarget.style.transform = "none"; }}>

                    <div style={{ position: "absolute", top: 0, right: 0, width: 60, height: 60, background: agent.color, opacity: 0.06, borderRadius: "0 0 0 60px" }} />

                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 12 }}>
                      <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
                        <div style={{ width: 40, height: 40, borderRadius: 10, background: `${agent.color}15`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 20, border: `1px solid ${agent.color}30` }}>
                          {agent.icon}
                        </div>
                        <div>
                          <div style={{ fontSize: 13, fontWeight: 700, color: "var(--text)" }}>{agent.name}</div>
                          <div style={{ fontSize: 10, color: "var(--text3)" }}>{agent.specialty}</div>
                        </div>
                      </div>
                      <StatusPill status={agent.status} />
                    </div>

                    {!agent.has_data ? (
                      <div style={{ fontSize: 12, color: "var(--text3)", textAlign: "center", padding: "8px 0" }}>
                        No cases processed yet
                      </div>
                    ) : (
                      <>
                        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, marginBottom: 12 }}>
                          {[
                            { label: "Cases",        value: agent.total_cases,  color: agent.color },
                            { label: "Success Rate", value: `${agent.success_rate}%`, color: agent.success_rate >= 70 ? "#16a34a" : agent.success_rate >= 40 ? "#f59e0b" : "#ef4444" },
                            { label: "Avg Conf",     value: `${agent.avg_conf}%`, color: "var(--text)" },
                            { label: "Weight",       value: `${agent.weight}×`,  color: "#8b5cf6" },
                          ].map(stat => (
                            <div key={stat.label} style={{ background: "var(--surface)", borderRadius: 6, padding: "6px 10px" }}>
                              <div style={{ fontSize: 9, color: "var(--text3)", fontWeight: 600, textTransform: "uppercase", letterSpacing: 0.5 }}>{stat.label}</div>
                              <div style={{ fontSize: 14, fontWeight: 700, color: stat.color, marginTop: 1 }}>{stat.value}</div>
                            </div>
                          ))}
                        </div>

                        {/* Success Rate Bar */}
                        <div>
                          <div style={{ display: "flex", justifyContent: "space-between", fontSize: 10, color: "var(--text3)", marginBottom: 4 }}>
                            <span>Success Rate</span>
                            <span style={{ fontWeight: 700, color: agent.success_rate >= 70 ? "#16a34a" : "#f59e0b" }}>{agent.success_rate}%</span>
                          </div>
                          <div style={{ height: 5, background: "var(--border)", borderRadius: 3 }}>
                            <div style={{ height: "100%", width: `${agent.success_rate}%`, background: agent.success_rate >= 70 ? "#16a34a" : agent.success_rate >= 40 ? "#f59e0b" : "#ef4444", borderRadius: 3, transition: "width 1s ease" }} />
                          </div>
                        </div>
                      </>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* ── AI Insights Panel ── */}
          <div className="card" style={{ padding: 24, marginBottom: 20 }}>
            <div style={{ fontWeight: 700, fontSize: 15, color: "var(--text)", marginBottom: 4 }}>
              Platform Intelligence
            </div>
            <div style={{ fontSize: 12, color: "var(--text2)", marginBottom: 20 }}>
              Backend-generated insights from real data · Auto-refreshes every 30s
            </div>

            {loading ? (
              <div style={{ display: "grid", gridTemplateColumns: "repeat(2,1fr)", gap: 12 }}>
                {[...Array(4)].map((_, i) => <Skeleton key={i} h={80} r={10} />)}
              </div>
            ) : (
              <div style={{ display: "grid", gridTemplateColumns: "repeat(2,1fr)", gap: 12 }}>
                {(insights?.insights || []).map((ins, i) => {
                  const s = INSIGHT_STYLES[ins.type] || INSIGHT_STYLES.info;
                  return (
                    <div key={i} style={{ padding: 16, background: s.bg, border: `1px solid ${s.border}`, borderRadius: 12, display: "flex", gap: 12, alignItems: "flex-start", animation: `fadeIn .4s ease ${i*0.08}s both` }}>
                      <div style={{ width: 36, height: 36, borderRadius: 8, background: s.icon_bg, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 18, flexShrink: 0 }}>
                        {ins.icon}
                      </div>
                      <div>
                        <div style={{ fontSize: 13, fontWeight: 700, color: s.title_color, marginBottom: 4 }}>{ins.title}</div>
                        <div style={{ fontSize: 12, color: "var(--text2)", lineHeight: 1.5 }}>{ins.message}</div>
                        {ins.value !== undefined && ins.value > 0 && (
                          <div style={{ marginTop: 6, fontSize: 11, fontWeight: 700, color: s.title_color }}>
                            Value: {typeof ins.value === "number" ? `${ins.value}${ins.value <= 100 && ins.title.toLowerCase().includes("%") || ins.title.toLowerCase().includes("rate") || ins.title.toLowerCase().includes("accuracy") ? "%" : ""}` : ins.value}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* ── Additional Stats Row ── */}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: 14 }}>
            {[
              { icon:"📊", label:"Total in DB",      value: overview?.all_cases    || 0, color:"#16a34a", bg:"#dcfce7" },
              { icon:"⚠️", label:"Low Confidence",   value: `${overview?.flagged_pct || 0}%`, color:"#f59e0b", bg:"#fef3c7", isStr:true },
              { icon:"⏳", label:"Pending Review",    value: overview?.pending_review || 0, color:"#ef4444", bg:"#fee2e2" },
              { icon:"🔬", label:"HPO Terms Loaded",  value: 19389, color:"#8b5cf6", bg:"#ede9fe" },
            ].map((s, i) => (
              <div key={i} className="card" style={{ padding: 18 }}>
                <div style={{ width: 38, height: 38, borderRadius: 9, background: s.bg, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 17, marginBottom: 12 }}>{s.icon}</div>
                {loading ? <Skeleton h={24} w="50%" r={4} /> : (
                  <div style={{ fontFamily: "Syne, sans-serif", fontWeight: 800, fontSize: 24, color: s.color }}>
                    {s.isStr ? s.value : <AnimatedNumber value={s.value} />}
                  </div>
                )}
                <div style={{ fontSize: 12, color: "var(--text2)", marginTop: 4 }}>{s.label}</div>
              </div>
            ))}
          </div>

        </div>
      </div>
    </div>
  );
}
