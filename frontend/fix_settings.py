f = open("src/pages/Settings.jsx", encoding="utf-8")
content = f.read()
f.close()

# Fix useEffect to properly load user from localStorage AND API
old_effect = """  useEffect(() => {
    fetch(`${API}/auth/me`, { headers })
      .then(r => r.json())
      .then(d => {
        setUser(d);
        setFullName(d.full_name || "");
        setEmail(d.email || "");
        setContactName(d.full_name || "");
        setContactEmail(d.email || "");
        setLoading(false);
      })
      .catch(() => setLoading(false));

    const savedPhoto = localStorage.getItem("profile_photo");
    if (savedPhoto) setPhoto(savedPhoto);

    const prefs = JSON.parse(localStorage.getItem("notif_prefs") || "{}");
    if (prefs.notifCase  !== undefined) setNotifCase(prefs.notifCase);
    if (prefs.notifLow   !== undefined) setNotifLow(prefs.notifLow);
    if (prefs.notifAgent !== undefined) setNotifAgent(prefs.notifAgent);
    if (prefs.notifEmail !== undefined) setNotifEmail(prefs.notifEmail);
  }, []);"""

new_effect = """  useEffect(() => {
    // First load from localStorage immediately (no flicker)
    const stored = JSON.parse(localStorage.getItem("user") || "{}");
    if (stored.full_name) {
      setFullName(stored.full_name);
      setContactName(stored.full_name);
    }
    if (stored.email) {
      setEmail(stored.email);
      setContactEmail(stored.email);
    }
    setUser(stored);

    // Then fetch fresh from API
    fetch(`${API}/auth/me`, { headers })
      .then(r => r.json())
      .then(d => {
        if (d && d.email) {
          setUser(d);
          setFullName(d.full_name || stored.full_name || "");
          setEmail(d.email || stored.email || "");
          setContactName(d.full_name || stored.full_name || "");
          setContactEmail(d.email || stored.email || "");
          // Update localStorage with fresh data
          localStorage.setItem("user", JSON.stringify(d));
        }
        setLoading(false);
      })
      .catch(() => {
        setLoading(false);
      });

    const savedPhoto = localStorage.getItem("profile_photo");
    if (savedPhoto) setPhoto(savedPhoto);

    const prefs = JSON.parse(localStorage.getItem("notif_prefs") || "{}");
    if (prefs.notifCase  !== undefined) setNotifCase(prefs.notifCase);
    if (prefs.notifLow   !== undefined) setNotifLow(prefs.notifLow);
    if (prefs.notifAgent !== undefined) setNotifAgent(prefs.notifAgent);
    if (prefs.notifEmail !== undefined) setNotifEmail(prefs.notifEmail);
  }, []);"""

content = content.replace(old_effect, new_effect)

f2 = open("src/pages/Settings.jsx", "w", encoding="utf-8")
f2.write(content)
f2.close()
print("Settings useEffect fixed!")
print("Has localStorage load:", "stored.full_name" in content)
