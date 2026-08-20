import { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";

const API = "http://localhost:8000";

export default function Login() {
  const navigate   = useNavigate();
  const canvasRef  = useRef(null);
  const [mode,     setMode]     = useState("login");
  const [email,    setEmail]    = useState("");
  const [password, setPassword] = useState("");
  const [name,     setName]     = useState("");
  const [showPass, setShowPass] = useState(false);
  const [loading,  setLoading]  = useState(false);
  const [error,    setError]    = useState("");

  // Canvas — dark green blurry bokeh background (exactly like image)
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    let animId;

    const resize = () => {
      canvas.width  = canvas.offsetWidth;
      canvas.height = canvas.offsetHeight;
    };
    resize();
    window.addEventListener("resize", resize);

    // Blobs that create the green bokeh
    const blobs = [
      { x:0.25, y:0.25, r:0.35, color:"rgba(60,110,50,0.85)"  },
      { x:0.72, y:0.18, r:0.30, color:"rgba(80,130,55,0.75)"  },
      { x:0.15, y:0.65, r:0.40, color:"rgba(45, 90,40,0.80)"  },
      { x:0.60, y:0.70, r:0.32, color:"rgba(35, 75,32,0.70)"  },
      { x:0.85, y:0.45, r:0.28, color:"rgba(70,120,48,0.65)"  },
      { x:0.40, y:0.85, r:0.25, color:"rgba(55,100,45,0.60)"  },
    ];

    let t = 0;
    const draw = () => {
      animId = requestAnimationFrame(draw);
      t += 0.003;
      const W = canvas.width;
      const H = canvas.height;

      // Deep dark background
      ctx.fillStyle = "#0a140a";
      ctx.fillRect(0, 0, W, H);

      // Draw each blob with heavy blur effect
      blobs.forEach((b, i) => {
        const bx = (b.x + Math.sin(t * 0.4 + i) * 0.06) * W;
        const by = (b.y + Math.cos(t * 0.3 + i) * 0.05) * H;
        const br = b.r * Math.min(W, H);

        const grad = ctx.createRadialGradient(bx, by, 0, bx, by, br);
        grad.addColorStop(0,   b.color);
        grad.addColorStop(0.5, b.color.replace(/[\d.]+\)$/, "0.3)"));
        grad.addColorStop(1,   "transparent");

        ctx.filter = "blur(60px)";
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(bx, by, br, 0, Math.PI * 2);
        ctx.fill();
        ctx.filter = "none";
      });

      // Overall dark overlay to keep it moody like the image
      ctx.fillStyle = "rgba(5,12,5,0.35)";
      ctx.fillRect(0, 0, W, H);
    };
    draw();

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener("resize", resize);
    };
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(""); setLoading(true);
    try {
      const url  = mode === "login" ? `${API}/auth/login` : `${API}/auth/register`;
      const body = mode === "login"
        ? { email, password }
        : { email, password, full_name: name, role: "clinician" };
      const res  = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (!res.ok) { setError(data.detail || "Authentication failed"); setLoading(false); return; }
      localStorage.setItem("token", data.access_token);
      localStorage.setItem("user", JSON.stringify(
        data.user || { email, full_name: name || email.split("@")[0], role: "clinician" }
      ));
      navigate("/dashboard");
    } catch(e) {
      setError("Connection failed — check backend is running");
      setLoading(false);
    }
  };

  return (
    <div style={{
      display: "flex",
      height: "100vh",
      width: "100vw",
      overflow: "hidden",
      fontFamily: "'Segoe UI', system-ui, -apple-system, sans-serif",
    }}>
      <style>{`
        * { box-sizing: border-box; margin: 0; padding: 0; }
        @keyframes spin { to { transform: rotate(360deg) } }
        .li {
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
        .li:focus { border-color: #6b8f5e; box-shadow: 0 0 0 3px rgba(107,143,94,0.12); }
        .signin-btn {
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
        .signin-btn:disabled { opacity: 0.6; cursor: not-allowed; }
      `}</style>

      {/* ── LEFT: Dark green bokeh panel ── */}
      <div style={{
        width: "60%",
        position: "relative",
        overflow: "hidden",
        flexShrink: 0,
      }}>
        {/* Canvas background */}
        <canvas ref={canvasRef} style={{
          position: "absolute",
          inset: 0,
          width: "100%",
          height: "100%",
        }}/>

        {/* Centered text over canvas — exactly like image */}
        <div style={{
          position: "absolute",
          inset: 0,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          padding: "40px",
          textAlign: "center",
        }}>
          <div style={{
            fontFamily: "'Segoe UI', system-ui, sans-serif",
            fontSize: 36,
            fontWeight: 600,
            color: "rgba(255,255,255,0.82)",
            lineHeight: 1.3,
            marginBottom: 20,
            letterSpacing: "-0.3px",
          }}>
            RareDX<br/>
            Diagnostics Suite
          </div>
          <div style={{
            fontFamily: "'Segoe UI', system-ui, sans-serif",
            fontSize: 20,
            fontWeight: 400,
            color: "rgba(255,255,255,0.55)",
            lineHeight: 1.5,
            maxWidth: 340,
          }}>
            AI-Powered Rare Disease<br/>
            Diagnosis System
          </div>
        </div>
      </div>

      {/* ── RIGHT: Clean white login form ── */}
      <div style={{
        flex: 1,
        background: "#ffffff",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "48px 56px",
      }}>
        <div style={{ width: "100%", maxWidth: 420 }}>

          {/* Heading */}
          <div style={{ marginBottom: 32 }}>
            <h2 style={{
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
            </p>
          </div>

          {/* Tab switcher — exactly like image */}
          <div style={{
            display: "flex",
            gap: 0,
            marginBottom: 28,
            border: "1.5px solid #e5e7eb",
            borderRadius: 12,
            overflow: "hidden",
          }}>
            <button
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
            </button>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit}>

            {mode === "register" && (
              <div style={{ marginBottom: 18 }}>
                <label style={{
                  display: "block", fontSize: 14, fontWeight: 500,
                  color: "#374151", marginBottom: 7,
                }}>
                  Full Name
                </label>
                <input
                  className="li"
                  type="text"
                  value={name}
                  onChange={e => setName(e.target.value)}
                  placeholder="Dr. Your Name"
                  required={mode === "register"}
                />
              </div>
            )}

            <div style={{ marginBottom: 18 }}>
              <label style={{
                display: "block", fontSize: 14, fontWeight: 500,
                color: "#374151", marginBottom: 7,
              }}>
                Email Address
              </label>
              <input
                className="li"
                type="email"
                value={email}
                onChange={e => setEmail(e.target.value)}
                placeholder="doctor@hospital.com"
                required
              />
            </div>

            <div style={{ marginBottom: 26 }}>
              <label style={{
                display: "block", fontSize: 14, fontWeight: 500,
                color: "#374151", marginBottom: 7,
              }}>
                Password
              </label>
              <div style={{ position: "relative" }}>
                <input
                  className="li"
                  type={showPass ? "text" : "password"}
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  required
                  style={{ paddingRight: 46 }}
                />
                <button
                  type="button"
                  onClick={() => setShowPass(!showPass)}
                  style={{
                    position: "absolute", right: 14, top: "50%",
                    transform: "translateY(-50%)",
                    background: "none", border: "none", cursor: "pointer",
                    color: "#9ca3af", fontSize: 17, display: "flex",
                    alignItems: "center", padding: 0,
                  }}>
                  {showPass ? "🙈" : "👁️"}
                </button>
              </div>
            </div>

            {error && (
              <div style={{
                padding: "10px 14px",
                background: "#fef2f2",
                border: "1px solid #fecaca",
                borderRadius: 8,
                fontSize: 13,
                color: "#dc2626",
                marginBottom: 16,
              }}>
                ⚠️ {error}
              </div>
            )}

            <button
              type="submit"
              className="signin-btn"
              disabled={loading}>
              {loading
                ? <span style={{ display:"flex", alignItems:"center", justifyContent:"center", gap:8 }}>
                    <span style={{ width:14, height:14, border:"2px solid rgba(255,255,255,0.3)", borderTopColor:"#fff", borderRadius:"50%", animation:"spin .8s linear infinite", display:"inline-block" }}/>
                    {mode === "login" ? "Signing in..." : "Creating account..."}
                  </span>
                : `Sign in →`
              }
            </button>
          </form>

          {/* Powered by line — exactly like image */}
          <div style={{
            textAlign: "center",
            marginTop: 24,
            fontSize: 13,
            color: "#9ca3af",
          }}>
            Powered by LLaMA3 · Orphanet · HPO · PubMed · ClinVar
          </div>

          {/* Demo hint */}
          <div style={{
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
          </div>
        </div>
      </div>
    </div>
  );
}
