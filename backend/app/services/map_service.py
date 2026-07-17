from uuid import UUID

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.map import Map


async def list_maps(db: AsyncSession, user_id: UUID) -> list[Map]:
    result = await db.execute(
        select(Map).where(Map.user_id == user_id).order_by(Map.updated_at.desc())
    )
    return list(result.scalars().all())


async def create_map(db: AsyncSession, user_id: UUID, title: str = "Untitled") -> Map:
    mindmap = Map(title=title, user_id=user_id)
    db.add(mindmap)
    await db.commit()
    await db.refresh(mindmap)
    return mindmap


async def get_map_for_user(db: AsyncSession, map_id: UUID, user_id: UUID) -> Map | None:
    mindmap = await db.get(Map, map_id)
    if mindmap is None or mindmap.user_id != user_id:
        return None
    return mindmap


async def update_map(
        db: AsyncSession,
        map_id: UUID,
        user_id: UUID,
        title: str | None,
) -> Map | None:
    mindmap = await get_map_for_user(db, map_id, user_id)
    if mindmap is None:
        return None
    if title is not None:
        mindmap.title = title
    await db.commit()
    await db.refresh(mindmap)
    return mindmap


async def delete_map(db: AsyncSession, map_id: UUID, user_id: UUID) -> bool:
    mindmap = await get_map_for_user(db, map_id, user_id)
    if mindmap is None:
        return False
    await db.delete(mindmap)
    await db.commit()
    return True
