from typing import Callable

import jwt
from fastapi import Depends, HTTPException, Request, status
from sqlalchemy.orm import Session

from app.core.security import decode_token
from app.database.connection import get_db
from app.models.user import User, UserRole

ACCESS_COOKIE_NAME = "stockflow_access_token"
REFRESH_COOKIE_NAME = "stockflow_refresh_token"


def get_current_user(
    request: Request,
    db: Session = Depends(get_db),
) -> User:
    """
    AUTHENTICATION dependency:
    Verifies WHO the user is by validating the HttpOnly access token cookie
    and loading the live user record from PostgreSQL.

    Raises 401 Unauthorized if the token is missing, invalid, expired,
    or the account does not exist / is inactive.
    """
    token = request.cookies.get(ACCESS_COOKIE_NAME)
    if not token:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authentication required. Please log in.",
        )

    try:
        payload = decode_token(token, expected_type="access")
        user_id = int(payload["sub"])
    except (jwt.PyJWTError, ValueError, KeyError):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired session. Please log in again.",
        )

    # Always read the latest user & role from PostgreSQL instead of trusting JWT claims blindly.
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="User account not found.",
        )

    if not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Your account has been deactivated. Contact an administrator.",
        )

    return user


def require_authentication(current_user: User = Depends(get_current_user)) -> User:
    """Explicit alias for endpoints that require any authenticated user."""
    return current_user


def require_role(*allowed_roles: UserRole | str) -> Callable[[User], User]:
    """
    AUTHORIZATION (RBAC) dependency factory:
    Verifies WHAT the authenticated user is allowed to do.

    - Unauthenticated callers already fail in `get_current_user` with 401 Unauthorized.
    - Authenticated callers lacking the required role fail here with 403 Forbidden.
    """
    normalized_roles = {
        role if isinstance(role, UserRole) else UserRole(role)
        for role in allowed_roles
    }

    def _role_checker(current_user: User = Depends(get_current_user)) -> User:
        if current_user.role not in normalized_roles:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="You do not have permission to perform this action.",
            )
        return current_user

    return _role_checker
