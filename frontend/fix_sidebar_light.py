f = open("src/components/Sidebar.jsx", encoding="utf-8")
content = f.read()
f.close()

# Fix main sidebar background to white
old_bg = '      background: "linear-gradient(180deg, #0f172a 0%, #1e293b 60%, #0f172a 100%)",'
new_bg = '      background: "var(--surface)",'
content = content.replace(old_bg, new_bg)

# Fix border
old_border = '      borderRight: "1px solid rgba(255,255,255,0.06)",'
new_border = '      borderRight: "1px solid var(--border)",'
content = content.replace(old_border, new_border)

# Fix box shadow
old_shadow = '      boxShadow: "4px 0 24px rgba(0,0,0,0.18)",'
new_shadow = '      boxShadow: "2px 0 12px rgba(0,0,0,0.06)",'
content = content.replace(old_shadow, new_shadow)

# Fix logo text colors (white -> dark)
old_logo1 = '            color:"white", letterSpacing:"-0.5px", lineHeight:1 }}>\n              Rare<span style={{ color:"#4ade80" }}>Dx</span>'
new_logo1 = '            color:"var(--text)", letterSpacing:"-0.5px", lineHeight:1 }}>\n              Rare<span style={{ color:"var(--primary)" }}>Dx</span>'
content = content.replace(old_logo1, new_logo1)

# Fix subtitle color
old_sub = '              fontSize:9, color:"rgba(255,255,255,0.45)", letterSpacing:"1.5px"'
new_sub = '              fontSize:9, color:"var(--text3)", letterSpacing:"1.5px"'
content = content.replace(old_sub, new_sub)

# Fix clock container
old_clock_bg = 'background:"rgba(255,255,255,0.05)", borderRadius:8, border:"1px solid rgba(255,255,255,0.07)"'
new_clock_bg = 'background:"var(--surface2)", borderRadius:8, border:"1px solid var(--border)"'
content = content.replace(old_clock_bg, new_clock_bg)

# Fix clock text
old_clock_text = 'fontSize:11, color:"rgba(255,255,255,0.6)", fontFamily:"monospace"'
new_clock_text = 'fontSize:11, color:"var(--text2)", fontFamily:"monospace"'
content = content.replace(old_clock_text, new_clock_text)

# Fix clock date text
old_clock_date = 'fontSize:10, color:"rgba(255,255,255,0.35)"'
new_clock_date = 'fontSize:10, color:"var(--text3)"'
content = content.replace(old_clock_date, new_clock_date)

# Fix logo border bottom
old_logoborder = 'borderBottom:"1px solid rgba(255,255,255,0.07)", flexShrink:0'
new_logoborder = 'borderBottom:"1px solid var(--border)", flexShrink:0'
content = content.replace(old_logoborder, new_logoborder)

# Fix section labels
old_section = 'fontSize:9, fontWeight:800, color:"rgba(255,255,255,0.3)", letterSpacing:"1.8px"'
new_section = 'fontSize:9, fontWeight:800, color:"var(--text3)", letterSpacing:"1.8px"'
content = content.replace(old_section, new_section)

# Fix nav item hover
old_hover = 'background:rgba(255,255,255,0.07);'
new_hover = 'background:var(--surface2);'
content = content.replace(old_hover, new_hover)

# Fix nav item active bg
old_active = 'background:linear-gradient(135deg,rgba(22,163,74,0.25),rgba(22,163,74,0.12));'
new_active = 'background:linear-gradient(135deg,rgba(22,163,74,0.12),rgba(22,163,74,0.06));'
content = content.replace(old_active, new_active)

# Fix nav item border active
old_active_border = 'border:1px solid rgba(22,163,74,0.35);'
new_active_border = 'border:1px solid rgba(22,163,74,0.3);'
content = content.replace(old_active_border, new_active_border)

# Fix nav icon bg not active
old_icon_bg = '"rgba(255,255,255,0.06)",'
new_icon_bg = '"var(--surface2)",'
content = content.replace(old_icon_bg, new_icon_bg)

old_icon_hover = '"rgba(255,255,255,0.1)"'
new_icon_hover = '"var(--surface2)"'
content = content.replace(old_icon_hover, new_icon_hover)

# Fix icon filter - remove white brightness filter
old_filter1 = 'filter: active ? "brightness(10)" : "brightness(1.8)"'
new_filter1 = 'filter: "none"'
content = content.replace(old_filter1, new_filter1)

# Fix nav label colors
old_label = 'color:active?"white":"rgba(255,255,255,0.75)"'
new_label = 'color:active?"var(--primary)":"var(--text)"'
content = content.replace(old_label, new_label)

# Fix nav desc colors
old_desc = 'color:active?"rgba(255,255,255,0.55)":"rgba(255,255,255,0.3)"'
new_desc = 'color:active?"var(--primary)":"var(--text3)"'
content = content.replace(old_desc, new_desc)

# Fix system status section bg
old_status_bg = 'background:"rgba(255,255,255,0.04)", borderRadius:12, border:"1px solid rgba(255,255,255,0.07)"'
new_status_bg = 'background:"var(--surface2)", borderRadius:12, border:"1px solid var(--border)"'
content = content.replace(old_status_bg, new_status_bg)

# Fix system status label
old_status_label = 'fontSize:9, fontWeight:800, color:"rgba(255,255,255,0.3)", letterSpacing:"1.5px"'
new_status_label = 'fontSize:9, fontWeight:800, color:"var(--text3)", letterSpacing:"1.5px"'
content = content.replace(old_status_label, new_status_label)

# Fix status item text
old_status_text = 'fontSize:10, color:"rgba(255,255,255,0.45)"'
new_status_text = 'fontSize:10, color:"var(--text2)"'
content = content.replace(old_status_text, new_status_text)

# Fix bottom border
old_bot_border = 'borderTop:"1px solid rgba(255,255,255,0.07)"'
new_bot_border = 'borderTop:"1px solid var(--border)"'
content = content.replace(old_bot_border, new_bot_border)

# Fix user card bg
old_user_bg = 'background:"rgba(255,255,255,0.05)", border:"1px solid rgba(255,255,255,0.08)"'
new_user_bg = 'background:"var(--surface2)", border:"1px solid var(--border)"'
content = content.replace(old_user_bg, new_user_bg)

# Fix user card hover
old_user_hover1 = 'e.currentTarget.style.background="rgba(22,163,74,0.15)"; e.currentTarget.style.borderColor="rgba(22,163,74,0.3)"'
new_user_hover1 = 'e.currentTarget.style.background="var(--primary-light)"; e.currentTarget.style.borderColor="var(--primary)"'
content = content.replace(old_user_hover1, new_user_hover1)

old_user_hover2 = 'e.currentTarget.style.background="rgba(255,255,255,0.05)"; e.currentTarget.style.borderColor="rgba(255,255,255,0.08)"'
new_user_hover2 = 'e.currentTarget.style.background="var(--surface2)"; e.currentTarget.style.borderColor="var(--border)"'
content = content.replace(old_user_hover2, new_user_hover2)

# Fix user name color
old_user_name = 'fontSize:12, fontWeight:700, color:"white"'
new_user_name = 'fontSize:12, fontWeight:700, color:"var(--text)"'
content = content.replace(old_user_name, new_user_name)

# Fix user role color
old_user_role = 'fontSize:10, color:"rgba(255,255,255,0.4)"'
new_user_role = 'fontSize:10, color:"var(--text3)"'
content = content.replace(old_user_role, new_user_role)

# Fix LIVE text
old_live = 'fontSize:8, color:"rgba(255,255,255,0.3)"'
new_live = 'fontSize:8, color:"var(--text3)"'
content = content.replace(old_live, new_live)

# Also fix the active::before left bar color - keep green
# Fix nav active left bar
old_before = '          background:#16a34a;border-radius:0 3px 3px 0;'
new_before = '          background:var(--primary);border-radius:0 3px 3px 0;'
content = content.replace(old_before, new_before)

f2 = open("src/components/Sidebar.jsx", "w", encoding="utf-8")
f2.write(content)
f2.close()
print("Sidebar converted to white/light theme!")
