f = open("src/index.css", encoding="utf-8")
c = f.read()
f.close()

if "--sidebar-w" not in c:
    add_var = "\n  --sidebar-w: 240px;\n  --topbar-h: 64px;\n  --primary-light: rgba(22,163,74,0.08);\n  --primary-dark: #15803d;\n"
    c = c.replace(":root {", ":root {" + add_var)
    print("Added --sidebar-w")
else:
    print("Already has --sidebar-w")
    # Make sure it is 240px
    import re
    c = re.sub(r"--sidebar-w:\s*\d+px", "--sidebar-w: 240px", c)
    print("Updated to 240px")

f2 = open("src/index.css", "w", encoding="utf-8")
f2.write(c)
f2.close()
print("CSS fixed!")
