from uuid import uuid4

import pytest
from httpx import AsyncClient


@pytest.mark.asyncio
async def test_create_map(client: AsyncClient, auth_headers: dict[str, str]) -> None:
    response = await client.post(
        "/api/v1/maps",
        json={"title": "Ideas"},
        headers=auth_headers,
    )

    assert response.status_code == 201
    payload = response.json()
    assert payload["title"] == "Ideas"
    assert payload["graph_data"] == {"nodes": [], "edges": []}


@pytest.mark.asyncio
async def test_list_maps(client: AsyncClient, auth_headers: dict[str, str]) -> None:
    await client.post("/api/v1/maps", json={"title": "First"}, headers=auth_headers)
    await client.post("/api/v1/maps", json={"title": "Second"}, headers=auth_headers)

    response = await client.get("/api/v1/maps", headers=auth_headers)

    assert response.status_code == 200
    assert len(response.json()) == 2


@pytest.mark.asyncio
async def test_get_map(client: AsyncClient, auth_headers: dict[str, str]) -> None:
    created = await client.post(
        "/api/v1/maps",
        json={"title": "Roadmap"},
        headers=auth_headers,
    )
    map_id = created.json()["id"]

    response = await client.get(f"/api/v1/maps/{map_id}", headers=auth_headers)

    assert response.status_code == 200
    assert response.json()["title"] == "Roadmap"


@pytest.mark.asyncio
async def test_get_map_not_found(client: AsyncClient, auth_headers: dict[str, str]) -> None:
    response = await client.get(f"/api/v1/maps/{uuid4()}", headers=auth_headers)

    assert response.status_code == 404


@pytest.mark.asyncio
async def test_update_map_title(client: AsyncClient, auth_headers: dict[str, str]) -> None:
    created = await client.post(
        "/api/v1/maps",
        json={"title": "Old title"},
        headers=auth_headers,
    )
    map_id = created.json()["id"]

    response = await client.patch(
        f"/api/v1/maps/{map_id}",
        json={"title": "New title"},
        headers=auth_headers,
    )

    assert response.status_code == 200
    assert response.json()["title"] == "New title"


@pytest.mark.asyncio
async def test_delete_map(client: AsyncClient, auth_headers: dict[str, str]) -> None:
    created = await client.post(
        "/api/v1/maps",
        json={"title": "To delete"},
        headers=auth_headers,
    )
    map_id = created.json()["id"]

    delete_response = await client.delete(f"/api/v1/maps/{map_id}", headers=auth_headers)
    get_response = await client.get(f"/api/v1/maps/{map_id}", headers=auth_headers)

    assert delete_response.status_code == 204
    assert get_response.status_code == 404
