from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, Query, WebSocket, WebSocketDisconnect, status
from pydantic import ValidationError
from sqlalchemy.ext.asyncio import AsyncSession

from app.db.session import get_db
from app.schemas.graph import GraphData
from app.services import graph_service, map_service
from app.ws.auth import get_user_from_token
from app.ws.connection_manager import graph_ws_manager

router = APIRouter(tags=["graph-ws"])


@router.websocket("/maps/{map_id}/graph/ws")
async def graph_websocket(
        websocket: WebSocket,
        map_id: UUID,
        token: Annotated[str, Query()],
        db: Annotated[AsyncSession, Depends(get_db)],
) -> None:
    user = await get_user_from_token(db, token)
    if user is None:
        await websocket.close(code=status.WS_1008_POLICY_VIOLATION, reason="Unauthorized")
        return

    mindmap = await map_service.get_map_for_user(db, map_id, user.id)
    if mindmap is None:
        await websocket.close(code=status.WS_1008_POLICY_VIOLATION, reason="Map not found")
        return

    await graph_ws_manager.connect(map_id, websocket)

    try:
        graph = await graph_service.get_graph(db, map_id)
        if graph is not None:
            await websocket.send_json(
                {
                    "type": "graph_sync",
                    "graph": graph.model_dump(exclude_none=True),
                },
            )

        while True:
            payload = await websocket.receive_json()
            if payload.get("type") != "graph_update":
                continue

            try:
                graph_update = GraphData.model_validate(payload["graph"])
            except (KeyError, ValidationError, TypeError):
                continue

            await graph_ws_manager.broadcast(
                map_id,
                {
                    "type": "graph_update",
                    "graph": graph_update.model_dump(exclude_none=True),
                },
                exclude=websocket,
            )
    except WebSocketDisconnect:
        pass
    finally:
        graph_ws_manager.disconnect(map_id, websocket)
