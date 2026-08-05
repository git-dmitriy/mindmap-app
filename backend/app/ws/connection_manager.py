from uuid import UUID

from fastapi import WebSocket


class GraphConnectionManager:
    def __init__(self) -> None:
        self._connections: dict[UUID, set[WebSocket]] = {}

    async def connect(self, map_id: UUID, websocket: WebSocket) -> None:
        await websocket.accept()
        self._connections.setdefault(map_id, set()).add(websocket)

    def disconnect(self, map_id: UUID, websocket: WebSocket) -> None:
        connections = self._connections.get(map_id)
        if connections is None:
            return

        connections.discard(websocket)
        if not connections:
            self._connections.pop(map_id, None)

    async def broadcast(
            self,
            map_id: UUID,
            message: dict,
            *,
            exclude: WebSocket | None = None,
    ) -> None:
        connections = list(self._connections.get(map_id, set()))
        for websocket in connections:
            if websocket is exclude:
                continue

            try:
                await websocket.send_json(message)
            except RuntimeError:
                self.disconnect(map_id, websocket)


graph_ws_manager = GraphConnectionManager()
