import pytest
from pydantic import ValidationError

from app.schemas.graph import FlowEdge, FlowNode, GraphData, NodeData, Position


def test_empty_graph_is_valid() -> None:
    graph = GraphData()
    assert graph.nodes == []
    assert graph.edges == []


def test_valid_graph() -> None:
    graph = GraphData(
        nodes=[
            FlowNode(
                id="n1",
                position=Position(x=10, y=20),
                data=NodeData(label="root"),
            ),
            FlowNode(
                id="n2",
                position=Position(x=100, y=200),
                data=NodeData(label="child"),
            ),
        ],
        edges=[FlowEdge(id="e1", source="n1", target="n2")],
    )
    assert len(graph.nodes) == 2
    assert graph.edges[0].source == "n1"


def test_rejects_duplicate_node_ids() -> None:
    with pytest.raises(ValidationError):
        GraphData(
            nodes=[
                FlowNode(id="n1", position=Position(x=0, y=0), data=NodeData(label="a")),
                FlowNode(id="n1", position=Position(x=1, y=1), data=NodeData(label="b")),
            ]
        )


def test_rejects_edge_to_unknown_node() -> None:
    with pytest.raises(ValidationError):
        GraphData(
            nodes=[
                FlowNode(id="n1", position=Position(x=0, y=0), data=NodeData(label="solo")),
            ],
            edges=[FlowEdge(id="e1", source="n1", target="missing")],
        )
