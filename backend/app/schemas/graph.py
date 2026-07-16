from pydantic import BaseModel, Field, model_validator


class Position(BaseModel):
    x: float
    y: float


class NodeData(BaseModel):
    label: str
    color: str | None = None


class FlowNode(BaseModel):
    id: str
    position: Position
    data: NodeData
    type: str = "mindmap"


class FlowEdge(BaseModel):
    id: str
    source: str
    target: str


class GraphData(BaseModel):
    nodes: list[FlowNode] = Field(default_factory=list)
    edges: list[FlowEdge] = Field(default_factory=list)

    @model_validator(mode="after")
    def check_references(self) -> "GraphData":
        node_ids = [node.id for node in self.nodes]
        if len(node_ids) != len(set(node_ids)):
            raise ValueError("node ids must be unique")

        edge_ids = [edge.id for edge in self.edges]
        if len(edge_ids) != len(set(edge_ids)):
            raise ValueError("edge ids must be unique")

        known_nodes = set(node_ids)
        for edge in self.edges:
            if edge.source not in known_nodes or edge.target not in known_nodes:
                raise ValueError("edge references unknown node")

        return self
