from fastapi import APIRouter

from app.api.v1 import graph, health, maps
from app.api.ws import graph as ws_graph
from app.auth.backend import auth_backend
from app.auth.deps import fastapi_users
from app.auth.schemas import UserCreate, UserRead

router = APIRouter()
router.include_router(health.router, tags=["health"])
router.include_router(
    fastapi_users.get_auth_router(auth_backend),
    prefix="/auth/jwt",
    tags=["auth"],
)
router.include_router(
    fastapi_users.get_register_router(UserRead, UserCreate),
    prefix="/auth",
    tags=["auth"],
)
router.include_router(maps.router)
router.include_router(graph.router)
router.include_router(ws_graph.router)
