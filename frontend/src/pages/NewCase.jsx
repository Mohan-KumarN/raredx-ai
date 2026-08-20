import { useState, useEffect, useCallback, useRef } from "react";
import { useNavigate } from "react-router-dom";
import Sidebar from "../components/Sidebar";
import Topbar from "../components/Topbar";

const API = "http://localhost:8000";

// ── Symptom Tab ───────────────────────────────────────────────────
function SymptomTab({ selected, setSelected, token }) {
  const [categories, setCategories] = useState([]);
  const [loading,    setLoading]    = useState(true);
  const [search,     setSearch]     = useState("");
  const [expanded,   setExpanded]   = useState({});
  const headers = { Authorization: `Bearer ${token}` };

  useEffect(() => {
    fetch(`${API}/newcase/symptom-categories`, { headers })
      .then(r => r.json())
      .then(d => {
        const cats = d.categories || [];
        setCategories(cats);
        const exp = {};
        cats.forEach(c => { exp[c.name] = false; });
        if (cats.length > 0) exp[cats[0].name] = true;
        setExpanded(exp);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  const toggleSymptom = (sym) => {
    setSelected(prev => {
      const exists = prev.find(s => s.name === sym.name);
      if (exists) return prev.filter(s => s.name !== sym.name);
      return [...prev, { name: sym.name, hpo_code: sym.hpo, source: "form" }];
    });
  };

  const isSelected = (name) => selected.some(s => s.name === name);

  const filtered = categories.map(cat => ({
    ...cat,
    symptoms: cat.symptoms.filter(s =>
      !search ||
      s.name.toLowerCase().includes(search.toLowerCase()) ||
      s.label.toLowerCase().includes(search.toLowerCase())
    )
  })).filter(cat => !search || cat.symptoms.length > 0);

  const selectedInCat = (cat) => cat.symptoms.filter(s => isSelected(s.name)).length;

  if (loading) return (
    <div style={{ padding:40, textAlign:"center", color:"var(--text3)" }}>
      <div style={{ fontSize:32, marginBottom:8 }}>⏳</div>
      <div>Loading symptoms...</div>
    </div>
  );

  return (
    <div>
      {/* Search bar */}
      <div style={{ position:"relative", marginBottom:16 }}>
        <span style={{ position:"absolute", left:14, top:"50%", transform:"translateY(-50%)", fontSize:15, color:"var(--text3)" }}>🔍</span>
        <input
          value={search}
          onChange={e => setSearch(e.target.value)}
          placeholder="Search symptoms (e.g. hepatomegaly, ataxia, bone pain)..."
          style={{ width:"100%", padding:"11px 14px 11px 40px", background:"var(--surface2)", border:"1.5px solid var(--border)", borderRadius:12, fontSize:13, outline:"none", color:"var(--text)", transition:"border-color .2s" }}
          onFocus={e => e.target.style.borderColor="var(--primary)"}
          onBlur={e => e.target.style.borderColor="var(--border)"}
        />
        {search && (
          <button onClick={() => setSearch("")}
            style={{ position:"absolute", right:12, top:"50%", transform:"translateY(-50%)", background:"none", border:"none", cursor:"pointer", color:"var(--text3)", fontSize:18, padding:0 }}>
            ✕
          </button>
        )}
      </div>

      {/* Category list */}
      <div style={{ display:"flex", flexDirection:"column", gap:8, maxHeight:480, overflowY:"auto", paddingRight:2 }}>
        {filtered.map(cat => {
          const selCount = selectedInCat(cat);
          const isOpen   = expanded[cat.name];
          return (
            <div key={cat.name} style={{ background:"var(--surface2)", borderRadius:14, overflow:"hidden", border:`1.5px solid ${selCount > 0 ? cat.color + "40" : "var(--border)"}`, transition:"border-color .2s" }}>

              {/* Category header */}
              <div
                onClick={() => setExpanded(p => ({ ...p, [cat.name]: !p[cat.name] }))}
                style={{ display:"flex", justifyContent:"space-between", alignItems:"center", padding:"13px 18px", cursor:"pointer", background: selCount > 0 ? `${cat.color}08` : "transparent", transition:"background .2s" }}
                onMouseEnter={e => e.currentTarget.style.background = `${cat.color}06`}
                onMouseLeave={e => e.currentTarget.style.background = selCount > 0 ? `${cat.color}08` : "transparent"}>
                <div style={{ display:"flex", alignItems:"center", gap:10 }}>
                  <span style={{ fontSize:18 }}>{cat.icon}</span>
                  <span style={{ fontSize:14, fontWeight:700, color:"var(--text)" }}>{cat.name}</span>
                  {selCount > 0 && (
                    <span style={{ fontSize:10, fontWeight:700, padding:"2px 9px", borderRadius:100, background:cat.color, color:"white" }}>
                      {selCount} selected
                    </span>
                  )}
                </div>
                <div style={{ display:"flex", alignItems:"center", gap:10 }}>
                  <span style={{ fontSize:11, color:"var(--text3)" }}>{cat.symptoms.length} symptoms</span>
                  <span style={{ fontSize:12, color:"var(--text3)", transition:"transform .2s", display:"inline-block", transform: isOpen ? "rotate(180deg)" : "none" }}>▼</span>
                </div>
              </div>

              {/* Symptoms grid */}
              {isOpen && (
                <div style={{ padding:"10px 14px 14px", borderTop:"1px solid var(--border)", display:"flex", flexWrap:"wrap", gap:7 }}>
                  {cat.symptoms.map(sym => {
                    const sel = isSelected(sym.name);
                    return (
                      <button
                        key={sym.name}
                        onClick={() => toggleSymptom(sym)}
                        style={{
                          padding:"7px 14px",
                          borderRadius:100,
                          border:`1.5px solid ${sel ? cat.color : "var(--border)"}`,
                          background: sel ? `${cat.color}15` : "var(--surface)",
                          color: sel ? cat.color : "var(--text)",
                          fontSize:12,
                          fontWeight: sel ? 700 : 400,
                          cursor:"pointer",
                          transition:"all .15s",
                          display:"flex",
                          alignItems:"center",
                          gap:5,
                          userSelect:"none",
                          lineHeight:1,
                        }}>
                        {sel && <span style={{ fontSize:10 }}>✓</span>}
                        {sym.label}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Selected summary */}
      {selected.length > 0 && (
        <div style={{ marginTop:16, padding:"14px 18px", background:"#f0fdf4", border:"1.5px solid #86efac", borderRadius:12 }}>
          <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:10 }}>
            <span style={{ fontSize:13, fontWeight:700, color:"#15803d" }}>
              ✅ {selected.length} symptom{selected.length !== 1 ? "s" : ""} selected
            </span>
            <button onClick={() => setSelected([])}
              style={{ fontSize:11, color:"#ef4444", background:"none", border:"none", cursor:"pointer", fontWeight:600 }}>
              Clear all
            </button>
          </div>
          <div style={{ display:"flex", flexWrap:"wrap", gap:6 }}>
            {selected.map(s => (
              <span key={s.name}
                onClick={() => setSelected(p => p.filter(x => x.name !== s.name))}
                style={{ fontSize:12, padding:"4px 12px", borderRadius:100, background:"white", border:"1.5px solid #86efac", color:"#15803d", cursor:"pointer", fontWeight:500, display:"flex", alignItems:"center", gap:4 }}>
                {s.name} <span style={{ fontSize:13, opacity:0.6 }}>✕</span>
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

// ── Notes Tab ─────────────────────────────────────────────────────
function NotesTab({ notes, setNotes, onDetected, token }) {
  const [detecting, setDetecting] = useState(false);
  const [detected,  setDetected]  = useState([]);
  const [charCount, setCharCount] = useState(0);
  const timerRef = useRef(null);
  const headers  = { Authorization: `Bearer ${token}` };

  const TEMPLATES = [
    "10-year-old with enlarged liver and spleen since age 5. Bone pain and fatigue noted. Family history positive. Hemoglobin 8.2 g/dL, platelets 85k.",
    "8-month-old infant with poor muscle tone (hypotonia), respiratory difficulties, and enlarged heart. No seizures reported.",
    "25-year-old with progressive ataxia, cognitive decline, and peripheral neuropathy since adolescence.",
    "Patient presents with recurrent infections, partial albinism, and hepatosplenomegaly since infancy.",
  ];

  useEffect(() => {
    setCharCount(notes.length);
    if (timerRef.current) clearTimeout(timerRef.current);
    if (notes.trim().length < 20) { setDetected([]); return; }
    timerRef.current = setTimeout(async () => {
      setDetecting(true);
      try {
        const res  = await fetch(`${API}/nlp/extract`, {
          method:"POST",
          headers: { ...headers, "Content-Type":"application/json" },
          body: JSON.stringify({ clinical_text: notes }),
        });
        const data = await res.json();
        const syms = (data.features?.confirmed_symptoms || []).map(s => s.name || s);
        setDetected(syms);
      } catch(e) { console.error(e); }
      finally { setDetecting(false); }
    }, 700);
    return () => { if(timerRef.current) clearTimeout(timerRef.current); };
  }, [notes]);

  return (
    <div>
      <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:12 }}>
        <div style={{ fontSize:13, color:"var(--text2)" }}>Describe the patient clinical presentation in detail</div>
        <select onChange={e => { if(e.target.value) { setNotes(e.target.value); e.target.value=""; } }}
          style={{ padding:"6px 10px", background:"var(--surface2)", border:"1px solid var(--border)", borderRadius:8, fontSize:12, color:"var(--text2)", cursor:"pointer", outline:"none" }}>
          <option value="">📋 Use Template</option>
          {TEMPLATES.map((t,i) => <option key={i} value={t}>Template {i+1}</option>)}
        </select>
      </div>

      <textarea
        value={notes}
        onChange={e => setNotes(e.target.value)}
        placeholder={`Describe clinical presentation...\n\nExample:\n"10-year-old with enlarged liver and spleen since age 5. Bone pain and fatigue. Family history positive. Hemoglobin 8.2 g/dL."`}
        style={{ width:"100%", height:220, padding:16, background:"var(--surface2)", border:"1.5px solid var(--border)", borderRadius:12, fontSize:13, color:"var(--text)", outline:"none", resize:"none", fontFamily:"Inter, sans-serif", lineHeight:1.7, transition:"border-color .2s" }}
        onFocus={e => e.target.style.borderColor="var(--primary)"}
        onBlur={e => e.target.style.borderColor="var(--border)"}
      />

      <div style={{ display:"flex", justifyContent:"space-between", marginTop:6, marginBottom:14 }}>
        <span style={{ fontSize:11, color:charCount>50?"var(--primary)":"var(--text3)", fontWeight:charCount>50?600:400 }}>
          {charCount} characters {charCount>50 ? "✓" : "(min 20)"}
        </span>
        {detecting && <span style={{ fontSize:11, color:"var(--primary)", fontWeight:600 }}>🔬 Extracting symptoms...</span>}
      </div>

      {detected.length > 0 && (
        <div style={{ padding:16, background:"#f0f9ff", border:"1.5px solid #bae6fd", borderRadius:12 }}>
          <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:10 }}>
            <div style={{ fontSize:13, fontWeight:700, color:"#0369a1" }}>
              🔬 Auto-detected {detected.length} symptom{detected.length!==1?"s":""}
            </div>
            <button onClick={() => onDetected(detected)}
              style={{ padding:"7px 16px", background:"#0ea5e9", color:"white", border:"none", borderRadius:8, fontSize:12, cursor:"pointer", fontWeight:700 }}>
              + Add All
            </button>
          </div>
          <div style={{ display:"flex", flexWrap:"wrap", gap:6 }}>
            {detected.map(s => (
              <span key={s} onClick={() => onDetected([s])}
                style={{ fontSize:12, padding:"4px 12px", borderRadius:100, background:"white", border:"1px solid #bae6fd", color:"#0369a1", cursor:"pointer", fontWeight:500 }}>
                + {s}
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

// ── Upload Tab ─────────────────────────────────────────────────────
function UploadTab({ onExtracted, onSwitchTab, token }) {
  const [dragging,   setDragging]   = useState(false);
  const [uploading,  setUploading]  = useState(false);
  const [progress,   setProgress]   = useState(0);
  const [result,     setResult]     = useState(null);
  const [error,      setError]      = useState("");
  const [medicalScan,setMedicalScan]= useState(null);
  const [radioText,  setRadioText]  = useState("");
  const [extracting, setExtracting] = useState(false);
  const fileRef = useRef(null);
  const headers = { Authorization: `Bearer ${token}` };

  const processFile = async (file) => {
    setError(""); setResult(null); setMedicalScan(null);
    setUploading(true); setProgress(10);
    const formData = new FormData();
    formData.append("file", file);
    const progTimer = setInterval(() => setProgress(p => p < 85 ? p + 8 : p), 300);
    try {
      const res  = await fetch(`${API}/newcase/extract-from-file`, { method:"POST", headers, body:formData });
      clearInterval(progTimer); setProgress(100);
      const data = await res.json();
      if (data.message === "medical_image_detected" || data.is_medical_scan) {
        setMedicalScan({ filename:file.name, size:(file.size/1024).toFixed(1) });
      } else if (data.success) {
        setResult(data);
      } else {
        setError(data.error || "Could not extract text");
      }
    } catch(e) { clearInterval(progTimer); setError("Upload failed"); }
    finally { setUploading(false); setTimeout(()=>setProgress(0),1000); }
  };

  const onDrop = (e) => { e.preventDefault(); setDragging(false); const f=e.dataTransfer?.files[0]; if(f) processFile(f); };

  if (medicalScan) return (
    <div>
      <div style={{ padding:"18px 22px", background:"#fef9ec", border:"2px solid #f59e0b", borderRadius:14, marginBottom:16 }}>
        <div style={{ display:"flex", gap:14, alignItems:"flex-start" }}>
          <span style={{ fontSize:36 }}>📷</span>
          <div style={{ flex:1 }}>
            <div style={{ fontWeight:800, fontSize:16, color:"#92400e", marginBottom:4 }}>Medical Imaging File Detected</div>
            <div style={{ fontSize:12, fontFamily:"monospace", color:"#92400e", marginBottom:6 }}>{medicalScan.filename} ({medicalScan.size} KB)</div>
            <div style={{ fontSize:13, color:"#78350f", lineHeight:1.6 }}>RareDx AI is symptom-based and cannot analyze raw MRI/X-ray images directly. Please use one of the options below.</div>
          </div>
          <button onClick={() => setMedicalScan(null)} style={{ background:"none", border:"none", cursor:"pointer", color:"#92400e", fontSize:18 }}>✕</button>
        </div>
      </div>

      {/* Option 1 */}
      <div style={{ border:"2px solid var(--primary)", borderRadius:14, overflow:"hidden", marginBottom:12 }}>
        <div style={{ padding:"12px 18px", background:"var(--primary)", display:"flex", alignItems:"center", gap:10 }}>
          <div style={{ width:24, height:24, borderRadius:6, background:"rgba(255,255,255,0.2)", display:"flex", alignItems:"center", justifyContent:"center", fontWeight:800, color:"white", fontSize:13 }}>1</div>
          <div style={{ fontWeight:700, fontSize:14, color:"white" }}>Paste Radiologist Report Text</div>
          <span style={{ marginLeft:"auto", fontSize:10, background:"rgba(255,255,255,0.2)", color:"white", padding:"2px 10px", borderRadius:100, fontWeight:600 }}>Recommended</span>
        </div>
        <div style={{ padding:18 }}>
          <textarea value={radioText} onChange={e=>setRadioText(e.target.value)}
            placeholder="Paste radiologist findings here... e.g. MRI shows hepatosplenomegaly, white matter changes..."
            style={{ width:"100%", height:110, padding:12, background:"var(--surface2)", border:"1px solid var(--border)", borderRadius:10, fontSize:13, color:"var(--text)", resize:"none", outline:"none", fontFamily:"Inter,sans-serif", lineHeight:1.7 }}
            onFocus={e=>e.target.style.borderColor="var(--primary)"} onBlur={e=>e.target.style.borderColor="var(--border)"}/>
          <button onClick={async()=>{
            if(radioText.trim().length<10){return;}
            setExtracting(true);
            try{
              const res=await fetch(`${API}/nlp/extract`,{method:"POST",headers:{...headers,"Content-Type":"application/json"},body:JSON.stringify({clinical_text:radioText})});
              const data=await res.json();
              const syms=(data.features?.confirmed_symptoms||[]).map(s=>s.name||s);
              if(syms.length>0){onExtracted(syms);setMedicalScan(null);setRadioText("");}
            }catch(e){}finally{setExtracting(false);}
          }} disabled={extracting||radioText.trim().length<10}
            style={{ marginTop:10, width:"100%", padding:"11px", background:radioText.trim().length>=10?"var(--primary)":"var(--surface2)", color:radioText.trim().length>=10?"white":"var(--text3)", border:"none", borderRadius:10, fontWeight:700, fontSize:13, cursor:radioText.trim().length>=10?"pointer":"not-allowed" }}>
            {extracting?"Extracting...":"🔬 Extract Symptoms from Report"}
          </button>
        </div>
      </div>

      {/* Option 2 */}
      <div style={{ border:"1px solid var(--border)", borderRadius:12, padding:"14px 18px", display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:10 }}>
        <div>
          <div style={{ fontWeight:700, fontSize:13, color:"var(--text)" }}>2. Select Symptoms Manually</div>
          <div style={{ fontSize:12, color:"var(--text3)", marginTop:2 }}>Use the symptom panel to manually select findings</div>
        </div>
        <button onClick={() => { setMedicalScan(null); onSwitchTab("symptoms"); }}
          style={{ padding:"8px 16px", background:"var(--primary-light)", color:"var(--primary)", border:"1px solid var(--primary)", borderRadius:8, fontWeight:700, fontSize:12, cursor:"pointer" }}>
          Go to Symptoms →
        </button>
      </div>

      {/* Supported types */}
      <div style={{ padding:"12px 16px", background:"var(--surface2)", borderRadius:10, border:"1px solid var(--border)" }}>
        <div style={{ fontWeight:700, fontSize:11, color:"var(--text)", marginBottom:8 }}>What RareDx AI supports:</div>
        <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:5 }}>
          {[["✅","Clinical notes text"],["✅","PDF lab reports"],["✅","TXT / DOCX files"],["✅","Radiologist text"],["❌","Raw MRI images"],["❌","X-ray / CT scans"]].map(([icon,label],i)=>(
            <div key={i} style={{ display:"flex", gap:6, alignItems:"center", fontSize:12, color:icon==="✅"?"#15803d":"#991b1b" }}>
              <span>{icon}</span>{label}
            </div>
          ))}
        </div>
      </div>
    </div>
  );

  return (
    <div>
      <div onDragOver={e=>{e.preventDefault();setDragging(true);}} onDragLeave={()=>setDragging(false)} onDrop={onDrop}
        onClick={()=>fileRef.current?.click()}
        style={{ border:`2px dashed ${dragging?"var(--primary)":"var(--border)"}`, borderRadius:14, padding:"36px 20px", textAlign:"center", cursor:"pointer", background:dragging?"var(--primary-light)":"var(--surface2)", transition:"all .2s", marginBottom:14 }}>
        <input ref={fileRef} type="file" style={{ display:"none" }} accept=".pdf,.txt,.docx,.jpg,.jpeg,.png"
          onChange={e=>{if(e.target.files[0])processFile(e.target.files[0]);}}/>
        <div style={{ fontSize:40, marginBottom:10 }}>{dragging?"📂":"📁"}</div>
        <div style={{ fontWeight:700, fontSize:15, color:"var(--text)", marginBottom:6 }}>{dragging?"Drop file here!":"Drop medical file or click to browse"}</div>
        <div style={{ fontSize:12, color:"var(--text3)", marginBottom:12 }}>PDF · TXT · DOCX (auto-extract) · JPG · PNG (guided)</div>
      </div>

      {uploading && (
        <div style={{ marginBottom:14 }}>
          <div style={{ display:"flex", justifyContent:"space-between", fontSize:12, color:"var(--text2)", marginBottom:5 }}>
            <span>Processing...</span><span>{progress}%</span>
          </div>
          <div style={{ height:7, background:"var(--surface2)", borderRadius:4 }}>
            <div style={{ height:"100%", width:`${progress}%`, background:"var(--primary)", borderRadius:4, transition:"width .3s" }}/>
          </div>
        </div>
      )}

      {error && <div style={{ padding:12, background:"#fff1f2", border:"1px solid #fca5a5", borderRadius:10, fontSize:13, color:"#991b1b", marginBottom:12 }}>❌ {error}</div>}

      {result && (
        <div style={{ display:"flex", flexDirection:"column", gap:10 }}>
          <div style={{ padding:14, background:"#f0fdf4", border:"1px solid #86efac", borderRadius:10 }}>
            <div style={{ fontWeight:700, color:"#15803d", marginBottom:4 }}>✅ {result.filename}</div>
            <div style={{ fontSize:12, color:"#16a34a" }}>Found {result.symptoms_found} symptom{result.symptoms_found!==1?"s":""}</div>
          </div>
          {result.confirmed.length > 0 && (
            <div style={{ padding:14, background:"#f0f9ff", border:"1px solid #bae6fd", borderRadius:10 }}>
              <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:10 }}>
                <div style={{ fontWeight:700, color:"#0369a1", fontSize:13 }}>🔬 {result.confirmed.length} symptoms detected</div>
                <button onClick={()=>onExtracted(result.confirmed)} style={{ padding:"6px 14px", background:"#0ea5e9", color:"white", border:"none", borderRadius:8, fontSize:12, cursor:"pointer", fontWeight:700 }}>+ Add All</button>
              </div>
              <div style={{ display:"flex", flexWrap:"wrap", gap:6 }}>
                {result.confirmed.map(s=>(
                  <span key={s} onClick={()=>onExtracted([s])} style={{ fontSize:12, padding:"4px 12px", borderRadius:100, background:"white", border:"1px solid #bae6fd", color:"#0369a1", cursor:"pointer" }}>+ {s}</span>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// ── Patient Info Sidebar ──────────────────────────────────────────
function PatientSidebar({ info, setInfo }) {
  const fields = [
    { key:"age_range",   label:"Age Range",    opts:["Neonatal (0-1m)","Infancy (1-12m)","Childhood (1-12y)","Adolescence (13-18y)","Young Adult (18-35y)","Adult (35-60y)","Elderly (60y+)","Unknown"] },
    { key:"sex",         label:"Biological Sex",opts:["Male","Female","Unknown"] },
    { key:"onset_age",   label:"Symptom Onset", opts:["At birth","Infancy","Childhood","Adolescence","Adulthood","Unknown"] },
    { key:"progression", label:"Progression",   opts:["Slowly progressive","Rapidly progressive","Episodic","Stable","Unknown"] },
    { key:"priority",    label:"Priority",       opts:["normal","urgent","critical"] },
  ];

  const PRIORITY_COLORS = { normal:"#16a34a", urgent:"#f59e0b", critical:"#ef4444" };
  const PRIORITY_BGS    = { normal:"#dcfce7",  urgent:"#fef3c7",  critical:"#fee2e2" };

  return (
    <div style={{ width:280, flexShrink:0, display:"flex", flexDirection:"column", gap:12 }}>
      <div className="card" style={{ padding:20 }}>
        <div style={{ fontWeight:700, fontSize:14, color:"var(--text)", marginBottom:16, paddingBottom:10, borderBottom:"1px solid var(--border)", display:"flex", alignItems:"center", gap:8 }}>
          <span style={{ fontSize:18 }}>🧾</span> Patient Context
        </div>

        {fields.map(f => (
          <div key={f.key} style={{ marginBottom:14 }}>
            <label style={{ display:"block", fontSize:10, fontWeight:700, color:"var(--text3)", textTransform:"uppercase", letterSpacing:0.8, marginBottom:5 }}>
              {f.label}
            </label>
            <select value={info[f.key]||""} onChange={e=>setInfo(p=>({...p,[f.key]:e.target.value}))}
              style={{ width:"100%", padding:"9px 12px", background:"var(--surface2)", border:"1.5px solid var(--border)", borderRadius:9, fontSize:13, color:"var(--text)", outline:"none", cursor:"pointer", transition:"border-color .2s" }}
              onFocus={e=>e.target.style.borderColor="var(--primary)"}
              onBlur={e=>e.target.style.borderColor="var(--border)"}>
              <option value="">Select...</option>
              {f.opts.map(o => <option key={o} value={o}>{f.key==="priority"?o.charAt(0).toUpperCase()+o.slice(1):o}</option>)}
            </select>
            {f.key==="priority" && info.priority && (
              <div style={{ marginTop:6, padding:"4px 12px", borderRadius:100, background:PRIORITY_BGS[info.priority], color:PRIORITY_COLORS[info.priority], fontSize:11, fontWeight:700, display:"inline-block" }}>
                {info.priority.charAt(0).toUpperCase()+info.priority.slice(1)} Priority
              </div>
            )}
          </div>
        ))}

        {[
          { key:"family_history", label:"Family History Positive" },
          { key:"consanguinity",  label:"Consanguineous Parents"  },
        ].map(t => (
          <div key={t.key} style={{ display:"flex", justifyContent:"space-between", alignItems:"center", padding:"10px 0", borderTop:"1px solid var(--border)" }}>
            <span style={{ fontSize:13, color:"var(--text)", fontWeight:500 }}>{t.label}</span>
            <div onClick={() => setInfo(p=>({...p,[t.key]:!p[t.key]}))}
              style={{ width:44, height:24, borderRadius:12, background:info[t.key]?"var(--primary)":"#cbd5e1", cursor:"pointer", position:"relative", transition:"background .2s" }}>
              <div style={{ position:"absolute", top:3, left:info[t.key]?21:3, width:18, height:18, borderRadius:"50%", background:"white", transition:"left .2s", boxShadow:"0 1px 3px rgba(0,0,0,0.2)" }}/>
            </div>
          </div>
        ))}
      </div>

      {/* Case Summary */}
      <div className="card" style={{ padding:18 }}>
        <div style={{ fontWeight:700, fontSize:13, color:"var(--text)", marginBottom:12, display:"flex", alignItems:"center", gap:6 }}>
          📋 Case Summary
        </div>
        {[
          { label:"Age",      value:info.age_range||"—"                              },
          { label:"Sex",      value:info.sex||"—"                                    },
          { label:"Onset",    value:info.onset_age||"—"                              },
          { label:"Family",   value:info.family_history?"✅ Positive":"❌ Negative"  },
          { label:"Consang",  value:info.consanguinity?"✅ Yes":"❌ No"              },
          { label:"Priority", value:(info.priority||"normal").charAt(0).toUpperCase()+(info.priority||"normal").slice(1) },
        ].map(item => (
          <div key={item.label} style={{ display:"flex", justifyContent:"space-between", padding:"5px 0", fontSize:12, borderBottom:"1px solid var(--border)" }}>
            <span style={{ color:"var(--text3)", fontWeight:600 }}>{item.label}</span>
            <span style={{ color:"var(--text)", fontWeight:500 }}>{item.value}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

// ── Main Page ─────────────────────────────────────────────────────
export default function NewCase() {
  const navigate = useNavigate();
  const token    = localStorage.getItem("token");
  const headers  = { Authorization:`Bearer ${token}` };

  const [tab,          setTab]          = useState("symptoms");
  const [selected,     setSelected]     = useState([]);
  const [notes,        setNotes]        = useState("");
  const [submitting,   setSubmitting]   = useState(false);
  const [error,        setError]        = useState("");
  const [patientInfo,  setPatientInfo]  = useState({
    age_range:"", sex:"", onset_age:"", progression:"",
    priority:"normal", family_history:false, consanguinity:false,
  });

  useEffect(() => {
    const saved = localStorage.getItem("newcase_draft");
    if (saved) {
      try {
        const d = JSON.parse(saved);
        if (d.selected)    setSelected(d.selected);
        if (d.notes)       setNotes(d.notes);
        if (d.patientInfo) setPatientInfo(d.patientInfo);
      } catch(e) {}
    }
  }, []);

  useEffect(() => {
    const t = setTimeout(() => {
      localStorage.setItem("newcase_draft", JSON.stringify({ selected, notes, patientInfo }));
    }, 800);
    return () => clearTimeout(t);
  }, [selected, notes, patientInfo]);

  const addDetectedSymptoms = useCallback((syms) => {
    setSelected(prev => {
      const newSyms = syms
        .filter(s => !prev.find(p => p.name === (typeof s==="string"?s:s.name)))
        .map(s => typeof s==="string" ? { name:s, hpo_code:"HP:0000001", source:"nlp" } : s);
      return [...prev, ...newSyms];
    });
  }, []);

  const canSubmit = selected.length > 0 || notes.trim().length >= 20;

  const handleSubmit = async () => {
    if (!canSubmit) { setError("Please select at least 1 symptom OR enter clinical notes (min 20 characters)."); return; }
    setSubmitting(true); setError("");
    try {
      let features = {
        confirmed_symptoms:   selected,
        negated_symptoms:     [],
        onset_age:            patientInfo.onset_age || "unknown",
        family_history:       { has_family_history:patientInfo.family_history, consanguinity:patientInfo.consanguinity },
        progression:          patientInfo.progression || "progressive",
        total_symptoms_found: selected.length,
        age_range:            patientInfo.age_range,
        sex:                  patientInfo.sex,
        priority:             patientInfo.priority,
      };

      if (selected.length === 0 && notes.trim().length >= 20) {
        try {
          const nlpRes  = await fetch(`${API}/nlp/extract`, { method:"POST", headers:{...headers,"Content-Type":"application/json"}, body:JSON.stringify({clinical_text:notes}) });
          const nlpData = await nlpRes.json();
          if (nlpData.features?.confirmed_symptoms?.length > 0) {
            features.confirmed_symptoms   = nlpData.features.confirmed_symptoms;
            features.total_symptoms_found = nlpData.features.total_symptoms_found;
          }
        } catch(e) {}
      }

      const caseId = `RDX-${Date.now()}`;
      localStorage.setItem("current_case_id",  caseId);
      localStorage.setItem("current_features", JSON.stringify(features));
      localStorage.setItem("upload_text",      notes);
      localStorage.setItem("patient_info",     JSON.stringify(patientInfo));
      localStorage.removeItem("newcase_draft");
      localStorage.removeItem("analysis_result");
      navigate("/analysis");
    } catch(e) {
      setError("Submission failed — please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  const TABS = [
    { id:"symptoms", icon:"🩺", label:"Symptom Selector" },
    { id:"notes",    icon:"📝", label:"Clinical Notes"   },
    { id:"upload",   icon:"📁", label:"File Upload"      },
  ];

  return (
    <div style={{ display:"flex", minHeight:"100vh", background:"var(--bg)" }}>
      <style>{`
        @keyframes fadeIn{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:none}}
        .tab-btn{padding:12px 20px;border:none;background:transparent;cursor:pointer;font-size:13px;font-weight:500;color:var(--text2);border-bottom:2.5px solid transparent;transition:all .2s;display:flex;align-items:center;gap:6px;white-space:nowrap}
        .tab-btn.active{color:var(--primary);border-bottom-color:var(--primary);font-weight:700}
        .tab-btn:hover:not(.active){color:var(--text);border-bottom-color:var(--border)}
      `}</style>

      <Sidebar/>
      <div style={{ marginLeft:"var(--sidebar-w, 240px)", flex:1, display:"flex", flexDirection:"column" }}>
        <Topbar title="New Patient Case"/>

        <div style={{ padding:"24px 28px", flex:1 }}>
          <div style={{ marginBottom:18 }}>
            <h1 style={{ fontFamily:"Syne,sans-serif", fontWeight:800, fontSize:26, color:"var(--text)", marginBottom:4 }}>New Patient Case</h1>
            <p style={{ fontSize:13, color:"var(--text2)" }}>Select symptoms · Add clinical notes · Upload medical files · AI analysis</p>
          </div>

          <div style={{ display:"flex", gap:20, alignItems:"flex-start" }}>

            {/* Main Panel */}
            <div style={{ flex:1, minWidth:0 }}>
              <div className="card" style={{ overflow:"hidden", marginBottom:16 }}>
                {/* Tabs */}
                <div style={{ display:"flex", borderBottom:"1px solid var(--border)", padding:"0 20px", background:"var(--surface)", overflowX:"auto" }}>
                  {TABS.map(t => (
                    <button key={t.id} className={`tab-btn${tab===t.id?" active":""}`} onClick={() => setTab(t.id)}>
                      <span>{t.icon}</span>
                      {t.label}
                      {t.id==="symptoms" && selected.length > 0 && (
                        <span style={{ fontSize:10, fontWeight:700, padding:"1px 7px", borderRadius:100, background:"var(--primary)", color:"white", marginLeft:2 }}>
                          {selected.length}
                        </span>
                      )}
                    </button>
                  ))}
                </div>

                {/* Tab content */}
                <div style={{ padding:20 }}>
                  {tab==="symptoms" && <SymptomTab selected={selected} setSelected={setSelected} token={token}/>}
                  {tab==="notes"    && <NotesTab notes={notes} setNotes={setNotes} onDetected={addDetectedSymptoms} token={token}/>}
                  {tab==="upload"   && <UploadTab onExtracted={addDetectedSymptoms} onSwitchTab={t=>setTab(t)} token={token}/>}
                </div>
              </div>

              {/* Submit Area */}
              <div className="card" style={{ padding:20 }}>
                <div style={{ display:"grid", gridTemplateColumns:"repeat(4,1fr)", gap:10, marginBottom:16 }}>
                  {[
                    { label:"Symptoms",     value:selected.length,                    color:selected.length>0?"var(--primary)":"var(--text3)" },
                    { label:"Notes",        value:notes.trim().length>=20?"Yes":"No", color:notes.trim().length>=20?"#16a34a":"var(--text3)"  },
                    { label:"Family Hx",    value:patientInfo.family_history?"Yes":"No", color:"var(--text)" },
                    { label:"Priority",     value:(patientInfo.priority||"normal").charAt(0).toUpperCase()+(patientInfo.priority||"normal").slice(1), color:"var(--text)" },
                  ].map(item => (
                    <div key={item.label} style={{ background:"var(--surface2)", borderRadius:9, padding:"10px 14px" }}>
                      <div style={{ fontSize:10, color:"var(--text3)", fontWeight:700, textTransform:"uppercase", letterSpacing:0.5, marginBottom:4 }}>{item.label}</div>
                      <div style={{ fontSize:17, fontWeight:700, color:item.color }}>{item.value}</div>
                    </div>
                  ))}
                </div>

                {error && (
                  <div style={{ padding:"10px 16px", background:"#fff1f2", border:"1px solid #fca5a5", borderRadius:10, fontSize:13, color:"#991b1b", marginBottom:14 }}>
                    ⚠️ {error}
                  </div>
                )}
                {selected.length > 0 && selected.length < 3 && (
                  <div style={{ padding:"9px 14px", background:"#fefce8", border:"1px solid #fde68a", borderRadius:10, fontSize:12, color:"#92400e", marginBottom:14 }}>
                    💡 Adding more symptoms (3+) significantly improves AI accuracy.
                  </div>
                )}

                <div style={{ display:"flex", gap:10 }}>
                  <button onClick={handleSubmit} disabled={submitting||!canSubmit}
                    style={{ flex:1, padding:"14px", background:canSubmit?"var(--primary)":"var(--surface2)", color:canSubmit?"white":"var(--text3)", border:"none", borderRadius:12, fontWeight:700, fontSize:15, cursor:canSubmit&&!submitting?"pointer":"not-allowed", display:"flex", alignItems:"center", justifyContent:"center", gap:8, transition:"all .2s", opacity:submitting?0.7:1 }}>
                    {submitting ? (
                      <><div style={{ width:16, height:16, border:"2px solid rgba(255,255,255,0.3)", borderTopColor:"white", borderRadius:"50%", animation:"spin .8s linear infinite" }}/> Submitting...</>
                    ) : "🚀 Start AI Analysis"}
                  </button>
                  <button onClick={() => { setSelected([]); setNotes(""); setPatientInfo({age_range:"",sex:"",onset_age:"",progression:"",priority:"normal",family_history:false,consanguinity:false}); localStorage.removeItem("newcase_draft"); }}
                    style={{ padding:"14px 20px", background:"var(--surface2)", color:"var(--text2)", border:"1px solid var(--border)", borderRadius:12, fontWeight:500, fontSize:14, cursor:"pointer" }}>
                    🗑 Clear
                  </button>
                </div>
                {!canSubmit && <div style={{ fontSize:12, color:"var(--text3)", textAlign:"center", marginTop:8 }}>Select symptoms or add clinical notes to submit</div>}
              </div>
            </div>

            {/* Patient Info Sidebar */}
            <PatientSidebar info={patientInfo} setInfo={setPatientInfo}/>
          </div>
        </div>
      </div>
      <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
    </div>
  );
}
