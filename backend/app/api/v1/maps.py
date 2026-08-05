from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.auth.deps import current_active_user
from app.db.session import get_db
from app.models.user import User
from app.schemas.map import MapCreate, MapListItem, MapRead, MapUpdate
from app.services import map_service

router = APIRouter(prefix="/maps", tags=["maps"])


@router.get("", response_model=list[MapListItem])
async def list_maps(
        db: Annotated[AsyncSession, Depends(get_db)],
        user: Annotated[User, Depends(current_active_user)],
) -> list[MapListItem]:
    maps = await map_service.list_maps(db, user.id)
    return [MapListItem.model_validate(item) for item in maps]


@router.post("", response_model=MapRead, status_code=status.HTTP_201_CREATED)
async def create_map(
        body: MapCreate,
        db: Annotated[AsyncSession, Depends(get_db)],
        user: Annotated[User, Depends(current_active_user)],
) -> MapRead:
    mindmap = await map_service.create_map(db, user.id, body.title)
    return MapRead.model_validate(mindmap)


@router.get("/{map_id}", response_model=MapRead)
async def get_map(
        map_id: UUID,
        db: Annotated[AsyncSession, Depends(get_db)],
        user: Annotated[User, Depends(current_active_user)],
) -> MapRead:
    mindmap = await map_service.get_map_for_user(db, map_id, user.id)
    if mindmap is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Map not found")
    return MapRead.model_validate(mindmap)


@router.patch("/{map_id}", response_model=MapRead)
async def update_map(
        map_id: UUID,
        body: MapUpdate,
        db: Annotated[AsyncSession, Depends(get_db)],
        user: Annotated[User, Depends(current_active_user)],
) -> MapRead:
    mindmap = await map_service.update_map(db, map_id, user.id, body.title)
    if mindmap is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Map not found")
    return MapRead.model_validate(mindmap)


@router.delete("/{map_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_map(
        map_id: UUID,
        db: Annotated[AsyncSession, Depends(get_db)],
        user: Annotated[User, Depends(current_active_user)],
) -> None:
    deleted = await map_service.delete_map(db, map_id, user.id)
    if not deleted:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Map not found")
