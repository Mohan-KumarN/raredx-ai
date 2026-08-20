import { useState, useEffect, useCallback, useRef } from "react";
import { useNavigate } from "react-router-dom";
import Sidebar from "../components/Sidebar";
import Topbar from "../components/Topbar";

const API = "http://localhost:8000";

const Skeleton = ({ w="100%", h=16, r=6 }) => (
  <div style={{ width:w, height:h, borderRadius:r, background:"linear-gradient(90deg,#f1f5f9 25%,#e2e8f0 50%,#f1f5f9 75%)", backgroundSize:"200% 100%", animation:"shimmer 1.5s infinite" }} />
);

function AnimatedNumber({ value }) {
  const [display, setDisplay] = useState(0);
  useEffect(() => {
    const target = parseInt(value) || 0;
    if (target === 0) return;
    const steps = 40, step = target / steps;
    let count = 0, current = 0;
    const t = setInterval(() => {
      count++; current += step;
      if (count >= steps) { setDisplay(target); clearInterval(t); }
      else setDisplay(Math.floor(current));
    }, 20);
    return () => clearInterval(t);
  }, [value]);
  return <span>{display.toLocaleString()}</span>;
}

const STATUS_STYLE = {
  online:     { bg:"#dcfce7", color:"#15803d", dot:"#16a34a", label:"Online"     },
  offline:    { bg:"#fee2e2", color:"#991b1b", dot:"#ef4444", label:"Offline"    },
  integrated: { bg:"#e0f2fe", color:"#0369a1", dot:"#0ea5e9", label:"Integrated" },
  degraded:   { bg:"#fef3c7", color:"#92400e", dot:"#f59e0b", label:"Degraded"   },
};

function StatusPill({ status }) {
  const s = STATUS_STYLE[status] || STATUS_STYLE.offline;
  return (
    <span style={{ display:"inline-flex", alignItems:"center", gap:5, padding:"3px 10px", borderRadius:100, background:s.bg, color:s.color, fontSize:11, fontWeight:700 }}>
      <div style={{ width:6, height:6, borderRadius:"50%", background:s.dot }} />{s.label}
    </span>
  );
}

// ── Disease Detail Modal ──────────────────────────────────────────
function DiseaseModal({ disease, onClose, token }) {
  const [articles, setArticles] = useState([]);
  const [loading,  setLoading]  = useState(true);
  const headers = { Authorization: `Bearer ${token}` };

  useEffect(() => {
    fetch(`${API}/knowledge/pubmed?disease=${encodeURIComponent(disease.name)}&limit=4`, { headers })
      .then(r => r.json())
      .then(d => { setArticles(d.articles || []); setLoading(false); })
      .catch(() => setLoading(false));
  }, [disease.name]);

  return (
    <div style={{ position:"fixed", inset:0, background:"rgba(0,0,0,0.5)", zIndex:1000, display:"flex", alignItems:"center", justifyContent:"center", padding:20, backdropFilter:"blur(4px)" }}
      onClick={e => e.target === e.currentTarget && onClose()}>
      <div style={{ background:"var(--surface)", borderRadius:20, width:"min(860px,95vw)", maxHeight:"88vh", overflow:"hidden", display:"flex", flexDirection:"column", boxShadow:"0 25px 60px rgba(0,0,0,0.2)" }}>

        {/* Header */}
        <div style={{ padding:"20px 28px", borderBottom:"1px solid var(--border)", display:"flex", justifyContent:"space-between", alignItems:"flex-start" }}>
          <div style={{ display:"flex", gap:14, alignItems:"center" }}>
            <div style={{ width:52, height:52, borderRadius:14, background:disease.bg, display:"flex", alignItems:"center", justifyContent:"center", fontSize:26, border:`1px solid ${disease.color}30` }}>
              {disease.icon}
            </div>
            <div>
              <div style={{ fontFamily:"Syne, sans-serif", fontWeight:800, fontSize:20, color:"var(--text)" }}>{disease.name}</div>
              <div style={{ display:"flex", gap:8, marginTop:5 }}>
                <span style={{ fontSize:11, padding:"2px 8px", borderRadius:4, background:disease.bg, color:disease.color, fontWeight:700 }}>{disease.orpha}</span>
                <span style={{ fontSize:11, padding:"2px 8px", borderRadius:4, background:"var(--surface2)", color:"var(--text3)", fontWeight:600 }}>{disease.category}</span>
                {disease.cases_in_db > 0 && <span style={{ fontSize:11, padding:"2px 8px", borderRadius:4, background:"#dcfce7", color:"#15803d", fontWeight:600 }}>{disease.cases_in_db} cases in DB</span>}
              </div>
            </div>
          </div>
          <button onClick={onClose} style={{ width:32, height:32, borderRadius:8, border:"1px solid var(--border)", background:"var(--surface2)", cursor:"pointer", fontSize:16, display:"flex", alignItems:"center", justifyContent:"center", color:"var(--text2)" }}>✕</button>
        </div>

        <div style={{ flex:1, overflowY:"auto", padding:"24px 28px" }}>
          <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:20, marginBottom:24 }}>

            {/* Must Have Symptoms */}
            <div style={{ background:"#fff1f2", border:"1px solid #fca5a5", borderRadius:12, padding:18 }}>
              <div style={{ fontSize:12, fontWeight:700, color:"#991b1b", textTransform:"uppercase", letterSpacing:0.5, marginBottom:12 }}>🚨 Must-Have Symptoms</div>
              {disease.must_have.length === 0 ? (
                <div style={{ fontSize:12, color:"#991b1b" }}>No required symptoms defined</div>
              ) : disease.must_have.map(s => (
                <div key={s} style={{ display:"flex", alignItems:"center", gap:8, padding:"6px 0", borderBottom:"1px solid #fca5a580" }}>
                  <span style={{ width:6, height:6, borderRadius:"50%", background:"#ef4444", flexShrink:0 }} />
                  <span style={{ fontSize:13, color:"#991b1b", fontWeight:500 }}>{s}</span>
                </div>
              ))}
            </div>

            {/* All Keywords */}
            <div style={{ background:"#f0fdf4", border:"1px solid #86efac", borderRadius:12, padding:18 }}>
              <div style={{ fontSize:12, fontWeight:700, color:"#15803d", textTransform:"uppercase", letterSpacing:0.5, marginBottom:12 }}>✅ Associated Symptoms</div>
              <div style={{ display:"flex", flexWrap:"wrap", gap:6 }}>
                {disease.keywords.map(k => (
                  <span key={k} style={{ fontSize:11, padding:"3px 10px", borderRadius:100, background:"white", color:"#15803d", border:"1px solid #86efac", fontWeight:500 }}>{k}</span>
                ))}
              </div>
            </div>
          </div>

          {/* Onset + Links */}
          <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr 1fr", gap:12, marginBottom:24 }}>
            <div style={{ background:"var(--surface2)", borderRadius:10, padding:14 }}>
              <div style={{ fontSize:10, color:"var(--text3)", fontWeight:700, textTransform:"uppercase", letterSpacing:0.5, marginBottom:6 }}>Typical Onset</div>
              <div style={{ fontSize:13, fontWeight:600, color:"var(--text)" }}>{disease.onset.join(", ")}</div>
            </div>
            <div style={{ background:"var(--surface2)", borderRadius:10, padding:14 }}>
              <div style={{ fontSize:10, color:"var(--text3)", fontWeight:700, textTransform:"uppercase", letterSpacing:0.5, marginBottom:6 }}>Symptom Keywords</div>
              <div style={{ fontSize:13, fontWeight:700, color:disease.color }}>{disease.symptom_count} terms</div>
            </div>
            <div style={{ background:"var(--surface2)", borderRadius:10, padding:14 }}>
              <div style={{ fontSize:10, color:"var(--text3)", fontWeight:700, textTransform:"uppercase", letterSpacing:0.5, marginBottom:6 }}>Cases Analyzed</div>
              <div style={{ fontSize:13, fontWeight:700, color:disease.cases_in_db > 0 ? "#16a34a" : "var(--text3)" }}>
                {disease.cases_in_db > 0 ? `${disease.cases_in_db} cases` : "No cases yet"}
              </div>
            </div>
          </div>

          {/* External Links */}
          <div style={{ display:"flex", gap:10, marginBottom:24 }}>
            <a href={disease.orphanet_url} target="_blank" rel="noreferrer"
              style={{ flex:1, padding:"11px 16px", background:"#ede9fe", color:"#5b21b6", border:"1px solid #c4b5fd", borderRadius:10, textAlign:"center", fontSize:13, fontWeight:700, textDecoration:"none", display:"flex", alignItems:"center", justifyContent:"center", gap:6 }}>
              🧬 Orphanet Database
            </a>
            <a href={disease.pubmed_url} target="_blank" rel="noreferrer"
              style={{ flex:1, padding:"11px 16px", background:"#e0f2fe", color:"#0369a1", border:"1px solid #bae6fd", borderRadius:10, textAlign:"center", fontSize:13, fontWeight:700, textDecoration:"none", display:"flex", alignItems:"center", justifyContent:"center", gap:6 }}>
              📚 PubMed Search
            </a>
          </div>

          {/* PubMed Articles */}
          <div>
            <div style={{ fontWeight:700, fontSize:14, color:"var(--text)", marginBottom:14 }}>📰 Recent PubMed Publications</div>
            {loading ? (
              <div style={{ display:"flex", flexDirection:"column", gap:10 }}>
                {[...Array(3)].map((_,i) => <Skeleton key={i} h={70} r={10} />)}
              </div>
            ) : articles.length === 0 ? (
              <div style={{ padding:24, textAlign:"center", background:"var(--surface2)", borderRadius:12, color:"var(--text3)", fontSize:13 }}>
                No PubMed articles found — check internet connection
              </div>
            ) : articles.map((art, i) => (
              <a key={i} href={art.url} target="_blank" rel="noreferrer"
                style={{ display:"block", padding:"14px 16px", background:"var(--surface2)", borderRadius:10, marginBottom:10, border:"1px solid var(--border)", textDecoration:"none", transition:"all .2s" }}
                onMouseEnter={e => { e.currentTarget.style.borderColor = "var(--primary)"; e.currentTarget.style.background = "#f0fdf4"; }}
                onMouseLeave={e => { e.currentTarget.style.borderColor = "var(--border)"; e.currentTarget.style.background = "var(--surface2)"; }}>
                <div style={{ fontSize:13, fontWeight:600, color:"var(--text)", marginBottom:4, lineHeight:1.4 }}>{art.title}</div>
                <div style={{ display:"flex", gap:12, fontSize:11, color:"var(--text3)" }}>
                  <span>📖 {art.journal}</span>
                  <span>📅 {art.date}</span>
                  {art.authors.length > 0 && <span>👤 {art.authors.slice(0,2).join(", ")}</span>}
                  <span style={{ marginLeft:"auto", color:"var(--primary)", fontWeight:700 }}>PMID:{art.pmid} →</span>
                </div>
              </a>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

// ── Main Page ─────────────────────────────────────────────────────
export default function KnowledgeBase() {
  const navigate = useNavigate();
  const token    = localStorage.getItem("token");
  const headers  = { Authorization: `Bearer ${token}` };

  const [stats,        setStats]        = useState(null);
  const [categories,   setCategories]   = useState([]);
  const [diseases,     setDiseases]     = useState([]);
  const [sources,      setSources]      = useState([]);
  const [pubmedArts,   setPubmedArts]   = useState([]);
  const [loading,      setLoading]      = useState(true);
  const [searchQ,      setSearchQ]      = useState("");
  const [searchResults,setSearchResults]= useState([]);
  const [searching,    setSearching]    = useState(false);
  const [activeCategory,setActiveCategory] = useState("all");
  const [selectedDisease,setSelectedDisease] = useState(null);
  const [hpoResults,   setHpoResults]   = useState([]);
  const [hpoSearch,    setHpoSearch]    = useState("");
  const [activeTab,    setActiveTab]    = useState("diseases");
  const searchRef = useRef(null);
  const hpoRef    = useRef(null);

  const fetchAll = useCallback(async () => {
    try {
      const [st, cat, src] = await Promise.all([
        fetch(`${API}/knowledge/stats`,      { headers }).then(r=>r.json()),
        fetch(`${API}/knowledge/categories`, { headers }).then(r=>r.json()),
        fetch(`${API}/knowledge/sources`,    { headers }).then(r=>r.json()),
      ]);
      setStats(st);
      setCategories(cat.categories || []);
      setSources(src.sources || []);
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  }, []);

  const fetchDiseases = useCallback(async (cat="all") => {
    try {
      const res = await fetch(`${API}/knowledge/diseases?category=${encodeURIComponent(cat)}`, { headers });
      const d   = await res.json();
      setDiseases(d.diseases || []);
    } catch (e) { console.error(e); }
  }, []);

  const fetchPubmed = useCallback(async () => {
    try {
      const res = await fetch(`${API}/knowledge/pubmed?disease=rare+genetic+disease&limit=5`, { headers });
      const d   = await res.json();
      setPubmedArts(d.articles || []);
    } catch(e) { console.error(e); }
  }, []);

  useEffect(() => { fetchAll(); fetchDiseases(); fetchPubmed(); }, []);
  useEffect(() => { fetchDiseases(activeCategory); }, [activeCategory]);

  // Debounced main search
  useEffect(() => {
    if (!searchQ.trim()) { setSearchResults([]); return; }
    const t = setTimeout(async () => {
      setSearching(true);
      try {
        const res = await fetch(`${API}/knowledge/search?q=${encodeURIComponent(searchQ)}&limit=20`, { headers });
        const d   = await res.json();
        setSearchResults(d.results || []);
      } catch(e) { console.error(e); }
      finally { setSearching(false); }
    }, 350);
    return () => clearTimeout(t);
  }, [searchQ]);

  // HPO search
  useEffect(() => {
    if (!hpoSearch.trim()) { setHpoResults([]); return; }
    const t = setTimeout(async () => {
      try {
        const res = await fetch(`${API}/knowledge/hpo/search?q=${encodeURIComponent(hpoSearch)}&limit=15`, { headers });
        const d   = await res.json();
        setHpoResults(d.results || []);
      } catch(e) { console.error(e); }
    }, 300);
    return () => clearTimeout(t);
  }, [hpoSearch]);

  const statCards = [
    { icon:"🔬", label:"HPO Terms",        value:stats?.hpo_terms        || 0, color:"#16a34a", bg:"#dcfce7", sub:"Phenotype ontology terms" },
    { icon:"🧬", label:"Disease Profiles", value:stats?.disease_profiles  || 0, color:"#8b5cf6", bg:"#ede9fe", sub:"With full symptom profiles" },
    { icon:"🩺", label:"Symptom Mappings", value:stats?.symptom_mappings  || 0, color:"#0ea5e9", bg:"#e0f2fe", sub:"Synonym relationships" },
    { icon:"📋", label:"Cases Analyzed",   value:stats?.total_cases       || 0, color:"#f59e0b", bg:"#fef3c7", sub:"In PostgreSQL database" },
    { icon:"📚", label:"Active Sources",   value:stats?.sources_online    || 0, color:"#ef4444", bg:"#fee2e2", sub:"Data providers online" },
    { icon:"✅", label:"Diagnoses Made",   value:stats?.total_diagnoses   || 0, color:"#6366f1", bg:"#e0e7ff", sub:"AI diagnoses generated" },
  ];

  const TABS = [
    { id:"diseases",   label:"🧬 Diseases"       },
    { id:"hpo",        label:"🔬 HPO Explorer"   },
    { id:"pubmed",     label:"📚 PubMed Articles" },
    { id:"sources",    label:"🔗 Data Sources"   },
  ];

  return (
    <div style={{ display:"flex", minHeight:"100vh", background:"var(--bg)" }}>
      <style>{`
        @keyframes shimmer{0%{background-position:200% 0}100%{background-position:-200% 0}}
        @keyframes fadeIn{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}
        .kb-card{transition:all .2s;cursor:pointer}
        .kb-card:hover{transform:translateY(-2px);box-shadow:0 8px 24px rgba(0,0,0,0.1)}
        .dis-row:hover{background:var(--surface2)!important;cursor:pointer}
        .tab-btn{padding:10px 20px;border:none;background:transparent;cursor:pointer;font-size:13px;font-weight:500;color:var(--text2);border-bottom:2px solid transparent;transition:all .2s;white-space:nowrap}
        .tab-btn.active{color:var(--primary);border-bottom-color:var(--primary);font-weight:700}
        .tab-btn:hover:not(.active){color:var(--text);border-bottom-color:var(--border)}
      `}</style>

      <Sidebar />
      <div style={{ marginLeft:"var(--sidebar-w)", flex:1, display:"flex", flexDirection:"column" }}>
        <Topbar title="Knowledge Base" actions={
          <button className="btn-primary" onClick={() => navigate("/new-case")}>+ New Case</button>
        } />

        <div style={{ padding:"24px 28px", flex:1 }}>

          {/* ── Header ── */}
          <div style={{ marginBottom:24 }}>
            <h1 style={{ fontFamily:"Syne, sans-serif", fontWeight:800, fontSize:26, color:"var(--text)", marginBottom:4 }}>Medical Knowledge Base</h1>
            <p style={{ fontSize:13, color:"var(--text2)" }}>Real data from HPO Ontology · Orphanet · PubMed · PostgreSQL</p>
          </div>

          {/* ── Search Bar ── */}
          <div style={{ position:"relative", marginBottom:24 }}>
            <div style={{ display:"flex", gap:10 }}>
              <div style={{ position:"relative", flex:1 }}>
                <span style={{ position:"absolute", left:14, top:"50%", transform:"translateY(-50%)", fontSize:16, color:"var(--text3)" }}>🔍</span>
                <input
                  ref={searchRef}
                  value={searchQ}
                  onChange={e => setSearchQ(e.target.value)}
                  placeholder="Search diseases, symptoms, HPO terms, cases..."
                  style={{ width:"100%", padding:"13px 14px 13px 42px", background:"var(--surface)", border:"2px solid var(--border)", borderRadius:12, fontSize:14, outline:"none", color:"var(--text)", boxShadow:"0 2px 8px rgba(0,0,0,0.06)" }}
                  onFocus={e => e.target.style.borderColor = "var(--primary)"}
                  onBlur={e => e.target.style.borderColor = "var(--border)"}
                />
                {searching && <span style={{ position:"absolute", right:14, top:"50%", transform:"translateY(-50%)", fontSize:12, color:"var(--primary)" }}>Searching...</span>}
              </div>
              {searchQ && (
                <button onClick={() => { setSearchQ(""); setSearchResults([]); }}
                  style={{ padding:"0 16px", background:"var(--surface)", border:"1px solid var(--border)", borderRadius:12, cursor:"pointer", color:"var(--text2)", fontSize:13 }}>
                  Clear
                </button>
              )}
            </div>

            {/* Search Results Dropdown */}
            {searchResults.length > 0 && (
              <div style={{ position:"absolute", top:"100%", left:0, right:0, background:"var(--surface)", border:"1px solid var(--border)", borderRadius:12, boxShadow:"0 8px 32px rgba(0,0,0,0.12)", zIndex:100, maxHeight:400, overflowY:"auto", marginTop:6 }}>
                {searchResults.map((r, i) => (
                  <div key={i}
                    style={{ padding:"12px 16px", borderBottom:"1px solid var(--border)", cursor:"pointer", display:"flex", alignItems:"center", gap:12, transition:"background .15s" }}
                    onMouseEnter={e => e.currentTarget.style.background = "var(--surface2)"}
                    onMouseLeave={e => e.currentTarget.style.background = "transparent"}
                    onClick={() => {
                      if (r.type === "disease") {
                        const d = diseases.find(x => x.name === r.name);
                        if (d) setSelectedDisease(d);
                      }
                      setSearchQ("");
                      setSearchResults([]);
                    }}>
                    <span style={{ fontSize:20 }}>{r.icon}</span>
                    <div style={{ flex:1 }}>
                      <div style={{ fontSize:13, fontWeight:600, color:"var(--text)" }}>{r.name}</div>
                      <div style={{ fontSize:11, color:"var(--text3)" }}>
                        {r.type === "disease"   ? `${r.category} · ${r.orpha}` :
                         r.type === "hpo_term"  ? `HPO: ${r.code}` :
                         r.type === "symptom"   ? `Synonyms: ${r.synonyms?.join(", ")}` :
                         r.type === "case"      ? `Case · Conf: ${r.conf}%` : r.type}
                      </div>
                    </div>
                    <span style={{ fontSize:10, padding:"2px 8px", borderRadius:4, background:"var(--surface2)", color:"var(--text3)", fontWeight:700, textTransform:"uppercase" }}>
                      {r.type.replace("_"," ")}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* ── Stat Cards ── */}
          <div style={{ display:"grid", gridTemplateColumns:"repeat(6,1fr)", gap:12, marginBottom:24 }}>
            {statCards.map((c, i) => (
              <div key={i} className="card kb-card" style={{ padding:16, animation:`fadeIn .4s ease ${i*0.05}s both` }}>
                <div style={{ width:38, height:38, borderRadius:9, background:c.bg, display:"flex", alignItems:"center", justifyContent:"center", fontSize:18, marginBottom:10 }}>{c.icon}</div>
                {loading ? <Skeleton h={24} w="70%" r={4} /> : (
                  <div style={{ fontFamily:"Syne, sans-serif", fontWeight:800, fontSize:22, color:c.color }}>
                    <AnimatedNumber value={c.value} />
                  </div>
                )}
                <div style={{ fontSize:12, fontWeight:600, color:"var(--text)", marginTop:2 }}>{c.label}</div>
                <div style={{ fontSize:10, color:"var(--text3)", marginTop:2 }}>{c.sub}</div>
              </div>
            ))}
          </div>

          {/* ── Main Tabs ── */}
          <div className="card" style={{ overflow:"hidden", marginBottom:20 }}>
            <div style={{ display:"flex", borderBottom:"1px solid var(--border)", padding:"0 24px", overflowX:"auto" }}>
              {TABS.map(t => (
                <button key={t.id} className={`tab-btn${activeTab===t.id?" active":""}`} onClick={() => setActiveTab(t.id)}>
                  {t.label}
                </button>
              ))}
            </div>

            <div style={{ padding:24 }}>

              {/* ── DISEASES TAB ── */}
              {activeTab === "diseases" && (
                <div>
                  {/* Category Filter */}
                  <div style={{ display:"flex", gap:8, flexWrap:"wrap", marginBottom:20 }}>
                    <button onClick={() => setActiveCategory("all")}
                      style={{ padding:"7px 16px", borderRadius:100, border:"1px solid var(--border)", background:activeCategory==="all"?"var(--primary)":"var(--surface)", color:activeCategory==="all"?"white":"var(--text2)", fontSize:12, cursor:"pointer", fontWeight:activeCategory==="all"?700:400 }}>
                      All Categories
                    </button>
                    {categories.map(cat => (
                      <button key={cat.name} onClick={() => setActiveCategory(cat.name)}
                        style={{ padding:"7px 16px", borderRadius:100, border:`1px solid ${activeCategory===cat.name?cat.color:"var(--border)"}`, background:activeCategory===cat.name?cat.bg:"var(--surface)", color:activeCategory===cat.name?cat.color:"var(--text2)", fontSize:12, cursor:"pointer", fontWeight:activeCategory===cat.name?700:400 }}>
                        {cat.icon} {cat.name} ({cat.disease_count})
                      </button>
                    ))}
                  </div>

                  {/* Category Cards */}
                  {activeCategory === "all" && (
                    <div style={{ display:"grid", gridTemplateColumns:"repeat(3,1fr)", gap:14, marginBottom:24 }}>
                      {categories.map((cat, i) => (
                        <div key={i} className="card kb-card" style={{ padding:20, border:`1px solid ${cat.color}30`, animation:`fadeIn .4s ease ${i*0.06}s both` }}
                          onClick={() => setActiveCategory(cat.name)}>
                          <div style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-start", marginBottom:12 }}>
                            <div style={{ width:44, height:44, borderRadius:12, background:cat.bg, display:"flex", alignItems:"center", justifyContent:"center", fontSize:22 }}>{cat.icon}</div>
                            <span style={{ fontSize:11, padding:"3px 10px", borderRadius:100, background:cat.bg, color:cat.color, fontWeight:700 }}>{cat.disease_count} diseases</span>
                          </div>
                          <div style={{ fontFamily:"Syne, sans-serif", fontWeight:700, fontSize:15, color:"var(--text)", marginBottom:4 }}>{cat.name}</div>
                          <div style={{ fontSize:12, color:"var(--text2)", marginBottom:10, lineHeight:1.5 }}>{cat.description}</div>
                          <div style={{ display:"flex", gap:12, fontSize:11, color:"var(--text3)" }}>
                            <span>🩺 {cat.symptom_count} symptoms</span>
                            {cat.cases_in_db > 0 && <span style={{ color:"#16a34a", fontWeight:700 }}>📋 {cat.cases_in_db} cases</span>}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Disease List */}
                  <div style={{ fontWeight:700, fontSize:14, color:"var(--text)", marginBottom:14 }}>
                    {diseases.length} {activeCategory === "all" ? "Total" : activeCategory} Disease Profiles
                  </div>
                  <table style={{ width:"100%", borderCollapse:"collapse" }}>
                    <thead>
                      <tr style={{ background:"var(--surface2)" }}>
                        {["Disease","ORPHA Code","Category","Symptoms","Onset","Cases in DB","Links"].map(h => (
                          <th key={h} style={{ padding:"10px 14px", fontSize:10, fontWeight:700, color:"var(--text3)", textAlign:"left", textTransform:"uppercase", letterSpacing:0.5, whiteSpace:"nowrap" }}>{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {diseases.map((d, i) => (
                        <tr key={i} className="dis-row" style={{ borderBottom:"1px solid var(--border)", background:"transparent", transition:"background .15s" }}
                          onClick={() => setSelectedDisease(d)}>
                          <td style={{ padding:"12px 14px" }}>
                            <div style={{ display:"flex", alignItems:"center", gap:10 }}>
                              <div style={{ width:32, height:32, borderRadius:8, background:d.bg, display:"flex", alignItems:"center", justifyContent:"center", fontSize:16 }}>{d.icon}</div>
                              <div>
                                <div style={{ fontSize:13, fontWeight:700, color:"var(--text)" }}>{d.name}</div>
                                <div style={{ fontSize:10, color:"var(--text3)" }}>{d.must_have.slice(0,2).join(" + ")}</div>
                              </div>
                            </div>
                          </td>
                          <td style={{ padding:"12px 14px", fontSize:11, fontFamily:"monospace", color:d.color, fontWeight:700 }}>{d.orpha}</td>
                          <td style={{ padding:"12px 14px" }}>
                            <span style={{ fontSize:11, padding:"3px 10px", borderRadius:100, background:d.bg, color:d.color, fontWeight:600 }}>{d.category}</span>
                          </td>
                          <td style={{ padding:"12px 14px", fontSize:12, color:"var(--text2)" }}>{d.symptom_count} keywords</td>
                          <td style={{ padding:"12px 14px", fontSize:12, color:"var(--text2)" }}>{d.onset.join(", ")}</td>
                          <td style={{ padding:"12px 14px" }}>
                            {d.cases_in_db > 0 ? (
                              <span style={{ fontSize:12, fontWeight:700, color:"#16a34a", background:"#dcfce7", padding:"3px 10px", borderRadius:100 }}>{d.cases_in_db} cases</span>
                            ) : (
                              <span style={{ fontSize:12, color:"var(--text3)" }}>—</span>
                            )}
                          </td>
                          <td style={{ padding:"12px 14px" }}>
                            <div style={{ display:"flex", gap:6 }}>
                              <a href={d.orphanet_url} target="_blank" rel="noreferrer" onClick={e=>e.stopPropagation()} style={{ fontSize:11, padding:"4px 8px", borderRadius:6, background:"#ede9fe", color:"#5b21b6", fontWeight:700, textDecoration:"none" }}>Orphanet</a>
                              <a href={d.pubmed_url}   target="_blank" rel="noreferrer" onClick={e=>e.stopPropagation()} style={{ fontSize:11, padding:"4px 8px", borderRadius:6, background:"#e0f2fe", color:"#0369a1", fontWeight:700, textDecoration:"none" }}>PubMed</a>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {/* ── HPO EXPLORER TAB ── */}
              {activeTab === "hpo" && (
                <div>
                  <div style={{ fontWeight:700, fontSize:15, color:"var(--text)", marginBottom:4 }}>HPO Ontology Explorer</div>
                  <div style={{ fontSize:13, color:"var(--text2)", marginBottom:20 }}>
                    Search across {(stats?.hpo_terms || 19389).toLocaleString()} real Human Phenotype Ontology terms
                  </div>
                  <div style={{ position:"relative", marginBottom:20 }}>
                    <span style={{ position:"absolute", left:12, top:"50%", transform:"translateY(-50%)", fontSize:14, color:"var(--text3)" }}>🔬</span>
                    <input
                      ref={hpoRef}
                      value={hpoSearch}
                      onChange={e => setHpoSearch(e.target.value)}
                      placeholder="Search HPO terms (e.g. hepatomegaly, ataxia, cardiomyopathy)..."
                      style={{ width:"100%", padding:"12px 12px 12px 36px", background:"var(--surface2)", border:"1px solid var(--border)", borderRadius:10, fontSize:13, outline:"none", color:"var(--text)" }}
                      onFocus={e => e.target.style.borderColor = "var(--primary)"}
                      onBlur={e => e.target.style.borderColor = "var(--border)"}
                    />
                  </div>

                  {hpoSearch && hpoResults.length === 0 && (
                    <div style={{ textAlign:"center", padding:32, color:"var(--text3)" }}>
                      <div style={{ fontSize:32, marginBottom:8 }}>🔬</div>
                      <div style={{ fontWeight:600 }}>No HPO terms found for "{hpoSearch}"</div>
                    </div>
                  )}

                  {hpoResults.length > 0 && (
                    <div style={{ display:"grid", gridTemplateColumns:"repeat(2,1fr)", gap:8 }}>
                      {hpoResults.map((r, i) => (
                        <a key={i} href={r.url} target="_blank" rel="noreferrer"
                          style={{ padding:"12px 16px", background:"var(--surface2)", borderRadius:10, border:"1px solid var(--border)", textDecoration:"none", display:"flex", justifyContent:"space-between", alignItems:"center", transition:"all .15s" }}
                          onMouseEnter={e => { e.currentTarget.style.borderColor="var(--primary)"; e.currentTarget.style.background="#f0fdf4"; }}
                          onMouseLeave={e => { e.currentTarget.style.borderColor="var(--border)"; e.currentTarget.style.background="var(--surface2)"; }}>
                          <div>
                            <div style={{ fontSize:13, fontWeight:600, color:"var(--text)" }}>{r.term}</div>
                            <div style={{ fontSize:11, color:"var(--primary)", fontFamily:"monospace", marginTop:2 }}>{r.code}</div>
                          </div>
                          <span style={{ fontSize:11, color:"var(--primary)", fontWeight:700 }}>View →</span>
                        </a>
                      ))}
                    </div>
                  )}

                  {!hpoSearch && (
                    <div style={{ padding:40, textAlign:"center" }}>
                      <div style={{ fontSize:48, marginBottom:12 }}>🔬</div>
                      <div style={{ fontFamily:"Syne, sans-serif", fontWeight:700, fontSize:18, color:"var(--text)", marginBottom:8 }}>
                        {(stats?.hpo_terms || 19389).toLocaleString()} HPO Terms Loaded
                      </div>
                      <div style={{ fontSize:13, color:"var(--text2)", maxWidth:400, margin:"0 auto" }}>
                        Type any medical term above to search the complete Human Phenotype Ontology database
                      </div>
                      <div style={{ display:"flex", gap:8, justifyContent:"center", marginTop:16, flexWrap:"wrap" }}>
                        {["hepatomegaly","ataxia","cardiomyopathy","muscle weakness","seizures","renal failure"].map(term => (
                          <button key={term} onClick={() => setHpoSearch(term)}
                            style={{ padding:"6px 14px", borderRadius:100, border:"1px solid var(--primary)", color:"var(--primary)", background:"var(--primary-light)", fontSize:12, cursor:"pointer", fontWeight:500 }}>
                            {term}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* ── PUBMED TAB ── */}
              {activeTab === "pubmed" && (
                <div>
                  <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:20 }}>
                    <div>
                      <div style={{ fontWeight:700, fontSize:15, color:"var(--text)", marginBottom:4 }}>PubMed Recent Publications</div>
                      <div style={{ fontSize:12, color:"var(--text2)" }}>Live data from NCBI PubMed E-utilities API · Free real-time access</div>
                    </div>
                    <a href="https://pubmed.ncbi.nlm.nih.gov" target="_blank" rel="noreferrer"
                      style={{ padding:"8px 16px", background:"#e0f2fe", color:"#0369a1", borderRadius:8, fontSize:12, fontWeight:700, textDecoration:"none", border:"1px solid #bae6fd" }}>
                      Open PubMed →
                    </a>
                  </div>

                  {pubmedArts.length === 0 ? (
                    <div style={{ padding:48, textAlign:"center" }}>
                      <div style={{ fontSize:40, marginBottom:12 }}>📚</div>
                      <div style={{ fontWeight:700, fontSize:16, color:"var(--text)", marginBottom:8 }}>Loading PubMed Articles</div>
                      <div style={{ fontSize:13, color:"var(--text2)" }}>Fetching real publications from NCBI... (requires internet connection)</div>
                    </div>
                  ) : (
                    <div style={{ display:"flex", flexDirection:"column", gap:14 }}>
                      {pubmedArts.map((art, i) => (
                        <a key={i} href={art.url} target="_blank" rel="noreferrer"
                          style={{ padding:"18px 20px", background:"var(--surface2)", borderRadius:12, border:"1px solid var(--border)", textDecoration:"none", display:"block", transition:"all .2s" }}
                          onMouseEnter={e => { e.currentTarget.style.borderColor="var(--primary)"; e.currentTarget.style.transform="translateY(-1px)"; }}
                          onMouseLeave={e => { e.currentTarget.style.borderColor="var(--border)"; e.currentTarget.style.transform="none"; }}>
                          <div style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-start", marginBottom:8 }}>
                            <span style={{ fontSize:10, padding:"2px 8px", borderRadius:4, background:"#e0f2fe", color:"#0369a1", fontWeight:700 }}>PubMed · PMID:{art.pmid}</span>
                            <span style={{ fontSize:11, color:"var(--text3)" }}>{art.date}</span>
                          </div>
                          <div style={{ fontSize:14, fontWeight:700, color:"var(--text)", marginBottom:8, lineHeight:1.4 }}>{art.title}</div>
                          <div style={{ display:"flex", gap:16, fontSize:12, color:"var(--text3)", flexWrap:"wrap" }}>
                            <span>📖 {art.journal}</span>
                            {art.authors.length > 0 && <span>👤 {art.authors.slice(0,3).join(", ")}{art.authors.length > 3 ? " et al." : ""}</span>}
                            {art.doi && <span>🔗 DOI: {art.doi.substring(0,30)}{art.doi.length > 30 ? "..." : ""}</span>}
                            <span style={{ marginLeft:"auto", color:"var(--primary)", fontWeight:700 }}>Read Article →</span>
                          </div>
                        </a>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* ── SOURCES TAB ── */}
              {activeTab === "sources" && (
                <div>
                  <div style={{ fontWeight:700, fontSize:15, color:"var(--text)", marginBottom:4 }}>Knowledge Data Sources</div>
                  <div style={{ fontSize:12, color:"var(--text2)", marginBottom:20 }}>
                    Real-time status of all integrated medical data providers
                  </div>
                  <div style={{ display:"flex", flexDirection:"column", gap:14 }}>
                    {sources.map((src, i) => (
                      <div key={i} style={{ padding:20, background:"var(--surface2)", borderRadius:14, border:`1px solid ${src.status==="online"?"#86efac":src.status==="integrated"?"#bae6fd":"var(--border)"}`, animation:`fadeIn .4s ease ${i*0.06}s both` }}>
                        <div style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-start", marginBottom:14 }}>
                          <div style={{ display:"flex", gap:12, alignItems:"center" }}>
                            <div style={{ width:46, height:46, borderRadius:12, background:`${src.color}15`, display:"flex", alignItems:"center", justifyContent:"center", fontSize:24, border:`1px solid ${src.color}30` }}>
                              {src.icon}
                            </div>
                            <div>
                              <div style={{ fontWeight:700, fontSize:15, color:"var(--text)" }}>{src.name}</div>
                              <div style={{ fontSize:12, color:"var(--text2)", marginTop:2 }}>{src.description}</div>
                            </div>
                          </div>
                          <div style={{ display:"flex", gap:8, alignItems:"center" }}>
                            {src.latency !== "Local" && src.latency !== "Local GPU" && (
                              <span style={{ fontSize:11, color:"var(--text3)" }}>{src.latency}</span>
                            )}
                            <StatusPill status={src.status} />
                          </div>
                        </div>

                        <div style={{ display:"grid", gridTemplateColumns:"repeat(4,1fr)", gap:10, marginBottom:14 }}>
                          {[
                            { label:"Coverage", value:`${src.coverage}%`, color: src.coverage>=90?"#16a34a":src.coverage>0?"#f59e0b":"#ef4444" },
                            { label:src.label,  value:src.diseases.toLocaleString(), color:src.color },
                            { label:"Updated",  value:src.updated.split(" ")[0], color:"var(--text)" },
                            { label:"Access",   value:src.latency, color:"var(--text2)" },
                          ].map(stat => (
                            <div key={stat.label} style={{ background:"var(--surface)", borderRadius:8, padding:"10px 12px" }}>
                              <div style={{ fontSize:10, color:"var(--text3)", fontWeight:600, textTransform:"uppercase", letterSpacing:0.5, marginBottom:4 }}>{stat.label}</div>
                              <div style={{ fontSize:13, fontWeight:700, color:stat.color }}>{stat.value}</div>
                            </div>
                          ))}
                        </div>

                        {/* Coverage Bar */}
                        <div style={{ marginBottom:12 }}>
                          <div style={{ display:"flex", justifyContent:"space-between", fontSize:11, color:"var(--text3)", marginBottom:5 }}>
                            <span>Integration Coverage</span>
                            <span style={{ fontWeight:700, color:src.coverage>=90?"#16a34a":src.coverage>0?"#f59e0b":"#ef4444" }}>{src.coverage}%</span>
                          </div>
                          <div style={{ height:6, background:"var(--border)", borderRadius:3 }}>
                            <div style={{ height:"100%", width:`${src.coverage}%`, background:src.coverage>=90?"#16a34a":src.coverage>0?"#f59e0b":"#ef4444", borderRadius:3, transition:"width 1s ease" }} />
                          </div>
                        </div>

                        <div style={{ fontSize:12, color:"var(--text2)", padding:"10px 14px", background:"var(--surface)", borderRadius:8, display:"flex", justifyContent:"space-between", alignItems:"center" }}>
                          <span>{src.detail}</span>
                          {src.url && (
                            <a href={src.url} target="_blank" rel="noreferrer"
                              style={{ fontSize:11, color:src.color, fontWeight:700, textDecoration:"none", whiteSpace:"nowrap", marginLeft:12 }}>
                              Visit →
                            </a>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

            </div>
          </div>
        </div>
      </div>

      {/* ── Disease Detail Modal ── */}
      {selectedDisease && (
        <DiseaseModal
          disease={selectedDisease}
          token={token}
          onClose={() => setSelectedDisease(null)}
        />
      )}
    </div>
  );
}
