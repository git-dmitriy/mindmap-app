from fastapi_users.db import SQLAlchemyUserDatabase
from sqlalchemy.ext.asyncio import AsyncSession

from app.auth.backend import get_jwt_strategy
from app.auth.manager import UserManager
from app.models.user import User


async def get_user_from_token(db: AsyncSession, token: str) -> User | None:
    if not token:
        return None

    user_db = SQLAlchemyUserDatabase(db, User)
    user_manager = UserManager(user_db)
    strategy = get_jwt_strategy()

    try:
        user = await strategy.read_token(token, user_manager)
    except Exception:
        return None

    if user is None or not user.is_active:
        return None

    return user
