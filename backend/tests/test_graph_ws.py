from uuid import uuid4

import pytest
from starlette.testclient import TestClient

from tests.test_graph_api import SAMPLE_GRAPH


def extract_token(auth_headers: dict[str, str]) -> str:
    return auth_headers["Authorization"].removeprefix("Bearer ")


def create_map_sync(client: TestClient, token: str, title: str = "Test map") -> str:
    response = client.post(
        "/api/v1/maps",
        json={"title": title},
        headers={"Authorization": f"Bearer {token}"},
    )
    return response.json()["id"]


@pytest.mark.asyncio
async def test_graph_ws_sync_on_connect(
        sync_client: TestClient,
        auth_headers: dict[str, str],
) -> None:
    token = extract_token(auth_headers)
    map_id = create_map_sync(sync_client, token)

    with sync_client.websocket_connect(f"/api/v1/maps/{map_id}/graph/ws?token={token}") as websocket:
        message = websocket.receive_json()

    assert message["type"] == "graph_sync"
    assert message["graph"] == {"nodes": [], "edges": []}


@pytest.mark.asyncio
async def test_graph_ws_rejects_missing_token(
        sync_client: TestClient,
        auth_headers: dict[str, str],
) -> None:
    token = extract_token(auth_headers)
    map_id = create_map_sync(sync_client, token)

    with pytest.raises(Exception):
        with sync_client.websocket_connect(f"/api/v1/maps/{map_id}/graph/ws"):
            pass


@pytest.mark.asyncio
async def test_graph_ws_rejects_invalid_token(
        sync_client: TestClient,
        auth_headers: dict[str, str],
) -> None:
    token = extract_token(auth_headers)
    map_id = create_map_sync(sync_client, token)

    with pytest.raises(Exception):
        with sync_client.websocket_connect(
                f"/api/v1/maps/{map_id}/graph/ws?token=invalid",
        ):
            pass


@pytest.mark.asyncio
async def test_graph_ws_rejects_foreign_map(
        sync_client: TestClient,
        auth_headers: dict[str, str],
) -> None:
    token = extract_token(auth_headers)

    with pytest.raises(Exception):
        with sync_client.websocket_connect(
                f"/api/v1/maps/{uuid4()}/graph/ws?token={token}",
        ):
            pass


@pytest.mark.asyncio
async def test_graph_ws_broadcasts_live_update(
        sync_client: TestClient,
        auth_headers: dict[str, str],
) -> None:
    token = extract_token(auth_headers)
    map_id = create_map_sync(sync_client, token)

    with sync_client.websocket_connect(
            f"/api/v1/maps/{map_id}/graph/ws?token={token}",
    ) as receiver:
        receiver.receive_json()

        with sync_client.websocket_connect(
                f"/api/v1/maps/{map_id}/graph/ws?token={token}",
        ) as sender:
            sender.receive_json()
            sender.send_json({"type": "graph_update", "graph": SAMPLE_GRAPH})
            message = receiver.receive_json()

    assert message["type"] == "graph_update"
    assert message["graph"] == SAMPLE_GRAPH


@pytest.mark.asyncio
async def test_graph_save_broadcasts_to_websocket(
        sync_client: TestClient,
        auth_headers: dict[str, str],
) -> None:
    token = extract_token(auth_headers)
    map_id = create_map_sync(sync_client, token)

    with sync_client.websocket_connect(
            f"/api/v1/maps/{map_id}/graph/ws?token={token}",
    ) as websocket:
        websocket.receive_json()

        response = sync_client.put(
            f"/api/v1/maps/{map_id}/graph",
            json=SAMPLE_GRAPH,
            headers=auth_headers,
        )
        message = websocket.receive_json()

    assert response.status_code == 200
    assert message["type"] == "graph_update"
    assert message["graph"] == SAMPLE_GRAPH
