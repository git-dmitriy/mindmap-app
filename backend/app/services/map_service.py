from uuid import UUID

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.map import Map


async def list_maps(db: AsyncSession) -> list[Map]:
    result = await db.execute(select(Map).order_by(Map.updated_at.desc()))
    return list(result.scalars().all())


async def create_map(db: AsyncSession, title: str = "Untitled") -> Map:
    mindmap = Map(title=title)
    db.add(mindmap)
    await db.commit()
    await db.refresh(mindmap)
    return mindmap


async def get_map(db: AsyncSession, map_id: UUID) -> Map | None:
    return await db.get(Map, map_id)


async def update_map(db: AsyncSession, map_id: UUID, title: str | None) -> Map | None:
    mindmap = await get_map(db, map_id)
    if mindmap is None:
        return None
    if title is not None:
        mindmap.title = title
    await db.commit()
    await db.refresh(mindmap)
    return mindmap


async def delete_map(db: AsyncSession, map_id: UUID) -> bool:
    mindmap = await get_map(db, map_id)
    if mindmap is None:
        return False
    await db.delete(mindmap)
    await db.commit()
    return True
