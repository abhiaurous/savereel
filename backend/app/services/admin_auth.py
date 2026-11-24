import os
import secrets
from datetime import datetime, timedelta
from typing import Optional, Tuple
import bcrypt
import jwt
from fastapi import Request, HTTPException, Depends
from sqlalchemy import select, update
from sqlalchemy.ext.asyncio import AsyncSession
from app.db.session import get_db
from app.db.models import AdminUser, AuditLog

SECRET_KEY = os.getenv("ADMIN_JWT_SECRET", "savereel_super_secret_jwt_admin_key_2026")
ALGORITHM = "HS256"
SESSION_EXPIRE_HOURS = 24
MAX_FAILED_ATTEMPTS = 5
LOCKOUT_MINUTES = 15
COOKIE_NAME = "savereel_admin_session"
FALLBACK_COOKIE_NAME = "mediasaver_admin_session"


def hash_password(password: str) -> str:
    salt = bcrypt.gensalt(rounds=12)
    return bcrypt.hashpw(password.encode("utf-8"), salt).decode("utf-8")


def verify_password(plain_password: str, hashed_password: str) -> bool:
    try:
        return bcrypt.checkpw(plain_password.encode("utf-8"), hashed_password.encode("utf-8"))
    except Exception:
        return False


def create_access_token(data: dict, expires_delta: Optional[timedelta] = None) -> str:
    to_encode = data.copy()
    expire = datetime.utcnow() + (expires_delta or timedelta(hours=SESSION_EXPIRE_HOURS))
    to_encode.update({"exp": expire, "iat": datetime.utcnow()})
    return jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)


def decode_access_token(token: str) -> Optional[dict]:
    try:
        return jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
    except jwt.PyJWTError:
        return None


async def log_audit_event(
    session: AsyncSession,
    ip: str,
    user: str,
    action: str,
    details: str = ""
):
    """Record administrative action to the audit_log table."""
    audit_entry = AuditLog(
        ip=ip,
        user=user,
        action=action,
        details=details,
        timestamp=datetime.utcnow()
    )
    session.add(audit_entry)
    await session.commit()


async def authenticate_admin(
    session: AsyncSession,
    username: str,
    password: str,
    ip: str
) -> Tuple[bool, Optional[AdminUser], str]:
    """
    Authenticate admin credentials with lockout protection:
    - 5 failed attempts triggers 15-minute account lockout
    - Resets failed counter on success
    """
    stmt = select(AdminUser).where(AdminUser.username == username)
    result = await session.execute(stmt)
    user = result.scalar_one_or_none()

    if not user:
        await log_audit_event(session, ip, username, "login_failed", "User not found")
        return False, None, "Invalid username or password"

    now = datetime.utcnow()

    # Check if locked out
    if user.locked_until and user.locked_until > now:
        remaining_sec = int((user.locked_until - now).total_seconds())
        remaining_min = max(1, remaining_sec // 60)
        msg = f"Account is locked due to too many failed attempts. Try again in {remaining_min} minute(s)."
        await log_audit_event(session, ip, username, "login_blocked", f"Account locked until {user.locked_until}")
        return False, None, msg

    # Verify password
    if not verify_password(password, user.password_hash):
        user.failed_login_attempts += 1
        if user.failed_login_attempts >= MAX_FAILED_ATTEMPTS:
            user.locked_until = now + timedelta(minutes=LOCKOUT_MINUTES)
            await session.commit()
            await log_audit_event(
                session, ip, username, "account_locked",
                f"Locked for {LOCKOUT_MINUTES} mins after {user.failed_login_attempts} failed attempts"
            )
            return False, None, f"Too many failed login attempts. Account locked for {LOCKOUT_MINUTES} minutes."

        await session.commit()
        attempts_left = MAX_FAILED_ATTEMPTS - user.failed_login_attempts
        await log_audit_event(
            session, ip, username, "login_failed",
            f"Invalid password. {attempts_left} attempts remaining."
        )
        return False, None, f"Invalid username or password. {attempts_left} attempt(s) remaining."

    # Login successful: reset failed attempts & lockout
    user.failed_login_attempts = 0
    user.locked_until = None
    user.last_login = now
    await session.commit()

    await log_audit_event(session, ip, username, "login_success", "Admin authenticated successfully")
    return True, user, "Login successful"


async def get_current_admin_user(
    request: Request,
    db: AsyncSession = Depends(get_db)
) -> AdminUser:
    """Dependency: Extract and verify admin JWT from HttpOnly cookie or Authorization header."""
    token = request.cookies.get(COOKIE_NAME) or request.cookies.get(FALLBACK_COOKIE_NAME)
    if not token:
        # Also check Authorization header Bearer token
        auth_header = request.headers.get("Authorization")
        if auth_header and auth_header.startswith("Bearer "):
            token = auth_header[7:].strip()

    if not token:
        raise HTTPException(status_code=401, detail="Authentication required. Please log in.")

    payload = decode_access_token(token)
    if not payload or not payload.get("sub"):
        raise HTTPException(status_code=401, detail="Session expired or invalid. Please log in again.")

    username = payload["sub"]
    stmt = select(AdminUser).where(AdminUser.username == username, AdminUser.is_active == True)
    result = await db.execute(stmt)
    user = result.scalar_one_or_none()

    if not user:
        raise HTTPException(status_code=401, detail="User account is deactivated or not found.")

    return user
