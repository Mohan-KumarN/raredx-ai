f = open("src/components/Topbar.jsx", encoding="utf-8")
content = f.read()
f.close()

# Replace the full menu items section with just Settings + Logout
old_menu = """              {/* Menu items */}
              {[
                { icon:"⚙️", label:"Settings",    action:() => { navigate("/settings"); setShowMenu(false); } },
                { icon:"📊", label:"Analytics",   action:() => { navigate("/analytics"); setShowMenu(false); } },
                { icon:"📚", label:"Knowledge Base", action:() => { navigate("/kb"); setShowMenu(false); } },
                { icon:"❓", label:"Support",      action:() => { navigate("/support"); setShowMenu(false); } },
              ].map((item, i) => (
                <div key={i} className="topbar-menu-btn"
                  onClick={item.action}
                  style={{ display:"flex", alignItems:"center", gap:10, padding:"11px 16px", cursor:"pointer", fontSize:13, color:"var(--text)", fontWeight:500, background:"transparent", transition:"background .15s" }}>
                  <span style={{ fontSize:16 }}>{item.icon}</span>{item.label}
                </div>
              ))}

              <div style={{ borderTop:"1px solid var(--border)", margin:"4px 0" }}/>

              <div className="topbar-menu-btn"
                onClick={handleLogout}
                style={{ display:"flex", alignItems:"center", gap:10, padding:"11px 16px", cursor:"pointer", fontSize:13, color:"#ef4444", fontWeight:600, background:"transparent" }}>
                <span style={{ fontSize:16 }}>🚪</span> Logout
              </div>"""

new_menu = """              {/* Only Settings + Logout */}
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
              </div>"""

content = content.replace(old_menu, new_menu)

f2 = open("src/components/Topbar.jsx", "w", encoding="utf-8")
f2.write(content)
f2.close()
print("Topbar dropdown simplified!")
print("Only Settings + Logout:", "Settings" in content and "Logout" in content)
