f = open("src/App.js", encoding="utf-8")
content = f.read()
f.close()

# Remove any broken PrivateRoute wrapping that may have caused blank page
import re

# Fix broken element patterns like element={<PrivateRoute><Component /></PrivateRoute>}
# that may have double wrapped or broken JSX
def fix_route(match):
    full = match.group(0)
    return full

# Check if PrivateRoute is causing issues
if "PrivateRoute" in content:
    # Remove all PrivateRoute wrapping first - restore to clean state
    content = re.sub(
        r'element=\{<PrivateRoute>(.*?)</PrivateRoute>\}',
        lambda m: "element={" + m.group(1) + "}",
        content
    )
    # Remove PrivateRoute import
    content = content.replace(
        'import PrivateRoute from "./PrivateRoute";\n', ""
    )
    content = content.replace(
        '\nimport PrivateRoute from "./PrivateRoute";', ""
    )
    print("Removed broken PrivateRoute - page should work again")
else:
    print("No PrivateRoute found - checking other issues")

f2 = open("src/App.js", "w", encoding="utf-8")
f2.write(content)
f2.close()
print("App.js restored!")
print()
print("Current App.js:")
print(content)
