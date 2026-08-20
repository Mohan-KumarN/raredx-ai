from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from pydantic import BaseModel, EmailStr
from datetime import datetime
import sys, os

sys.path.append(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))))
from database.connection import get_db
from database.models import User
from security.auth import hash_password, verify_password, create_access_token, get_current_user

router = APIRouter(prefix="/auth", tags=["Authentication"])


# ── Request/Response Models ──────────────────────────────────
class RegisterRequest(BaseModel):
    email: str
    full_name: str
    password: str
    role: str = "clinician"


class LoginRequest(BaseModel):
    email: str
    password: str


class AuthResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user_id: str
    email: str
    full_name: str
    role: str
    message: str


# ── Register Endpoint ────────────────────────────────────────
@router.post("/register", response_model=AuthResponse)
async def register(request: RegisterRequest, db: Session = Depends(get_db)):
    """Register a new user"""

    # Check if email already exists
    existing = db.query(User).filter(User.email == request.email).first()
    if existing:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Email already registered"
        )

    # Validate role
    valid_roles = ["admin", "clinician", "researcher"]
    if request.role not in valid_roles:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Invalid role. Choose from: {valid_roles}"
        )

    # Create user
    user = User(
        email=request.email,
        full_name=request.full_name,
        password_hash=hash_password(request.password),
        role=request.role
    )
    db.add(user)
    db.commit()
    db.refresh(user)

    # Create token
    token = create_access_token({
        "sub": str(user.id),
        "email": user.email,
        "role": user.role
    })

    return AuthResponse(
        access_token=token,
        user_id=str(user.id),
        email=user.email,
        full_name=user.full_name,
        role=user.role,
        message=f"Welcome to RareDx AI, {user.full_name}!"
    )


# ── Login Endpoint ───────────────────────────────────────────
@router.post("/login", response_model=AuthResponse)
async def login(request: LoginRequest, db: Session = Depends(get_db)):
    """Login and get access token"""

    # Find user
    user = db.query(User).filter(User.email == request.email).first()
    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password"
        )

    # Verify password
    if not verify_password(request.password, user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password"
        )

    # Check active
    if not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Account is deactivated"
        )

    # Create token
    token = create_access_token({
        "sub": str(user.id),
        "email": user.email,
        "role": user.role
    })

    return AuthResponse(
        access_token=token,
        user_id=str(user.id),
        email=user.email,
        full_name=user.full_name,
        role=user.role,
        message=f"Welcome back, {user.full_name}!"
    )


# ── Me Endpoint ──────────────────────────────────────────────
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
