"""Public account endpoints: free registration, login and session management."""
from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException, Request, Response, status
from fastapi.responses import JSONResponse
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from app.database.connection import get_db
from app.database.models import User
from app.auth.jwt import *
from app.auth.schemas import UserRegister, UserLogin, PasswordChange, Token, UserInfo, UserWithLicense, MessageResponse
from app.security.api_limiter import limiter

router = APIRouter(prefix="/auth", tags=["authentication"])

def _token_response(request: Request, user: User) -> JSONResponse:
    claims={"sub":str(user.id),"email":user.email}
    access=create_access_token(claims); refresh=create_refresh_token(claims)
    response=JSONResponse({"access_token":access,"refresh_token":refresh,"token_type":"bearer","expires_in":access_token_expires_in()})
    return apply_auth_cookies(response, access, refresh, access_max_age=access_token_expires_in(), refresh_max_age=refresh_token_expires_in())

@router.post("/register")
@limiter.limit("5/hour")
async def register(request: Request, data: UserRegister, db: AsyncSession=Depends(get_db)):
    email=str(data.email).strip().lower()
    if (await db.execute(select(User).where(User.email==email))).scalar_one_or_none(): raise HTTPException(409,"Email already registered")
    user=User(email=email,name=data.name.strip(),password_hash=get_password_hash(data.password),is_verified=True)
    db.add(user); await db.commit(); await db.refresh(user)
    return _token_response(request,user)

@router.post("/login")
@limiter.limit("10/minute")
async def login(request: Request, data: UserLogin, db: AsyncSession=Depends(get_db)):
    user=(await db.execute(select(User).where(User.email==str(data.email).strip().lower()))).scalar_one_or_none()
    if not user or not verify_password(data.password,user.password_hash): raise HTTPException(401,"Invalid email or password")
    user.last_login=datetime.utcnow(); await db.commit(); return _token_response(request,user)

@router.post("/logout", response_model=MessageResponse)
async def logout(response: Response):
    clear_auth_cookies(response); return {"message":"Logged out","success":True}

@router.get("/me", response_model=UserInfo)
async def me(user: User=Depends(get_current_user)): return user

@router.post("/password/change", response_model=MessageResponse)
async def change_password(data: PasswordChange, user: User=Depends(get_current_user), db: AsyncSession=Depends(get_db)):
    if not verify_password(data.old_password,user.password_hash): raise HTTPException(400,"Current password is incorrect")
    user.password_hash=get_password_hash(data.new_password); await db.commit(); return {"message":"Password updated","success":True}
