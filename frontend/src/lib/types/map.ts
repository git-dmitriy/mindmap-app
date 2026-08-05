export interface Position {
    x: number;
    y: number;
}

export interface NodeData extends Record<string, unknown> {
    label: string;
    color?: string;
}

export interface FlowNode {
    id: string;
    position: Position;
    data: NodeData;
    type: string;
}

export interface FlowEdge {
    id: string;
    source: string;
    target: string;
}

export interface GraphData {
    nodes: FlowNode[];
    edges: FlowEdge[];
}

export interface MapListItem {
    id: string;
    title: string;
    created_at: string;
    updated_at: string;
}

export interface MapRead extends MapListItem {
    graph_data: GraphData;
}
