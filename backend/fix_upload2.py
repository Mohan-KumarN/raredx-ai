f = open('../frontend/src/pages/NewCase.jsx', encoding='utf-8')
content = f.read()
f.close()

MEDICAL_SCAN_UI = """
  // Medical scan detected
  if (medicalScan) {
    return (
      <div style={{ animation:'fadeIn .4s ease' }}>
        <div style={{ padding:'20px 24px', background:'#fef9ec', border:'2px solid #f59e0b', borderRadius:14, marginBottom:20 }}>
          <div style={{ display:'flex', gap:14, alignItems:'flex-start' }}>
            <div style={{ fontSize:40 }}>📷</div>
            <div style={{ flex:1 }}>
              <div style={{ fontFamily:'Syne, sans-serif', fontWeight:800, fontSize:17, color:'#92400e', marginBottom:4 }}>
                Medical Imaging File Detected
              </div>
              <div style={{ fontSize:13, fontFamily:'monospace', color:'#92400e', fontWeight:600, marginBottom:8 }}>
                {medicalScan.filename} ({medicalScan.size} KB)
              </div>
              <div style={{ fontSize:13, color:'#78350f', lineHeight:1.6 }}>
                RareDx AI is a symptom-based clinical decision support system.
                It analyzes clinical text and symptoms, not raw MRI/X-ray/CT images directly.
              </div>
            </div>
            <button onClick={() => setMedicalScan(null)}
              style={{ width:28, height:28, borderRadius:6, border:'1px solid #fcd34d', background:'#fef3c7', cursor:'pointer', fontSize:14, color:'#92400e', flexShrink:0 }}>
              x
            </button>
          </div>
        </div>

        <div style={{ padding:'12px 18px', background:'#fff7ed', border:'1px solid #fed7aa', borderRadius:10, marginBottom:20, fontSize:12, color:'#9a3412', lineHeight:1.7 }}>
          Accurately analyzing MRI/X-ray images requires specialized radiology AI models trained on millions of labeled scans.
          RareDx AI uses LLaMA3 language reasoning for symptom-based diagnosis — the first step used by Mayo Clinic and AIIMS
          in rare disease workflows.
        </div>

        <div style={{ fontWeight:700, fontSize:14, color:'var(--text)', marginBottom:14 }}>
          For best results, choose one of these options:
        </div>

        <div style={{ border:'2px solid var(--primary)', borderRadius:14, overflow:'hidden', marginBottom:14 }}>
          <div style={{ padding:'14px 20px', background:'var(--primary)', display:'flex', alignItems:'center', gap:10 }}>
            <div style={{ width:28, height:28, borderRadius:8, background:'rgba(255,255,255,0.2)', display:'flex', alignItems:'center', justifyContent:'center', fontWeight:800, fontSize:14, color:'white' }}>1</div>
            <div style={{ fontWeight:700, fontSize:14, color:'white' }}>Paste Radiologist Report Text</div>
            <span style={{ marginLeft:'auto', fontSize:11, background:'rgba(255,255,255,0.2)', color:'white', padding:'2px 10px', borderRadius:100, fontWeight:600 }}>Recommended</span>
          </div>
          <div style={{ padding:20 }}>
            <div style={{ fontSize:12, color:'var(--text2)', marginBottom:10, lineHeight:1.6 }}>
              Copy the radiologist written report text and paste below. NLP will extract all findings automatically.
            </div>
            <div style={{ padding:'8px 12px', background:'#f0fdf4', border:'1px solid #86efac', borderRadius:8, marginBottom:12, fontSize:11, color:'#15803d', fontFamily:'monospace', lineHeight:1.7 }}>
              Example: MRI Brain shows white matter changes, hepatosplenomegaly on scout imaging, cerebellar atrophy.
              IMPRESSION: Features suggest lysosomal storage disorder.
            </div>
            <textarea
              value={radioText}
              onChange={e => setRadioText(e.target.value)}
              placeholder="Paste radiologist findings here..."
              style={{ width:'100%', height:120, padding:14, background:'var(--surface2)', border:'1px solid var(--border)', borderRadius:10, fontSize:13, color:'var(--text)', resize:'none', outline:'none', fontFamily:'Inter, sans-serif', lineHeight:1.7 }}
              onFocus={e => e.target.style.borderColor='var(--primary)'}
              onBlur={e => e.target.style.borderColor='var(--border)'}
            />
            <button
              onClick={async () => {
                if (!radioText.trim() || radioText.trim().length < 10) { toast.error('Enter radiologist findings first'); return; }
                setExtracting(true);
                try {
                  const res  = await fetch(API + '/nlp/extract', { method:'POST', headers:{ Authorization:'Bearer ' + token, 'Content-Type':'application/json' }, body:JSON.stringify({ clinical_text: radioText }) });
                  const data = await res.json();
                  const syms = (data.features?.confirmed_symptoms || []).map(s => s.name || s);
                  if (syms.length > 0) { onExtracted(syms); toast.success('Added ' + syms.length + ' symptoms!'); setMedicalScan(null); setRadioText(''); }
                  else { toast.error('No symptoms detected - add more medical terms'); }
                } catch(e) { toast.error('Extraction failed'); }
                finally { setExtracting(false); }
              }}
              disabled={extracting || radioText.trim().length < 10}
              style={{ marginTop:10, width:'100%', padding:'12px', background:radioText.trim().length >= 10 ? 'var(--primary)' : 'var(--surface2)', color:radioText.trim().length >= 10 ? 'white' : 'var(--text3)', border:'none', borderRadius:10, fontWeight:700, fontSize:14, cursor:radioText.trim().length >= 10 ? 'pointer' : 'not-allowed' }}>
              {extracting ? 'Extracting...' : 'Extract Symptoms from Report'}
            </button>
          </div>
        </div>

        <div style={{ border:'1px solid var(--border)', borderRadius:14, overflow:'hidden', marginBottom:14 }}>
          <div style={{ padding:'14px 20px', background:'var(--surface2)', display:'flex', justifyContent:'space-between', alignItems:'center' }}>
            <div style={{ display:'flex', alignItems:'center', gap:10 }}>
              <div style={{ width:28, height:28, borderRadius:8, background:'var(--primary-light)', display:'flex', alignItems:'center', justifyContent:'center', fontWeight:800, fontSize:14, color:'var(--primary)' }}>2</div>
              <div style={{ fontWeight:700, fontSize:14, color:'var(--text)' }}>Select Symptoms Manually</div>
            </div>
            <button onClick={() => { setMedicalScan(null); onSwitchTab('symptoms'); }}
              style={{ padding:'9px 18px', background:'var(--primary-light)', color:'var(--primary)', border:'1px solid var(--primary)', borderRadius:8, fontWeight:700, fontSize:13, cursor:'pointer' }}>
              Go to Symptom Panel
            </button>
          </div>
        </div>

        <div style={{ border:'1px solid var(--border)', borderRadius:14, overflow:'hidden', marginBottom:16 }}>
          <div style={{ padding:'14px 20px', background:'var(--surface2)', display:'flex', justifyContent:'space-between', alignItems:'center' }}>
            <div style={{ display:'flex', alignItems:'center', gap:10 }}>
              <div style={{ width:28, height:28, borderRadius:8, background:'var(--primary-light)', display:'flex', alignItems:'center', justifyContent:'center', fontWeight:800, fontSize:14, color:'var(--primary)' }}>3</div>
              <div style={{ fontWeight:700, fontSize:14, color:'var(--text)' }}>Upload PDF or Text Report Instead</div>
            </div>
            <button onClick={() => { setMedicalScan(null); document.querySelector('input[type=file]') && document.querySelector('input[type=file]').click(); }}
              style={{ padding:'9px 18px', background:'var(--surface)', color:'var(--text2)', border:'1px solid var(--border)', borderRadius:8, fontWeight:600, fontSize:13, cursor:'pointer' }}>
              Upload PDF/TXT
            </button>
          </div>
        </div>

        <div style={{ padding:'14px 18px', background:'var(--surface2)', border:'1px solid var(--border)', borderRadius:12 }}>
          <div style={{ fontWeight:700, fontSize:12, color:'var(--text)', marginBottom:10 }}>What RareDx AI Analyzes:</div>
          <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:6 }}>
            {[
              ['Clinical symptom text', true],
              ['PDF lab reports',       true],
              ['TXT / DOCX notes',      true],
              ['Radiologist text',      true],
              ['Raw MRI images',        false],
              ['X-ray / CT images',     false],
            ].map(([label, ok], i) => (
              <div key={i} style={{ display:'flex', alignItems:'center', gap:8, padding:'6px 10px', background:ok ? '#f0fdf4' : '#fef2f2', borderRadius:6, fontSize:12, color:ok ? '#15803d' : '#991b1b', fontWeight:500 }}>
                <span>{ok ? 'checkmark' : 'x'}</span>{label}
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }
"""

# Replace checkmark and x with proper symbols
MEDICAL_SCAN_UI = MEDICAL_SCAN_UI.replace("'checkmark'", "'✅'").replace("'x'}", "'❌'}")

# Insert medicalScan UI before the normal return in UploadTab
old = "  // ── Normal Upload UI ──────────────────────────────────────────"
if old not in content:
    # Find the return statement in UploadTab
    old = "  const SUPPORTED = ['PDF','TXT','DOCX','JPG','PNG'];"
    new = MEDICAL_SCAN_UI + "\n  const SUPPORTED = ['PDF','TXT','DOCX','JPG','PNG'];"
    content = content.replace(old, new)
    print("Inserted via SUPPORTED marker")
else:
    new = MEDICAL_SCAN_UI + "\n  // ── Normal Upload UI ──────────────────────────────────────────"
    content = content.replace(old, new)
    print("Inserted via Normal Upload UI marker")

f2 = open('../frontend/src/pages/NewCase.jsx', 'w', encoding='utf-8')
f2.write(content)
f2.close()
print('Medical scan UI added!')
