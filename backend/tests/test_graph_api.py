from uuid import uuid4

import pytest
from httpx import AsyncClient

SAMPLE_GRAPH = {
    "nodes": [
        {
            "id": "n1",
            "position": {"x": 0, "y": 0},
            "data": {"label": "root"},
            "type": "mindmap",
        },
        {
            "id": "n2",
            "position": {"x": 100, "y": 0},
            "data": {"label": "child"},
            "type": "mindmap",
        },
    ],
    "edges": [{"id": "e1", "source": "n1", "target": "n2"}],
}


async def create_map(
        client: AsyncClient,
        headers: dict[str, str],
        title: str = "Test map",
) -> str:
    response = await client.post("/api/v1/maps", json={"title": title}, headers=headers)
    return response.json()["id"]


@pytest.mark.asyncio
async def test_get_empty_graph(client: AsyncClient, auth_headers: dict[str, str]) -> None:
    map_id = await create_map(client, auth_headers)

    response = await client.get(f"/api/v1/maps/{map_id}/graph", headers=auth_headers)

    assert response.status_code == 200
    assert response.json() == {"nodes": [], "edges": []}


@pytest.mark.asyncio
async def test_save_and_get_graph(client: AsyncClient, auth_headers: dict[str, str]) -> None:
    map_id = await create_map(client, auth_headers)

    save_response = await client.put(
        f"/api/v1/maps/{map_id}/graph",
        json=SAMPLE_GRAPH,
        headers=auth_headers,
    )
    get_response = await client.get(f"/api/v1/maps/{map_id}/graph", headers=auth_headers)

    assert save_response.status_code == 200
    assert save_response.json() == SAMPLE_GRAPH
    assert get_response.status_code == 200
    assert get_response.json() == SAMPLE_GRAPH


@pytest.mark.asyncio
async def test_save_invalid_edge_reference(
        client: AsyncClient,
        auth_headers: dict[str, str],
) -> None:
    map_id = await create_map(client, auth_headers)
    invalid_graph = {
        "nodes": [
            {
                "id": "n1",
                "position": {"x": 0, "y": 0},
                "data": {"label": "solo"},
                "type": "mindmap",
            }
        ],
        "edges": [{"id": "e1", "source": "n1", "target": "missing"}],
    }

    response = await client.put(
        f"/api/v1/maps/{map_id}/graph",
        json=invalid_graph,
        headers=auth_headers,
    )

    assert response.status_code == 422


@pytest.mark.asyncio
async def test_save_graph_map_not_found(client: AsyncClient, auth_headers: dict[str, str]) -> None:
    response = await client.put(
        f"/api/v1/maps/{uuid4()}/graph",
        json=SAMPLE_GRAPH,
        headers=auth_headers,
    )

    assert response.status_code == 404


@pytest.mark.asyncio
async def test_save_duplicate_node_ids(client: AsyncClient, auth_headers: dict[str, str]) -> None:
    map_id = await create_map(client, auth_headers)
    invalid_graph = {
        "nodes": [
            {
                "id": "n1",
                "position": {"x": 0, "y": 0},
                "data": {"label": "a"},
                "type": "mindmap",
            },
            {
                "id": "n1",
                "position": {"x": 1, "y": 1},
                "data": {"label": "b"},
                "type": "mindmap",
            },
        ],
        "edges": [],
    }

    response = await client.put(
        f"/api/v1/maps/{map_id}/graph",
        json=invalid_graph,
        headers=auth_headers,
    )

    assert response.status_code == 422


@pytest.mark.asyncio
async def test_save_graph_updates_map_timestamp(
        client: AsyncClient,
        auth_headers: dict[str, str],
) -> None:
    map_id = await create_map(client, auth_headers)
    before = await client.get(f"/api/v1/maps/{map_id}", headers=auth_headers)
    before_updated = before.json()["updated_at"]

    response = await client.put(
        f"/api/v1/maps/{map_id}/graph",
        json=SAMPLE_GRAPH,
        headers=auth_headers,
    )
    after = await client.get(f"/api/v1/maps/{map_id}", headers=auth_headers)

    assert response.status_code == 200
    assert after.json()["updated_at"] >= before_updated


@pytest.mark.asyncio
async def test_save_graph_with_node_color(
        client: AsyncClient,
        auth_headers: dict[str, str],
) -> None:
    map_id = await create_map(client, auth_headers)
    colored_graph = {
        **SAMPLE_GRAPH,
        "nodes": [
            {
                **SAMPLE_GRAPH["nodes"][0],
                "data": {"label": "root", "color": "#ffcc00"},
            },
            SAMPLE_GRAPH["nodes"][1],
        ],
    }

    response = await client.put(
        f"/api/v1/maps/{map_id}/graph",
        json=colored_graph,
        headers=auth_headers,
    )

    assert response.status_code == 200
    assert response.json()["nodes"][0]["data"]["color"] == "#ffcc00"


@pytest.mark.asyncio
async def test_get_graph_map_not_found(client: AsyncClient, auth_headers: dict[str, str]) -> None:
    response = await client.get(f"/api/v1/maps/{uuid4()}/graph", headers=auth_headers)

    assert response.status_code == 404
