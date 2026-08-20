f = open("src/pages/Login.jsx", encoding="utf-8")
c = f.read()
f.close()

old_blobs = """    const blobs = [
      { x:0.25, y:0.25, r:0.35, color:"rgba(60,110,50,0.85)"  },
      { x:0.72, y:0.18, r:0.30, color:"rgba(80,130,55,0.75)"  },
      { x:0.15, y:0.65, r:0.40, color:"rgba(45, 90,40,0.80)"  },
      { x:0.60, y:0.70, r:0.32, color:"rgba(35, 75,32,0.70)"  },
      { x:0.85, y:0.45, r:0.28, color:"rgba(70,120,48,0.65)"  },
      { x:0.40, y:0.85, r:0.25, color:"rgba(55,100,45,0.60)"  },
    ];"""

new_blobs = """    const blobs = [
      { x:0.18, y:0.18, r:0.38, color:"rgba(100,170,70,0.90)"  },
      { x:0.65, y:0.12, r:0.32, color:"rgba(130,200,80,0.85)"  },
      { x:0.10, y:0.60, r:0.42, color:"rgba(80,150,55,0.88)"   },
      { x:0.55, y:0.65, r:0.35, color:"rgba(60,130,45,0.80)"   },
      { x:0.80, y:0.40, r:0.30, color:"rgba(110,180,65,0.75)"  },
      { x:0.38, y:0.88, r:0.28, color:"rgba(90,160,60,0.70)"   },
      { x:0.72, y:0.80, r:0.25, color:"rgba(120,190,75,0.65)"  },
    ];"""

c = c.replace(old_blobs, new_blobs)

# Also fix background to be lighter dark green like image 2
old_bg = '      ctx.fillStyle = "#0a140a";'
new_bg = '      ctx.fillStyle = "#0c1a0c";'
c = c.replace(old_bg, new_bg)

# Fix overlay to be lighter
old_overlay = '      ctx.fillStyle = "rgba(5,12,5,0.35)";'
new_overlay = '      ctx.fillStyle = "rgba(8,18,8,0.20)";'
c = c.replace(old_overlay, new_overlay)

# Fix blur to be bigger/softer like image 2
old_blur = '        ctx.filter = "blur(60px)";'
new_blur = '        ctx.filter = "blur(75px)";'
c = c.replace(old_blur, new_blur)

f2 = open("src/pages/Login.jsx", "w", encoding="utf-8")
f2.write(c)
f2.close()
print("Canvas colors fixed to match Image 2!")
print("Brighter greens:", "rgba(100,170,70" in c)
print("Lighter overlay:", "rgba(8,18,8,0.20)" in c)
