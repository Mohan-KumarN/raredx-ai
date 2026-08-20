f = open('../frontend/src/pages/NewCase.jsx', encoding='utf-8')
content = f.read()
f.close()

# Fix UploadTab call to pass onSwitchTab
old = "<UploadTab onExtracted={addDetectedSymptoms} token={token} />"
new = "<UploadTab onExtracted={addDetectedSymptoms} onSwitchTab={(t) => setTab(t)} token={token} />"
content = content.replace(old, new)

f2 = open('../frontend/src/pages/NewCase.jsx', 'w', encoding='utf-8')
f2.write(content)
f2.close()
print('onSwitchTab prop fixed!')
print('Prop added:', 'onSwitchTab={(t) => setTab(t)}' in content)
