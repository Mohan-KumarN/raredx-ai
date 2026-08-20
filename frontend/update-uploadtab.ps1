cd "C:\Users\Mohan Kumar N\Desktop\raredx-ai\frontend"

python -c "
content = open('src/pages/NewCase.jsx', encoding='utf-8').read()

old_upload_tab = '''// -- Upload Tab ----------------------------------------------------
function UploadTab({ onExtracted, token }) {
  const [dragging,   setDragging]   = useState(false);
  const [uploading,  setUploading]  = useState(false);
  const [progress,   setProgress]   = useState(0);
  const [result,     setResult]     = useState(null);
  const [error,      setError]      = useState('');
  const fileRef = useRef(null);
  const headers = { Authorization: \`Bearer \${token}\` };

  const processFile = async (file) => {
    setError('');
    setResult(null);
    setUploading(true);
    setProgress(10);

    const formData = new FormData();
    formData.append('file', file);

    // Simulate progress
    const progTimer = setInterval(() => {
      setProgress(p => p < 85 ? p + 8 : p);
    }, 300);

    try {
      const res  = await fetch(\`\${API}/newcase/extract-from-file\`, {
        method:'POST',
        headers,
        body: formData,
      });
      clearInterval(progTimer);
      setProgress(100);
      const data = await res.json();

      if (data.success) {
        setResult(data);
        toast.success(\`Extracted \${data.symptoms_found} symptoms from \${file.name}!\`);
      } else {
        setError(data.error || 'Could not extract text from file');
      }
    } catch(e) {
      clearInterval(progTimer);
      setError('Upload failed — check backend connection');
    } finally {
      setUploading(false);
      setTimeout(() => setProgress(0), 1000);
    }
  };

  const onDrop = (e) => {
    e.preventDefault();
    setDragging(false);
    const file = e.dataTransfer?.files[0];
    if (file) processFile(file);
  };

  const SUPPORTED = ['PDF','TXT','DOCX','JPG','PNG'];

  return (
    <div>
      {/* Drop zone */}
      <div
        onDragOver={e => { e.preventDefault(); setDragging(true); }}
        onDragLeave={() => setDragging(false)}
        onDrop={onDrop}
        onClick={() => fileRef.current?.click()}
        style={{ border:\`2px dashed \${dragging?'var(--primary)':'var(--border)'}\`, borderRadius:14, padding:'36px 20px', textAlign:'center', cursor:'pointer', background:dragging?'var(--primary-light)':'var(--surface2)', transition:'all .2s', marginBottom:16 }}>
        <input ref={fileRef} type='file' style={{ display:'none' }}
          accept='.pdf,.txt,.docx,.jpg,.jpeg,.png'
          onChange={e => { if(e.target.files[0]) processFile(e.target.files[0]); }} />
        <div style={{ fontSize:40, marginBottom:12 }}>{dragging?'??':'??'}</div>
        <div style={{ fontFamily:'Syne, sans-serif', fontWeight:700, fontSize:16, color:'var(--text)', marginBottom:6 }}>
          {dragging ? 'Drop file here!' : 'Drop medical file or click to browse'}
        </div>
        <div style={{ fontSize:12, color:'var(--text3)', marginBottom:12 }}>
          Supported: {SUPPORTED.join(' · ')}
        </div>
        <div style={{ display:'flex', gap:6, justifyContent:'center' }}>
          {SUPPORTED.map(f => (
            <span key={f} style={{ fontSize:10, padding:'2px 8px', borderRadius:4, background:'var(--surface)', border:'1px solid var(--border)', color:'var(--text3)', fontWeight:700 }}>{f}</span>
          ))}
        </div>
      </div>

      {/* Progress */}
      {uploading && (
        <div style={{ marginBottom:16 }}>
          <div style={{ display:'flex', justifyContent:'space-between', fontSize:12, color:'var(--text2)', marginBottom:6 }}>
            <span>Processing file...</span><span>{progress}%</span>
          </div>
          <div style={{ height:8, background:'var(--surface2)', borderRadius:4 }}>
            <div style={{ height:'100%', width:\`\${progress}%\`, background:'var(--primary)', borderRadius:4, transition:'width .3s' }}/>
          </div>
        </div>
      )}

      {/* Error */}
      {error && (
        <div style={{ padding:14, background:'#fff1f2', border:'1px solid #fca5a5', borderRadius:10, fontSize:13, color:'#991b1b', marginBottom:16 }}>
          ? {error}
        </div>
      )}

      {/* Result */}
      {result && (
        <div style={{ display:'flex', flexDirection:'column', gap:12 }}>
          {/* File info */}
          <div style={{ padding:14, background:'#f0fdf4', border:'1px solid #86efac', borderRadius:10 }}>
            <div style={{ display:'flex', justify:'space-between', alignItems:'center', marginBottom:8 }}>
              <span style={{ fontSize:13, fontWeight:700, color:'#15803d' }}>? {result.filename}</span>
              <span style={{ fontSize:11, color:'#16a34a' }}>{result.text_length} characters extracted</span>
            </div>
            <div style={{ fontSize:12, color:'#15803d' }}>
              Found <strong>{result.symptoms_found}</strong> symptom{result.symptoms_found!==1?'s':''}
            </div>
          </div>

          {/* Text preview */}
          <div style={{ padding:14, background:'var(--surface2)', borderRadius:10, border:'1px solid var(--border)' }}>
            <div style={{ fontSize:11, fontWeight:700, color:'var(--text3)', textTransform:'uppercase', letterSpacing:0.5, marginBottom:8 }}>Extracted Text Preview</div>
            <div style={{ fontSize:12, color:'var(--text2)', lineHeight:1.6, fontFamily:'monospace', maxHeight:100, overflowY:'auto' }}>
              {result.text_preview}
            </div>
          </div>

          {/* Detected symptoms */}
          {result.confirmed.length > 0 && (
            <div style={{ padding:16, background:'#f0f9ff', border:'1px solid #bae6fd', borderRadius:10 }}>
              <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:10 }}>
                <div style={{ fontSize:13, fontWeight:700, color:'#0369a1' }}>
                  ?? {result.confirmed.length} symptoms detected from file
                </div>
                <button onClick={() => { onExtracted(result.confirmed); toast.success('Symptoms added!'); }}
                  style={{ padding:'7px 16px', background:'#0ea5e9', color:'white', border:'none', borderRadius:8, fontSize:12, cursor:'pointer', fontWeight:700 }}>
                  + Add All to Case
                </button>
              </div>
              <div style={{ display:'flex', flexWrap:'wrap', gap:6 }}>
                {result.confirmed.map(s => (
                  <span key={s} onClick={() => { onExtracted([s]); toast.success(\`Added: \${s}\`); }}
                    style={{ fontSize:12, padding:'4px 12px', borderRadius:100, background:'white', border:'1px solid #bae6fd', color:'#0369a1', cursor:'pointer', fontWeight:500 }}>
                    + {s}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Negated symptoms */}
          {result.negated.length > 0 && (
            <div style={{ padding:12, background:'#fff1f2', border:'1px solid #fca5a5', borderRadius:10 }}>
              <div style={{ fontSize:12, fontWeight:700, color:'#991b1b', marginBottom:6 }}>
                ? {result.negated.length} negated symptom{result.negated.length!==1?'s':''} (excluded from case)
              </div>
              <div style={{ display:'flex', flexWrap:'wrap', gap:5 }}>
                {result.negated.map(s => (
                  <span key={s} style={{ fontSize:11, padding:'3px 10px', borderRadius:100, background:'white', border:'1px solid #fca5a5', color:'#991b1b', fontWeight:500 }}>
                    no {s}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}'''

new_upload_tab = '''PASTE_YOUR_NEW_CODE_HERE'''

content = content.replace(old_upload_tab, new_upload_tab)
open('src/pages/NewCase.jsx', 'w', encoding='utf-8').write(content)
print('UploadTab updated!')
print('medicalScan state:', 'medicalScan' in content)
print('radiologistText:', 'radiologistText' in content)
"
