f = open("src/components/Topbar.jsx", encoding="utf-8")
content = f.read()
f.close()

# Fix "Dr. Dr." - remove the hardcoded "Dr." prefix since full_name already has "Dr."
old = '              <div style={{ fontSize:13, fontWeight:700, color:"var(--text)" }}>\n                Dr. {user.full_name || "Doctor"}\n              </div>'
new = '              <div style={{ fontSize:13, fontWeight:700, color:"var(--text)" }}>\n                {user.full_name ? (user.full_name.startsWith("Dr") ? user.full_name : "Dr. " + user.full_name) : "Doctor"}\n              </div>'
content = content.replace(old, new)

# Also fix inside dropdown menu header
old2 = '                  <div style={{ fontSize:13, fontWeight:700, color:"var(--text)" }}>{user.full_name || "Doctor"}</div>'
new2 = '                  <div style={{ fontSize:13, fontWeight:700, color:"var(--text)" }}>{user.full_name ? (user.full_name.startsWith("Dr") ? user.full_name : "Dr. " + user.full_name) : "Doctor"}</div>'
content = content.replace(old2, new2)

f2 = open("src/components/Topbar.jsx", "w", encoding="utf-8")
f2.write(content)
f2.close()
print("Topbar Dr. Dr. fixed!")
print("Check:", 'startsWith("Dr")' in content)
