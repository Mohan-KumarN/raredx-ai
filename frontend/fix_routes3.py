f = open("src/App.js", encoding="utf-8")
content = f.read()
f.close()

# Add PrivateRoute import if not already there
if "PrivateRoute" not in content:
    old = 'import { BrowserRouter as Router, Routes, Route } from "react-router-dom";'
    new = 'import { BrowserRouter as Router, Routes, Route } from "react-router-dom";\nimport PrivateRoute from "./PrivateRoute";'
    content = content.replace(old, new)
    print("Added PrivateRoute import")

# Find all Route elements and wrap non-login ones
import re

# Replace all route elements except login
def wrap_route(match):
    full = match.group(0)
    path = match.group(1)
    elem = match.group(2)
    if "login" in path.lower() or "Login" in elem:
        return full
    if "PrivateRoute" in full:
        return full
    return f'path="{path}" element={{<PrivateRoute>{elem}</PrivateRoute>}}'

pattern = r'path="([^"]+)"\s+element=\{(<[^}]+>)\}'
content  = re.sub(pattern, wrap_route, content)

f2 = open("src/App.js", "w", encoding="utf-8")
f2.write(content)
f2.close()
print("Route guards applied!")
