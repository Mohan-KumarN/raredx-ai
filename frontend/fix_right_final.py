f = open("src/pages/Login.jsx", encoding="utf-8")
c = f.read()
f.close()

# Step 1: Fix right panel back to WHITE background
old_right_bg = """      {/* ── RIGHT: Dark premium login form ── */}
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

new_right_bg = """      {/* ── RIGHT: White background with glass card ── */}
      <div style={{
        flex: 1,
        background: "#ffffff",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "48px 56px",
        position: "relative",
        overflow: "hidden",
      }}>
        {/* subtle light dot pattern */}
        <div style={{position:"absolute",inset:0,backgroundImage:"radial-gradient(rgba(22,163,74,0.05) 1px,transparent 1px)",backgroundSize:"28px 28px",pointerEvents:"none"}}/>"""

c = c.replace(old_right_bg, new_right_bg)

# Step 2: Fix heading colors to dark (white bg)
c = c.replace(
    'color: "#ffffff",\n              marginBottom: 6,\n            letterSpacing: "-0.5px",\n            }}\n          >\n              Welcome back',
    'color: "#0f172a",\n              marginBottom: 6,\n            letterSpacing: "-0.5px",\n            }}\n          >\n              Welcome back'
)
c = c.replace(
    'color: "rgba(255,255,255,0.5)", margin: 0 }}\n          >\n              Sign in to your diagnostics account',
    'color: "#6b7280", margin: 0 }}\n          >\n              Sign in to your diagnostics account'
)

# Step 3: Fix glass card to white frosted glass
old_glass = """          {/* Glass card wrapper */}
          <div style={{
            background: "rgba(240,248,240,0.07)",
            backdropFilter: "blur(24px) saturate(1.8)",
            WebkitBackdropFilter: "blur(24px) saturate(1.8)",
            border: "1px solid rgba(255,255,255,0.13)",
            borderRadius: 24,
            padding: "38px 36px 32px",
            boxShadow: "0 8px 48px rgba(0,0,0,0.35), inset 0 1px 0 rgba(255,255,255,0.12), inset 0 -1px 0 rgba(255,255,255,0.04)",
            position: "relative",
          }}>"""

new_glass = """          {/* Glass card wrapper — white frosted */}
          <div style={{
            background: "rgba(255,255,255,0.82)",
            backdropFilter: "blur(20px) saturate(1.5)",
            WebkitBackdropFilter: "blur(20px) saturate(1.5)",
            border: "1px solid rgba(226,232,240,0.9)",
            borderRadius: 20,
            padding: "36px 34px 30px",
            boxShadow: "0 4px 32px rgba(0,0,0,0.06), 0 1px 2px rgba(0,0,0,0.04), inset 0 1px 0 rgba(255,255,255,1)",
            position: "relative",
          }}>"""

c = c.replace(old_glass, new_glass)

# Step 4: Fix heading INSIDE glass card to dark colors
c = c.replace(
    'color: "#ffffff",\n            marginBottom: 6,\n            letterSpacing: "-0.5px",',
    'color: "#0f172a",\n            marginBottom: 6,\n            letterSpacing: "-0.5px",'
)
c = c.replace(
    'color: "rgba(255,255,255,0.5)", margin: 0 }}',
    'color: "#64748b", margin: 0 }}'
)

# Step 5: Fix tab bar to light style
old_tabs = """          <div style={{
            display: "flex",
            gap: 0,
            marginBottom: 24,
            border: "1px solid rgba(255,255,255,0.1)",
            borderRadius: 12,
            overflow: "hidden",
            background: "rgba(255,255,255,0.04)",
          }}>"""

new_tabs = """          <div style={{
            display: "flex",
            gap: 0,
            marginBottom: 24,
            border: "1.5px solid #e2e8f0",
            borderRadius: 12,
            overflow: "hidden",
            background: "#f8fafc",
          }}>"""

c = c.replace(old_tabs, new_tabs)

# Step 6: Fix tab buttons to light style
old_tab_signin = """            <button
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

new_tab_signin = """            <button
              onClick={() => { setMode("login"); setError(""); }}
              style={{
                flex: 1,
                padding: "12px 16px",
                background: mode === "login" ? "#ffffff" : "transparent",
                color: mode === "login" ? "#16a34a" : "#94a3b8",
                border: "none",
                fontWeight: mode === "login" ? 700 : 500,
                fontSize: 14,
                cursor: "pointer",
                fontFamily: "inherit",
                transition: "all 0.2s",
                boxShadow: mode === "login" ? "inset 0 -2px 0 #16a34a, 0 1px 4px rgba(0,0,0,0.06)" : "none",
              }}>
              Sign In
            </button>
            <div style={{ width: 1, background: "#e2e8f0" }}/>
            <button
              onClick={() => { setMode("register"); setError(""); }}
              style={{
                flex: 1,
                padding: "12px 16px",
                background: mode === "register" ? "#ffffff" : "transparent",
                color: mode === "register" ? "#16a34a" : "#94a3b8",
                border: "none",
                fontWeight: mode === "register" ? 700 : 500,
                fontSize: 14,
                cursor: "pointer",
                fontFamily: "inherit",
                transition: "all 0.2s",
                boxShadow: mode === "register" ? "inset 0 -2px 0 #16a34a, 0 1px 4px rgba(0,0,0,0.06)" : "none",
              }}>
              Register
            </button>"""

c = c.replace(old_tab_signin, new_tab_signin)

# Step 7: Fix label colors to dark
c = c.replace(
    "color: \"rgba(255,255,255,0.5)\", marginBottom: 7,",
    "color: \"#374151\", marginBottom: 7,"
)

# Step 8: Fix inputs to light style
old_input_css = """        .li {
          width: 100%;
          padding: 13px 16px;
          background: rgba(255,255,255,0.07);
          border: 1px solid rgba(255,255,255,0.12);
          border-radius: 10px;
          font-size: 14px;
          color: #ffffff;
          outline: none;
          transition: all 0.2s;
          font-family: inherit;
          color-scheme: dark;
        }
        .li::placeholder { color: rgba(255,255,255,0.28); }
        .li:focus {
          border-color: rgba(74,222,128,0.55);
          background: rgba(74,222,128,0.07);
          box-shadow: 0 0 0 3px rgba(74,222,128,0.12);
        }"""

new_input_css = """        .li {
          width: 100%;
          padding: 13px 16px;
          background: #f8fafc;
          border: 1.5px solid #e2e8f0;
          border-radius: 10px;
          font-size: 14px;
          color: #0f172a;
          outline: none;
          transition: all 0.2s;
          font-family: inherit;
        }
        .li::placeholder { color: #94a3b8; }
        .li:focus {
          border-color: #16a34a;
          background: #ffffff;
          box-shadow: 0 0 0 3px rgba(22,163,74,0.10);
        }"""

c = c.replace(old_input_css, new_input_css)

# Step 9: Fix button to bright green (light version)
old_btn_css = """        .signin-btn {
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

new_btn_css = """        .signin-btn {
          width: 100%;
          padding: 14px;
          background: linear-gradient(135deg,#16a34a,#15803d);
          color: #ffffff;
          border: none;
          border-radius: 10px;
          font-size: 15px;
          font-weight: 700;
          cursor: pointer;
          transition: all 0.25s;
          font-family: inherit;
          letter-spacing: 0.3px;
          position: relative;
          overflow: hidden;
        }
        .signin-btn::after {
          content:"";position:absolute;inset:0;
          background:linear-gradient(135deg,rgba(255,255,255,0.15),transparent);
          opacity:0;transition:opacity .2s;
        }
        .signin-btn:hover {
          background: linear-gradient(135deg,#15803d,#166534);
          box-shadow: 0 8px 24px rgba(22,163,74,0.35);
          transform: translateY(-1px);
        }
        .signin-btn:hover::after { opacity:1; }
        .signin-btn:disabled { opacity: 0.5; cursor: not-allowed; transform:none; box-shadow:none; }"""

c = c.replace(old_btn_css, new_btn_css)

# Step 10: Fix powered by text to gray
c = c.replace(
    'color: "rgba(255,255,255,0.25)",\n          }}>\n            Powered by LLaMA3',
    'color: "#94a3b8",\n          }}>\n            Powered by LLaMA3'
)

# Step 11: Fix demo box to light green
old_demo = """          <div style={{
            textAlign: "center",
            marginTop: 12,
            padding: "12px 14px",
            background: "rgba(45,100,32,0.15)",
            border: "1px solid rgba(74,222,128,0.18)",
            borderRadius: 10,
          }}>
            <div style={{ fontSize: 12, color: "#86efac", fontWeight: 700, marginBottom: 4, letterSpacing:"0.5px" }}>
              Demo Login
            </div>
            <div style={{ fontSize: 12, color: "rgba(255,255,255,0.4)", fontFamily: "monospace", letterSpacing:"0.3px" }}>
              doctor@raredx.ai &nbsp;/&nbsp; SecurePass123
            </div>
          </div>"""

new_demo = """          <div style={{
            textAlign: "center",
            marginTop: 12,
            padding: "12px 14px",
            background: "#f0fdf4",
            border: "1px solid #bbf7d0",
            borderRadius: 10,
          }}>
            <div style={{ fontSize: 12, color: "#16a34a", fontWeight: 700, marginBottom: 4, letterSpacing:"0.5px" }}>
              Demo Login
            </div>
            <div style={{ fontSize: 12, color: "#64748b", fontFamily: "monospace", letterSpacing:"0.3px" }}>
              doctor@raredx.ai &nbsp;/&nbsp; SecurePass123
            </div>
          </div>"""

c = c.replace(old_demo, new_demo)

# Step 12: Fix eye icon color
c = c.replace(
    'color: "rgba(255,255,255,0.35)", fontSize: 17, display: "flex",',
    'color: "#94a3b8", fontSize: 17, display: "flex",'
)

# Step 13: Fix error box
c = c.replace(
    'background: "rgba(239,68,68,0.1)",\n                border: "1px solid rgba(239,68,68,0.25)",\n                borderRadius: 8,\n                fontSize: 13,\n                color: "#f87171",',
    'background: "#fef2f2",\n                border: "1px solid #fecaca",\n                borderRadius: 8,\n                fontSize: 13,\n                color: "#dc2626",'
)

f2 = open("src/pages/Login.jsx", "w", encoding="utf-8")
f2.write(c)
f2.close()
print("Done! Right side = white bg + white glass card + same layout as image 2")
