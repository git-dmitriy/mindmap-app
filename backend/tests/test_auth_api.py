from uuid import uuid4

import pytest
from httpx import AsyncClient


@pytest.mark.asyncio
async def test_register_and_login(client: AsyncClient) -> None:
    email = "newuser@example.com"
    password = "password123"

    register = await client.post(
        "/api/v1/auth/register",
        json={"email": email, "password": password},
    )
    login = await client.post(
        "/api/v1/auth/jwt/login",
        data={"username": email, "password": password},
    )

    assert register.status_code == 201
    assert register.json()["email"] == email
    assert login.status_code == 200
    assert "access_token" in login.json()


@pytest.mark.asyncio
async def test_maps_require_auth(client: AsyncClient) -> None:
    response = await client.get("/api/v1/maps")

    assert response.status_code == 401


@pytest.mark.asyncio
async def test_user_sees_only_own_maps(client: AsyncClient, auth_headers: dict[str, str]) -> None:
    other_email = "other@example.com"
    await client.post(
        "/api/v1/auth/register",
        json={"email": other_email, "password": "password123"},
    )
    other_login = await client.post(
        "/api/v1/auth/jwt/login",
        data={"username": other_email, "password": "password123"},
    )
    other_headers = {"Authorization": f"Bearer {other_login.json()['access_token']}"}

    created = await client.post(
        "/api/v1/maps",
        json={"title": "Private map"},
        headers=auth_headers,
    )
    map_id = created.json()["id"]

    own_list = await client.get("/api/v1/maps", headers=auth_headers)
    other_list = await client.get("/api/v1/maps", headers=other_headers)
    other_get = await client.get(f"/api/v1/maps/{map_id}", headers=other_headers)

    assert created.status_code == 201
    assert len(own_list.json()) == 1
    assert other_list.json() == []
    assert other_get.status_code == 404


@pytest.mark.asyncio
async def test_access_foreign_map_returns_404(
        client: AsyncClient,
        auth_headers: dict[str, str],
) -> None:
    created = await client.post(
        "/api/v1/maps",
        json={"title": "Mine"},
        headers=auth_headers,
    )
    map_id = created.json()["id"]

    response = await client.get(f"/api/v1/maps/{uuid4()}")

    assert response.status_code == 401

    foreign = await client.get(f"/api/v1/maps/{map_id}")
    assert foreign.status_code == 401
