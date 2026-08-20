import re

f = open('../frontend/src/pages/NewCase.jsx', encoding='utf-8')
content = f.read()
f.close()

# Fix 1: Add medicalScan state to UploadTab
old1 = "  const [error,      setError]      = useState('');"
new1 = "  const [error,      setError]      = useState('');\n  const [medicalScan, setMedicalScan] = useState(null);\n  const [radioText,   setRadioText]   = useState('');\n  const [extracting,  setExtracting]  = useState(false);"
content = content.replace(old1, new1)

# Fix 2: Add image detection in processFile
old2 = "      if (data.success) {\n        setResult(data);\n        toast.success(`Extracted ${data.symptoms_found} symptoms from ${file.name}!`);\n      } else {\n        setError(data.error || 'Could not extract text from file');"
new2 = "      if (data.message === 'medical_image_detected' || data.is_medical_scan) {\n        setMedicalScan({ filename: file.name, size: (file.size/1024).toFixed(1) });\n      } else if (data.success) {\n        setResult(data);\n        toast.success(`Extracted ${data.symptoms_found} symptoms from ${file.name}!`);\n      } else {\n        setError(data.error || 'Could not extract text from file');"
content = content.replace(old2, new2)

f2 = open('../frontend/src/pages/NewCase.jsx', 'w', encoding='utf-8')
f2.write(content)
f2.close()
print('Step 1 done - state and detection added')
print('medicalScan state:', 'medicalScan' in content)
