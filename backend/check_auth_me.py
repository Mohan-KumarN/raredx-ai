f = open("api/routes/auth.py", encoding="utf-8")
content = f.read()
f.close()

# Find the /me endpoint
lines = content.split("\n")
in_me = False
for i, line in enumerate(lines):
    if '"/me"' in line or "'/me'" in line:
        in_me = True
    if in_me:
        print(f"{i+1}: {line}")
    if in_me and line.strip().startswith("return"):
        print("--- end of /me ---")
        in_me = False
