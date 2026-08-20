f = open("src/pages/Analysis.jsx", encoding="utf-8")
content = f.read()
f.close()

old = "      setPhase('error');\n      addStep('Analysis failed — using intelligent fallback','#ef4444');"
new = "      setPhase('error');\n      addStep('Analysis failed — using intelligent fallback','#ef4444');\n      setShowRetry(true);"
content = content.replace(old, new)

old2 = "  const [topResult,    setTopResult]    = useState(null);"
new2 = "  const [topResult,    setTopResult]    = useState(null);\n  const [showRetry,    setShowRetry]    = useState(false);"
content = content.replace(old2, new2)

# Add retry button before the progress bar card
old3 = "          {/* Progress bar */"
new3 = """          {/* Retry button */}
          {showRetry && (
            <div style={{ padding:'14px 20px', background:'#fff1f2', border:'1px solid #fca5a5', borderRadius:12, marginBottom:16, display:'flex', justifyContent:'space-between', alignItems:'center' }}>
              <div>
                <div style={{ fontWeight:700, fontSize:14, color:'#991b1b' }}>Analysis encountered an error</div>
                <div style={{ fontSize:12, color:'#991b1b', marginTop:2 }}>Using fallback diagnosis — you can retry or go back to add more symptoms</div>
              </div>
              <div style={{ display:'flex', gap:8 }}>
                <button onClick={() => { localStorage.removeItem('analysis_result'); navigate('/new-case'); }}
                  style={{ padding:'9px 18px', background:'var(--surface)', color:'var(--text2)', border:'1px solid var(--border)', borderRadius:8, fontWeight:600, fontSize:13, cursor:'pointer' }}>
                  ← Add Symptoms
                </button>
                <button onClick={() => { window.location.reload(); }}
                  style={{ padding:'9px 18px', background:'#ef4444', color:'white', border:'none', borderRadius:8, fontWeight:700, fontSize:13, cursor:'pointer' }}>
                  🔄 Retry Analysis
                </button>
              </div>
            </div>
          )}

          {/* Progress bar */}"""
content = content.replace(old3, new3)

f2 = open("src/pages/Analysis.jsx", "w", encoding="utf-8")
f2.write(content)
f2.close()
print("Analysis retry button added!")
print("showRetry state:", "showRetry" in content)
