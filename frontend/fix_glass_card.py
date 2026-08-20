f = open("src/pages/Login.jsx", encoding="utf-8")
c = f.read()
f.close()

# Find the inner div (the form container) and wrap with glass card
old_inner = """        <div style={{ width: "100%", maxWidth: 420 }}>

          {/* Heading */}
          <div style={{ marginBottom: 32 }}>
            <h2 style={{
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
            </p>
          </div>"""

new_inner = """        <div style={{ width: "100%", maxWidth: 440 }}>

          {/* Glass card wrapper */}
          <div style={{
            background: "rgba(240,248,240,0.07)",
            backdropFilter: "blur(24px) saturate(1.8)",
            WebkitBackdropFilter: "blur(24px) saturate(1.8)",
            border: "1px solid rgba(255,255,255,0.13)",
            borderRadius: 24,
            padding: "38px 36px 32px",
            boxShadow: "0 8px 48px rgba(0,0,0,0.35), inset 0 1px 0 rgba(255,255,255,0.12), inset 0 -1px 0 rgba(255,255,255,0.04)",
            position: "relative",
          }}>

          {/* Heading */}
          <div style={{ marginBottom: 28 }}>
            <h2 style={{
              fontSize: 28,
              fontWeight: 700,
              color: "#ffffff",
              marginBottom: 6,
              letterSpacing: "-0.5px",
            }}>
              Welcome back
            </h2>
            <p style={{ fontSize: 14, color: "rgba(255,255,255,0.5)", margin: 0 }}>
              Sign in to your diagnostics account
            </p>
          </div>"""

c = c.replace(old_inner, new_inner)

# Now close the glass card div before the closing of the outer div
# Find the demo hint closing and add closing div
old_end = """          {/* Demo hint */}
          <div style={{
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
          </div>
        </div>"""

new_end = """          {/* Demo hint */}
          <div style={{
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
          </div>

          </div>{/* end glass card */}
        </div>"""

c = c.replace(old_end, new_end)

# Make inputs match glass card — slightly lighter bg
old_input = """        .li {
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

new_input = """        .li {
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

c = c.replace(old_input, new_input)

# Tab bar update to match glass
old_tabs = """          <div style={{
            display: "flex",
            gap: 0,
            marginBottom: 28,
            border: "1px solid rgba(100,160,70,0.25)",
            borderRadius: 12,
            overflow: "hidden",
            background: "rgba(255,255,255,0.03)",
          }}>"""

new_tabs = """          <div style={{
            display: "flex",
            gap: 0,
            marginBottom: 24,
            border: "1px solid rgba(255,255,255,0.1)",
            borderRadius: 12,
            overflow: "hidden",
            background: "rgba(255,255,255,0.04)",
          }}>"""

c = c.replace(old_tabs, new_tabs)

f2 = open("src/pages/Login.jsx", "w", encoding="utf-8")
f2.write(c)
f2.close()
print("Glass card added to right side!")
print("backdropFilter:", "backdropFilter" in c)
print("Glass card div:", "end glass card" in c)
