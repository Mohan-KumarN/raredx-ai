f = open("api/routes/auth.py", encoding="utf-8")
content = f.read()
f.close()

change_pass_route = """

@router.post("/change-password")
async def change_password(
    request: dict,
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    from database.models import User
    from security.auth import verify_password, get_password_hash
    try:
        old_password = request.get("old_password","")
        new_password = request.get("new_password","")
        if not old_password or not new_password:
            raise HTTPException(status_code=400, detail="Both passwords required")
        if len(new_password) < 8:
            raise HTTPException(status_code=400, detail="Password must be at least 8 characters")
        user_id = current_user.get("user_id")
        import uuid
        user = db.query(User).filter(User.id == uuid.UUID(str(user_id))).first()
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

if "/change-password" not in content:
    content = content + change_pass_route
    f2 = open("api/routes/auth.py", "w", encoding="utf-8")
    f2.write(content)
    f2.close()
    print("change-password route added!")
else:
    print("Already exists!")
