from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.auth.deps import current_active_user
from app.db.session import get_db
from app.models.user import User
from app.schemas.graph import GraphData
from app.services import graph_service, map_service
from app.ws.connection_manager import graph_ws_manager

router = APIRouter(tags=["graph"])


@router.get("/maps/{map_id}/graph", response_model=GraphData, response_model_exclude_none=True)
async def get_map_graph(
        map_id: UUID,
        db: Annotated[AsyncSession, Depends(get_db)],
        user: Annotated[User, Depends(current_active_user)],
) -> GraphData:
    mindmap = await map_service.get_map_for_user(db, map_id, user.id)
    if mindmap is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Map not found")

    graph = await graph_service.get_graph(db, map_id)
    if graph is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Map not found")
    return graph


@router.put("/maps/{map_id}/graph", response_model=GraphData, response_model_exclude_none=True)
async def save_map_graph(
        map_id: UUID,
        graph: GraphData,
        db: Annotated[AsyncSession, Depends(get_db)],
        user: Annotated[User, Depends(current_active_user)],
) -> GraphData:
    mindmap = await map_service.get_map_for_user(db, map_id, user.id)
    if mindmap is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Map not found")

    saved = await graph_service.save_graph(db, map_id, graph)
    if saved is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Map not found")

    await graph_ws_manager.broadcast(
        map_id,
        {
            "type": "graph_update",
            "graph": saved.model_dump(exclude_none=True),
        },
    )
    return saved
