f = open("src/pages/Dashboard.jsx", encoding="utf-8")
content = f.read()
f.close()

# Fix Dr. Dr. in dashboard greeting
old = '{greeting}, Dr. {user.full_name?.split(" ")[0] || ""} 👋'
new = '{greeting}, {user.full_name ? (user.full_name.startsWith("Dr") ? user.full_name.split(" ")[1] || user.full_name : user.full_name.split(" ")[0]) : "Doctor"} 👋'
content = content.replace(old, new)

f2 = open("src/pages/Dashboard.jsx", "w", encoding="utf-8")
f2.write(content)
f2.close()
print("Dashboard Dr. Dr. fixed!")
