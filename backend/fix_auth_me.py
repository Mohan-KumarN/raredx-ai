f = open("api/routes/auth.py", encoding="utf-8")
content = f.read()
f.close()

# Make sure /me returns full_name properly
# Find the me endpoint return and fix it
if "full_name" not in content:
    print("WARNING: full_name not in auth.py - checking models")
else:
    print("full_name found in auth.py")

# Add/fix the /me endpoint to return complete user data
me_endpoint = """
@router.get("/me")
async def get_me(
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    from database.models import User
    import uuid as uuid_lib
    try:
        user_id = current_user.get("user_id")
        user = db.query(User).filter(
            User.id == uuid_lib.UUID(str(user_id))
        ).first()
        if not user:
            raise HTTPException(status_code=404, detail="User not found")
        return {
            "user_id":   str(user.id),
            "email":     user.email,
            "full_name": user.full_name or "",
            "role":      user.role or "clinician",
        }
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
"""

# Remove existing /me if there and replace
if '"/me"' in content or "'/me'" in content:
    # Find and replace existing /me endpoint
    import re
    # Remove old /me endpoint
    pattern = r'@router\.get\(["\']\/me["\']\).*?(?=@router\.|$)'
    content_new = re.sub(pattern, "", content, flags=re.DOTALL)
    if content_new != content:
        content = content_new
        print("Removed old /me endpoint")

# Add new /me before change-password or at end
if "/change-password" in content:
    content = content.replace(
        '\n@router.post("/change-password")',
        me_endpoint + '\n@router.post("/change-password")'
    )
else:
    content = content + me_endpoint

f2 = open("api/routes/auth.py", "w", encoding="utf-8")
f2.write(content)
f2.close()
print("auth.py /me endpoint fixed!")
print("Returns full_name:", "full_name" in content)
