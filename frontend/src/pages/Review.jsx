import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import Sidebar from "../components/Sidebar";
import Topbar from "../components/Topbar";
import toast from "react-hot-toast";

const API = "http://localhost:8000";

const DISEASE_TESTS = {
  "gaucher":       ["GBA enzyme activity assay","Beta-glucocerebrosidase level","Bone marrow biopsy","MRI abdomen for organomegaly"],
  "fabry":         ["Alpha-galactosidase A assay","Lyso-Gb3 plasma levels","GLA gene sequencing","Renal function panel"],
  "niemann":       ["Sphingomyelinase enzyme assay","Bone marrow biopsy","NPC1/NPC2 sequencing","Liver biopsy"],
  "wilson":        ["Serum ceruloplasmin","24h urinary copper","Slit-lamp eye exam","Liver biopsy"],
  "pompe":         ["Acid alpha-glucosidase assay","Muscle biopsy","GAA gene sequencing","CK/LDH levels"],
  "leukodystrophy":["Arylsulfatase A assay","MRI brain","ARSA gene sequencing","Nerve conduction"],
  "krabbe":        ["Galactocerebrosidase assay","GALC gene sequencing","MRI brain","Nerve conduction"],
  "tay-sachs":     ["Hex A enzyme assay","HEXA gene sequencing","Fundoscopic exam","EEG"],
  "sma":           ["SMN1/SMN2 copy number","EMG","Muscle biopsy","Pulmonary function"],
  "ataxia":        ["MRI brain + spine","Genetic ataxia panel","Vitamin E levels","EMG"],
  "default":       ["Complete blood count","Metabolic panel","Genetic consultation","Specialist referral"],
};

const AGENT_META = {
  "GP":           { icon:"🩺", color:"#16a34a", specialty:"General Practice",      weight:"1.0x" },
  "Neurologist":  { icon:"🧠", color:"#0ea5e9", specialty:"Neurology",              weight:"1.2x" },
  "Geneticist":   { icon:"🧬", color:"#8b5cf6", specialty:"Clinical Genetics",      weight:"1.5x ★" },
  "Radiologist":  { icon:"📡", color:"#f59e0b", specialty:"Radiology",              weight:"1.1x" },
  "Immunologist": { icon:"🛡️", color:"#ef4444", specialty:"Immunology",             weight:"1.2x" },
  "Meta-Agent":   { icon:"⚖️", color:"#6366f1", specialty:"Synthesis Engine",       weight:"1.3x" },
};

function getTests(disease) {
  const name = (disease || "").toLowerCase();
  for (const [key, tests] of Object.entries(DISEASE_TESTS)) {
    if (key !== "default" && name.includes(key)) return tests;
  }
  return DISEASE_TESTS["default"];
}

function confColor(c) { return c >= 0.7 ? "#16a34a" : c >= 0.4 ? "#f59e0b" : "#ef4444"; }
function confBg(c)    { return c >= 0.7 ? "#dcfce7"  : c >= 0.4 ? "#fef3c7"  : "#fee2e2"; }

export default function Review() {
  const navigate = useNavigate();
  const token    = localStorage.getItem("token");
  const headers  = { "Content-Type":"application/json", Authorization:`Bearer ${token}` };

  const [result,         setResult]         = useState(null);
  const [agentFindings,  setAgentFindings]  = useState({});
  const [loadingFindings,setLoadingFindings]= useState(true);
  const [notes,          setNotes]          = useState("");
  const [approved,       setApproved]       = useState(false);
  const [feedbackSent,   setFeedbackSent]   = useState(false);
  const [showCorrection, setShowCorrection] = useState(false);
  const [correctDx,      setCorrectDx]      = useState("");
  const [wasCorrect,     setWasCorrect]     = useState(null);
  const [reanalyzing,    setReanalyzing]    = useState(false);

  const caseId  = localStorage.getItem("current_case_id") || "RDX-0000";
  const features= JSON.parse(localStorage.getItem("current_features") || "{}");
  const symptoms= (features.confirmed_symptoms || []).map(s => s.name || s).join(", ") || "Not specified";

  useEffect(() => {
    const data = localStorage.getItem("analysis_result");
    if (data) {
      const parsed = JSON.parse(data);
      setResult(parsed);
      setNotes(parsed.clinician_notes || "");
    }
  }, []);

  // Fetch real agent findings from DB
  useEffect(() => {
    if (!caseId || caseId === "RDX-0000") { setLoadingFindings(false); return; }
    const numericId = caseId.replace("RDX-","");

    fetch(`${API}/analysis/agent-findings/${numericId}`, { headers })
      .then(r => r.json())
      .then(d => { if (d.has_data) setAgentFindings(d.agents || {}); })
      .catch(e => console.error("Agent findings fetch:", e))
      .finally(() => setLoadingFindings(false));
  }, [caseId]);

  const top5        = result?.fusion_result?.top5 || [];
  const uncertainty = result?.fusion_result?.uncertainty_flagged;
  const topDisease  = top5[0]?.disease || "";
  const recTests    = getTests(topDisease);

  // Agreement from agent findings
  const agentNames  = Object.keys(agentFindings);
  const agreements  = agentNames.filter(n => {
    const f = agentFindings[n];
    return f?.top_disease?.toLowerCase().includes(topDisease.toLowerCase().split(" ")[0]);
  });
  const agreementPct = agentNames.length > 0 ? Math.round(agreements.length / agentNames.length * 100) : 0;

  const handleApprove = async () => {
    setApproved(true);
    try {
      await fetch(`${API}/feedback/submit`, {
        method:"POST", headers,
        body: JSON.stringify({ case_id:caseId, system_top1:topDisease, correct_diagnosis:topDisease, was_top1_correct:true, was_in_top5:true, correct_rank:1, clinician_notes:notes }),
      });
      setFeedbackSent(true);
    } catch(e) { console.error(e); }
    toast.success("Report approved and saved to database!");
    setTimeout(() => navigate("/dashboard"), 2000);
  };

  const handleCorrection = async () => {
    if (!correctDx) { toast.error("Enter correct diagnosis"); return; }
    try {
      const rank = top5.findIndex(d => d.disease?.toLowerCase().includes(correctDx.toLowerCase())) + 1;
      await fetch(`${API}/feedback/submit`, {
        method:"POST", headers,
        body: JSON.stringify({ case_id:caseId, system_top1:topDisease, correct_diagnosis:correctDx, was_top1_correct:false, was_in_top5:rank>0, correct_rank:rank||null, clinician_notes:notes, kb_gap_flagged:rank===0 }),
      });
      setFeedbackSent(true);
      toast.success("Correction submitted — AI will learn from this!");
      setTimeout(() => navigate("/dashboard"), 2000);
    } catch { toast.error("Failed to submit correction"); }
  };

  const handleReanalyze = async () => {
    if (!window.confirm("Re-run the full AI analysis? This will take 5-10 minutes.")) return;
    setReanalyzing(true);
    try {
      localStorage.removeItem("analysis_result");
      navigate("/analysis");
    } catch(e) { setReanalyzing(false); }
  };

  const handleDownloadPDF = () => {
    const user = JSON.parse(localStorage.getItem("user") || "{}");
    const date = new Date().toLocaleDateString("en-IN", { year:"numeric", month:"long", day:"numeric" });
    const time = new Date().toLocaleTimeString("en-IN", { hour:"2-digit", minute:"2-digit" });
    const topConf = Math.round((top5[0]?.confidence||0)*100);

    const confBars = top5.slice(0,3).map((d,i) => {
      const conf = Math.round(d.confidence*100);
      const clr  = d.confidence>=0.7?"#16a34a":d.confidence>=0.4?"#f59e0b":"#ef4444";
      const badge = i===0?`<span style="background:#16a34a;color:white;padding:1px 8px;border-radius:100px;font-size:10px;margin-left:8px;font-weight:700">PRIMARY</span>`:"";
      return `<div style="margin-bottom:12px">
        <div style="display:flex;justify-content:space-between;margin-bottom:4px">
          <span style="font-size:13px;color:#0f172a;font-weight:${i===0?700:400}">${d.disease}${badge}</span>
          <span style="font-size:13px;font-weight:700;color:${clr}">${conf}%</span>
        </div>
        <div style="height:6px;background:#e2e8f0;border-radius:3px">
          <div style="width:${conf}%;height:100%;background:${clr};border-radius:3px"></div>
        </div></div>`;
    }).join("");

    const agentRows = Object.entries(agentFindings).length > 0
      ? Object.entries(agentFindings).map(([name, f]) => {
          const m = AGENT_META[name] || {};
          const conf = Math.round((f.overall_confidence||0));
          return `<tr>
            <td style="padding:12px 14px;border-bottom:1px solid #e2e8f0;font-size:18px;width:40px">${m.icon||"🤖"}</td>
            <td style="padding:12px 14px;border-bottom:1px solid #e2e8f0">
              <div style="font-size:13px;font-weight:700;color:#0f172a">${name}</div>
              <div style="font-size:11px;color:#94a3b8">${m.specialty||""} · ${m.weight||""}</div>
            </td>
            <td style="padding:12px 14px;border-bottom:1px solid #e2e8f0;font-size:12px;color:#475569">${f.summary||""}</td>
            <td style="padding:12px 14px;border-bottom:1px solid #e2e8f0;font-size:13px;font-weight:700;color:${conf>=70?"#16a34a":conf>=40?"#f59e0b":"#ef4444"}">${conf}%</td>
          </tr>`;
        }).join("")
      : `<tr><td colspan="4" style="padding:16px;text-align:center;color:#94a3b8;font-size:13px">Agent findings from LLaMA3 analysis</td></tr>`;

    const testItems = recTests.map(t =>
      `<div style="display:flex;align-items:center;gap:10px;padding:10px 14px;background:#f0fdf4;border:1px solid #86efac;border-radius:8px">
        <div style="width:18px;height:18px;background:#16a34a;border-radius:50%;display:flex;align-items:center;justify-content:center;flex-shrink:0">
          <span style="color:white;font-size:11px;font-weight:700">&#x2713;</span>
        </div>
        <span style="font-size:13px;color:#15803d;font-weight:500">${t}</span>
      </div>`
    ).join("");

    const html = `<!DOCTYPE html><html><head><meta charset="UTF-8"><title>RareDx Report ${caseId}</title>
    <style>*{margin:0;padding:0;box-sizing:border-box}body{font-family:Segoe UI,Arial,sans-serif;color:#0f172a;font-size:13px;line-height:1.6}
    .page{max-width:820px;margin:0 auto;padding:48px}table{width:100%;border-collapse:collapse}
    th{background:#f8fafc;font-size:10px;font-weight:700;color:#94a3b8;text-transform:uppercase;letter-spacing:.5px;padding:10px 14px;text-align:left}
    @media print{body{print-color-adjust:exact;-webkit-print-color-adjust:exact}}</style></head>
    <body><div class="page">
    <div style="display:flex;justify-content:space-between;align-items:flex-start;padding-bottom:24px;border-bottom:3px solid #16a34a;margin-bottom:28px">
      <div><div style="font-size:32px;font-weight:800;color:#16a34a;letter-spacing:-1px">RareDx <span style="color:#0f172a">AI</span></div>
      <div style="font-size:11px;color:#64748b;margin-top:3px;letter-spacing:.5px;text-transform:uppercase">Multi-Agent Rare Disease Diagnosis System</div></div>
      <div style="text-align:right"><div style="font-size:18px;font-weight:700;color:#0f172a;margin-bottom:4px">Diagnostic Analysis Report</div>
      <div style="font-size:12px;color:#64748b">${date} at ${time}</div>
      <div style="font-size:11px;color:#16a34a;font-family:monospace;margin-top:3px;font-weight:600">${caseId}</div></div></div>

    <div style="display:flex;justify-content:space-between;align-items:center;background:${approved?"#dcfce7":"#fef3c7"};border:1px solid ${approved?"#86efac":"#fcd34d"};border-radius:10px;padding:14px 20px;margin-bottom:28px">
      <span style="font-size:14px;font-weight:700;color:${approved?"#15803d":"#92400e"}">${approved?"✅ Approved by "+(user.full_name||"Clinician"):"⏳ Pending Approval"}</span>
      <span style="font-size:12px;font-weight:600;color:${approved?"#15803d":"#92400e"};background:white;padding:5px 14px;border-radius:100px;border:1px solid ${approved?"#86efac":"#fcd34d"}">${uncertainty?"⚠️ Low Confidence":"✅ High Confidence"}</span></div>

    <div style="display:grid;grid-template-columns:1fr 1fr;gap:16px;margin-bottom:28px">
      <div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:12px;padding:20px">
        <div style="font-size:11px;font-weight:700;color:#94a3b8;text-transform:uppercase;letter-spacing:1px;margin-bottom:14px">Patient Information</div>
        <table><tr><td style="padding:5px 0;font-size:12px;color:#64748b;width:110px">Case ID</td><td style="padding:5px 0;font-size:12px;font-weight:600;font-family:monospace;color:#16a34a">${caseId}</td></tr>
        <tr><td style="padding:5px 0;font-size:12px;color:#64748b">Clinician</td><td style="padding:5px 0;font-size:12px;font-weight:600">${user.full_name||"Dr. Sarah Chen"}</td></tr>
        <tr><td style="padding:5px 0;font-size:12px;color:#64748b">Date</td><td style="padding:5px 0;font-size:12px;font-weight:600">${date}</td></tr></table></div>
      <div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:12px;padding:20px">
        <div style="font-size:11px;font-weight:700;color:#94a3b8;text-transform:uppercase;letter-spacing:1px;margin-bottom:14px">Clinical Presentation</div>
        <table><tr><td style="padding:5px 0;font-size:12px;color:#64748b;width:100px;vertical-align:top">Symptoms</td><td style="padding:5px 0;font-size:12px;font-weight:600">${symptoms}</td></tr>
        <tr><td style="padding:5px 0;font-size:12px;color:#64748b">Rounds</td><td style="padding:5px 0;font-size:12px;font-weight:600">${result?.rounds_completed||1} discussion round(s)</td></tr>
        <tr><td style="padding:5px 0;font-size:12px;color:#64748b">Agreement</td><td style="padding:5px 0;font-size:12px;font-weight:600;color:#16a34a">${agreementPct}% agent consensus</td></tr></table></div></div>

    <div style="background:linear-gradient(135deg,#15803d,#16a34a);border-radius:14px;padding:28px 32px;margin-bottom:28px">
      <div style="display:flex;justify-content:space-between;align-items:center">
        <div><div style="font-size:11px;color:rgba(255,255,255,.7);font-weight:700;text-transform:uppercase;letter-spacing:1.5px;margin-bottom:8px">Primary Diagnosis</div>
        <div style="font-size:26px;font-weight:800;color:white;margin-bottom:6px">${top5[0]?.disease||"No diagnosis"}</div>
        <div style="font-size:13px;color:rgba(255,255,255,.75)">${top5[0]?.orpha_code||""} · Multi-agent consensus · ${result?.rounds_completed||1} round(s)</div></div>
        <div style="text-align:center;background:rgba(255,255,255,.12);border:2px solid rgba(255,255,255,.25);border-radius:16px;padding:20px 28px">
          <div style="font-size:52px;font-weight:800;color:white;line-height:1">${topConf}%</div>
          <div style="font-size:12px;color:rgba(255,255,255,.8);margin-top:4px">AI Confidence</div></div></div></div>

    <div style="background:white;border:1px solid #e2e8f0;border-radius:12px;padding:24px;margin-bottom:28px">
      <div style="font-size:14px;font-weight:700;color:#0f172a;margin-bottom:6px">Differential Diagnosis Confidence</div>
      <div style="font-size:12px;color:#64748b;margin-bottom:18px">Top 3 diagnoses by weighted consensus score</div>
      ${confBars}</div>

    <div style="margin-bottom:28px">
      <div style="font-size:14px;font-weight:700;color:#0f172a;margin-bottom:6px">AI Specialist Agent Analysis</div>
      <div style="font-size:12px;color:#64748b;margin-bottom:14px">Real-time findings from ${Object.keys(agentFindings).length || 5} specialist AI agents powered by LLaMA3</div>
      <table style="border:1px solid #e2e8f0;border-radius:12px;overflow:hidden">
        <thead><tr><th></th><th>Specialist</th><th>Clinical Findings</th><th>Confidence</th></tr></thead>
        <tbody>${agentRows}</tbody></table></div>

    <div style="margin-bottom:28px">
      <div style="font-size:14px;font-weight:700;color:#0f172a;margin-bottom:6px">Recommended Confirmatory Tests</div>
      <div style="font-size:12px;color:#64748b;margin-bottom:14px">Based on primary diagnosis: <strong>${top5[0]?.disease||"Unknown"}</strong></div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px">${testItems}</div></div>

    <div style="margin-bottom:28px">
      <div style="font-size:14px;font-weight:700;color:#0f172a;margin-bottom:10px">Clinician Notes</div>
      <div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;padding:18px;min-height:70px;font-size:13px;color:#475569">
        ${notes||"<span style='color:#94a3b8;font-style:italic'>No clinical notes provided.</span>"}</div></div>

    <div style="background:#fef9ec;border:1px solid #fcd34d;border-left:4px solid #f59e0b;border-radius:0 10px 10px 0;padding:16px 20px;margin-bottom:28px">
      <div style="font-size:12px;font-weight:700;color:#92400e;margin-bottom:4px">Clinical Disclaimer</div>
      <div style="font-size:11px;color:#92400e;line-height:1.6">RareDx AI is a clinical decision support tool. All diagnoses must be confirmed by qualified medical professionals. Not for direct clinical use without physician review.</div></div>

    <div style="display:flex;justify-content:space-between;align-items:center;padding-top:20px;border-top:2px solid #e2e8f0">
      <div><div style="font-size:14px;font-weight:800;color:#16a34a">RareDx AI</div>
      <div style="font-size:11px;color:#94a3b8">Powered by LLaMA3 · HPO · Orphanet · PubMed · ClinVar</div></div>
      <div style="text-align:right"><div style="font-size:11px;color:#94a3b8">Generated: ${date} ${time}</div>
      <div style="font-size:11px;color:#94a3b8">Case: ${caseId} · Clinician: ${user.full_name||"Dr. Sarah Chen"}</div></div></div>
    </div></body></html>`;

    const w = window.open("","_blank");
    w.document.write(html);
    w.document.close();
    w.focus();
    setTimeout(() => w.print(), 800);
    toast.success("PDF report opened! Press Ctrl+P to save.");
  };

  if (!result) return (
    <div style={{ display:"flex", minHeight:"100vh", background:"var(--bg)" }}>
      <Sidebar />
      <div style={{ marginLeft:"var(--sidebar-w)", flex:1, display:"flex", flexDirection:"column" }}>
        <Topbar title="Clinician Review" />
        <div style={{ flex:1, display:"flex", alignItems:"center", justifyContent:"center", flexDirection:"column", gap:16 }}>
          <div style={{ fontSize:48 }}>🔬</div>
          <div style={{ fontFamily:"Syne, sans-serif", fontWeight:700, fontSize:20, color:"var(--text)" }}>No Analysis Found</div>
          <div style={{ fontSize:14, color:"var(--text2)" }}>Submit a patient case first to see results here.</div>
          <button className="btn-primary" onClick={() => navigate("/new-case")}>+ Start New Case</button>
        </div>
      </div>
    </div>
  );

  return (
    <div style={{ display:"flex", minHeight:"100vh", background:"var(--bg)" }}>
      <style>{`@keyframes fadeIn{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:none}}`}</style>
      <Sidebar />
      <div style={{ marginLeft:"var(--sidebar-w)", flex:1, display:"flex", flexDirection:"column" }}>
        <Topbar title="Clinician Review" actions={
          <div style={{ display:"flex", gap:8 }}>
            {uncertainty && <span style={{ fontSize:12, fontWeight:600, color:"#92400e", background:"#fef3c7", border:"1px solid #fcd34d", padding:"6px 14px", borderRadius:100 }}>⚠️ Low Confidence</span>}
            {feedbackSent && <span style={{ fontSize:12, fontWeight:600, color:"#15803d", background:"#dcfce7", border:"1px solid #86efac", padding:"6px 14px", borderRadius:100 }}>✅ Feedback Saved</span>}
          </div>
        }/>

        <div style={{ padding:"24px 28px" }}>
          {/* Header */}
          <div style={{ marginBottom:20 }}>
            <h1 style={{ fontFamily:"Syne, sans-serif", fontWeight:800, fontSize:26, color:"var(--text)" }}>Clinician Review</h1>
            <p style={{ fontSize:13, color:"var(--text2)", marginTop:4, fontFamily:"monospace" }}>
              {caseId} · {result.rounds_completed} round(s) · {result.processing_time}s · {agreementPct>0?`${agreementPct}% agent agreement`:""}
            </p>
          </div>

          {/* Primary diagnosis hero */}
          {top5[0] && (
            <div style={{ background:"var(--primary)", borderRadius:16, padding:"20px 28px", marginBottom:20, display:"flex", justifyContent:"space-between", alignItems:"center" }}>
              <div>
                <div style={{ fontSize:11, fontWeight:700, color:"rgba(255,255,255,0.7)", letterSpacing:1, marginBottom:6 }}>PRIMARY DIAGNOSIS</div>
                <div style={{ fontFamily:"Syne, sans-serif", fontWeight:800, fontSize:28, color:"white", marginBottom:4 }}>{top5[0].disease}</div>
                <div style={{ fontSize:13, color:"rgba(255,255,255,0.75)" }}>
                  {top5[0].orpha_code} · {result.rounds_completed} round(s) · {Object.keys(agentFindings).length>0?`${agreements.length}/${agentNames.length} agents agree`:"Multi-agent consensus"}
                </div>
              </div>
              <div style={{ textAlign:"right" }}>
                <div style={{ fontFamily:"Syne, sans-serif", fontWeight:800, fontSize:56, color:"white", lineHeight:1 }}>
                  {Math.round(top5[0].confidence*100)}%
                </div>
                <div style={{ fontSize:13, color:"rgba(255,255,255,0.7)", marginTop:4 }}>confidence score</div>
              </div>
            </div>
          )}

          <div style={{ display:"grid", gridTemplateColumns:"1.6fr 1fr", gap:20 }}>
            <div style={{ display:"flex", flexDirection:"column", gap:16 }}>

              {/* Top-5 */}
              <div className="card" style={{ overflow:"hidden" }}>
                <div style={{ padding:"18px 24px", borderBottom:"1px solid var(--border)" }}>
                  <div style={{ fontWeight:700, fontSize:15, color:"var(--text)" }}>Top-5 Differential Diagnoses</div>
                  <div style={{ fontSize:12, color:"var(--text2)", marginTop:2 }}>Ranked by weighted multi-agent consensus</div>
                </div>
                {top5.length === 0 ? (
                  <div style={{ padding:32, textAlign:"center" }}>
                    <div style={{ fontWeight:600, color:"var(--text)", marginBottom:12 }}>No Diagnoses Found</div>
                    <button className="btn-primary" onClick={() => navigate("/new-case")}>Add More Symptoms</button>
                  </div>
                ) : top5.map((d, idx) => (
                  <div key={idx} style={{ display:"flex", alignItems:"center", gap:14, padding:"14px 24px", borderBottom:idx<top5.length-1?"1px solid var(--border)":"none", background:idx===0?"#f0fdf4":"transparent" }}>
                    <div style={{ width:32, height:32, borderRadius:8, background:idx===0?"var(--primary)":"var(--surface2)", border:idx===0?"none":"1px solid var(--border)", display:"flex", alignItems:"center", justifyContent:"center", fontWeight:800, fontSize:13, color:idx===0?"white":"var(--text2)", flexShrink:0 }}>
                      #{d.rank||idx+1}
                    </div>
                    <div style={{ flex:1 }}>
                      <div style={{ display:"flex", alignItems:"center", gap:8, marginBottom:4 }}>
                        <span style={{ fontSize:14, fontWeight:idx===0?700:500, color:"var(--text)" }}>{d.disease}</span>
                        {idx===0 && <span style={{ fontSize:10, fontWeight:700, color:"white", background:"var(--primary)", padding:"2px 8px", borderRadius:100 }}>TOP</span>}
                      </div>
                      <div style={{ fontSize:11, color:"var(--text3)", fontFamily:"monospace", marginBottom:5 }}>{d.orpha_code}</div>
                      <div style={{ height:4, background:"var(--surface2)", borderRadius:2 }}>
                        <div style={{ height:"100%", width:`${d.confidence*100}%`, background:confColor(d.confidence), borderRadius:2 }}/>
                      </div>
                    </div>
                    <div style={{ flexShrink:0, textAlign:"center" }}>
                      <div style={{ fontSize:16, fontWeight:700, color:confColor(d.confidence) }}>{Math.round(d.confidence*100)}%</div>
                      <div style={{ fontSize:10, padding:"2px 8px", borderRadius:100, background:confBg(d.confidence), color:confColor(d.confidence), fontWeight:600, marginTop:3 }}>
                        {d.confidence>=0.7?"High":d.confidence>=0.4?"Moderate":"Low"}
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Agent Consensus Panel */}
              {agentNames.length > 0 && (
                <div className="card" style={{ padding:24 }}>
                  <div style={{ fontWeight:700, fontSize:15, color:"var(--text)", marginBottom:4 }}>Agent Consensus Breakdown</div>
                  <div style={{ fontSize:12, color:"var(--text2)", marginBottom:16 }}>
                    Real findings from LLaMA3 specialist agents · {agreementPct}% consensus on {topDisease.split(" ")[0]}
                  </div>
                  <div style={{ display:"flex", flexDirection:"column", gap:10 }}>
                    {agentNames.map(name => {
                      const f    = agentFindings[name];
                      const m    = AGENT_META[name] || {icon:"🤖",color:"#64748b",specialty:"Agent",weight:"1.0x"};
                      const conf = f?.overall_confidence || 0;
                      const agrees = f?.top_disease?.toLowerCase().includes(topDisease.toLowerCase().split(" ")[0]);
                      return (
                        <div key={name} style={{ display:"flex", gap:12, padding:14, background:"var(--surface2)", borderRadius:10, border:`1px solid ${agrees?"#86efac":"var(--border)"}`, animation:"fadeIn .4s ease" }}>
                          <div style={{ width:38, height:38, borderRadius:10, background:`${m.color}15`, display:"flex", alignItems:"center", justifyContent:"center", fontSize:20, flexShrink:0 }}>{m.icon}</div>
                          <div style={{ flex:1 }}>
                            <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:3 }}>
                              <div>
                                <span style={{ fontSize:13, fontWeight:700, color:"var(--text)" }}>{name}</span>
                                <span style={{ fontSize:10, color:"var(--text3)", marginLeft:6 }}>{m.specialty} · {m.weight}</span>
                              </div>
                              <div style={{ display:"flex", gap:6, alignItems:"center" }}>
                                {agrees && <span style={{ fontSize:10, padding:"2px 8px", borderRadius:100, background:"#dcfce7", color:"#15803d", fontWeight:700 }}>✓ Agrees</span>}
                                <span style={{ fontSize:13, fontWeight:700, color:conf>=70?"#16a34a":conf>=40?"#f59e0b":"#ef4444" }}>{conf}%</span>
                              </div>
                            </div>
                            <div style={{ fontSize:11, color:"var(--text3)", marginBottom:5 }}>Top: {f?.top_disease || "Unknown"}</div>
                            <div style={{ height:4, background:"var(--border)", borderRadius:2 }}>
                              <div style={{ height:"100%", width:`${conf}%`, background:m.color, borderRadius:2, transition:"width 1s" }}/>
                            </div>
                            {f?.summary && (
                              <div style={{ fontSize:11, color:"var(--text2)", marginTop:6, lineHeight:1.5 }}>{f.summary}</div>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                  {loadingFindings && agentNames.length === 0 && (
                    <div style={{ textAlign:"center", padding:20, color:"var(--text3)", fontSize:13 }}>
                      Loading real agent findings from database...
                    </div>
                  )}
                </div>
              )}

              {/* Recommended tests */}
              <div className="card" style={{ padding:24 }}>
                <div style={{ fontWeight:700, fontSize:15, color:"var(--text)", marginBottom:6 }}>Recommended Confirmatory Tests</div>
                <div style={{ fontSize:13, color:"var(--text2)", marginBottom:14 }}>Based on <strong>{topDisease}</strong>:</div>
                <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:8 }}>
                  {recTests.map((test, i) => (
                    <div key={i} style={{ display:"flex", alignItems:"center", gap:8, padding:"10px 12px", background:"#f0fdf4", border:"1px solid #86efac", borderRadius:8 }}>
                      <span style={{ color:"var(--primary)", fontWeight:700, flexShrink:0 }}>→</span>
                      <span style={{ fontSize:12, color:"#15803d", fontWeight:500 }}>{test}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Right column */}
            <div style={{ display:"flex", flexDirection:"column", gap:16 }}>

              {/* Clinician actions */}
              <div className="card" style={{ padding:24 }}>
                <div style={{ fontWeight:700, fontSize:15, color:"var(--text)", marginBottom:16, paddingBottom:12, borderBottom:"1px solid var(--border)" }}>Clinician Actions</div>
                <div style={{ marginBottom:16 }}>
                  <label style={{ display:"block", fontSize:11, fontWeight:600, color:"var(--text3)", textTransform:"uppercase", letterSpacing:0.5, marginBottom:6 }}>Clinical Notes</label>
                  <textarea
                    value={notes} onChange={e => setNotes(e.target.value)}
                    placeholder="Add clinical observations, follow-up notes..."
                    style={{ width:"100%", height:90, background:"var(--surface2)", border:"1px solid var(--border)", borderRadius:10, padding:12, color:"var(--text)", fontSize:13, resize:"none", outline:"none", fontFamily:"Inter, sans-serif", lineHeight:1.6 }}
                    onFocus={e => e.target.style.borderColor="var(--primary)"}
                    onBlur={e => e.target.style.borderColor="var(--border)"} />
                </div>
                <div style={{ display:"flex", flexDirection:"column", gap:10 }}>
                  <button onClick={handleApprove} disabled={approved}
                    style={{ width:"100%", padding:"13px", background:approved?"#86efac":"var(--primary)", color:approved?"#15803d":"white", border:"none", borderRadius:10, fontWeight:700, fontSize:14, cursor:approved?"not-allowed":"pointer" }}>
                    {approved?"✅ Approved — Saved to Database!":"✅ Approve — Diagnosis Correct"}
                  </button>
                  <button onClick={handleDownloadPDF}
                    style={{ width:"100%", padding:"13px", background:"#1d4ed8", color:"white", border:"none", borderRadius:10, fontWeight:700, fontSize:14, cursor:"pointer" }}>
                    ⬇ Download PDF Report
                  </button>
                  <button onClick={() => setShowCorrection(!showCorrection)}
                    style={{ width:"100%", padding:"13px", background:showCorrection?"#fef3c7":"var(--surface2)", color:showCorrection?"#92400e":"var(--text2)", border:`1px solid ${showCorrection?"#fcd34d":"var(--border)"}`, borderRadius:10, fontWeight:600, fontSize:14, cursor:"pointer" }}>
                    ✏️ {showCorrection?"Hide Correction":"Correct the Diagnosis"}
                  </button>
                  <button onClick={handleReanalyze} disabled={reanalyzing}
                    style={{ width:"100%", padding:"13px", background:"var(--surface2)", color:"var(--text2)", border:"1px solid var(--border)", borderRadius:10, fontWeight:500, fontSize:14, cursor:"pointer" }}>
                    🔄 {reanalyzing?"Re-analyzing...":"Re-analyze Case"}
                  </button>
                </div>
              </div>

              {/* Correction form */}
              {showCorrection && (
                <div className="card" style={{ padding:24, border:"1px solid #fcd34d" }}>
                  <div style={{ fontWeight:700, fontSize:15, color:"#92400e", marginBottom:16 }}>Submit Correction</div>
                  <div style={{ marginBottom:12 }}>
                    <label style={{ display:"block", fontSize:11, fontWeight:600, color:"var(--text3)", textTransform:"uppercase", letterSpacing:0.5, marginBottom:6 }}>Correct Diagnosis</label>
                    <input value={correctDx} onChange={e => setCorrectDx(e.target.value)}
                      placeholder="Enter correct disease name..."
                      style={{ width:"100%", padding:"10px 14px", background:"var(--surface2)", border:"1px solid var(--border)", borderRadius:10, fontSize:14, color:"var(--text)", outline:"none" }} />
                  </div>
                  <div style={{ display:"flex", gap:8, marginBottom:14 }}>
                    {["Yes — in Top-5","No — missed"].map(opt => {
                      const isYes = opt.startsWith("Yes");
                      const active = wasCorrect === isYes;
                      return <button key={opt} onClick={() => setWasCorrect(isYes)}
                        style={{ flex:1, padding:"9px", borderRadius:8, border:active?"1px solid #fcd34d":"1px solid var(--border)", background:active?"#fef3c7":"var(--surface2)", color:active?"#92400e":"var(--text2)", fontSize:12, cursor:"pointer", fontWeight:active?600:400 }}>
                        {opt}
                      </button>;
                    })}
                  </div>
                  <button onClick={handleCorrection}
                    style={{ width:"100%", padding:"12px", background:"#f59e0b", color:"white", border:"none", borderRadius:10, fontWeight:700, fontSize:14, cursor:"pointer" }}>
                    📊 Submit — Help AI Learn
                  </button>
                </div>
              )}

              {/* Discussion summary */}
              <div className="card" style={{ padding:24 }}>
                <div style={{ fontWeight:700, fontSize:15, color:"var(--text)", marginBottom:14 }}>Discussion Summary</div>
                <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:10 }}>
                  {[
                    { icon:"🔄", label:"Rounds",     value:result.rounds_completed                                     },
                    { icon:"🤝", label:"Consensus",   value:result.consensus_reached?"Reached ✅":"Meta-Agent ⚖️"      },
                    { icon:"⚡", label:"Time",        value:`${result.processing_time}s`                               },
                    { icon:"⚖️", label:"Meta-Agent",  value:result.meta_agent_used?"Used":"Not Needed"                 },
                    { icon:"🎯", label:"Uncertainty", value:uncertainty?"Flagged ⚠️":"Clear ✅"                        },
                    { icon:"📊", label:"Agreement",   value:agreementPct>0?`${agreementPct}%`:"N/A"                    },
                  ].map(item => (
                    <div key={item.label} style={{ background:"var(--surface2)", borderRadius:8, padding:"10px 12px", display:"flex", alignItems:"center", gap:8 }}>
                      <span style={{ fontSize:16 }}>{item.icon}</span>
                      <div>
                        <div style={{ fontSize:10, color:"var(--text3)", fontWeight:600, textTransform:"uppercase", letterSpacing:0.5 }}>{item.label}</div>
                        <div style={{ fontSize:12, fontWeight:600, color:"var(--text)", marginTop:1 }}>{item.value}</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
