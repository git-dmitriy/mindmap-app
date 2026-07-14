import pytest
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.map import Map


@pytest.mark.asyncio
async def test_create_map_with_empty_graph(db_session: AsyncSession) -> None:
    mindmap = Map(title="Ideas")
    db_session.add(mindmap)
    await db_session.commit()
    await db_session.refresh(mindmap)

    assert mindmap.id is not None
    assert mindmap.title == "Ideas"
    assert mindmap.graph_data == {"nodes": [], "edges": []}


@pytest.mark.asyncio
async def test_read_map_from_database(db_session: AsyncSession) -> None:
    mindmap = Map(title="Roadmap")
    db_session.add(mindmap)
    await db_session.commit()

    result = await db_session.execute(select(Map).where(Map.title == "Roadmap"))
    stored = result.scalar_one()

    assert stored.title == "Roadmap"
    assert stored.graph_data["nodes"] == []
