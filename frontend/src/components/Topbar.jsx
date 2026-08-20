import { useState, useRef, useEffect } from "react";
import { useNavigate } from "react-router-dom";

export default function Topbar({ title, actions }) {
  const navigate  = useNavigate();
  const user      = JSON.parse(localStorage.getItem("user") || "{}");
  const photo     = localStorage.getItem("profile_photo") || null;
  const initials  = (user.full_name || "D").split(" ").map(w => w[0]).join("").toUpperCase().slice(0,2);

  const [showMenu,  setShowMenu]  = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const menuRef   = useRef(null);
  const notifRef  = useRef(null);

  // Close dropdowns on outside click
  useEffect(() => {
    const handler = (e) => {
      if (menuRef.current  && !menuRef.current.contains(e.target))  setShowMenu(false);
      if (notifRef.current && !notifRef.current.contains(e.target)) setNotifOpen(false);
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  const handleLogout = () => {
    localStorage.clear();
    navigate("/login");
  };

  const NOTIFS = [
    { icon:"🔬", msg:"New case submitted for analysis",   time:"2 min ago",  color:"#8b5cf6" },
    { icon:"✅", msg:"Gaucher Disease diagnosis approved", time:"15 min ago", color:"#16a34a" },
    { icon:"⚠️", msg:"Low confidence case flagged",        time:"1 hr ago",   color:"#f59e0b" },
  ];

  return (
    <div style={{
      height: "var(--topbar-h, 64px)",
      background: "var(--surface)",
      borderBottom: "1px solid var(--border)",
      display: "flex",
      alignItems: "center",
      justifyContent: "space-between",
      padding: "0 28px",
      position: "sticky",
      top: 0,
      zIndex: 100,
      boxShadow: "0 1px 4px rgba(0,0,0,0.04)",
    }}>
      <style>{`
        @keyframes fadeDown{from{opacity:0;transform:translateY(-8px)}to{opacity:1;transform:none}}
        .topbar-menu-btn:hover{background:var(--surface2)!important}
      `}</style>

      {/* Title */}
      <div style={{ fontFamily:"Syne, sans-serif", fontWeight:800, fontSize:20, color:"var(--text)" }}>
        {title}
      </div>

      {/* Right side */}
      <div style={{ display:"flex", alignItems:"center", gap:12 }}>

        {/* Extra actions */}
        {actions && <div style={{ display:"flex", gap:8 }}>{actions}</div>}

        {/* Notification Bell */}
        <div ref={notifRef} style={{ position:"relative" }}>
          <button
            onClick={() => { setNotifOpen(!notifOpen); setShowMenu(false); }}
            style={{ width:40, height:40, borderRadius:10, background:"var(--surface2)", border:"1px solid var(--border)", cursor:"pointer", display:"flex", alignItems:"center", justifyContent:"center", fontSize:18, position:"relative", transition:"all .2s" }}
            onMouseEnter={e => e.currentTarget.style.background="var(--primary-light)"}
            onMouseLeave={e => e.currentTarget.style.background="var(--surface2)"}>
            🔔
            <div style={{ position:"absolute", top:6, right:6, width:16, height:16, borderRadius:"50%", background:"#ef4444", display:"flex", alignItems:"center", justifyContent:"center", fontSize:9, fontWeight:800, color:"white" }}>
              {NOTIFS.length}
            </div>
          </button>

          {/* Notification dropdown */}
          {notifOpen && (
            <div style={{ position:"absolute", top:"calc(100% + 8px)", right:0, width:320, background:"var(--surface)", border:"1px solid var(--border)", borderRadius:14, boxShadow:"0 8px 32px rgba(0,0,0,0.12)", zIndex:200, animation:"fadeDown .2s ease", overflow:"hidden" }}>
              <div style={{ padding:"14px 18px", borderBottom:"1px solid var(--border)", display:"flex", justifyContent:"space-between", alignItems:"center" }}>
                <div style={{ fontWeight:700, fontSize:14, color:"var(--text)" }}>Notifications</div>
                <span style={{ fontSize:11, color:"var(--primary)", fontWeight:600, cursor:"pointer" }} onClick={() => setNotifOpen(false)}>Mark all read</span>
              </div>
              {NOTIFS.map((n, i) => (
                <div key={i} style={{ padding:"12px 18px", borderBottom:i<NOTIFS.length-1?"1px solid var(--border)":"none", display:"flex", gap:12, alignItems:"flex-start", cursor:"pointer", transition:"background .15s" }}
                  onMouseEnter={e => e.currentTarget.style.background="var(--surface2)"}
                  onMouseLeave={e => e.currentTarget.style.background="transparent"}>
                  <div style={{ width:34, height:34, borderRadius:8, background:`${n.color}15`, display:"flex", alignItems:"center", justifyContent:"center", fontSize:16, flexShrink:0 }}>{n.icon}</div>
                  <div>
                    <div style={{ fontSize:12, color:"var(--text)", fontWeight:500, lineHeight:1.4 }}>{n.msg}</div>
                    <div style={{ fontSize:11, color:"var(--text3)", marginTop:3 }}>{n.time}</div>
                  </div>
                </div>
              ))}
              <div style={{ padding:"10px 18px", textAlign:"center" }}>
                <span style={{ fontSize:12, color:"var(--primary)", fontWeight:600, cursor:"pointer" }}>View all notifications</span>
              </div>
            </div>
          )}
        </div>

        {/* Profile Avatar + Dropdown */}
        <div ref={menuRef} style={{ position:"relative" }}>
          <div
            onClick={() => { setShowMenu(!showMenu); setNotifOpen(false); }}
            style={{ display:"flex", alignItems:"center", gap:10, cursor:"pointer", padding:"6px 10px", borderRadius:10, transition:"background .2s" }}
            onMouseEnter={e => e.currentTarget.style.background="var(--surface2)"}
            onMouseLeave={e => e.currentTarget.style.background="transparent"}>

            {/* Name + role */}
            <div style={{ textAlign:"right" }}>
              <div style={{ fontSize:13, fontWeight:700, color:"var(--text)" }}>
                {user.full_name ? (user.full_name.startsWith("Dr") ? user.full_name : "Dr. " + user.full_name) : "Doctor"}
              </div>
              <div style={{ fontSize:10, color:"var(--text3)", textTransform:"uppercase", letterSpacing:0.5 }}>
                {user.role || "clinician"}
              </div>
            </div>

            {/* Avatar */}
            <div style={{ width:38, height:38, borderRadius:10, background:"var(--primary)", overflow:"hidden", display:"flex", alignItems:"center", justifyContent:"center", flexShrink:0, border:"2px solid var(--primary)", boxShadow:"0 2px 8px rgba(22,163,74,0.3)" }}>
              {photo ? (
                <img src={photo} alt="Profile" style={{ width:"100%", height:"100%", objectFit:"cover" }}/>
              ) : (
                <span style={{ fontFamily:"Syne, sans-serif", fontWeight:800, fontSize:15, color:"white" }}>{initials}</span>
              )}
            </div>

            <span style={{ fontSize:10, color:"var(--text3)" }}>▼</span>
          </div>

          {/* Dropdown menu */}
          {showMenu && (
            <div style={{ position:"absolute", top:"calc(100% + 8px)", right:0, width:220, background:"var(--surface)", border:"1px solid var(--border)", borderRadius:14, boxShadow:"0 8px 32px rgba(0,0,0,0.12)", zIndex:200, animation:"fadeDown .2s ease", overflow:"hidden" }}>
              {/* User info */}
              <div style={{ padding:"14px 16px", borderBottom:"1px solid var(--border)", display:"flex", gap:10, alignItems:"center" }}>
                <div style={{ width:40, height:40, borderRadius:10, background:"var(--primary)", overflow:"hidden", display:"flex", alignItems:"center", justifyContent:"center", flexShrink:0 }}>
                  {photo ? (
                    <img src={photo} alt="Profile" style={{ width:"100%", height:"100%", objectFit:"cover" }}/>
                  ) : (
                    <span style={{ fontFamily:"Syne, sans-serif", fontWeight:800, fontSize:16, color:"white" }}>{initials}</span>
                  )}
                </div>
                <div>
                  <div style={{ fontSize:13, fontWeight:700, color:"var(--text)" }}>{user.full_name ? (user.full_name.startsWith("Dr") ? user.full_name : "Dr. " + user.full_name) : "Doctor"}</div>
                  <div style={{ fontSize:11, color:"var(--text3)" }}>{user.email || ""}</div>
                </div>
              </div>

              {/* Only Settings + Logout */}
              <div className="topbar-menu-btn"
                onClick={() => { navigate("/settings"); setShowMenu(false); }}
                style={{ display:"flex", alignItems:"center", gap:10, padding:"13px 16px", cursor:"pointer", fontSize:13, color:"var(--text)", fontWeight:500, background:"transparent", transition:"background .15s" }}>
                <span style={{ fontSize:17 }}>⚙️</span> Settings
              </div>

              <div style={{ borderTop:"1px solid var(--border)", margin:"4px 8px" }}/>

              <div className="topbar-menu-btn"
                onClick={handleLogout}
                style={{ display:"flex", alignItems:"center", gap:10, padding:"13px 16px", cursor:"pointer", fontSize:13, color:"#ef4444", fontWeight:600, background:"transparent" }}>
                <span style={{ fontSize:17 }}>🚪</span> Logout
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
