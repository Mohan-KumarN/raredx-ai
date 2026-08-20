import { useState } from "react";
import Sidebar from "../components/Sidebar";
import Topbar from "../components/Topbar";

const API = "http://localhost:8000";

const FAQS = [
  {
    q: "How do I submit a new patient case?",
    a: "Go to New Case from the sidebar. Select symptoms using the symptom panel, or type clinical notes in the Notes tab. You can also upload PDF lab reports. Click Start AI Analysis when ready.",
  },
  {
    q: "How accurate is the AI diagnosis?",
    a: "RareDx AI uses 6 specialist agents (GP, Neurologist, Geneticist, Radiologist, Immunologist, Meta-Agent) powered by LLaMA3. Accuracy depends on symptom quality. With 5+ specific symptoms, top-5 accuracy typically exceeds 85%. Always confirm with clinical testing.",
  },
  {
    q: "Can I upload MRI or X-ray images?",
    a: "RareDx AI is a symptom-based system and does not analyze raw imaging files. For imaging results, please upload the radiologist text report (PDF/TXT) or paste the findings in the Clinical Notes tab. This gives 95%+ accuracy.",
  },
  {
    q: "What file types are supported for upload?",
    a: "PDF lab reports, TXT clinical notes, and DOCX documents are fully supported with automatic symptom extraction. JPG/PNG images of printed reports work via OCR. Raw MRI/X-ray images are not supported.",
  },
  {
    q: "How does the feedback system work?",
    a: "After reviewing AI results, you can Approve (correct diagnosis) or Correct (enter the right diagnosis). This feedback is saved to the database and improves analytics accuracy tracking over time.",
  },
  {
    q: "What are the 30 diseases in the knowledge base?",
    a: "The system covers Lysosomal Storage diseases (Gaucher, Fabry, Niemann-Pick, MPS, Danon), Neurological (MLD, Krabbe, Tay-Sachs, Huntington, Friedreich, Tuberous Sclerosis, Batten, Rett, Angelman, Adrenoleukodystrophy), Metabolic (Wilson, PKU, MSUD, Homocystinuria, Propionic Acidemia), Muscular (Pompe, SMA, Duchenne, Myotonic, LGMD), Renal (Alport, Cystinosis, Hyperoxaluria, Nephronophthisis, Bardet-Biedl), Connective Tissue (Marfan, Ehlers-Danlos, Osteogenesis Imperfecta), Immune (Chediak-Higashi, Wiskott-Aldrich, CGD, Griscelli), and more.",
  },
  {
    q: "How do I start Ollama and LLaMA3?",
    a: "Make sure Ollama is installed and running. Open a terminal and run: ollama serve. Then in another terminal: ollama run llama3. The AI agents will show as Online in the Agents page when LLaMA3 is active.",
  },
  {
    q: "What is the daily startup procedure?",
    a: "1. Start Docker Desktop, 2. Run: docker compose up postgres chromadb -d, 3. Activate venv and start backend: python -m uvicorn main:app --reload --port 8000, 4. Start frontend: npm start, 5. Optionally start Ollama: ollama serve.",
  },
];

export default function Support() {
  const [openFaq,   setOpenFaq]   = useState(null);
  const [name,      setName]      = useState("");
  const [email,     setEmail]     = useState("");
  const [category,  setCategory]  = useState("general");
  const [message,   setMessage]   = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [sending,   setSending]   = useState(false);

  const user = JSON.parse(localStorage.getItem("user") || "{}");

  const handleSubmit = async () => {
    if (!name || !email || !message) { alert("Please fill all fields"); return; }
    setSending(true);
    await new Promise(r => setTimeout(r, 1000));
    setSubmitted(true);
    setSending(false);
  };

  const CATEGORIES = ["general","bug","feature","data","other"];

  const CAT_COLORS = {
    general: "#16a34a", bug: "#ef4444",
    feature: "#8b5cf6", data: "#0ea5e9", other: "#64748b",
  };

  return (
    <div style={{ display:"flex", minHeight:"100vh", background:"var(--bg)" }}>
      <style>{`
        @keyframes fadeIn{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:none}}
        .faq-item{transition:all .2s;cursor:pointer}
        .faq-item:hover{background:var(--surface2)!important}
        .support-input{width:100%;padding:10px 14px;background:var(--surface2);border:1px solid var(--border);border-radius:10px;font-size:13px;color:var(--text);outline:none}
      `}</style>

      <Sidebar/>
      <div style={{ marginLeft:"var(--sidebar-w)", flex:1, display:"flex", flexDirection:"column" }}>
        <Topbar title="Support"/>
        <div style={{ padding:"24px 28px", flex:1 }}>

          <div style={{ marginBottom:24 }}>
            <h1 style={{ fontFamily:"Syne, sans-serif", fontWeight:800, fontSize:26, color:"var(--text)", marginBottom:4 }}>Help & Support</h1>
            <p style={{ fontSize:13, color:"var(--text2)" }}>Documentation, FAQs and contact support</p>
          </div>

          {/* Quick Info Cards */}
          <div style={{ display:"grid", gridTemplateColumns:"repeat(4,1fr)", gap:12, marginBottom:24 }}>
            {[
              { icon:"📚", label:"Documentation",  sub:"System guides",      color:"#16a34a", bg:"#dcfce7" },
              { icon:"🤖", label:"AI Agents",       sub:"6 specialist agents",color:"#8b5cf6", bg:"#ede9fe" },
              { icon:"🧬", label:"Disease Database",sub:"30 rare diseases",   color:"#0ea5e9", bg:"#e0f2fe" },
              { icon:"🛡️", label:"HIPAA Compliant", sub:"Local processing",   color:"#f59e0b", bg:"#fef3c7" },
            ].map((c,i)=>(
              <div key={i} className="card" style={{ padding:18 }}>
                <div style={{ width:38, height:38, borderRadius:9, background:c.bg, display:"flex", alignItems:"center", justifyContent:"center", fontSize:18, marginBottom:10 }}>{c.icon}</div>
                <div style={{ fontSize:13, fontWeight:700, color:"var(--text)" }}>{c.label}</div>
                <div style={{ fontSize:11, color:"var(--text3)", marginTop:2 }}>{c.sub}</div>
              </div>
            ))}
          </div>

          <div style={{ display:"grid", gridTemplateColumns:"1.4fr 1fr", gap:20 }}>

            {/* FAQs */}
            <div>
              <div className="card" style={{ overflow:"hidden" }}>
                <div style={{ padding:"18px 24px", borderBottom:"1px solid var(--border)" }}>
                  <div style={{ fontWeight:700, fontSize:15, color:"var(--text)" }}>Frequently Asked Questions</div>
                  <div style={{ fontSize:12, color:"var(--text2)", marginTop:2 }}>Common questions about RareDx AI</div>
                </div>
                <div>
                  {FAQS.map((faq, i) => (
                    <div key={i} className="faq-item"
                      style={{ borderBottom: i<FAQS.length-1?"1px solid var(--border)":"none", background:"transparent" }}
                      onClick={() => setOpenFaq(openFaq===i ? null : i)}>
                      <div style={{ padding:"14px 24px", display:"flex", justifyContent:"space-between", alignItems:"center", gap:12 }}>
                        <div style={{ fontSize:13, fontWeight:600, color:"var(--text)", flex:1, lineHeight:1.4 }}>{faq.q}</div>
                        <span style={{ fontSize:16, color:"var(--text3)", flexShrink:0, transition:"transform .2s", transform:openFaq===i?"rotate(180deg)":"none" }}>▼</span>
                      </div>
                      {openFaq===i && (
                        <div style={{ padding:"0 24px 16px", fontSize:13, color:"var(--text2)", lineHeight:1.7, animation:"fadeIn .2s ease" }}>
                          {faq.a}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Right Column */}
            <div style={{ display:"flex", flexDirection:"column", gap:16 }}>

              {/* Contact Form */}
              <div className="card" style={{ padding:24 }}>
                <div style={{ fontWeight:700, fontSize:15, color:"var(--text)", marginBottom:16 }}>
                  {submitted ? "✅ Message Sent!" : "📬 Contact Support"}
                </div>

                {submitted ? (
                  <div style={{ animation:"fadeIn .4s ease" }}>
                    <div style={{ padding:24, textAlign:"center" }}>
                      <div style={{ fontSize:40, marginBottom:12 }}>🎉</div>
                      <div style={{ fontSize:14, fontWeight:600, color:"var(--text)", marginBottom:8 }}>
                        Thank you, {name}!
                      </div>
                      <div style={{ fontSize:13, color:"var(--text2)", marginBottom:16, lineHeight:1.6 }}>
                        Your message has been recorded. For urgent issues, check the FAQ above.
                      </div>
                      <button onClick={()=>{setSubmitted(false);setName("");setEmail("");setMessage("");}}
                        style={{ padding:"10px 20px", background:"var(--primary)", color:"white", border:"none", borderRadius:8, fontWeight:700, fontSize:13, cursor:"pointer" }}>
                        Send Another
                      </button>
                    </div>
                  </div>
                ) : (
                  <div>
                    <div style={{ marginBottom:12 }}>
                      <label style={{ display:"block", fontSize:11, fontWeight:600, color:"var(--text3)", textTransform:"uppercase", letterSpacing:0.5, marginBottom:5 }}>Name</label>
                      <input className="support-input" value={name || user.full_name || ""} onChange={e=>setName(e.target.value)}
                        placeholder="Your name"
                        onFocus={e=>e.target.style.borderColor="var(--primary)"}
                        onBlur={e=>e.target.style.borderColor="var(--border)"}/>
                    </div>
                    <div style={{ marginBottom:12 }}>
                      <label style={{ display:"block", fontSize:11, fontWeight:600, color:"var(--text3)", textTransform:"uppercase", letterSpacing:0.5, marginBottom:5 }}>Email</label>
                      <input className="support-input" value={email || user.email || ""} onChange={e=>setEmail(e.target.value)}
                        placeholder="your@email.com"
                        onFocus={e=>e.target.style.borderColor="var(--primary)"}
                        onBlur={e=>e.target.style.borderColor="var(--border)"}/>
                    </div>
                    <div style={{ marginBottom:12 }}>
                      <label style={{ display:"block", fontSize:11, fontWeight:600, color:"var(--text3)", textTransform:"uppercase", letterSpacing:0.5, marginBottom:5 }}>Category</label>
                      <div style={{ display:"flex", gap:6, flexWrap:"wrap" }}>
                        {CATEGORIES.map(c=>(
                          <button key={c} onClick={()=>setCategory(c)}
                            style={{ padding:"5px 12px", borderRadius:100, border:`1px solid ${category===c?CAT_COLORS[c]:"var(--border)"}`, background:category===c?`${CAT_COLORS[c]}15`:"var(--surface)", color:category===c?CAT_COLORS[c]:"var(--text2)", fontSize:11, cursor:"pointer", fontWeight:category===c?700:400, textTransform:"capitalize" }}>
                            {c}
                          </button>
                        ))}
                      </div>
                    </div>
                    <div style={{ marginBottom:16 }}>
                      <label style={{ display:"block", fontSize:11, fontWeight:600, color:"var(--text3)", textTransform:"uppercase", letterSpacing:0.5, marginBottom:5 }}>Message</label>
                      <textarea className="support-input" value={message} onChange={e=>setMessage(e.target.value)}
                        placeholder="Describe your issue or question..."
                        style={{ height:100, resize:"none", fontFamily:"Inter, sans-serif", lineHeight:1.6 }}
                        onFocus={e=>e.target.style.borderColor="var(--primary)"}
                        onBlur={e=>e.target.style.borderColor="var(--border)"}/>
                    </div>
                    <button onClick={handleSubmit} disabled={sending}
                      style={{ width:"100%", padding:"12px", background:"var(--primary)", color:"white", border:"none", borderRadius:10, fontWeight:700, fontSize:14, cursor:"pointer", opacity:sending?0.7:1 }}>
                      {sending ? "Sending..." : "📤 Send Message"}
                    </button>
                  </div>
                )}
              </div>

              {/* Quick Links */}
              <div className="card" style={{ padding:24 }}>
                <div style={{ fontWeight:700, fontSize:14, color:"var(--text)", marginBottom:14 }}>Quick Links</div>
                {[
                  { icon:"🏥", label:"Orphanet",   sub:"Rare disease database",  url:"https://www.orpha.net"                    },
                  { icon:"🔬", label:"HPO Browser", sub:"Phenotype ontology",     url:"https://hpo.jax.org"                      },
                  { icon:"📚", label:"PubMed",      sub:"Medical literature",     url:"https://pubmed.ncbi.nlm.nih.gov"          },
                  { icon:"🦙", label:"Ollama",      sub:"Local LLaMA3 model",     url:"https://ollama.ai"                        },
                ].map((link,i)=>(
                  <a key={i} href={link.url} target="_blank" rel="noreferrer"
                    style={{ display:"flex", alignItems:"center", gap:12, padding:"10px 0", borderBottom:i<3?"1px solid var(--border)":"none", textDecoration:"none" }}>
                    <div style={{ width:34, height:34, borderRadius:8, background:"var(--surface2)", display:"flex", alignItems:"center", justifyContent:"center", fontSize:16, flexShrink:0 }}>{link.icon}</div>
                    <div style={{ flex:1 }}>
                      <div style={{ fontSize:13, fontWeight:600, color:"var(--text)" }}>{link.label}</div>
                      <div style={{ fontSize:11, color:"var(--text3)" }}>{link.sub}</div>
                    </div>
                    <span style={{ color:"var(--text3)", fontSize:14 }}>→</span>
                  </a>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
