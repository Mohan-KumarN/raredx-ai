import { useState, useEffect, useCallback, useRef } from "react";
import { useNavigate } from "react-router-dom";
import Sidebar from "../components/Sidebar";
import Topbar from "../components/Topbar";
import {
  BarChart, Bar, XAxis, YAxis, Tooltip,
  ResponsiveContainer, CartesianGrid
} from "recharts";

const API = "http://localhost:8000";

const Skeleton = ({ w="100%", h=16, r=6 }) => (
  <div style={{ width:w, height:h, borderRadius:r, background:"linear-gradient(90deg,#f1f5f9 25%,#e2e8f0 50%,#f1f5f9 75%)", backgroundSize:"200% 100%", animation:"shimmer 1.5s infinite" }} />
);

function AnimatedNum({ value, suffix="" }) {
  const [d, setD] = useState(0);
  useEffect(() => {
    const t = parseFloat(value)||0;
    const steps=30, step=t/steps;
    let n=0, c=0;
    const timer=setInterval(()=>{n++;c+=step;if(n>=steps){setD(t);clearInterval(timer);}else setD(parseFloat(c.toFixed(1)));},25);
    return ()=>clearInterval(timer);
  },[value]);
  return <span>{d}{suffix}</span>;
}

const STATUS_CFG = {
  online:   {bg:"#dcfce7",color:"#15803d",dot:"#16a34a",label:"Online",   pulse:true  },
  active:   {bg:"#e0f2fe",color:"#0369a1",dot:"#0ea5e9",label:"Active",   pulse:true  },
  idle:     {bg:"#f1f5f9",color:"#475569",dot:"#94a3b8",label:"Idle",     pulse:false },
  busy:     {bg:"#fef3c7",color:"#92400e",dot:"#f59e0b",label:"Busy",     pulse:true  },
  offline:  {bg:"#fee2e2",color:"#991b1b",dot:"#ef4444",label:"Offline",  pulse:false },
  degraded: {bg:"#fae8ff",color:"#6b21a8",dot:"#a855f7",label:"Degraded", pulse:false },
};

function StatusPill({ status, size="sm" }) {
  const s = STATUS_CFG[status] || STATUS_CFG.idle;
  return (
    <span style={{ display:"inline-flex", alignItems:"center", gap:5, padding:size==="lg"?"5px 14px":"3px 10px", borderRadius:100, background:s.bg, color:s.color, fontSize:size==="lg"?12:11, fontWeight:700 }}>
      <div style={{ width:size==="lg"?8:6, height:size==="lg"?8:6, borderRadius:"50%", background:s.dot, animation:s.pulse?"pulse2 1.5s infinite":"none" }} />
      {s.label}
    </span>
  );
}

// ── Agent Detail Modal ────────────────────────────────────────────
function AgentModal({ agentName, onClose, token }) {
  const [detail,  setDetail]  = useState(null);
  const [loading, setLoading] = useState(true);
  const [tab,     setTab]     = useState("performance");
  const headers = { Authorization:`Bearer ${token}` };

  useEffect(() => {
    fetch(`${API}/agents/registry/${agentName}/detail`, { headers })
      .then(r=>r.json())
      .then(d=>{ setDetail(d); setLoading(false); })
      .catch(()=>setLoading(false));
  }, [agentName]);

  const TABS = ["performance","activity","configuration"];

  return (
    <div style={{ position:"fixed", inset:0, background:"rgba(0,0,0,0.5)", zIndex:1000, display:"flex", alignItems:"center", justifyContent:"center", padding:20, backdropFilter:"blur(4px)" }}
      onClick={e=>e.target===e.currentTarget&&onClose()}>
      <div style={{ background:"var(--surface)", borderRadius:20, width:"min(880px,95vw)", maxHeight:"88vh", overflow:"hidden", display:"flex", flexDirection:"column", boxShadow:"0 25px 60px rgba(0,0,0,0.2)" }}>

        {/* Header */}
        <div style={{ padding:"20px 28px", borderBottom:"1px solid var(--border)", display:"flex", justifyContent:"space-between", alignItems:"center" }}>
          {loading ? <Skeleton w={300} h={28} /> : (
            <div style={{ display:"flex", gap:14, alignItems:"center" }}>
              <div style={{ width:52, height:52, borderRadius:14, background:detail?.bg, display:"flex", alignItems:"center", justifyContent:"center", fontSize:26, border:`1px solid ${detail?.color}30` }}>
                {detail?.icon}
              </div>
              <div>
                <div style={{ fontFamily:"Syne, sans-serif", fontWeight:800, fontSize:20, color:"var(--text)" }}>{detail?.name}</div>
                <div style={{ display:"flex", gap:8, marginTop:5, flexWrap:"wrap" }}>
                  <span style={{ fontSize:11, padding:"2px 8px", borderRadius:4, background:detail?.bg, color:detail?.color, fontWeight:700 }}>{detail?.specialty}</span>
                  <span style={{ fontSize:11, padding:"2px 8px", borderRadius:4, background:"var(--surface2)", color:"var(--text3)", fontWeight:600 }}>Weight: {detail?.weight}×</span>
                  <span style={{ fontSize:11, padding:"2px 8px", borderRadius:4, background:"#e0f2fe", color:"#0369a1", fontWeight:600 }}>{detail?.model} {detail?.version}</span>
                </div>
              </div>
            </div>
          )}
          <button onClick={onClose} style={{ width:32, height:32, borderRadius:8, border:"1px solid var(--border)", background:"var(--surface2)", cursor:"pointer", fontSize:16, display:"flex", alignItems:"center", justifyContent:"center" }}>✕</button>
        </div>

        {/* Tabs */}
        <div style={{ display:"flex", borderBottom:"1px solid var(--border)", padding:"0 28px" }}>
          {TABS.map(t=>(
            <button key={t} onClick={()=>setTab(t)}
              style={{ padding:"12px 20px", border:"none", background:"transparent", cursor:"pointer", fontSize:13, fontWeight:tab===t?700:400, color:tab===t?"var(--primary)":"var(--text2)", borderBottom:tab===t?"2px solid var(--primary)":"2px solid transparent", textTransform:"capitalize" }}>
              {t}
            </button>
          ))}
        </div>

        <div style={{ flex:1, overflowY:"auto", padding:"24px 28px" }}>
          {loading ? (
            <div style={{ display:"flex", flexDirection:"column", gap:12 }}>
              {[...Array(4)].map((_,i)=><Skeleton key={i} h={20} w={`${80-i*10}%`}/>)}
            </div>
          ) : !detail ? (
            <div style={{ textAlign:"center", padding:40, color:"var(--text3)" }}>Failed to load agent data</div>
          ) : (
            <>
              {/* ── PERFORMANCE TAB ── */}
              {tab==="performance" && (
                <div>
                  {/* Stats */}
                  <div style={{ display:"grid", gridTemplateColumns:"repeat(4,1fr)", gap:12, marginBottom:24 }}>
                    {[
                      {label:"Total Cases",    value:detail.total_cases,    suffix:"",   color:detail.color },
                      {label:"Avg Confidence", value:detail.avg_confidence, suffix:"%",  color:detail.avg_confidence>=70?"#16a34a":detail.avg_confidence>=40?"#f59e0b":"#ef4444"},
                      {label:"Success Rate",   value:detail.success_rate,   suffix:"%",  color:detail.success_rate>=70?"#16a34a":detail.success_rate>=40?"#f59e0b":"#ef4444"},
                      {label:"Latency",        value:detail.latency,        isStr:true,  color:"var(--text)"},
                    ].map(stat=>(
                      <div key={stat.label} style={{ background:"var(--surface2)", borderRadius:10, padding:"14px 16px" }}>
                        <div style={{ fontSize:10, color:"var(--text3)", fontWeight:600, textTransform:"uppercase", letterSpacing:0.5, marginBottom:6 }}>{stat.label}</div>
                        <div style={{ fontFamily:"Syne, sans-serif", fontWeight:800, fontSize:24, color:stat.color }}>
                          {stat.isStr ? stat.value : <AnimatedNum value={stat.value} suffix={stat.suffix}/>}
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* 7-day Chart */}
                  <div style={{ marginBottom:24 }}>
                    <div style={{ fontWeight:700, fontSize:14, color:"var(--text)", marginBottom:14 }}>7-Day Case History</div>
                    {!detail.has_data ? (
                      <div style={{ padding:32, textAlign:"center", background:"var(--surface2)", borderRadius:10, color:"var(--text3)" }}>
                        No data yet — submit cases to see chart
                      </div>
                    ) : (
                      <ResponsiveContainer width="100%" height={160}>
                        <BarChart data={detail.weekly_chart}>
                          <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false}/>
                          <XAxis dataKey="day" tick={{fontSize:11,fill:"#94a3b8"}} axisLine={false} tickLine={false}/>
                          <YAxis tick={{fontSize:11,fill:"#94a3b8"}} axisLine={false} tickLine={false}/>
                          <Tooltip contentStyle={{borderRadius:10,border:"1px solid #e2e8f0",fontSize:11}}/>
                          <Bar dataKey="cases" fill={detail.color} radius={[4,4,0,0]} maxBarSize={32}/>
                        </BarChart>
                      </ResponsiveContainer>
                    )}
                  </div>

                  {/* Top Diseases */}
                  {detail.top_diseases.length > 0 && (
                    <div>
                      <div style={{ fontWeight:700, fontSize:14, color:"var(--text)", marginBottom:12 }}>Top Diagnosed Conditions</div>
                      {detail.top_diseases.map((d,i)=>(
                        <div key={i} style={{ display:"flex", justifyContent:"space-between", alignItems:"center", padding:"8px 12px", background:"var(--surface2)", borderRadius:8, marginBottom:6 }}>
                          <div style={{ display:"flex", alignItems:"center", gap:10 }}>
                            <div style={{ width:24, height:24, borderRadius:6, background:detail.bg, display:"flex", alignItems:"center", justifyContent:"center", fontSize:12, fontWeight:700, color:detail.color }}>#{i+1}</div>
                            <span style={{ fontSize:13, color:"var(--text)", fontWeight:500 }}>{d.disease}</span>
                          </div>
                          <span style={{ fontSize:12, fontWeight:700, color:detail.color }}>{d.count} case{d.count!==1?"s":""}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* ── ACTIVITY TAB ── */}
              {tab==="activity" && (
                <div>
                  <div style={{ fontWeight:700, fontSize:14, color:"var(--text)", marginBottom:16 }}>Recent Analysis Activity</div>
                  {detail.activity.length===0 ? (
                    <div style={{ padding:40, textAlign:"center", background:"var(--surface2)", borderRadius:12, color:"var(--text3)" }}>
                      <div style={{ fontSize:32, marginBottom:8 }}>💤</div>
                      <div style={{ fontWeight:600 }}>No activity yet</div>
                      <div style={{ fontSize:13, marginTop:4 }}>Submit cases to see this agent's activity</div>
                    </div>
                  ) : detail.activity.map((a,i)=>(
                    <div key={i} style={{ padding:"12px 16px", background:"var(--surface2)", borderRadius:10, marginBottom:8, border:"1px solid var(--border)", display:"flex", justifyContent:"space-between", alignItems:"flex-start" }}>
                      <div style={{ flex:1 }}>
                        <div style={{ display:"flex", gap:8, alignItems:"center", marginBottom:4 }}>
                          <span style={{ fontSize:11, fontFamily:"monospace", color:"var(--primary)", fontWeight:700 }}>{a.case_id}</span>
                          {a.correct===true && <span style={{ fontSize:10, padding:"1px 6px", borderRadius:4, background:"#dcfce7", color:"#15803d", fontWeight:700 }}>✓ Correct</span>}
                          {a.correct===false && <span style={{ fontSize:10, padding:"1px 6px", borderRadius:4, background:"#fee2e2", color:"#991b1b", fontWeight:700 }}>✗ Incorrect</span>}
                        </div>
                        <div style={{ fontSize:13, fontWeight:600, color:"var(--text)", marginBottom:2 }}>{a.disease}</div>
                        <div style={{ fontSize:11, color:"var(--text3)" }}>{a.date}</div>
                      </div>
                      <div style={{ textAlign:"right", flexShrink:0 }}>
                        <div style={{ fontSize:16, fontWeight:700, color:a.confidence>=70?"#16a34a":a.confidence>=40?"#f59e0b":"#ef4444" }}>{a.confidence}%</div>
                        <div style={{ fontSize:11, color:"var(--text3)" }}>{a.timestamp}</div>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* ── CONFIGURATION TAB ── */}
              {tab==="configuration" && (
                <div>
                  <div style={{ fontWeight:700, fontSize:14, color:"var(--text)", marginBottom:16 }}>Agent Configuration</div>
                  <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:16, marginBottom:20 }}>
                    {[
                      {label:"Agent Name",   value:detail.name},
                      {label:"Specialty",    value:detail.specialty},
                      {label:"AI Model",     value:`${detail.model} ${detail.version}`},
                      {label:"Weight",       value:`${detail.weight}×`},
                      {label:"Status",       value:detail.ollama_online?"Online":"Offline"},
                      {label:"Latency",      value:detail.latency},
                    ].map(item=>(
                      <div key={item.label} style={{ background:"var(--surface2)", borderRadius:10, padding:"12px 16px" }}>
                        <div style={{ fontSize:10, color:"var(--text3)", fontWeight:600, textTransform:"uppercase", letterSpacing:0.5, marginBottom:4 }}>{item.label}</div>
                        <div style={{ fontSize:14, fontWeight:600, color:"var(--text)" }}>{item.value}</div>
                      </div>
                    ))}
                  </div>

                  <div style={{ marginBottom:16 }}>
                    <div style={{ fontWeight:600, fontSize:13, color:"var(--text)", marginBottom:8 }}>Core Focus Areas</div>
                    <div style={{ display:"flex", flexWrap:"wrap", gap:6 }}>
                      {detail.focus.map(f=>(
                        <span key={f} style={{ fontSize:12, padding:"4px 12px", borderRadius:100, background:detail.bg, color:detail.color, fontWeight:500, border:`1px solid ${detail.color}30` }}>{f}</span>
                      ))}
                    </div>
                  </div>

                  <div style={{ background:"var(--surface2)", borderRadius:12, padding:16 }}>
                    <div style={{ fontWeight:600, fontSize:13, color:"var(--text)", marginBottom:8 }}>System Prompt Preview</div>
                    <div style={{ fontSize:12, color:"var(--text2)", lineHeight:1.7, fontFamily:"monospace", background:"var(--bg)", padding:12, borderRadius:8, border:"1px solid var(--border)" }}>
                      {detail.system_prompt_preview}
                    </div>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}

// ── Main AgentsPage ───────────────────────────────────────────────
export default function AgentsPage() {
  const navigate  = useNavigate();
  const token     = localStorage.getItem("token");
  const headers   = { Authorization:`Bearer ${token}` };

  const [metrics,    setMetrics]    = useState(null);
  const [agents,     setAgents]     = useState([]);
  const [activity,   setActivity]   = useState([]);
  const [health,     setHealth]     = useState(null);
  const [loading,    setLoading]    = useState(true);
  const [filter,     setFilter]     = useState("all");
  const filterRef = useRef("all");
  const [modalAgent, setModalAgent] = useState(null);
  const [lastUpdate, setLastUpdate] = useState(new Date());

  const fetchAll = useCallback(async (f) => {
    const activeFilter = f !== undefined ? f : filterRef.current;
    try {
      const [m, a, act, h] = await Promise.all([
        fetch(`${API}/agents/registry/metrics`,                          { headers }).then(r => r.json()),
        fetch(`${API}/agents/registry?status_filter=${activeFilter}`,    { headers }).then(r => r.json()),
        fetch(`${API}/agents/registry/activity`,                         { headers }).then(r => r.json()),
        fetch(`${API}/agents/registry/health`,                           { headers }).then(r => r.json()),
      ]);
      setMetrics(m);
      setAgents(a.agents || []);
      setActivity(act.events || []);
      setHealth(h);
      setLastUpdate(new Date());
    } catch(e) { console.error(e); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => {
    fetchAll(filter);
    const t = setInterval(() => fetchAll(filter), 30000);
    return () => clearInterval(t);
  }, [filter]);

  const metricCards = [
    { icon:"🤖", label:"Active Agents",    value:metrics?.active_agents   ||0, suffix:"",  color:"#16a34a", bg:"#dcfce7", sub:`of ${metrics?.total_agents||6} total` },
    { icon:"📊", label:"Total Queries",    value:metrics?.total_queries   ||0, suffix:"",  color:"#0ea5e9", bg:"#e0f2fe", sub:`${metrics?.queries_24h||0} last 24h` },
    { icon:"🎯", label:"Avg Accuracy",     value:metrics?.avg_accuracy    ||0, suffix:"%", color:"#8b5cf6", bg:"#ede9fe", sub:`${metrics?.total_feedback||0} verified` },
    { icon:"⚡", label:"Compute Load",     value:metrics?.compute_load    ||0, suffix:"%", color:"#f59e0b", bg:"#fef3c7", sub:metrics?.ollama_latency||"N/A" },
  ];

  const FILTERS = ["all","online","idle","busy","offline"];

  return (
    <div style={{ display:"flex", minHeight:"100vh", background:"var(--bg)" }}>
      <style>{`
        @keyframes shimmer{0%{background-position:200% 0}100%{background-position:-200% 0}}
        @keyframes pulse2{0%,100%{opacity:1;transform:scale(1)}50%{opacity:0.6;transform:scale(0.85)}}
        @keyframes fadeIn{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}
        .agent-card{transition:all .2s;cursor:pointer}
        .agent-card:hover{transform:translateY(-3px);box-shadow:0 12px 28px rgba(0,0,0,0.1)}
      `}</style>

      <Sidebar />
      <div style={{ marginLeft:"var(--sidebar-w)", flex:1, display:"flex", flexDirection:"column" }}>
        <Topbar title="AI Agents" actions={
          <button className="btn-primary" onClick={()=>navigate("/new-case")}>+ New Case</button>
        }/>

        <div style={{ padding:"24px 28px", flex:1 }}>

          {/* ── Header ── */}
          <div style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-start", marginBottom:24 }}>
            <div>
              <h1 style={{ fontFamily:"Syne, sans-serif", fontWeight:800, fontSize:26, color:"var(--text)", marginBottom:4 }}>
                Diagnostic Intelligence Registry
              </h1>
              <p style={{ fontSize:13, color:"var(--text2)" }}>
                Real-time agent monitoring · Last updated {lastUpdate.toLocaleTimeString()}
              </p>
            </div>
            <div style={{ display:"flex", gap:8, alignItems:"center" }}>
              {/* System Health */}
              {health && (
                <div style={{ display:"flex", gap:6 }}>
                  {[
                    {label:"LLaMA3",   ok:health.ollama?.status==="online"},
                    {label:"Database", ok:health.database?.status==="online"},
                    {label:"ChromaDB", ok:health.chromadb?.status==="online"},
                  ].map(s=>(
                    <div key={s.label} style={{ display:"flex", alignItems:"center", gap:5, padding:"5px 10px", borderRadius:100, background:"var(--surface)", border:"1px solid var(--border)", fontSize:11, fontWeight:500, color:"var(--text2)" }}>
                      <div style={{ width:6, height:6, borderRadius:"50%", background:s.ok?"#16a34a":"#ef4444" }}/>
                      {s.label}
                    </div>
                  ))}
                </div>
              )}
              <button onClick={() => fetchAll(filter)} style={{ padding:"8px 16px", borderRadius:8, border:"1px solid var(--border)", background:"var(--surface)", fontSize:12, cursor:"pointer", color:"var(--text2)", fontWeight:500 }}>
                ↻ Refresh
              </button>
            </div>
          </div>

          {/* ── Metric Cards ── */}
          <div style={{ display:"grid", gridTemplateColumns:"repeat(4,1fr)", gap:14, marginBottom:24 }}>
            {metricCards.map((c,i)=>(
              <div key={i} className="card" style={{ padding:20, animation:`fadeIn .4s ease ${i*0.05}s both`, transition:"transform .2s" }}
                onMouseEnter={e=>e.currentTarget.style.transform="translateY(-2px)"}
                onMouseLeave={e=>e.currentTarget.style.transform="none"}>
                <div style={{ width:42, height:42, borderRadius:10, background:c.bg, display:"flex", alignItems:"center", justifyContent:"center", fontSize:20, marginBottom:12 }}>{c.icon}</div>
                {loading ? <Skeleton h={30} w="60%" r={4}/> : (
                  <div style={{ fontFamily:"Syne, sans-serif", fontWeight:800, fontSize:30, color:c.color }}>
                    <AnimatedNum value={c.value} suffix={c.suffix}/>
                  </div>
                )}
                <div style={{ fontSize:12, fontWeight:600, color:"var(--text)", marginTop:4 }}>{c.label}</div>
                <div style={{ fontSize:11, color:"var(--text3)", marginTop:2 }}>{c.sub}</div>
              </div>
            ))}
          </div>

          <div style={{ display:"grid", gridTemplateColumns:"1.6fr 1fr", gap:16, marginBottom:20 }}>

            {/* ── Left: Agent Cards ── */}
            <div>
              {/* Filter */}
              <div style={{ display:"flex", gap:8, marginBottom:16, flexWrap:"wrap" }}>
                {FILTERS.map(f=>(
                  <button key={f} onClick={() => { setFilter(f); fetchAll(f); }}
                    style={{ padding:"7px 16px", borderRadius:100, border:"1px solid var(--border)", background:filter===f?"var(--primary)":"var(--surface)", color:filter===f?"white":"var(--text2)", fontSize:12, cursor:"pointer", fontWeight:filter===f?700:400, textTransform:"capitalize" }}>
                    {f==="all"?"All Agents":f}
                  </button>
                ))}
              </div>

              {/* Agents Grid */}
              <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:14 }}>
                {loading ? [...Array(6)].map((_,i)=>(
                  <div key={i} className="card" style={{ padding:20 }}><Skeleton h={120} r={8}/></div>
                )) : agents.length===0 ? (
                  <div style={{ gridColumn:"1/-1", padding:40, textAlign:"center", background:"var(--surface)", borderRadius:14, border:"1px solid var(--border)" }}>
                    <div style={{ fontSize:40, marginBottom:12 }}>🤖</div>
                    <div style={{ fontWeight:700, fontSize:16, color:"var(--text)", marginBottom:8 }}>No Agents Found</div>
                    <div style={{ fontSize:13, color:"var(--text2)" }}>Try changing the filter or check Ollama status</div>
                  </div>
                ) : agents.map((agent,i)=>(
                  <div key={i} className="card agent-card" style={{ padding:20, border:`1px solid ${agent.color}20`, animation:`fadeIn .4s ease ${i*0.05}s both`, position:"relative", overflow:"hidden" }}
                    onClick={()=>setModalAgent(agent.name)}>

                    {/* Background accent */}
                    <div style={{ position:"absolute", top:0, right:0, width:70, height:70, background:agent.color, opacity:0.05, borderRadius:"0 0 0 70px" }}/>

                    {/* Top row */}
                    <div style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-start", marginBottom:14 }}>
                      <div style={{ display:"flex", gap:10, alignItems:"center" }}>
                        <div style={{ width:44, height:44, borderRadius:12, background:agent.bg, display:"flex", alignItems:"center", justifyContent:"center", fontSize:22, border:`1px solid ${agent.color}20` }}>
                          {agent.icon}
                        </div>
                        <div>
                          <div style={{ fontSize:14, fontWeight:700, color:"var(--text)" }}>{agent.name}</div>
                          <div style={{ fontSize:11, color:"var(--text3)", marginTop:1 }}>{agent.specialty}</div>
                        </div>
                      </div>
                      <StatusPill status={agent.status}/>
                    </div>

                    {/* Stats */}
                    {!agent.has_data ? (
                      <div style={{ fontSize:12, color:"var(--text3)", textAlign:"center", padding:"8px 0", background:"var(--surface2)", borderRadius:8 }}>
                        No cases processed yet
                      </div>
                    ) : (
                      <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr 1fr", gap:6, marginBottom:12 }}>
                        {[
                          {label:"Cases",   value:agent.total_cases,    color:agent.color},
                          {label:"Conf",    value:`${agent.avg_confidence}%`, color:agent.avg_confidence>=70?"#16a34a":agent.avg_confidence>=40?"#f59e0b":"#ef4444"},
                          {label:"Weight",  value:`${agent.weight}×`,   color:"#8b5cf6"},
                        ].map(stat=>(
                          <div key={stat.label} style={{ background:"var(--surface2)", borderRadius:6, padding:"6px 8px" }}>
                            <div style={{ fontSize:9, color:"var(--text3)", fontWeight:600, textTransform:"uppercase", letterSpacing:0.5 }}>{stat.label}</div>
                            <div style={{ fontSize:14, fontWeight:700, color:stat.color, marginTop:1 }}>{stat.value}</div>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Confidence bar */}
                    {agent.has_data && (
                      <div style={{ marginBottom:10 }}>
                        <div style={{ height:5, background:"var(--surface2)", borderRadius:3 }}>
                          <div style={{ height:"100%", width:`${agent.avg_confidence}%`, background:agent.avg_confidence>=70?"#16a34a":agent.avg_confidence>=40?"#f59e0b":"#ef4444", borderRadius:3, transition:"width 1s" }}/>
                        </div>
                      </div>
                    )}

                    {/* Bottom row */}
                    <div style={{ display:"flex", justifyContent:"space-between", fontSize:11, color:"var(--text3)" }}>
                      <span>{agent.last_active}</span>
                      <span style={{ color:agent.color, fontWeight:600 }}>View Details →</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* ── Right: Activity + Health ── */}
            <div style={{ display:"flex", flexDirection:"column", gap:16 }}>

              {/* Ollama Health */}
              <div className="card" style={{ padding:20 }}>
                <div style={{ fontWeight:700, fontSize:14, color:"var(--text)", marginBottom:14 }}>LLaMA3 Engine Status</div>
                {health ? (
                  <>
                    <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", padding:"12px 16px", background:health.ollama?.status==="online"?"#f0fdf4":"#fff1f2", borderRadius:10, border:`1px solid ${health.ollama?.status==="online"?"#86efac":"#fca5a5"}`, marginBottom:10 }}>
                      <div style={{ display:"flex", alignItems:"center", gap:10 }}>
                        <span style={{ fontSize:20 }}>🦙</span>
                        <div>
                          <div style={{ fontSize:13, fontWeight:700, color:"var(--text)" }}>LLaMA3 Model</div>
                          <div style={{ fontSize:11, color:"var(--text3)" }}>{health.ollama?.llama3?"llama3 loaded":"Model not found"}</div>
                        </div>
                      </div>
                      <div style={{ textAlign:"right" }}>
                        <StatusPill status={health.ollama?.status==="online"?"online":"offline"}/>
                        <div style={{ fontSize:11, color:"var(--text3)", marginTop:4 }}>{health.ollama?.latency}</div>
                      </div>
                    </div>
                    <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:8 }}>
                      {[
                        {label:"Database",  status:health.database?.status, icon:"💾"},
                        {label:"ChromaDB",  status:health.chromadb?.status, icon:"🔮"},
                        {label:"Agents",    status:health.agents?.status,   icon:"🤖"},
                        {label:"Overall",   status:health.overall==="operational"?"online":"degraded", icon:"🌐"},
                      ].map(s=>(
                        <div key={s.label} style={{ display:"flex", alignItems:"center", gap:8, padding:"8px 12px", background:"var(--surface2)", borderRadius:8 }}>
                          <span style={{ fontSize:14 }}>{s.icon}</span>
                          <div style={{ flex:1 }}>
                            <div style={{ fontSize:11, color:"var(--text3)", fontWeight:600 }}>{s.label}</div>
                          </div>
                          <StatusPill status={s.status==="online"?"online":s.status==="operational"?"online":"offline"}/>
                        </div>
                      ))}
                    </div>
                    <div style={{ fontSize:11, color:"var(--text3)", marginTop:10, textAlign:"center" }}>{health.checked_at}</div>
                  </>
                ) : <Skeleton h={120}/>}
              </div>

              {/* Activity Feed */}
              <div className="card" style={{ padding:20, flex:1 }}>
                <div style={{ fontWeight:700, fontSize:14, color:"var(--text)", marginBottom:14 }}>Live Activity Feed</div>
                <div style={{ display:"flex", flexDirection:"column", gap:0, maxHeight:360, overflowY:"auto" }}>
                  {activity.length===0 ? (
                    <div style={{ padding:24, textAlign:"center", color:"var(--text3)" }}>
                      <div style={{ fontSize:28, marginBottom:8 }}>💤</div>
                      <div style={{ fontWeight:600 }}>No activity yet</div>
                      <div style={{ fontSize:12, marginTop:4 }}>Analyze cases to see activity</div>
                    </div>
                  ) : activity.map((ev,i)=>(
                    <div key={i} style={{ display:"flex", gap:10, padding:"10px 0", borderBottom:i<activity.length-1?"1px solid var(--border)":"none", alignItems:"flex-start" }}>
                      <div style={{ width:30, height:30, borderRadius:8, background:"var(--surface2)", display:"flex", alignItems:"center", justifyContent:"center", fontSize:14, flexShrink:0 }}>
                        {ev.icon}
                      </div>
                      <div style={{ flex:1, minWidth:0 }}>
                        <div style={{ fontSize:12, color:"var(--text)", fontWeight:500, lineHeight:1.4, marginBottom:2 }}>{ev.message}</div>
                        <div style={{ display:"flex", gap:8 }}>
                          {ev.case_id && <span style={{ fontSize:10, color:"var(--primary)", fontFamily:"monospace", fontWeight:700 }}>{ev.case_id}</span>}
                          <span style={{ fontSize:10, color:"var(--text3)" }}>{ev.datetime}</span>
                        </div>
                      </div>
                      <span style={{ fontSize:10, color:"var(--text3)", flexShrink:0 }}>{ev.timestamp}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* ── Performance Overview Bar Chart ── */}
          {!loading && agents.some(a=>a.has_data) && (
            <div className="card" style={{ padding:24 }}>
              <div style={{ fontWeight:700, fontSize:15, color:"var(--text)", marginBottom:4 }}>Agent Performance Comparison</div>
              <div style={{ fontSize:12, color:"var(--text2)", marginBottom:20 }}>Real cases processed per agent from agent_outputs table</div>
              <ResponsiveContainer width="100%" height={160}>
                <BarChart data={agents.filter(a=>a.has_data).map(a=>({ name:a.name, cases:a.total_cases, confidence:a.avg_confidence }))}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false}/>
                  <XAxis dataKey="name" tick={{fontSize:11,fill:"#94a3b8"}} axisLine={false} tickLine={false}/>
                  <YAxis tick={{fontSize:11,fill:"#94a3b8"}} axisLine={false} tickLine={false}/>
                  <Tooltip contentStyle={{borderRadius:10,border:"1px solid #e2e8f0",fontSize:11}}/>
                  <Bar dataKey="cases" fill="#16a34a" radius={[6,6,0,0]} maxBarSize={48} name="Cases"/>
                  <Bar dataKey="confidence" fill="#8b5cf6" radius={[6,6,0,0]} maxBarSize={48} name="Avg Conf %"/>
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}

        </div>
      </div>

      {/* ── Agent Detail Modal ── */}
      {modalAgent && (
        <AgentModal
          agentName={modalAgent}
          token={token}
          onClose={()=>setModalAgent(null)}
        />
      )}
    </div>
  );
}

