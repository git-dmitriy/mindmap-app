from datetime import UTC, datetime
from uuid import UUID

from sqlalchemy.ext.asyncio import AsyncSession

from app.schemas.graph import GraphData
from app.services.map_service import get_map


async def get_graph(db: AsyncSession, map_id: UUID) -> GraphData | None:
    mindmap = await get_map(db, map_id)
    if mindmap is None:
        return None
    return GraphData.model_validate(mindmap.graph_data)


async def save_graph(db: AsyncSession, map_id: UUID, graph: GraphData) -> GraphData | None:
    mindmap = await get_map(db, map_id)
    if mindmap is None:
        return None

    mindmap.graph_data = graph.model_dump(exclude_none=True)
    mindmap.updated_at = datetime.now(UTC)
    await db.commit()
    await db.refresh(mindmap)
    return GraphData.model_validate(mindmap.graph_data)
