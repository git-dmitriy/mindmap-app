from uuid import uuid4

import pytest
from httpx import AsyncClient


@pytest.mark.asyncio
async def test_create_map(client: AsyncClient) -> None:
    response = await client.post("/api/v1/maps", json={"title": "Ideas"})

    assert response.status_code == 201
    payload = response.json()
    assert payload["title"] == "Ideas"
    assert payload["graph_data"] == {"nodes": [], "edges": []}


@pytest.mark.asyncio
async def test_list_maps(client: AsyncClient) -> None:
    await client.post("/api/v1/maps", json={"title": "First"})
    await client.post("/api/v1/maps", json={"title": "Second"})

    response = await client.get("/api/v1/maps")

    assert response.status_code == 200
    assert len(response.json()) == 2


@pytest.mark.asyncio
async def test_get_map(client: AsyncClient) -> None:
    created = await client.post("/api/v1/maps", json={"title": "Roadmap"})
    map_id = created.json()["id"]

    response = await client.get(f"/api/v1/maps/{map_id}")

    assert response.status_code == 200
    assert response.json()["title"] == "Roadmap"


@pytest.mark.asyncio
async def test_get_map_not_found(client: AsyncClient) -> None:
    response = await client.get(f"/api/v1/maps/{uuid4()}")

    assert response.status_code == 404


@pytest.mark.asyncio
async def test_update_map_title(client: AsyncClient) -> None:
    created = await client.post("/api/v1/maps", json={"title": "Old title"})
    map_id = created.json()["id"]

    response = await client.patch(f"/api/v1/maps/{map_id}", json={"title": "New title"})

    assert response.status_code == 200
    assert response.json()["title"] == "New title"


@pytest.mark.asyncio
async def test_delete_map(client: AsyncClient) -> None:
    created = await client.post("/api/v1/maps", json={"title": "To delete"})
    map_id = created.json()["id"]

    delete_response = await client.delete(f"/api/v1/maps/{map_id}")
    get_response = await client.get(f"/api/v1/maps/{map_id}")

    assert delete_response.status_code == 204
    assert get_response.status_code == 404
