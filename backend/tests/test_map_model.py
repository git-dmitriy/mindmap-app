import uuid

import pytest
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.map import Map
from app.models.user import User


async def create_user(db_session: AsyncSession) -> User:
    user = User(
        id=uuid.uuid4(),
        email="test@example.com",
        hashed_password="hashed",
        is_active=True,
        is_superuser=False,
        is_verified=False,
    )
    db_session.add(user)
    await db_session.commit()
    await db_session.refresh(user)
    return user


@pytest.mark.asyncio
async def test_create_map_with_empty_graph(db_session: AsyncSession) -> None:
    user = await create_user(db_session)
    mindmap = Map(title="Ideas", user_id=user.id)
    db_session.add(mindmap)
    await db_session.commit()
    await db_session.refresh(mindmap)

    assert mindmap.id is not None
    assert mindmap.title == "Ideas"
    assert mindmap.graph_data == {"nodes": [], "edges": []}


@pytest.mark.asyncio
async def test_read_map_from_database(db_session: AsyncSession) -> None:
    user = await create_user(db_session)
    mindmap = Map(title="Roadmap", user_id=user.id)
    db_session.add(mindmap)
    await db_session.commit()

    result = await db_session.execute(select(Map).where(Map.title == "Roadmap"))
    stored = result.scalar_one()

    assert stored.title == "Roadmap"
    assert stored.graph_data["nodes"] == []
