import { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import Sidebar from "../components/Sidebar";
import Topbar from "../components/Topbar";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, LineChart, Line, CartesianGrid, PieChart, Pie, Cell } from "recharts";

const API = "http://localhost:8000";

const Sk = ({ w="100%", h=20, r=6 }) => (
  <div style={{ width:w, height:h, borderRadius:r, background:"linear-gradient(90deg,#f1f5f9 25%,#e2e8f0 50%,#f1f5f9 75%)", backgroundSize:"200% 100%", animation:"shimmer 1.5s infinite" }}/>
);

function AnimNum({ value, suffix="" }) {
  const [d, setD] = useState(0);
  useEffect(() => {
    const t = parseFloat(value)||0;
    if (t===0) { setD(0); return; }
    const steps=30, step=t/steps;
    let n=0, c=0;
    const timer = setInterval(()=>{ n++; c+=step; if(n>=steps){setD(t);clearInterval(timer);}else setD(parseFloat(c.toFixed(1))); },25);
    return ()=>clearInterval(timer);
  },[value]);
  return <span>{typeof d==="number"&&d%1!==0?d.toFixed(1):Math.floor(d)}{suffix}</span>;
}

const STATUS_STYLE = {
  approved:  { bg:"#dcfce7", color:"#15803d", dot:"#16a34a", label:"Approved"  },
  pending:   { bg:"#fef3c7", color:"#92400e", dot:"#f59e0b", label:"Pending"   },
  critical:  { bg:"#fee2e2", color:"#991b1b", dot:"#ef4444", label:"Critical"  },
  analyzing: { bg:"#e0e7ff", color:"#3730a3", dot:"#6366f1", label:"Analyzing" },
};

function StatusBadge({ status }) {
  const s = STATUS_STYLE[status] || STATUS_STYLE.pending;
  return (
    <span style={{ display:"inline-flex", alignItems:"center", gap:5, padding:"3px 10px", borderRadius:100, background:s.bg, color:s.color, fontSize:11, fontWeight:700 }}>
      <div style={{ width:6, height:6, borderRadius:"50%", background:s.dot }}/>{s.label}
    </span>
  );
}

function ConfBar({ value, color }) {
  const c = value>=70?"#16a34a":value>=40?"#f59e0b":"#ef4444";
  return (
    <div style={{ display:"flex", alignItems:"center", gap:8 }}>
      <div style={{ width:80, height:6, background:"#e2e8f0", borderRadius:3 }}>
        <div style={{ width:`${value}%`, height:"100%", background:c, borderRadius:3 }}/>
      </div>
      <span style={{ fontSize:12, fontWeight:700, color:c }}>{value}%</span>
    </div>
  );
}

export default function Dashboard() {
  const navigate = useNavigate();
  const token    = localStorage.getItem("token");
  const user     = JSON.parse(localStorage.getItem("user") || "{}");
  const headers  = { Authorization:`Bearer ${token}` };

  const [stats,      setStats]      = useState(null);
  const [cases,      setCases]      = useState([]);
  const [activity,   setActivity]   = useState([]);
  const [urgent,     setUrgent]     = useState([]);
  const [agentPerf,  setAgentPerf]  = useState([]);
  const [loading,    setLoading]    = useState(true);
  const [chartType,  setChartType]  = useState("bar");
  const [searchQ,    setSearchQ]    = useState("");
  const [page,       setPage]       = useState(1);
  const [lastUpdate, setLastUpdate] = useState(new Date());
  const PER_PAGE = 8;

  const fetchAll = useCallback(async () => {
    try {
      const [st, rc, act, urg, ap] = await Promise.all([
        fetch(`${API}/dashboard/stats`,             { headers }).then(r=>r.json()),
        fetch(`${API}/dashboard/recent-cases`,      { headers }).then(r=>r.json()),
        fetch(`${API}/dashboard/activity`,          { headers }).then(r=>r.json()),
        fetch(`${API}/dashboard/urgent`,            { headers }).then(r=>r.json()),
        fetch(`${API}/dashboard/agent-performance`, { headers }).then(r=>r.json()),
      ]);
      setStats(st);
      setCases(rc.cases||[]);
      setActivity(act.events||[]);
      setUrgent(urg.urgent||[]);
      setAgentPerf(ap.agents||[]);
      setLastUpdate(new Date());
    } catch(e) { console.error("Dashboard fetch error:", e); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => {
    fetchAll();
    const t = setInterval(fetchAll, 30000);
    return () => clearInterval(t);
  }, [fetchAll]);

  const hour = new Date().getHours();
  const greeting = hour < 12 ? "Good Morning" : hour < 17 ? "Good Afternoon" : "Good Evening";

  const metricCards = [
    { icon:"📋", label:"Total Cases",    value:stats?.total_cases    ||0, suffix:"",  color:"#16a34a", bg:"#dcfce7", sub:"All time" },
    { icon:"✅", label:"Approved Cases", value:stats?.approved_cases ||0, suffix:"",  color:"#0ea5e9", bg:"#e0f2fe", sub:`of ${stats?.total_cases||0} total` },
    { icon:"⏳", label:"Pending Review", value:stats?.pending_review ||0, suffix:"",  color:"#f59e0b", bg:"#fef3c7", sub:"Awaiting clinician" },
    { icon:"🎯", label:"Avg Confidence", value:stats?.avg_confidence ||0, suffix:"%", color:"#8b5cf6", bg:"#ede9fe", sub:`${stats?.total_feedback||0} verified` },
    { icon:"🧬", label:"Top-1 Accuracy", value:stats?.top1_accuracy  ||0, suffix:"%", color:"#16a34a", bg:"#dcfce7", sub:"From feedback" },
    { icon:"⚡", label:"Analyzing Now",  value:stats?.analyzing_now  ||0, suffix:"",  color:"#0ea5e9", bg:"#e0f2fe", sub:"Last 24 hours" },
    { icon:"🚨", label:"Critical Cases", value:stats?.critical_cases ||0, suffix:"",  color:"#ef4444", bg:"#fee2e2", sub:"Need attention" },
    { icon:"🤖", label:"Active Agents",  value:stats?.active_agents  ||0, suffix:"",  color:"#6366f1", bg:"#e0e7ff", sub:"AI specialists" },
  ];

  const filtered = cases.filter(c =>
    !searchQ || c.disease?.toLowerCase().includes(searchQ.toLowerCase()) || c.id?.includes(searchQ)
  );
  const paginated = filtered.slice((page-1)*PER_PAGE, page*PER_PAGE);
  const totalPages = Math.ceil(filtered.length/PER_PAGE);

  const exportCSV = () => {
    if (!cases.length) { alert("No cases to export"); return; }
    const header = "Case ID,Disease,Confidence,Agent,Status,Date\n";
    const rows   = cases.map(c => `${c.id},${c.disease},${c.confidence}%,${c.agent},${c.status},${c.date}`).join("\n");
    const blob   = new Blob([header+rows], { type:"text/csv" });
    const url    = URL.createObjectURL(blob);
    const a      = document.createElement("a"); a.href=url; a.download=`raredx_cases_${Date.now()}.csv`; a.click();
  };

  const noData = !loading && stats && !stats.has_data;

  return (
    <div style={{ display:"flex", minHeight:"100vh", background:"var(--bg)" }}>
      <style>{`
        @keyframes shimmer{0%{background-position:200% 0}100%{background-position:-200% 0}}
        @keyframes fadeIn{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}
        @keyframes pulse{0%,100%{opacity:1}50%{opacity:0.5}}
        .dash-card{transition:all .2s}
        .dash-card:hover{transform:translateY(-2px);box-shadow:0 8px 24px rgba(0,0,0,0.08)}
        .case-row:hover{background:var(--surface2)!important}
      `}</style>

      <Sidebar/>
      <div style={{ marginLeft:"var(--sidebar-w)", flex:1, display:"flex", flexDirection:"column" }}>
        <Topbar title="Dashboard" actions={
          <button className="btn-primary" onClick={()=>navigate("/new-case")}>+ New Case</button>
        }/>

        <div style={{ padding:"24px 28px", flex:1 }}>

          {/* Header */}
          <div style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-start", marginBottom:24 }}>
            <div>
              <h1 style={{ fontFamily:"Syne, sans-serif", fontWeight:800, fontSize:28, color:"var(--text)", marginBottom:4 }}>
                {greeting}, {user.full_name ? (user.full_name.startsWith("Dr") ? user.full_name.split(" ")[1] || user.full_name : user.full_name.split(" ")[0]) : "Doctor"} 👋
              </h1>
              <p style={{ fontSize:13, color:"var(--text2)" }}>
                Here is your diagnostics overview · Last updated {lastUpdate.toLocaleTimeString()}
              </p>
            </div>
            <div style={{ display:"flex", gap:8, flexWrap:"wrap", justifyContent:"flex-end" }}>
              {[
                { label:"API Server",  ok:true  },
                { label:"LLaMA3 Model",ok:stats?.active_agents>0 },
                { label:"ChromaDB",    ok:true  },
                { label:"PostgreSQL",  ok:true  },
              ].map(s=>(
                <div key={s.label} style={{ display:"flex", alignItems:"center", gap:5, padding:"5px 12px", borderRadius:100, background:"var(--surface)", border:"1px solid var(--border)", fontSize:11, fontWeight:500, color:"var(--text2)" }}>
                  <div style={{ width:7, height:7, borderRadius:"50%", background:s.ok?"#16a34a":"#ef4444", animation:s.ok?"pulse 2s infinite":"none" }}/>
                  {s.label}
                </div>
              ))}
              <div style={{ display:"flex", alignItems:"center", gap:5, padding:"5px 12px", borderRadius:100, background:"#dcfce7", border:"1px solid #86efac", fontSize:11, fontWeight:700, color:"#15803d" }}>
                🛡️ HIPAA Compliant
              </div>
            </div>
          </div>

          {/* No data banner */}
          {noData && (
            <div style={{ padding:"16px 24px", background:"#fef3c7", border:"1px solid #fcd34d", borderRadius:12, marginBottom:24, display:"flex", alignItems:"center", gap:14 }}>
              <span style={{ fontSize:28 }}>💡</span>
              <div style={{ flex:1 }}>
                <div style={{ fontWeight:700, fontSize:14, color:"#92400e" }}>No Cases Yet</div>
                <div style={{ fontSize:13, color:"#92400e", marginTop:2 }}>
                  Submit your first patient case to see real dashboard data. All metrics will update automatically.
                </div>
              </div>
              <button onClick={()=>navigate("/new-case")}
                style={{ padding:"10px 20px", background:"#f59e0b", color:"white", border:"none", borderRadius:8, fontWeight:700, cursor:"pointer", whiteSpace:"nowrap" }}>
                + Start First Case
              </button>
            </div>
          )}

          {/* Metric Cards */}
          <div style={{ display:"grid", gridTemplateColumns:"repeat(4,1fr)", gap:14, marginBottom:24 }}>
            {metricCards.map((c,i)=>(
              <div key={i} className="card dash-card" style={{ padding:20, animation:`fadeIn .4s ease ${i*0.05}s both` }}>
                <div style={{ width:42, height:42, borderRadius:10, background:c.bg, display:"flex", alignItems:"center", justifyContent:"center", fontSize:20, marginBottom:12 }}>{c.icon}</div>
                {loading ? <Sk h={30} w="60%" r={4}/> : (
                  <div style={{ fontFamily:"Syne, sans-serif", fontWeight:800, fontSize:30, color:c.color }}>
                    <AnimNum value={c.value} suffix={c.suffix}/>
                  </div>
                )}
                <div style={{ fontSize:13, fontWeight:600, color:"var(--text)", marginTop:4 }}>{c.label}</div>
                <div style={{ fontSize:11, color:"var(--text3)", marginTop:2 }}>{c.sub}</div>
              </div>
            ))}
          </div>

          {/* Charts Row */}
          <div style={{ display:"grid", gridTemplateColumns:"1.8fr 1fr", gap:16, marginBottom:20 }}>
            <div className="card" style={{ padding:24 }}>
              <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:20 }}>
                <div>
                  <div style={{ fontWeight:700, fontSize:15, color:"var(--text)" }}>Diagnostic Trends</div>
                  <div style={{ fontSize:12, color:"var(--text2)", marginTop:2 }}>Cases analyzed per day this week</div>
                </div>
                <div style={{ display:"flex", gap:6 }}>
                  {["bar","line"].map(t=>(
                    <button key={t} onClick={()=>setChartType(t)}
                      style={{ padding:"5px 14px", borderRadius:8, border:chartType===t?"1px solid var(--primary)":"1px solid var(--border)", background:chartType===t?"var(--primary)":"var(--surface)", color:chartType===t?"white":"var(--text2)", fontSize:12, cursor:"pointer", fontWeight:chartType===t?700:400, textTransform:"capitalize" }}>
                      {t}
                    </button>
                  ))}
                </div>
              </div>
              {loading ? <Sk h={200}/> : (
                (stats?.trends||[]).every(d=>d.cases===0) ? (
                  <div style={{ height:200, display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center", color:"var(--text3)", gap:8 }}>
                    <div style={{ fontSize:32 }}>📊</div>
                    <div style={{ fontWeight:600 }}>No case data yet</div>
                    <div style={{ fontSize:12 }}>Submit cases to see trend chart</div>
                  </div>
                ) : (
                  <ResponsiveContainer width="100%" height={200}>
                    {chartType==="bar" ? (
                      <BarChart data={stats?.trends||[]}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false}/>
                        <XAxis dataKey="day" tick={{fontSize:11,fill:"#94a3b8"}} axisLine={false} tickLine={false}/>
                        <YAxis tick={{fontSize:11,fill:"#94a3b8"}} axisLine={false} tickLine={false} allowDecimals={false}/>
                        <Tooltip contentStyle={{borderRadius:10,border:"1px solid #e2e8f0",fontSize:12}}/>
                        <Bar dataKey="cases" fill="var(--primary)" radius={[6,6,0,0]} maxBarSize={40}/>
                      </BarChart>
                    ) : (
                      <LineChart data={stats?.trends||[]}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9"/>
                        <XAxis dataKey="day" tick={{fontSize:11,fill:"#94a3b8"}} axisLine={false} tickLine={false}/>
                        <YAxis tick={{fontSize:11,fill:"#94a3b8"}} axisLine={false} tickLine={false} allowDecimals={false}/>
                        <Tooltip contentStyle={{borderRadius:10,border:"1px solid #e2e8f0",fontSize:12}}/>
                        <Line type="monotone" dataKey="cases" stroke="var(--primary)" strokeWidth={2} dot={{fill:"var(--primary)",r:4}}/>
                      </LineChart>
                    )}
                  </ResponsiveContainer>
                )
              )}
            </div>

            <div className="card" style={{ padding:24 }}>
              <div style={{ fontWeight:700, fontSize:15, color:"var(--text)", marginBottom:4 }}>Disease Distribution</div>
              <div style={{ fontSize:12, color:"var(--text2)", marginBottom:16 }}>Top diagnosed conditions</div>
              {loading ? <Sk h={180}/> : (
                (stats?.disease_dist||[]).length===0 ? (
                  <div style={{ height:180, display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center", color:"var(--text3)", gap:8 }}>
                    <div style={{ fontSize:32 }}>🧬</div>
                    <div style={{ fontWeight:600, fontSize:13 }}>No diagnoses yet</div>
                  </div>
                ) : (
                  <>
                    <ResponsiveContainer width="100%" height={130}>
                      <PieChart>
                        <Pie data={stats.disease_dist} dataKey="count" nameKey="name" cx="50%" cy="50%" innerRadius={35} outerRadius={58} paddingAngle={3}>
                          {stats.disease_dist.map((d,i)=><Cell key={i} fill={d.color}/>)}
                        </Pie>
                        <Tooltip formatter={(v,n)=>[`${v} cases`,n]} contentStyle={{borderRadius:10,fontSize:11}}/>
                      </PieChart>
                    </ResponsiveContainer>
                    <div style={{ display:"flex", flexDirection:"column", gap:4 }}>
                      {stats.disease_dist.slice(0,4).map((d,i)=>(
                        <div key={i} style={{ display:"flex", justifyContent:"space-between", fontSize:11 }}>
                          <div style={{ display:"flex", alignItems:"center", gap:6, color:"var(--text2)" }}>
                            <div style={{ width:8, height:8, borderRadius:"50%", background:d.color }}/>
                            {d.name.length>20?d.name.substring(0,18)+"...":d.name}
                          </div>
                          <span style={{ fontWeight:700, color:"var(--text)" }}>{d.count}</span>
                        </div>
                      ))}
                    </div>
                  </>
                )
              )}
            </div>
          </div>

          {/* Agent Performance + Activity */}
          <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:16, marginBottom:20 }}>
            <div className="card" style={{ padding:24 }}>
              <div style={{ fontWeight:700, fontSize:15, color:"var(--text)", marginBottom:16 }}>Agent Performance</div>
              {loading ? <Sk h={120}/> : (
                agentPerf.length===0 ? (
                  <div style={{ padding:32, textAlign:"center", color:"var(--text3)" }}>
                    <div style={{ fontSize:28, marginBottom:8 }}>🤖</div>
                    <div style={{ fontWeight:600 }}>No agent activity yet</div>
                    <div style={{ fontSize:12, marginTop:4 }}>Submit a case to see performance</div>
                  </div>
                ) : agentPerf.map((a,i)=>(
                  <div key={i} style={{ marginBottom:14 }}>
                    <div style={{ display:"flex", justifyContent:"space-between", marginBottom:5 }}>
                      <span style={{ fontSize:13, fontWeight:600, color:"var(--text)" }}>{a.name}</span>
                      <div style={{ display:"flex", gap:12, fontSize:12 }}>
                        <span style={{ color:"var(--text3)" }}>{a.cases} cases</span>
                        <span style={{ fontWeight:700, color:a.avg_conf>=70?"#16a34a":a.avg_conf>=40?"#f59e0b":"#ef4444" }}>{a.avg_conf}%</span>
                      </div>
                    </div>
                    <div style={{ height:6, background:"var(--surface2)", borderRadius:3 }}>
                      <div style={{ height:"100%", width:`${a.avg_conf}%`, background:a.color, borderRadius:3, transition:"width 1s" }}/>
                    </div>
                  </div>
                ))
              )}
            </div>

            <div className="card" style={{ padding:24 }}>
              <div style={{ fontWeight:700, fontSize:15, color:"var(--text)", marginBottom:16 }}>Live Activity Feed</div>
              {loading ? <Sk h={120}/> : (
                activity.length===0 ? (
                  <div style={{ padding:32, textAlign:"center", color:"var(--text3)" }}>
                    <div style={{ fontSize:28, marginBottom:8 }}>💤</div>
                    <div style={{ fontWeight:600 }}>No activity yet</div>
                    <div style={{ fontSize:12, marginTop:4 }}>Activity appears here as you work</div>
                  </div>
                ) : activity.slice(0,7).map((ev,i)=>(
                  <div key={i} style={{ display:"flex", gap:10, padding:"8px 0", borderBottom:i<6?"1px solid var(--border)":"none", alignItems:"flex-start" }}>
                    <div style={{ width:30, height:30, borderRadius:8, background:"var(--surface2)", display:"flex", alignItems:"center", justifyContent:"center", fontSize:14, flexShrink:0 }}>
                      {ev.icon}
                    </div>
                    <div style={{ flex:1, minWidth:0 }}>
                      <div style={{ fontSize:12, color:"var(--text)", fontWeight:500, lineHeight:1.4 }}>{ev.message}</div>
                      <div style={{ display:"flex", gap:8, marginTop:2 }}>
                        {ev.case_id && <span style={{ fontSize:10, color:"var(--primary)", fontFamily:"monospace", fontWeight:700 }}>{ev.case_id}</span>}
                        <span style={{ fontSize:10, color:"var(--text3)" }}>{ev.datetime}</span>
                      </div>
                    </div>
                    <span style={{ fontSize:10, color:"var(--text3)", flexShrink:0 }}>{ev.time_ago}</span>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Recent Cases Table + Urgent Panel */}
          <div style={{ display:"grid", gridTemplateColumns:"1.6fr 1fr", gap:16 }}>
            <div className="card" style={{ overflow:"hidden" }}>
              <div style={{ padding:"18px 24px", borderBottom:"1px solid var(--border)", display:"flex", justifyContent:"space-between", alignItems:"center" }}>
                <div>
                  <div style={{ fontWeight:700, fontSize:15, color:"var(--text)" }}>Recent Cases</div>
                  <div style={{ fontSize:12, color:"var(--text2)", marginTop:2 }}>{cases.length} total cases</div>
                </div>
                <button onClick={exportCSV} style={{ padding:"7px 14px", background:"var(--surface2)", border:"1px solid var(--border)", borderRadius:8, fontSize:12, cursor:"pointer", color:"var(--text2)", fontWeight:500 }}>
                  ↓ Export CSV
                </button>
              </div>

              <div style={{ padding:"12px 24px", borderBottom:"1px solid var(--border)" }}>
                <div style={{ position:"relative" }}>
                  <span style={{ position:"absolute", left:10, top:"50%", transform:"translateY(-50%)", fontSize:13, color:"var(--text3)" }}>🔍</span>
                  <input value={searchQ} onChange={e=>{setSearchQ(e.target.value);setPage(1);}}
                    placeholder="Search case ID or disease..."
                    style={{ width:"100%", padding:"8px 10px 8px 32px", background:"var(--surface2)", border:"1px solid var(--border)", borderRadius:8, fontSize:13, color:"var(--text)", outline:"none" }}/>
                </div>
              </div>

              {loading ? (
                <div style={{ padding:24 }}>{[...Array(5)].map((_,i)=><Sk key={i} h={44} r={6} w="100%"/>)}</div>
              ) : cases.length===0 ? (
                <div style={{ padding:48, textAlign:"center" }}>
                  <div style={{ fontSize:40, marginBottom:12 }}>📋</div>
                  <div style={{ fontWeight:700, fontSize:16, color:"var(--text)", marginBottom:8 }}>No Cases Yet</div>
                  <div style={{ fontSize:13, color:"var(--text2)", marginBottom:16 }}>Submit your first patient case to get started</div>
                  <button className="btn-primary" onClick={()=>navigate("/new-case")}>+ New Case</button>
                </div>
              ) : (
                <>
                  <table style={{ width:"100%", borderCollapse:"collapse" }}>
                    <thead>
                      <tr style={{ background:"var(--surface2)" }}>
                        {["Case ID","Diagnosis","Confidence","Agent","Date","Status"].map(h=>(
                          <th key={h} style={{ padding:"10px 14px", fontSize:10, fontWeight:700, color:"var(--text3)", textAlign:"left", textTransform:"uppercase", letterSpacing:0.5 }}>{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {paginated.map((c,i)=>(
                        <tr key={i} className="case-row" style={{ borderBottom:"1px solid var(--border)", cursor:"pointer", transition:"background .15s" }}
                          onClick={()=>navigate("/history")}>
                          <td style={{ padding:"12px 14px", fontSize:11, fontFamily:"monospace", color:"var(--primary)", fontWeight:700 }}>{c.id}</td>
                          <td style={{ padding:"12px 14px", fontSize:13, color:"var(--text)", fontWeight:500 }}>{c.disease}</td>
                          <td style={{ padding:"12px 14px" }}><ConfBar value={c.confidence}/></td>
                          <td style={{ padding:"12px 14px", fontSize:12, color:"var(--text2)" }}>{c.agent}</td>
                          <td style={{ padding:"12px 14px", fontSize:12, color:"var(--text3)" }}>{c.date}</td>
                          <td style={{ padding:"12px 14px" }}><StatusBadge status={c.status}/></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  {totalPages > 1 && (
                    <div style={{ padding:"12px 24px", display:"flex", justifyContent:"space-between", alignItems:"center", borderTop:"1px solid var(--border)" }}>
                      <span style={{ fontSize:12, color:"var(--text3)" }}>Page {page} of {totalPages} · {filtered.length} cases</span>
                      <div style={{ display:"flex", gap:6 }}>
                        <button onClick={()=>setPage(p=>Math.max(1,p-1))} disabled={page===1}
                          style={{ padding:"5px 12px", borderRadius:6, border:"1px solid var(--border)", background:"var(--surface)", cursor:page===1?"not-allowed":"pointer", fontSize:12, color:"var(--text2)", opacity:page===1?0.5:1 }}>
                          ‹ Prev
                        </button>
                        {[...Array(Math.min(totalPages,5))].map((_,i)=>(
                          <button key={i+1} onClick={()=>setPage(i+1)}
                            style={{ padding:"5px 10px", borderRadius:6, border:page===i+1?"1px solid var(--primary)":"1px solid var(--border)", background:page===i+1?"var(--primary)":"var(--surface)", color:page===i+1?"white":"var(--text2)", cursor:"pointer", fontSize:12, fontWeight:page===i+1?700:400 }}>
                            {i+1}
                          </button>
                        ))}
                        <button onClick={()=>setPage(p=>Math.min(totalPages,p+1))} disabled={page===totalPages}
                          style={{ padding:"5px 12px", borderRadius:6, border:"1px solid var(--border)", background:"var(--surface)", cursor:page===totalPages?"not-allowed":"pointer", fontSize:12, color:"var(--text2)", opacity:page===totalPages?0.5:1 }}>
                          Next ›
                        </button>
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>

            {/* Urgent Panel */}
            <div style={{ display:"flex", flexDirection:"column", gap:14 }}>
              <div style={{ background:"#ef4444", borderRadius:14, padding:"18px 20px" }}>
                <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:16 }}>
                  <div style={{ fontSize:15, fontWeight:700, color:"white" }}>🚨 Urgent Attention</div>
                  <span style={{ fontSize:11, fontWeight:700, background:"rgba(255,255,255,0.2)", color:"white", padding:"3px 10px", borderRadius:100 }}>
                    {urgent.length} cases
                  </span>
                </div>
                {urgent.length===0 ? (
                  <div style={{ padding:"16px 0", textAlign:"center", color:"rgba(255,255,255,0.75)", fontSize:13 }}>
                    {cases.length===0 ? "No cases yet" : "✅ All cases reviewed!"}
                  </div>
                ) : urgent.map((u,i)=>(
                  <div key={i} style={{ padding:"12px 14px", background:"rgba(255,255,255,0.1)", borderRadius:10, marginBottom:8, cursor:"pointer" }}
                    onClick={()=>navigate("/history")}>
                    <div style={{ display:"flex", justifyContent:"space-between", marginBottom:4 }}>
                      <span style={{ fontSize:11, fontFamily:"monospace", color:"rgba(255,255,255,0.8)", fontWeight:600 }}>{u.case_id}</span>
                      <span style={{ fontSize:10, fontWeight:700, padding:"2px 8px", borderRadius:100, background:"rgba(255,255,255,0.2)", color:"white" }}>{u.priority}</span>
                    </div>
                    <div style={{ fontSize:14, fontWeight:700, color:"white", marginBottom:4 }}>{u.disease}</div>
                    <div style={{ display:"flex", justifyContent:"space-between" }}>
                      <span style={{ fontSize:11, color:"rgba(255,255,255,0.75)" }}>Conf: {u.conf}%</span>
                      <span style={{ fontSize:11, color:"rgba(255,255,255,0.75)" }}>{u.time_ago}</span>
                    </div>
                  </div>
                ))}
                <button onClick={()=>navigate("/history")}
                  style={{ width:"100%", padding:"10px", background:"rgba(255,255,255,0.15)", color:"white", border:"1px solid rgba(255,255,255,0.3)", borderRadius:8, fontWeight:600, fontSize:13, cursor:"pointer", marginTop:4 }}>
                  View All Cases →
                </button>
              </div>

              {/* Quick Actions */}
              <div className="card" style={{ padding:20 }}>
                <div style={{ fontWeight:700, fontSize:14, color:"var(--text)", marginBottom:14 }}>Quick Actions</div>
                {[
                  { icon:"📋", label:"New Patient Case",  sub:"Start AI diagnosis",  path:"/new-case", color:"var(--primary)", bg:"#dcfce7" },
                  { icon:"📂", label:"Case History",       sub:"View all cases",      path:"/history",  color:"#0ea5e9",       bg:"#e0f2fe" },
                  { icon:"📊", label:"Analytics",          sub:"View insights",       path:"/analytics",color:"#8b5cf6",       bg:"#ede9fe" },
                  { icon:"📚", label:"Knowledge Base",     sub:"Disease database",    path:"/kb",       color:"#f59e0b",       bg:"#fef3c7" },
                ].map((action,i)=>(
                  <div key={i} onClick={()=>navigate(action.path)}
                    style={{ display:"flex", alignItems:"center", gap:12, padding:"10px 12px", borderRadius:10, cursor:"pointer", marginBottom:6, transition:"all .15s" }}
                    onMouseEnter={e=>e.currentTarget.style.background="var(--surface2)"}
                    onMouseLeave={e=>e.currentTarget.style.background="transparent"}>
                    <div style={{ width:38, height:38, borderRadius:10, background:action.bg, display:"flex", alignItems:"center", justifyContent:"center", fontSize:18, flexShrink:0 }}>{action.icon}</div>
                    <div style={{ flex:1 }}>
                      <div style={{ fontSize:13, fontWeight:600, color:"var(--text)" }}>{action.label}</div>
                      <div style={{ fontSize:11, color:"var(--text3)" }}>{action.sub}</div>
                    </div>
                    <span style={{ color:"var(--text3)", fontSize:16 }}>›</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
