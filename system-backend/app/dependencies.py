"""
FastAPI Dependencies - DB manager, auth, caching
"""

import sys
import os
from functools import lru_cache
from typing import Optional
from datetime import datetime, timezone

from fastapi import Depends, HTTPException, Request, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from jose import JWTError, jwt

from app.config import get_settings, Settings

security = HTTPBearer(auto_error=False)
ACCESS_TOKEN_COOKIE = "eagle_access_token"
REFRESH_TOKEN_COOKIE = "eagle_refresh_token"
PRIMARY_ADMIN_USER_ID = "1"
PRIMARY_ADMIN_EMAIL = "richard@heidegger.com"

PLAN_FEATURES = {
    "free": {
        "dashboard", "monitoring", "signals",
        "net_position_basic", "net_position_advanced",
        "visualization", "macro_analysis", "eagle_decision", "gamma_monitor",
    },
    "basic": {
        "dashboard", "monitoring", "signals",
        "net_position_basic", "visualization", "macro_analysis",
    },
    "professional": {
        "dashboard", "monitoring", "signals",
        "net_position_basic", "net_position_advanced",
        "visualization", "macro_analysis", "eagle_decision", "gamma_monitor",
        "configuration", "api-config", "signal-config",
        "quant_trading_basic", "macro_blueprint",
    },
    "enterprise": {
        "dashboard", "monitoring", "signals",
        "net_position_basic", "net_position_advanced",
        "visualization", "macro_analysis", "eagle_decision", "gamma_monitor",
        "quant_trading_basic", "quant_trading_advanced", "macro_blueprint",
        "configuration", "api-config", "signal-config",
        "system-status", "cache-management", "data-export",
        "research-upload",
    },
}

# ---------------------------------------------------------------------------
# Database manager (singleton, wraps existing UnifiedDataManager)
# ---------------------------------------------------------------------------

_data_manager = None


def _init_project_path():
    """Add the project root to sys.path so we can import database/ modules."""
    settings = get_settings()
    root = settings.PROJECT_ROOT
    if root not in sys.path:
        sys.path.insert(0, root)
    # Ensure DATABASE_URL env var is set for UnifiedDataManager
    # Resolve relative sqlite paths against PROJECT_ROOT
    db_url = os.getenv("DATABASE_URL") or settings.DATABASE_URL
    if db_url.startswith("sqlite:///") and not db_url.startswith("sqlite:////"):
        # relative path like sqlite:///data/optiondb.sqlite3
        rel_path = db_url.replace("sqlite:///", "")
        abs_path = os.path.join(root, rel_path)
        db_url = f"sqlite:///{abs_path}"
    os.environ["DATABASE_URL"] = db_url


def get_db_manager():
    """Return the singleton UnifiedDataManager instance."""
    global _data_manager
    if _data_manager is None:
        _init_project_path()
        from database.unified_data_manager import get_data_manager
        _data_manager = get_data_manager()
    return _data_manager


# ---------------------------------------------------------------------------
# JWT authentication
# ---------------------------------------------------------------------------

def _decode_token(token: str, settings: Settings, expected_type: str = "access") -> dict:
    """Decode and validate a JWT token. Ensures token type matches expected_type."""
    try:
        payload = jwt.decode(
            token,
            settings.JWT_SECRET_KEY,
            algorithms=[settings.JWT_ALGORITHM],
        )
        # Verify token type to prevent refresh tokens being used as access tokens
        token_type = payload.get("type", "access")
        if token_type != expected_type:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail=f"Invalid token type: expected {expected_type}, got {token_type}",
            )
        if not _validate_token_claims(payload, expected_type):
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid token claims",
            )
        return payload
    except JWTError:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired token",
        )


def _validate_token_claims(payload: dict, expected_type: str) -> bool:
    if payload.get("type") != expected_type:
        return False
    sub = payload.get("sub") or payload.get("user_id")
    if sub is None or str(sub).strip() == "":
        return False
    email = payload.get("email")
    if not isinstance(email, str) or "@" not in email:
        return False
    if not isinstance(payload.get("is_admin"), bool):
        return False
    has_active_license = payload.get("has_active_license")
    if has_active_license is not None and not isinstance(has_active_license, bool):
        return False
    days_to_expiry = payload.get("days_to_expiry")
    if days_to_expiry is not None and not isinstance(days_to_expiry, (int, float)):
        return False
    expiry_date = payload.get("expiry_date")
    if expiry_date is not None and not isinstance(expiry_date, str):
        return False
    feature_denylist = payload.get("feature_denylist")
    if feature_denylist is not None:
        if not isinstance(feature_denylist, list):
            return False
        if any(not isinstance(item, str) for item in feature_denylist):
            return False
    return True


def is_primary_admin_identity(identity: dict) -> bool:
    user_id = identity.get("sub") or identity.get("user_id")
    email = str(identity.get("email") or "").strip().lower()
    return (
        identity.get("is_admin") is True
        and str(user_id) == PRIMARY_ADMIN_USER_ID
        and email == PRIMARY_ADMIN_EMAIL
    )


def _has_active_license(payload: dict) -> bool:
    if is_primary_admin_identity(payload):
        return True
    if payload.get("has_active_license") is True:
        return True

    days_to_expiry = payload.get("days_to_expiry")
    if isinstance(days_to_expiry, (int, float)) and days_to_expiry > 0:
        return True

    expiry_date = payload.get("expiry_date")
    if isinstance(expiry_date, str) and expiry_date:
        try:
            normalized = expiry_date.replace("Z", "+00:00")
            expiry = datetime.fromisoformat(normalized)
            if expiry.tzinfo is None:
                expiry = expiry.replace(tzinfo=timezone.utc)
            return expiry > datetime.now(timezone.utc)
        except ValueError:
            return False

    return False


async def get_current_user(
    request: Request,
    credentials: Optional[HTTPAuthorizationCredentials] = Depends(security),
    settings: Settings = Depends(get_settings),
) -> dict:
    """Extract the current user from the Authorization header."""
    token = None
    if credentials is not None:
        token = credentials.credentials
    elif request.cookies.get(ACCESS_TOKEN_COOKIE):
        token = request.cookies.get(ACCESS_TOKEN_COOKIE)

    if not token:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Not authenticated",
        )
    payload = _decode_token(token, settings)
    user_id = payload.get("sub") or payload.get("user_id")
    if not user_id:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Token missing user identity",
        )
    if not _has_active_license(payload):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Active subscription required for API access",
        )
    return {
        "user_id": user_id,
        "email": payload.get("email", ""),
        "plan_type": payload.get("plan_type", "basic"),
        "is_admin": is_primary_admin_identity(payload),
        "has_active_license": payload.get("has_active_license", False),
        "expiry_date": payload.get("expiry_date"),
        "days_to_expiry": payload.get("days_to_expiry"),
        "feature_denylist": payload.get("feature_denylist", []),
    }


def require_feature(feature: str):
    """Dependency factory that checks the user's plan includes *feature*."""

    async def _check(user: dict = Depends(get_current_user)):
        ensure_feature_access(user, feature)
        return user

    return _check


def has_feature_access(user: dict, feature: str) -> bool:
    denied_features = set(user.get("feature_denylist") or [])
    if _feature_denied(denied_features, feature):
        return False
    if is_primary_admin_identity(user):
        return True
    plan = user.get("plan_type", "basic")
    allowed = PLAN_FEATURES.get(plan, PLAN_FEATURES["basic"])
    return feature in allowed


def ensure_feature_access(user: dict, feature: str) -> None:
    if has_feature_access(user, feature):
        return
    denied_features = set(user.get("feature_denylist") or [])
    if _feature_denied(denied_features, feature):
        detail = f"Feature '{feature}' is disabled for this account"
    else:
        detail = f"Feature '{feature}' not available on plan '{user.get('plan_type', 'basic')}'"
    raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail=detail)


def _feature_denied(denied_features: set[str], feature: str) -> bool:
    if feature in denied_features:
        return True
    if feature.startswith("quant_trading_") and "quant-trading" in denied_features:
        return True
    if feature in {"strategy-matrix", "macro_blueprint"} and "quant-trading" in denied_features:
        return True
    if (
        feature in {
            "api-config",
            "system-status",
            "cache-management",
            "data-export",
            "signal-config",
            "account-permissions",
            "outreach-campaigns",
            "control-center",
            "research-upload",
        }
        and "configuration" in denied_features
    ):
        return True
    return False
