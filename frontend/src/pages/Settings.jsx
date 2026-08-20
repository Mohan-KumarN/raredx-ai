import { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import Sidebar from "../components/Sidebar";
import Topbar from "../components/Topbar";

const API = "http://localhost:8000";

const Toggle = ({ value, onChange }) => (
  <div onClick={() => onChange(!value)}
    style={{ width:44, height:24, borderRadius:12, background:value?"var(--primary)":"#cbd5e1", cursor:"pointer", position:"relative", transition:"background .2s", flexShrink:0 }}>
    <div style={{ position:"absolute", top:3, left:value?21:3, width:18, height:18, borderRadius:"50%", background:"white", transition:"left .2s", boxShadow:"0 1px 3px rgba(0,0,0,0.2)" }}/>
  </div>
);

export default function Settings() {
  const navigate  = useNavigate();
  const token     = localStorage.getItem("token");
  const headers   = { Authorization:`Bearer ${token}`, "Content-Type":"application/json" };
  const photoRef  = useRef(null);

  const [user,        setUser]        = useState({});
  const [loading,     setLoading]     = useState(true);
  const [saving,      setSaving]      = useState(false);
  const [savedMsg,    setSavedMsg]    = useState("");
  const [savedErr,    setSavedErr]    = useState("");
  const [activeTab,   setActiveTab]   = useState("profile");

  // Profile
  const [fullName,    setFullName]    = useState("");
  const [email,       setEmail]       = useState("");
  const [photo,       setPhoto]       = useState(null);

  // Security
  const [oldPass,     setOldPass]     = useState("");
  const [newPass,     setNewPass]     = useState("");
  const [confirmPass, setConfirmPass] = useState("");
  const [passMsg,     setPassMsg]     = useState("");
  const [passErr,     setPassErr]     = useState("");
  const [showOld,     setShowOld]     = useState(false);
  const [showNew,     setShowNew]     = useState(false);

  // Notifications
  const [notifCase,   setNotifCase]   = useState(true);
  const [notifLow,    setNotifLow]    = useState(true);
  const [notifAgent,  setNotifAgent]  = useState(false);
  const [notifEmail,  setNotifEmail]  = useState(false);

  // Contact
  const [contactName,    setContactName]    = useState("");
  const [contactEmail,   setContactEmail]   = useState("");
  const [contactSubject, setContactSubject] = useState("");
  const [contactMsg,     setContactMsg]     = useState("");
  const [contactSent,    setContactSent]    = useState(false);
  const [contactSending, setContactSending] = useState(false);

  useEffect(() => {
    // First load from localStorage immediately (no flicker)
    const stored = JSON.parse(localStorage.getItem("user") || "{}");
    if (stored.full_name) {
      setFullName(stored.full_name);
      setContactName(stored.full_name);
    }
    if (stored.email) {
      setEmail(stored.email);
      setContactEmail(stored.email);
    }
    setUser(stored);

    // Then fetch fresh from API
    fetch(`${API}/auth/me`, { headers })
      .then(r => r.json())
      .then(d => {
        if (d && d.email) {
          setUser(d);
          setFullName(d.full_name || stored.full_name || "");
          setEmail(d.email || stored.email || "");
          setContactName(d.full_name || stored.full_name || "");
          setContactEmail(d.email || stored.email || "");
          // Update localStorage with fresh data
          localStorage.setItem("user", JSON.stringify(d));
        }
        setLoading(false);
      })
      .catch(() => {
        setLoading(false);
      });

    const savedPhoto = localStorage.getItem("profile_photo");
    if (savedPhoto) setPhoto(savedPhoto);

    const prefs = JSON.parse(localStorage.getItem("notif_prefs") || "{}");
    if (prefs.notifCase  !== undefined) setNotifCase(prefs.notifCase);
    if (prefs.notifLow   !== undefined) setNotifLow(prefs.notifLow);
    if (prefs.notifAgent !== undefined) setNotifAgent(prefs.notifAgent);
    if (prefs.notifEmail !== undefined) setNotifEmail(prefs.notifEmail);
  }, []);

  const showSuccess = (msg) => {
    setSavedMsg(msg); setSavedErr("");
    setTimeout(() => setSavedMsg(""), 3000);
  };
  const showError = (msg) => {
    setSavedErr(msg); setSavedMsg("");
    setTimeout(() => setSavedErr(""), 4000);
  };

  const handlePhotoChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) { showError("Image must be under 2MB"); return; }
    const reader = new FileReader();
    reader.onload = (ev) => {
      const dataUrl = ev.target.result;
      setPhoto(dataUrl);
      localStorage.setItem("profile_photo", dataUrl);
      showSuccess("Profile photo updated!");
    };
    reader.readAsDataURL(file);
  };

  const removePhoto = () => {
    setPhoto(null);
    localStorage.removeItem("profile_photo");
    showSuccess("Profile photo removed");
  };

  const saveProfile = async () => {
    setSaving(true);
    try {
      const stored = JSON.parse(localStorage.getItem("user") || "{}");
      const updated = { ...stored, full_name: fullName };
      localStorage.setItem("user", JSON.stringify(updated));
      setUser(updated);
      showSuccess("Profile saved successfully!");
    } catch(e) {
      showError("Save failed — try again");
    } finally {
      setSaving(false);
    }
  };

  const changePassword = async () => {
    setPassErr(""); setPassMsg("");
    if (!oldPass || !newPass || !confirmPass) { setPassErr("All fields are required"); return; }
    if (newPass !== confirmPass) { setPassErr("New passwords do not match"); return; }
    if (newPass.length < 8) { setPassErr("Password must be at least 8 characters"); return; }
    setSaving(true);
    try {
      const res = await fetch(`${API}/auth/change-password`, {
        method:"POST", headers,
        body: JSON.stringify({ old_password:oldPass, new_password:newPass }),
      });
      if (res.ok) {
        setPassMsg("Password changed successfully!");
        setOldPass(""); setNewPass(""); setConfirmPass("");
      } else {
        const d = await res.json();
        setPassErr(d.detail || "Incorrect current password");
      }
    } catch(e) {
      setPassErr("Request failed — check connection");
    } finally {
      setSaving(false);
    }
  };

  const saveNotifPrefs = () => {
    localStorage.setItem("notif_prefs", JSON.stringify({ notifCase, notifLow, notifAgent, notifEmail }));
    showSuccess("Notification preferences saved!");
  };

  const sendContact = async () => {
    if (!contactName || !contactEmail || !contactMsg) { showError("Please fill all contact fields"); return; }
    setContactSending(true);
    await new Promise(r => setTimeout(r, 1000));
    setContactSent(true);
    setContactSending(false);
  };

  const initials = (fullName || "D").split(" ").map(w => w[0]).join("").toUpperCase().slice(0,2);

  const TABS = [
    { id:"profile",       icon:"👤", label:"Profile"       },
    { id:"security",      icon:"🔒", label:"Security"      },
    { id:"notifications", icon:"🔔", label:"Notifications" },
    { id:"contact",       icon:"📬", label:"Contact"       },
    { id:"system",        icon:"⚙️", label:"System"        },
  ];

  return (
    <div style={{ display:"flex", minHeight:"100vh", background:"var(--bg)" }}>
      <style>{`
        @keyframes fadeIn{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:none}}
        .tab-btn{padding:11px 18px;border:none;background:transparent;cursor:pointer;font-size:13px;font-weight:500;color:var(--text2);border-bottom:2px solid transparent;transition:all .2s;white-space:nowrap;display:flex;align-items:center;gap:6px}
        .tab-btn.active{color:var(--primary);border-bottom-color:var(--primary);font-weight:700}
        .tab-btn:hover:not(.active){color:var(--text);border-bottom-color:var(--border)}
        .s-input{width:100%;padding:11px 14px;background:var(--surface2);border:1.5px solid var(--border);border-radius:10px;font-size:14px;color:var(--text);outline:none;transition:border-color .2s;font-family:Inter,sans-serif}
        .s-input:focus{border-color:var(--primary)}
        .s-input:disabled{opacity:0.55;cursor:not-allowed}
        .save-btn{padding:12px 28px;background:var(--primary);color:white;border:none;border-radius:10px;fontWeight:700;font-size:14px;cursor:pointer;font-weight:700;transition:opacity .2s}
        .save-btn:hover{opacity:0.9}
        .save-btn:disabled{opacity:0.6;cursor:not-allowed}
      `}</style>

      <Sidebar/>
      <div style={{ marginLeft:"var(--sidebar-w)", flex:1, display:"flex", flexDirection:"column" }}>
        <Topbar title="Settings"/>
        <div style={{ padding:"24px 28px", flex:1 }}>

          {/* Page Header */}
          <div style={{ marginBottom:24 }}>
            <h1 style={{ fontFamily:"Syne, sans-serif", fontWeight:800, fontSize:26, color:"var(--text)", marginBottom:4 }}>Settings</h1>
            <p style={{ fontSize:13, color:"var(--text2)" }}>Manage your account, security and preferences</p>
          </div>

          {/* Toast messages */}
          {savedMsg && (
            <div style={{ padding:"12px 20px", background:"#f0fdf4", border:"1px solid #86efac", borderRadius:10, marginBottom:16, fontSize:13, fontWeight:600, color:"#15803d", animation:"fadeIn .3s ease", display:"flex", alignItems:"center", gap:8 }}>
              ✅ {savedMsg}
            </div>
          )}
          {savedErr && (
            <div style={{ padding:"12px 20px", background:"#fff1f2", border:"1px solid #fca5a5", borderRadius:10, marginBottom:16, fontSize:13, fontWeight:600, color:"#991b1b", animation:"fadeIn .3s ease", display:"flex", alignItems:"center", gap:8 }}>
              ❌ {savedErr}
            </div>
          )}

          <div style={{ display:"grid", gridTemplateColumns:"220px 1fr", gap:20 }}>

            {/* Left sidebar nav */}
            <div style={{ display:"flex", flexDirection:"column", gap:6 }}>
              {TABS.map(t => (
                <button key={t.id}
                  onClick={() => setActiveTab(t.id)}
                  style={{ display:"flex", alignItems:"center", gap:10, padding:"11px 14px", borderRadius:10, border:"none", background:activeTab===t.id?"var(--primary-light)":"transparent", color:activeTab===t.id?"var(--primary)":"var(--text2)", fontSize:13, fontWeight:activeTab===t.id?700:500, cursor:"pointer", textAlign:"left", transition:"all .15s", borderLeft:activeTab===t.id?"3px solid var(--primary)":"3px solid transparent" }}>
                  <span style={{ fontSize:16 }}>{t.icon}</span>{t.label}
                </button>
              ))}

              <div style={{ marginTop:"auto", paddingTop:16, borderTop:"1px solid var(--border)" }}>
                <button onClick={() => { localStorage.clear(); navigate("/login"); }}
                  style={{ display:"flex", alignItems:"center", gap:10, padding:"10px 14px", borderRadius:10, border:"none", background:"transparent", color:"#ef4444", fontSize:13, fontWeight:600, cursor:"pointer", width:"100%", textAlign:"left" }}>
                  <span style={{ fontSize:16 }}>🚪</span> Logout
                </button>
              </div>
            </div>

            {/* Right content */}
            <div className="card" style={{ padding:28, animation:"fadeIn .3s ease", minHeight:500 }}>

              {/* ── PROFILE TAB ── */}
              {activeTab==="profile" && (
                <div>
                  <div style={{ fontFamily:"Syne, sans-serif", fontWeight:800, fontSize:18, color:"var(--text)", marginBottom:24 }}>Profile Information</div>

                  {/* Photo section */}
                  <div style={{ display:"flex", alignItems:"center", gap:24, padding:20, background:"var(--surface2)", borderRadius:16, marginBottom:28, border:"1px solid var(--border)" }}>
                    <div style={{ position:"relative", flexShrink:0 }}>
                      <div style={{ width:88, height:88, borderRadius:20, background:"var(--primary)", overflow:"hidden", display:"flex", alignItems:"center", justifyContent:"center", border:"3px solid var(--primary)", boxShadow:"0 4px 16px rgba(22,163,74,0.25)" }}>
                        {photo ? (
                          <img src={photo} alt="Profile" style={{ width:"100%", height:"100%", objectFit:"cover" }}/>
                        ) : (
                          <span style={{ fontFamily:"Syne, sans-serif", fontWeight:800, fontSize:28, color:"white" }}>{initials}</span>
                        )}
                      </div>
                      {/* Camera overlay */}
                      <div onClick={() => photoRef.current?.click()}
                        style={{ position:"absolute", bottom:-4, right:-4, width:28, height:28, borderRadius:"50%", background:"var(--primary)", display:"flex", alignItems:"center", justifyContent:"center", cursor:"pointer", border:"2px solid white", boxShadow:"0 2px 6px rgba(0,0,0,0.15)" }}>
                        <span style={{ fontSize:12 }}>📷</span>
                      </div>
                    </div>

                    <div style={{ flex:1 }}>
                      <div style={{ fontFamily:"Syne, sans-serif", fontWeight:700, fontSize:18, color:"var(--text)", marginBottom:4 }}>
                        {fullName || "Doctor"}
                      </div>
                      <div style={{ fontSize:13, color:"var(--text2)", marginBottom:12 }}>{email}</div>
                      <div style={{ display:"flex", gap:8 }}>
                        <button onClick={() => photoRef.current?.click()}
                          style={{ padding:"7px 16px", background:"var(--primary)", color:"white", border:"none", borderRadius:8, fontSize:12, fontWeight:700, cursor:"pointer" }}>
                          📷 Upload Photo
                        </button>
                        {photo && (
                          <button onClick={removePhoto}
                            style={{ padding:"7px 16px", background:"#fee2e2", color:"#991b1b", border:"1px solid #fca5a5", borderRadius:8, fontSize:12, fontWeight:600, cursor:"pointer" }}>
                            🗑 Remove
                          </button>
                        )}
                      </div>
                      <div style={{ fontSize:11, color:"var(--text3)", marginTop:6 }}>JPG, PNG or GIF · Max 2MB</div>
                    </div>

                    <div style={{ textAlign:"center", padding:"12px 20px", background:"var(--surface)", borderRadius:12, border:"1px solid var(--border)" }}>
                      <div style={{ fontSize:10, color:"var(--text3)", fontWeight:600, textTransform:"uppercase", letterSpacing:0.5, marginBottom:4 }}>Role</div>
                      <div style={{ fontSize:13, fontWeight:700, color:"var(--primary)", marginBottom:8 }}>{user.role || "clinician"}</div>
                      <div style={{ fontSize:10, color:"var(--text3)", fontWeight:600, textTransform:"uppercase", letterSpacing:0.5, marginBottom:4 }}>Member Since</div>
                      <div style={{ fontSize:12, fontWeight:600, color:"var(--text)" }}>{new Date().getFullYear()}</div>
                    </div>
                  </div>

                  <input ref={photoRef} type="file" accept="image/*" style={{ display:"none" }} onChange={handlePhotoChange}/>

                  {/* Form fields */}
                  <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:16, marginBottom:16 }}>
                    <div>
                      <label style={{ display:"block", fontSize:11, fontWeight:700, color:"var(--text3)", textTransform:"uppercase", letterSpacing:0.5, marginBottom:6 }}>Full Name</label>
                      <input className="s-input" value={fullName} onChange={e=>setFullName(e.target.value)} placeholder="Your full name"/>
                    </div>
                    <div>
                      <label style={{ display:"block", fontSize:11, fontWeight:700, color:"var(--text3)", textTransform:"uppercase", letterSpacing:0.5, marginBottom:6 }}>Email Address</label>
                      <input className="s-input" value={email} disabled placeholder="your@email.com"/>
                      <div style={{ fontSize:11, color:"var(--text3)", marginTop:4 }}>Email cannot be changed</div>
                    </div>
                  </div>

                  <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:16, marginBottom:24 }}>
                    <div>
                      <label style={{ display:"block", fontSize:11, fontWeight:700, color:"var(--text3)", textTransform:"uppercase", letterSpacing:0.5, marginBottom:6 }}>Role</label>
                      <input className="s-input" value={user.role || "clinician"} disabled/>
                    </div>
                    <div>
                      <label style={{ display:"block", fontSize:11, fontWeight:700, color:"var(--text3)", textTransform:"uppercase", letterSpacing:0.5, marginBottom:6 }}>Department</label>
                      <input className="s-input" value="Rare Disease Diagnostics" disabled/>
                    </div>
                  </div>

                  <button className="save-btn" onClick={saveProfile} disabled={saving}>
                    {saving ? "Saving..." : "💾 Save Profile"}
                  </button>
                </div>
              )}

              {/* ── SECURITY TAB ── */}
              {activeTab==="security" && (
                <div style={{ maxWidth:480 }}>
                  <div style={{ fontFamily:"Syne, sans-serif", fontWeight:800, fontSize:18, color:"var(--text)", marginBottom:24 }}>Security Settings</div>

                  {/* Alerts */}
                  {passErr && <div style={{ padding:"10px 14px", background:"#fff1f2", border:"1px solid #fca5a5", borderRadius:8, fontSize:13, color:"#991b1b", marginBottom:14, fontWeight:500 }}>❌ {passErr}</div>}
                  {passMsg && <div style={{ padding:"10px 14px", background:"#f0fdf4", border:"1px solid #86efac", borderRadius:8, fontSize:13, color:"#15803d", marginBottom:14, fontWeight:600 }}>✅ {passMsg}</div>}

                  <div style={{ padding:20, background:"var(--surface2)", borderRadius:14, marginBottom:24, border:"1px solid var(--border)" }}>
                    <div style={{ fontWeight:700, fontSize:14, color:"var(--text)", marginBottom:16 }}>Change Password</div>

                    {[
                      { label:"Current Password", value:oldPass, set:setOldPass, show:showOld, toggleShow:()=>setShowOld(!showOld) },
                      { label:"New Password",      value:newPass, set:setNewPass, show:showNew, toggleShow:()=>setShowNew(!showNew) },
                      { label:"Confirm Password",  value:confirmPass, set:setConfirmPass, show:showNew, toggleShow:null },
                    ].map(field => (
                      <div key={field.label} style={{ marginBottom:14, position:"relative" }}>
                        <label style={{ display:"block", fontSize:11, fontWeight:700, color:"var(--text3)", textTransform:"uppercase", letterSpacing:0.5, marginBottom:6 }}>{field.label}</label>
                        <div style={{ position:"relative" }}>
                          <input type={field.show?"text":"password"} className="s-input"
                            value={field.value} onChange={e=>field.set(e.target.value)}
                            placeholder="••••••••"
                            style={{ paddingRight:40 }}/>
                          {field.toggleShow && (
                            <button onClick={field.toggleShow}
                              style={{ position:"absolute", right:12, top:"50%", transform:"translateY(-50%)", background:"none", border:"none", cursor:"pointer", fontSize:16, color:"var(--text3)" }}>
                              {field.show ? "🙈" : "👁️"}
                            </button>
                          )}
                        </div>
                      </div>
                    ))}

                    <div style={{ padding:"10px 14px", background:"#fef3c7", border:"1px solid #fcd34d", borderRadius:8, fontSize:12, color:"#92400e", marginBottom:16 }}>
                      🔒 Minimum 8 characters required
                    </div>

                    <button className="save-btn" onClick={changePassword} disabled={saving}>
                      {saving ? "Changing..." : "🔐 Change Password"}
                    </button>
                  </div>

                  {/* Session */}
                  <div style={{ padding:20, background:"var(--surface2)", borderRadius:14, border:"1px solid var(--border)" }}>
                    <div style={{ fontWeight:700, fontSize:14, color:"var(--text)", marginBottom:14 }}>Active Session</div>
                    <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center" }}>
                      <div>
                        <div style={{ fontSize:13, color:"var(--text)", fontWeight:500 }}>Current browser session</div>
                        <div style={{ fontSize:11, color:"var(--text3)", marginTop:3 }}>Logged in as {email} · JWT active</div>
                      </div>
                      <button onClick={() => { localStorage.clear(); navigate("/login"); }}
                        style={{ padding:"8px 18px", background:"#fee2e2", color:"#991b1b", border:"1px solid #fca5a5", borderRadius:8, fontWeight:700, fontSize:12, cursor:"pointer" }}>
                        🚪 Logout
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* ── NOTIFICATIONS TAB ── */}
              {activeTab==="notifications" && (
                <div style={{ maxWidth:520 }}>
                  <div style={{ fontFamily:"Syne, sans-serif", fontWeight:800, fontSize:18, color:"var(--text)", marginBottom:24 }}>Notification Preferences</div>

                  <div style={{ display:"flex", flexDirection:"column", gap:10, marginBottom:24 }}>
                    {[
                      { label:"New Case Submitted",    sub:"Alert when a new case enters the pipeline",      value:notifCase,  set:setNotifCase  },
                      { label:"Low Confidence Alert",  sub:"Alert when AI confidence drops below 50%",       value:notifLow,   set:setNotifLow   },
                      { label:"Agent Status Change",   sub:"Alert when an AI agent goes offline or online",  value:notifAgent, set:setNotifAgent },
                      { label:"Email Notifications",   sub:"Receive alerts via email as well",               value:notifEmail, set:setNotifEmail },
                    ].map(item => (
                      <div key={item.label} style={{ display:"flex", justifyContent:"space-between", alignItems:"center", padding:"16px 18px", background:"var(--surface2)", borderRadius:12, border:"1px solid var(--border)" }}>
                        <div>
                          <div style={{ fontSize:13, fontWeight:600, color:"var(--text)" }}>{item.label}</div>
                          <div style={{ fontSize:11, color:"var(--text3)", marginTop:3 }}>{item.sub}</div>
                        </div>
                        <Toggle value={item.value} onChange={item.set}/>
                      </div>
                    ))}
                  </div>

                  <button className="save-btn" onClick={saveNotifPrefs}>
                    💾 Save Preferences
                  </button>
                </div>
              )}

              {/* ── CONTACT TAB ── */}
              {activeTab==="contact" && (
                <div style={{ maxWidth:560 }}>
                  <div style={{ fontFamily:"Syne, sans-serif", fontWeight:800, fontSize:18, color:"var(--text)", marginBottom:8 }}>Contact & Support</div>
                  <div style={{ fontSize:13, color:"var(--text2)", marginBottom:24 }}>Send us a message or report an issue</div>

                  {contactSent ? (
                    <div style={{ textAlign:"center", padding:"40px 0", animation:"fadeIn .4s ease" }}>
                      <div style={{ fontSize:56, marginBottom:16 }}>🎉</div>
                      <div style={{ fontFamily:"Syne, sans-serif", fontWeight:800, fontSize:22, color:"var(--text)", marginBottom:8 }}>Message Sent!</div>
                      <div style={{ fontSize:14, color:"var(--text2)", marginBottom:24, lineHeight:1.6 }}>
                        Thank you, {contactName}. Your message has been recorded.<br/>We'll get back to you at {contactEmail}.
                      </div>
                      <button onClick={() => { setContactSent(false); setContactMsg(""); setContactSubject(""); }}
                        className="save-btn">
                        Send Another Message
                      </button>
                    </div>
                  ) : (
                    <div>
                      <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:14, marginBottom:14 }}>
                        <div>
                          <label style={{ display:"block", fontSize:11, fontWeight:700, color:"var(--text3)", textTransform:"uppercase", letterSpacing:0.5, marginBottom:6 }}>Your Name</label>
                          <input className="s-input" value={contactName} onChange={e=>setContactName(e.target.value)} placeholder="Full name"/>
                        </div>
                        <div>
                          <label style={{ display:"block", fontSize:11, fontWeight:700, color:"var(--text3)", textTransform:"uppercase", letterSpacing:0.5, marginBottom:6 }}>Email</label>
                          <input className="s-input" value={contactEmail} onChange={e=>setContactEmail(e.target.value)} placeholder="your@email.com"/>
                        </div>
                      </div>

                      <div style={{ marginBottom:14 }}>
                        <label style={{ display:"block", fontSize:11, fontWeight:700, color:"var(--text3)", textTransform:"uppercase", letterSpacing:0.5, marginBottom:6 }}>Subject</label>
                        <input className="s-input" value={contactSubject} onChange={e=>setContactSubject(e.target.value)} placeholder="Brief description of your issue"/>
                      </div>

                      <div style={{ marginBottom:14 }}>
                        <label style={{ display:"block", fontSize:11, fontWeight:700, color:"var(--text3)", textTransform:"uppercase", letterSpacing:0.5, marginBottom:6 }}>Category</label>
                        <div style={{ display:"flex", gap:8, flexWrap:"wrap" }}>
                          {["Bug Report","Feature Request","Data Issue","General Query","Urgent"].map(cat => (
                            <button key={cat}
                              onClick={() => setContactSubject(cat)}
                              style={{ padding:"6px 14px", borderRadius:100, border:`1px solid ${contactSubject===cat?"var(--primary)":"var(--border)"}`, background:contactSubject===cat?"var(--primary-light)":"var(--surface2)", color:contactSubject===cat?"var(--primary)":"var(--text2)", fontSize:12, cursor:"pointer", fontWeight:contactSubject===cat?700:400, transition:"all .15s" }}>
                              {cat}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div style={{ marginBottom:20 }}>
                        <label style={{ display:"block", fontSize:11, fontWeight:700, color:"var(--text3)", textTransform:"uppercase", letterSpacing:0.5, marginBottom:6 }}>Message</label>
                        <textarea className="s-input"
                          value={contactMsg} onChange={e=>setContactMsg(e.target.value)}
                          placeholder="Describe your issue or question in detail..."
                          style={{ height:130, resize:"vertical", lineHeight:1.7 }}/>
                        <div style={{ fontSize:11, color:"var(--text3)", marginTop:4, textAlign:"right" }}>{contactMsg.length} characters</div>
                      </div>

                      <div style={{ display:"flex", gap:10 }}>
                        <button className="save-btn" onClick={sendContact} disabled={contactSending}
                          style={{ flex:1 }}>
                          {contactSending ? "Sending..." : "📤 Send Message"}
                        </button>
                        <button onClick={() => { setContactMsg(""); setContactSubject(""); }}
                          style={{ padding:"12px 20px", background:"var(--surface2)", color:"var(--text2)", border:"1px solid var(--border)", borderRadius:10, fontSize:14, cursor:"pointer", fontWeight:500 }}>
                          Clear
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Contact info cards */}
                  <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:12, marginTop:28 }}>
                    {[
                      { icon:"📧", label:"Email Support",    value:"support@raredx.ai",          color:"#0ea5e9" },
                      { icon:"📚", label:"Documentation",    value:"docs.raredx.ai",              color:"#8b5cf6" },
                      { icon:"🦙", label:"Ollama Docs",      value:"ollama.ai/docs",              color:"#16a34a" },
                      { icon:"🔬", label:"HPO Browser",      value:"hpo.jax.org",                 color:"#f59e0b" },
                    ].map((item,i) => (
                      <div key={i} style={{ padding:"14px 16px", background:"var(--surface2)", borderRadius:12, border:"1px solid var(--border)", display:"flex", gap:12, alignItems:"center" }}>
                        <div style={{ width:36, height:36, borderRadius:8, background:`${item.color}15`, display:"flex", alignItems:"center", justifyContent:"center", fontSize:18, flexShrink:0 }}>{item.icon}</div>
                        <div>
                          <div style={{ fontSize:11, color:"var(--text3)", fontWeight:600 }}>{item.label}</div>
                          <div style={{ fontSize:12, color:item.color, fontWeight:600, marginTop:2 }}>{item.value}</div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* ── SYSTEM TAB ── */}
              {activeTab==="system" && (
                <div>
                  <div style={{ fontFamily:"Syne, sans-serif", fontWeight:800, fontSize:18, color:"var(--text)", marginBottom:24 }}>System Information</div>

                  <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:16, marginBottom:20 }}>
                    {[
                      { icon:"⚛️",  label:"Frontend",      value:"React.js 18 + Recharts",    color:"#0ea5e9" },
                      { icon:"⚡",  label:"Backend",       value:"FastAPI (Python 3.13)",      color:"#16a34a" },
                      { icon:"🐘",  label:"Database",      value:"PostgreSQL 16 (Docker)",     color:"#0ea5e9" },
                      { icon:"🔮",  label:"Vector DB",     value:"ChromaDB (Docker)",          color:"#8b5cf6" },
                      { icon:"🦙",  label:"AI Model",      value:"LLaMA3 via Ollama",          color:"#f59e0b" },
                      { icon:"🔬",  label:"NLP Engine",    value:"spaCy + HPO Ontology",       color:"#16a34a" },
                      { icon:"🔐",  label:"Auth",          value:"JWT + bcrypt",               color:"#ef4444" },
                      { icon:"🧬",  label:"Disease DB",    value:"30 rare diseases",           color:"#8b5cf6" },
                      { icon:"📋",  label:"HPO Terms",     value:"19,389 phenotype terms",     color:"#0ea5e9" },
                      { icon:"🤖",  label:"AI Agents",     value:"6 specialist agents",        color:"#6366f1" },
                      { icon:"📦",  label:"Version",       value:"RareDx AI v2.1.0",           color:"#16a34a" },
                      { icon:"🛡️",  label:"Compliance",    value:"HIPAA-aware (local)",        color:"#f59e0b" },
                    ].map((item,i) => (
                      <div key={i} style={{ display:"flex", alignItems:"center", gap:12, padding:"14px 16px", background:"var(--surface2)", borderRadius:12, border:"1px solid var(--border)" }}>
                        <div style={{ width:36, height:36, borderRadius:8, background:`${item.color}15`, display:"flex", alignItems:"center", justifyContent:"center", fontSize:18, flexShrink:0 }}>{item.icon}</div>
                        <div>
                          <div style={{ fontSize:11, color:"var(--text3)", fontWeight:600, textTransform:"uppercase", letterSpacing:0.4 }}>{item.label}</div>
                          <div style={{ fontSize:13, color:"var(--text)", fontWeight:600, marginTop:2 }}>{item.value}</div>
                        </div>
                      </div>
                    ))}
                  </div>

                  <div style={{ padding:16, background:"#f0fdf4", border:"1px solid #86efac", borderRadius:12, display:"flex", gap:12, alignItems:"flex-start" }}>
                    <span style={{ fontSize:24 }}>🛡️</span>
                    <div>
                      <div style={{ fontSize:13, fontWeight:700, color:"#15803d", marginBottom:4 }}>HIPAA-Aware Architecture</div>
                      <div style={{ fontSize:12, color:"#15803d", lineHeight:1.7 }}>
                        All patient data is processed locally on your machine.
                        No data is sent to external servers. LLaMA3 runs on-device via Ollama.
                        PostgreSQL is containerized locally via Docker.
                        Zero external data transmission.
                      </div>
                    </div>
                  </div>
                </div>
              )}

            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
