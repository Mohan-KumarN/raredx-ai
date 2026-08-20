f = open("src/pages/Login.jsx", encoding="utf-8")
content = f.read()
f.close()

# Make sure user object is saved properly after login
# Find where token is saved and ensure user is also saved with full data
if "localStorage.setItem" in content:
    # Check if user is being saved
    if '"user"' not in content and "'user'" not in content:
        # Add user save after token save
        old = 'localStorage.setItem("token"'
        new = 'localStorage.setItem("token"'
        # Find the login success block
        lines = content.split("\n")
        for i, line in enumerate(lines):
            if 'localStorage.setItem("token"' in line or "localStorage.setItem('token'" in line:
                # Add user save right after
                indent = len(line) - len(line.lstrip())
                user_line = " " * indent + 'localStorage.setItem("user", JSON.stringify(data.user || data));'
                lines.insert(i + 1, user_line)
                print(f"Added user save after line {i+1}")
                break
        content = "\n".join(lines)
        f2 = open("src/pages/Login.jsx", "w", encoding="utf-8")
        f2.write(content)
        f2.close()
        print("Login.jsx updated!")
    else:
        print("User already being saved in localStorage")
        # Show what is being saved
        for i, line in enumerate(content.split("\n")):
            if "localStorage" in line:
                print(f"  Line {i+1}: {line.strip()}")
else:
    print("No localStorage found in Login.jsx - check the file")
