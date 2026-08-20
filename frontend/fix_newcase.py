f = open("src/pages/NewCase.jsx", encoding="utf-8")
c = f.read()
f.close()
print("Has Sidebar import:", "import Sidebar" in c)
print("Has <Sidebar", "<Sidebar" in c)
print("Has sidebar-w margin:", "sidebar-w" in c)
print("Symptom chip label:", "sym.label" in c)
print("File length:", len(c))
# Show the symptom chip rendering part
idx = c.find("toggleSymptom")
if idx > 0:
    print("Chip code:")
    print(c[idx:idx+300])
