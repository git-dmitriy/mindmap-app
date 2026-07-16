from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.db.session import get_db
from app.schemas.graph import GraphData
from app.services import graph_service

router = APIRouter(tags=["graph"])


@router.get("/maps/{map_id}/graph", response_model=GraphData, response_model_exclude_none=True)
async def get_map_graph(
        map_id: UUID,
        db: Annotated[AsyncSession, Depends(get_db)],
) -> GraphData:
    graph = await graph_service.get_graph(db, map_id)
    if graph is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Map not found")
    return graph


@router.put("/maps/{map_id}/graph", response_model=GraphData, response_model_exclude_none=True)
async def save_map_graph(
        map_id: UUID,
        graph: GraphData,
        db: Annotated[AsyncSession, Depends(get_db)],
) -> GraphData:
    saved = await graph_service.save_graph(db, map_id, graph)
    if saved is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Map not found")
    return saved
