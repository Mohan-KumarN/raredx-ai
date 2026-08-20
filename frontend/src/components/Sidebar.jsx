import { useNavigate, useLocation } from "react-router-dom";
import { useState, useEffect } from "react";

const NAV = [
  {
    section: "MAIN MENU",
    items: [
      { path:"/dashboard", emoji:"📊", label:"Dashboard",     desc:"Overview & metrics"   },
      { path:"/new-case",  emoji:"➕", label:"New Case",      desc:"Start AI diagnosis"   },
      { path:"/history",   emoji:"📂", label:"Case History",  desc:"All patient cases"    },
    ],
  },
  {
    section: "INTELLIGENCE",
    items: [
      { path:"/analytics", emoji:"📈", label:"Analytics",     desc:"Real-time insights"   },
      { path:"/agents",    emoji:"🤖", label:"AI Agents",     desc:"Agent monitoring"     },
      { path:"/kb",        emoji:"📚", label:"Knowledge Base",desc:"Disease database"     },
    ],
  },
  {
    section: "SYSTEM",
    items: [
      { path:"/support",   emoji:"💬", label:"Support",       desc:"Help & FAQs"          },
      { path:"/settings",  emoji:"⚙️",  label:"Settings",      desc:"Account & prefs"      },
    ],
  },
];

export default function Sidebar() {
  const navigate   = useNavigate();
  const location   = useLocation();
  const user       = JSON.parse(localStorage.getItem("user") || "{}");
  const photo      = localStorage.getItem("profile_photo") || null;
  const initials   = (user.full_name || "D").split(" ").map(w => w[0]).join("").toUpperCase().slice(0,2);
  const [time,     setTime]     = useState(new Date());
  const [ollamaOk, setOllamaOk] = useState(false);

  useEffect(() => {
    const t = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    fetch("http://localhost:11434/api/tags", { signal: AbortSignal.timeout(2000) })
      .then(r => { if(r.ok) setOllamaOk(true); })
      .catch(() => {});
  }, []);

  const isActive = (path) => location.pathname === path;

  const STATUSES = [
    { label:"API Server", ok:true      },
    { label:"PostgreSQL", ok:true      },
    { label:"LLaMA3",     ok:ollamaOk  },
    { label:"ChromaDB",   ok:true      },
  ];

  return (
    <div style={{
      width:"var(--sidebar-w, 240px)",
      height:"100vh",
      position:"fixed",
      left:0, top:0,
      background:"var(--surface)",
      display:"flex",
      flexDirection:"column",
      zIndex:200,
      borderRight:"1px solid var(--border)",
      boxShadow:"2px 0 16px rgba(0,0,0,0.05)",
      overflowY:"auto",
      overflowX:"hidden",
    }}>
      <style>{`
        @keyframes sb-fade{from{opacity:0;transform:translateX(-5px)}to{opacity:1;transform:none}}
        @keyframes sb-blink{0%,100%{opacity:1}50%{opacity:0.3}}
        .sb-item{
          display:flex;align-items:center;gap:11px;
          padding:9px 12px;margin:1px 8px;
          border-radius:12px;cursor:pointer;
          transition:all .15s ease;
          border:1.5px solid transparent;
          position:relative;
          user-select:none;
        }
        .sb-item:hover{
          background:var(--surface2);
          transform:translateX(1px);
        }
        .sb-item.active{
          background:linear-gradient(135deg,rgba(22,163,74,0.1),rgba(22,163,74,0.05));
          border-color:rgba(22,163,74,0.25);
        }
      `}</style>

      {/* ── LOGO ─────────────────────────── */}
      <div style={{ padding:"16px 14px 12px", borderBottom:"1px solid var(--border)", flexShrink:0 }}>

        {/* Logo row */}
        <div style={{ display:"flex", alignItems:"center", gap:10, marginBottom:12 }}>
          <div style={{ width:42, height:42, borderRadius:13, background:"linear-gradient(135deg,#16a34a,#15803d)", display:"flex", alignItems:"center", justifyContent:"center", boxShadow:"0 4px 12px rgba(22,163,74,0.3)", flexShrink:0 }}>
            <span style={{ fontFamily:"Syne,sans-serif", fontWeight:900, fontSize:18, color:"white", letterSpacing:"-1px" }}>Rx</span>
          </div>
          <div style={{ display:"flex", flexDirection:"column" }}>
            <div style={{ fontFamily:"Syne,sans-serif", fontWeight:900, fontSize:20, color:"var(--text)", letterSpacing:"-0.5px", lineHeight:1.1 }}>
              Rare<span style={{ color:"#16a34a" }}>Dx</span>
            </div>
            <div style={{ fontSize:8, color:"var(--text3)", letterSpacing:"1.5px", textTransform:"uppercase", marginTop:1 }}>
              Diagnostics Suite
            </div>
          </div>
        </div>

        {/* Live clock */}
        <div style={{ display:"flex", alignItems:"center", gap:8, padding:"6px 12px", background:"var(--surface2)", borderRadius:100, border:"1px solid var(--border)" }}>
          <div style={{ width:7, height:7, borderRadius:"50%", background:"#16a34a", flexShrink:0, animation:"sb-blink 2s infinite", boxShadow:"0 0 5px rgba(22,163,74,0.5)" }}/>
          <span style={{ fontSize:11, color:"var(--text2)", fontFamily:"monospace", fontWeight:600 }}>
            {time.toLocaleTimeString("en-IN", { hour:"2-digit", minute:"2-digit", second:"2-digit" })}
          </span>
          <span style={{ marginLeft:"auto", fontSize:10, color:"var(--text3)" }}>
            {time.toLocaleDateString("en-IN", { day:"2-digit", month:"short" })}
          </span>
        </div>
      </div>

      {/* ── NAV ITEMS ────────────────────── */}
      <div style={{ flex:1, padding:"8px 0 6px", overflowY:"auto" }}>
        {NAV.map((group, gi) => (
          <div key={gi} style={{ marginBottom:6 }}>

            {/* Section header */}
            <div style={{ fontSize:9, fontWeight:800, color:"var(--text3)", letterSpacing:"2px", textTransform:"uppercase", padding:"10px 20px 4px" }}>
              {group.section}
            </div>

            {group.items.map((item, ii) => {
              const active = isActive(item.path);
              return (
                <div key={ii}
                  className={`sb-item${active?" active":""}`}
                  onClick={() => navigate(item.path)}
                  style={{ animation:`sb-fade .25s ease ${ii*0.05}s both` }}>

                  {/* Icon box */}
                  <div style={{
                    width:34, height:34,
                    borderRadius:9,
                    background: active
                      ? "linear-gradient(135deg,#16a34a,#15803d)"
                      : "var(--surface2)",
                    border: active ? "none" : "1px solid var(--border)",
                    display:"flex", alignItems:"center", justifyContent:"center",
                    fontSize:16, flexShrink:0,
                    transition:"all .15s",
                    boxShadow: active ? "0 3px 8px rgba(22,163,74,0.3)" : "none",
                  }}>
                    <span style={{ filter: active ? "grayscale(1) brightness(10)" : "none" }}>
                      {item.emoji}
                    </span>
                  </div>

                  {/* Label + desc */}
                  <div style={{ flex:1, minWidth:0 }}>
                    <div style={{ fontSize:13, fontWeight:active?700:500, color:active?"#16a34a":"var(--text)", overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap", lineHeight:1.2 }}>
                      {item.label}
                    </div>
                    <div style={{ fontSize:10, color:active?"#86efac":"var(--text3)", marginTop:1, overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap" }}>
                      {item.desc}
                    </div>
                  </div>

                  {/* Active dot */}
                  {active && (
                    <div style={{ width:7, height:7, borderRadius:"50%", background:"#16a34a", flexShrink:0, boxShadow:"0 0 7px rgba(22,163,74,0.6)", animation:"sb-blink 2s infinite" }}/>
                  )}

                  {/* Left bar */}
                  {active && (
                    <div style={{ position:"absolute", left:-8, top:"50%", transform:"translateY(-50%)", width:3, height:22, background:"#16a34a", borderRadius:"0 3px 3px 0" }}/>
                  )}
                </div>
              );
            })}
          </div>
        ))}
      </div>

      {/* ── SYSTEM STATUS ────────────────── */}
      <div style={{ margin:"0 10px 10px", padding:"12px 14px", background:"var(--surface2)", borderRadius:14, border:"1px solid var(--border)", flexShrink:0 }}>
        <div style={{ fontSize:9, fontWeight:800, color:"var(--text3)", letterSpacing:"2px", textTransform:"uppercase", marginBottom:9 }}>
          System Status
        </div>
        {STATUSES.map((s, i) => (
          <div key={i} style={{ display:"flex", alignItems:"center", justifyContent:"space-between", marginBottom:i<STATUSES.length-1?7:0 }}>
            <div style={{ display:"flex", alignItems:"center", gap:7 }}>
              <div style={{ width:6, height:6, borderRadius:"50%", background:s.ok?"#16a34a":"#ef4444", animation:s.ok?`sb-blink 2s infinite`:"none", animationDelay:`${i*0.4}s`, flexShrink:0 }}/>
              <span style={{ fontSize:11, color:"var(--text2)", fontWeight:500 }}>{s.label}</span>
            </div>
            <span style={{ fontSize:10, fontWeight:700, color:s.ok?"#16a34a":"#ef4444", padding:"1px 8px", borderRadius:100, background:s.ok?"rgba(22,163,74,0.08)":"rgba(239,68,68,0.08)" }}>
              {s.ok?"Online":"Offline"}
            </span>
          </div>
        ))}
      </div>

      {/* ── USER CARD ────────────────────── */}
      <div style={{ padding:"8px 10px 14px", borderTop:"1px solid var(--border)", flexShrink:0 }}>

        {/* Profile */}
        <div
          onClick={() => navigate("/settings")}
          style={{ display:"flex", alignItems:"center", gap:10, padding:"10px 12px", borderRadius:12, cursor:"pointer", background:"var(--surface2)", border:"1px solid var(--border)", marginBottom:8, transition:"all .2s" }}
          onMouseEnter={e => { e.currentTarget.style.background="rgba(22,163,74,0.07)"; e.currentTarget.style.borderColor="rgba(22,163,74,0.25)"; }}
          onMouseLeave={e => { e.currentTarget.style.background="var(--surface2)"; e.currentTarget.style.borderColor="var(--border)"; }}>

          {/* Avatar */}
          <div style={{ width:38, height:38, borderRadius:10, background:"linear-gradient(135deg,#16a34a,#15803d)", overflow:"hidden", display:"flex", alignItems:"center", justifyContent:"center", flexShrink:0, border:"2px solid rgba(22,163,74,0.25)", boxShadow:"0 2px 8px rgba(22,163,74,0.2)" }}>
            {photo ? (
              <img src={photo} alt="Profile" style={{ width:"100%", height:"100%", objectFit:"cover" }}/>
            ) : (
              <span style={{ fontFamily:"Syne,sans-serif", fontWeight:800, fontSize:14, color:"white" }}>{initials}</span>
            )}
          </div>

          <div style={{ flex:1, minWidth:0 }}>
            <div style={{ fontSize:12, fontWeight:700, color:"var(--text)", overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap" }}>
              {user.full_name || "Doctor"}
            </div>
            <div style={{ fontSize:10, color:"var(--text3)", textTransform:"capitalize", marginTop:1 }}>
              {user.role || "clinician"}
            </div>
          </div>

          <div style={{ display:"flex", flexDirection:"column", alignItems:"center", gap:2, flexShrink:0 }}>
            <div style={{ width:7, height:7, borderRadius:"50%", background:"#16a34a", animation:"sb-blink 2s infinite", boxShadow:"0 0 5px rgba(22,163,74,0.6)" }}/>
            <span style={{ fontSize:8, color:"var(--text3)", fontWeight:700, letterSpacing:0.5 }}>LIVE</span>
          </div>
        </div>

        {/* Sign Out */}
        <button
          onClick={() => { localStorage.clear(); navigate("/login"); }}
          style={{ width:"100%", padding:"9px 14px", background:"transparent", border:"1px solid rgba(239,68,68,0.2)", borderRadius:10, color:"rgba(239,68,68,0.8)", fontSize:12, fontWeight:600, cursor:"pointer", display:"flex", alignItems:"center", justifyContent:"center", gap:7, transition:"all .2s" }}
          onMouseEnter={e => { e.currentTarget.style.background="rgba(239,68,68,0.07)"; e.currentTarget.style.borderColor="rgba(239,68,68,0.4)"; e.currentTarget.style.color="#ef4444"; }}
          onMouseLeave={e => { e.currentTarget.style.background="transparent"; e.currentTarget.style.borderColor="rgba(239,68,68,0.2)"; e.currentTarget.style.color="rgba(239,68,68,0.8)"; }}>
          <span style={{ fontSize:14 }}>↪</span> Sign Out
        </button>
      </div>
    </div>
  );
}
