f = open("api/routes/auth.py", encoding="utf-8")
content = f.read()
f.close()

change_pass = """

@router.post("/change-password")
async def change_password(
    request: dict,
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    from database.models import User
    from security.auth import verify_password, get_password_hash
    import uuid as uuid_lib
    try:
        old_password = request.get("old_password", "")
        new_password = request.get("new_password", "")
        if not old_password or not new_password:
            raise HTTPException(status_code=400, detail="Both passwords required")
        if len(new_password) < 8:
            raise HTTPException(status_code=400, detail="Password must be at least 8 characters")
        user_id = current_user.get("user_id")
        user = db.query(User).filter(User.id == uuid_lib.UUID(str(user_id))).first()
        if not user:
            raise HTTPException(status_code=404, detail="User not found")
        if not verify_password(old_password, user.hashed_password):
            raise HTTPException(status_code=400, detail="Current password is incorrect")
        user.hashed_password = get_password_hash(new_password)
        db.commit()
        return {"success": True, "message": "Password changed successfully"}
    except HTTPException:
        raise
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=str(e))
"""

# Remove old broken change-password if exists
if "/change-password" in content:
    # Find and remove the broken one
    idx = content.find("\n@router.post(\"/change-password\")")
    if idx != -1:
        content = content[:idx]
        print("Removed old broken change-password route")

# Make sure get_current_user is imported at top
if "get_current_user" not in content[:600]:
    # Find the security.auth import line and add get_current_user
    if "from security.auth import" in content:
        old_import = content[content.find("from security.auth import"):content.find("from security.auth import")+80]
        old_import_end = old_import[:old_import.find("\n")]
        if "get_current_user" not in old_import_end:
            new_import = old_import_end + ", get_current_user"
            content = content.replace(old_import_end, new_import)
            print("Added get_current_user to security.auth import")
    else:
        # Add import after first import block
        content = "from security.auth import get_current_user, verify_password, get_password_hash, create_access_token\n" + content
        print("Added security.auth import at top")

# Make sure get_db is imported
if "get_db" not in content[:600]:
    if "from database.connection import" in content:
        old = content[content.find("from database.connection import"):content.find("from database.connection import")+80]
        old_end = old[:old.find("\n")]
        if "get_db" not in old_end:
            content = content.replace(old_end, old_end + ", get_db")
            print("Added get_db to import")
    else:
        content = "from database.connection import get_db\n" + content
        print("Added get_db import")

# Make sure HTTPException imported
if "HTTPException" not in content[:600]:
    if "from fastapi import" in content:
        old = content[content.find("from fastapi import"):content.find("from fastapi import")+100]
        old_end = old[:old.find("\n")]
        if "HTTPException" not in old_end:
            content = content.replace(old_end, old_end.rstrip() + ", HTTPException")
            print("Added HTTPException to fastapi import")

# Make sure Session imported
if "from sqlalchemy.orm import Session" not in content:
    content = "from sqlalchemy.orm import Session\n" + content
    print("Added Session import")

# Now add the change-password route
content = content + change_pass

f2 = open("api/routes/auth.py", "w", encoding="utf-8")
f2.write(content)
f2.close()
print("auth.py fixed!")
print()
print("Checking imports:")
print("get_current_user:", "get_current_user" in content[:800])
print("get_db:", "get_db" in content[:800])
print("Session:", "Session" in content[:800])
print("HTTPException:", "HTTPException" in content[:800])
print("change-password route:", "/change-password" in content)
