f = open("src/pages/Login.jsx", encoding="utf-8")
c = f.read()
f.close()

# Fix right panel background
old_right = """      {/* ── RIGHT: Clean white login form ── */}
      <div style={{
        flex: 1,
        background: "#ffffff",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "48px 56px",
      }}>"""

new_right = """      {/* ── RIGHT: Dark premium login form ── */}
      <div style={{
        flex: 1,
        background: "linear-gradient(160deg,#0d1f0d 0%,#111d11 40%,#0a180a 100%)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "48px 56px",
        position: "relative",
        overflow: "hidden",
      }}>
        {/* subtle right glow */}
        <div style={{position:"absolute",top:"20%",left:"30%",width:350,height:350,borderRadius:"50%",background:"radial-gradient(circle,rgba(80,140,55,0.12) 0%,transparent 70%)",pointerEvents:"none"}}/>
        <div style={{position:"absolute",bottom:"15%",right:"10%",width:250,height:250,borderRadius:"50%",background:"radial-gradient(circle,rgba(60,120,45,0.09) 0%,transparent 70%)",pointerEvents:"none"}}/>"""

c = c.replace(old_right, new_right)

# Fix heading color
old_h2 = """            <h2 style={{
              fontSize: 30,
              fontWeight: 700,
              color: "#111827",
              marginBottom: 8,
              letterSpacing: "-0.5px",
            }}>
              Welcome back
            </h2>
            <p style={{ fontSize: 15, color: "#6b7280", margin: 0 }}>
              Sign in to your diagnostics account
            </p>"""

new_h2 = """            <h2 style={{
              fontSize: 30,
              fontWeight: 700,
              color: "#f0f5f0",
              marginBottom: 8,
              letterSpacing: "-0.5px",
            }}>
              Welcome back
            </h2>
            <p style={{ fontSize: 15, color: "rgba(255,255,255,0.45)", margin: 0 }}>
              Sign in to your diagnostics account
            </p>"""

c = c.replace(old_h2, new_h2)

# Fix tab container
old_tabs = """          <div style={{
            display: "flex",
            gap: 0,
            marginBottom: 28,
            border: "1.5px solid #e5e7eb",
            borderRadius: 12,
            overflow: "hidden",
          }}>"""

new_tabs = """          <div style={{
            display: "flex",
            gap: 0,
            marginBottom: 28,
            border: "1px solid rgba(100,160,70,0.25)",
            borderRadius: 12,
            overflow: "hidden",
            background: "rgba(255,255,255,0.03)",
          }}>"""

c = c.replace(old_tabs, new_tabs)

# Fix Sign In tab button
old_signin_tab = """            <button
              onClick={() => { setMode("login"); setError(""); }}
              style={{
                flex: 1,
                padding: "12px 16px",
                background: mode === "login" ? "#ffffff" : "transparent",
                color: mode === "login" ? "#111827" : "#9ca3af",
                border: "none",
                fontWeight: mode === "login" ? 700 : 500,
                fontSize: 15,
                cursor: "pointer",
                fontFamily: "inherit",
                transition: "all 0.15s",
                boxShadow: mode === "login" ? "inset 0 -2px 0 #6b8f5e" : "none",
              }}>
              Sign In
            </button>
            <div style={{ width: 1, background: "#e5e7eb" }}/>
            <button
              onClick={() => { setMode("register"); setError(""); }}
              style={{
                flex: 1,
                padding: "12px 16px",
                background: mode === "register" ? "#ffffff" : "transparent",
                color: mode === "register" ? "#111827" : "#9ca3af",
                border: "none",
                fontWeight: mode === "register" ? 700 : 500,
                fontSize: 15,
                cursor: "pointer",
                fontFamily: "inherit",
                transition: "all 0.15s",
                boxShadow: mode === "register" ? "inset 0 -2px 0 #6b8f5e" : "none",
              }}>
              Register
            </button>"""

new_signin_tab = """            <button
              onClick={() => { setMode("login"); setError(""); }}
              style={{
                flex: 1,
                padding: "12px 16px",
                background: mode === "login" ? "rgba(80,140,55,0.18)" : "transparent",
                color: mode === "login" ? "#86efac" : "rgba(255,255,255,0.35)",
                border: "none",
                fontWeight: mode === "login" ? 700 : 500,
                fontSize: 15,
                cursor: "pointer",
                fontFamily: "inherit",
                transition: "all 0.2s",
                boxShadow: mode === "login" ? "inset 0 -2px 0 #4ade80" : "none",
              }}>
              Sign In
            </button>
            <div style={{ width: 1, background: "rgba(100,160,70,0.2)" }}/>
            <button
              onClick={() => { setMode("register"); setError(""); }}
              style={{
                flex: 1,
                padding: "12px 16px",
                background: mode === "register" ? "rgba(80,140,55,0.18)" : "transparent",
                color: mode === "register" ? "#86efac" : "rgba(255,255,255,0.35)",
                border: "none",
                fontWeight: mode === "register" ? 700 : 500,
                fontSize: 15,
                cursor: "pointer",
                fontFamily: "inherit",
                transition: "all 0.2s",
                boxShadow: mode === "register" ? "inset 0 -2px 0 #4ade80" : "none",
              }}>
              Register
            </button>"""

c = c.replace(old_signin_tab, new_signin_tab)

# Fix label colors for all fields
c = c.replace(
    'color: "#374151", marginBottom: 7,',
    'color: "rgba(255,255,255,0.5)", marginBottom: 7,'
)

# Fix input fields to dark style
old_input_style = """        .li {
          width: 100%;
          padding: 14px 16px;
          background: #ffffff;
          border: 1.5px solid #e5e7eb;
          border-radius: 10px;
          font-size: 15px;
          color: #111827;
          outline: none;
          transition: border-color 0.2s;
          font-family: inherit;
        }
        .li::placeholder { color: #9ca3af; }
        .li:focus { border-color: #6b8f5e; box-shadow: 0 0 0 3px rgba(107,143,94,0.12); }"""

new_input_style = """        .li {
          width: 100%;
          padding: 14px 16px;
          background: rgba(255,255,255,0.05);
          border: 1px solid rgba(100,160,70,0.2);
          border-radius: 10px;
          font-size: 15px;
          color: #f0f5f0;
          outline: none;
          transition: all 0.2s;
          font-family: inherit;
          color-scheme: dark;
        }
        .li::placeholder { color: rgba(255,255,255,0.25); }
        .li:focus {
          border-color: rgba(74,222,128,0.5);
          background: rgba(74,222,128,0.06);
          box-shadow: 0 0 0 3px rgba(74,222,128,0.1);
        }"""

c = c.replace(old_input_style, new_input_style)

# Fix sign in button
old_btn = """        .signin-btn {
          width: 100%;
          padding: 15px;
          background: #6b8f5e;
          color: white;
          border: none;
          border-radius: 10px;
          font-size: 15px;
          font-weight: 600;
          cursor: pointer;
          transition: background 0.2s;
          font-family: inherit;
          letter-spacing: 0.3px;
        }
        .signin-btn:hover { background: #5a7a4e; }
        .signin-btn:disabled { opacity: 0.6; cursor: not-allowed; }"""

new_btn = """        .signin-btn {
          width: 100%;
          padding: 15px;
          background: linear-gradient(135deg,#3d7a2e,#2d6020);
          color: #f0fff0;
          border: 1px solid rgba(74,222,128,0.3);
          border-radius: 10px;
          font-size: 15px;
          font-weight: 700;
          cursor: pointer;
          transition: all 0.25s;
          font-family: inherit;
          letter-spacing: 0.5px;
          position: relative;
          overflow: hidden;
        }
        .signin-btn::after {
          content:"";position:absolute;inset:0;
          background:linear-gradient(135deg,rgba(255,255,255,0.08),transparent);
          opacity:0;transition:opacity .2s;
        }
        .signin-btn:hover {
          background: linear-gradient(135deg,#4a8f36,#367025);
          box-shadow: 0 8px 24px rgba(45,96,32,0.5);
          transform: translateY(-1px);
        }
        .signin-btn:hover::after { opacity:1; }
        .signin-btn:disabled { opacity: 0.5; cursor: not-allowed; transform:none; box-shadow:none; }"""

c = c.replace(old_btn, new_btn)

# Fix powered by text
c = c.replace(
    'color: "#9ca3af",\n          }}>\n            Powered by LLaMA3',
    'color: "rgba(255,255,255,0.25)",\n          }}>\n            Powered by LLaMA3'
)

# Fix demo hint box
old_demo = """          <div style={{
            textAlign: "center",
            marginTop: 12,
            padding: "10px 14px",
            background: "#f0fdf4",
            border: "1px solid #bbf7d0",
            borderRadius: 8,
          }}>
            <div style={{ fontSize: 12, color: "#16a34a", fontWeight: 600, marginBottom: 2 }}>
              Demo Login
            </div>
            <div style={{ fontSize: 12, color: "#6b7280", fontFamily: "monospace" }}>
              doctor@raredx.ai &nbsp;/&nbsp; SecurePass123
            </div>
          </div>"""

new_demo = """          <div style={{
            textAlign: "center",
            marginTop: 12,
            padding: "12px 14px",
            background: "rgba(45,100,32,0.12)",
            border: "1px solid rgba(74,222,128,0.2)",
            borderRadius: 10,
          }}>
            <div style={{ fontSize: 12, color: "#86efac", fontWeight: 700, marginBottom: 4, letterSpacing:"0.5px" }}>
              Demo Login
            </div>
            <div style={{ fontSize: 12, color: "rgba(255,255,255,0.4)", fontFamily: "monospace", letterSpacing:"0.3px" }}>
              doctor@raredx.ai &nbsp;/&nbsp; SecurePass123
            </div>
          </div>"""

c = c.replace(old_demo, new_demo)

# Fix error box
old_err = """                padding: "10px 14px",
                background: "#fef2f2",
                border: "1px solid #fecaca",
                borderRadius: 8,
                fontSize: 13,
                color: "#dc2626","""
new_err = """                padding: "10px 14px",
                background: "rgba(239,68,68,0.1)",
                border: "1px solid rgba(239,68,68,0.25)",
                borderRadius: 8,
                fontSize: 13,
                color: "#f87171","""

c = c.replace(old_err, new_err)

# Fix eye button color
c = c.replace(
    'color: "#9ca3af", fontSize: 17, display: "flex",',
    'color: "rgba(255,255,255,0.35)", fontSize: 17, display: "flex",'
)

f2 = open("src/pages/Login.jsx", "w", encoding="utf-8")
f2.write(c)
f2.close()
print("Right side fully updated to match left dark green!")
