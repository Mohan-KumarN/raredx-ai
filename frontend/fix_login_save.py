f = open("src/pages/Login.jsx", encoding="utf-8")
content = f.read()
f.close()

print("Login.jsx localStorage saves:")
for i, line in enumerate(content.split("\n")):
    if "localStorage" in line or "user" in line.lower():
        print(f"  Line {i+1}: {line.strip()}")
