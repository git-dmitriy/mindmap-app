import type {Edge, Node} from '@xyflow/svelte';

export type GraphSnapshot = {
    nodes: Node[];
    edges: Edge[];
};

function cloneSnapshot(nodes: Node[], edges: Edge[]): GraphSnapshot {
    return {
        nodes: JSON.parse(JSON.stringify(nodes)) as Node[],
        edges: JSON.parse(JSON.stringify(edges)) as Edge[],
    };
}

export function createHistory(limit = 50) {
    let past: GraphSnapshot[] = [];
    let future: GraphSnapshot[] = [];
    let dragSnapshotTaken = false;

    function reset() {
        past = [];
        future = [];
        dragSnapshotTaken = false;
    }

    function record(nodes: Node[], edges: Edge[]) {
        past.push(cloneSnapshot(nodes, edges));
        if (past.length > limit) {
            past.shift();
        }
        future = [];
    }

    function beginDrag(nodes: Node[], edges: Edge[]) {
        if (dragSnapshotTaken) {
            return;
        }
        record(nodes, edges);
        dragSnapshotTaken = true;
    }

    function endDrag() {
        dragSnapshotTaken = false;
    }

    function canUndo() {
        return past.length > 0;
    }

    function canRedo() {
        return future.length > 0;
    }

    function undo(current: GraphSnapshot): GraphSnapshot | null {
        if (!canUndo()) {
            return null;
        }

        future.push(cloneSnapshot(current.nodes, current.edges));
        return past.pop() ?? null;
    }

    function redo(current: GraphSnapshot): GraphSnapshot | null {
        if (!canRedo()) {
            return null;
        }

        past.push(cloneSnapshot(current.nodes, current.edges));
        return future.pop() ?? null;
    }

    return {
        reset,
        record,
        beginDrag,
        endDrag,
        undo,
        redo,
        canUndo,
        canRedo,
    };
}
