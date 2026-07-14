from datetime import datetime
from uuid import UUID

from pydantic import BaseModel, ConfigDict

from app.schemas.graph import GraphData


class MapCreate(BaseModel):
    title: str = "Untitled"


class MapUpdate(BaseModel):
    title: str | None = None


class MapListItem(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    title: str
    created_at: datetime
    updated_at: datetime


class MapRead(MapListItem):
    graph_data: GraphData
