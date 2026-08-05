import {
    Background,
    Controls,
    ReactFlow,
    ReactFlowProvider,
    type Connection,
    type Edge,
    type Node,
    type OnSelectionChangeParams,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import {EditorContext, type EditorContextValue} from './editorContext';
import MindMapNode from './MindMapNode';
import './MindMapCanvas.css';

const nodeTypes = {mindmap: MindMapNode};

type Props = {
    nodes: Node[];
    edges: Edge[];
    onNodesChange: React.ComponentProps<typeof ReactFlow>['onNodesChange'];
    onEdgesChange: React.ComponentProps<typeof ReactFlow>['onEdgesChange'];
    editor: EditorContextValue;
    onConnect: (connection: Connection) => void;
    onBeforeDelete: () => void;
    onNodeDragStart: () => void;
    onNodeDragStop: () => void;
    onSelectionChange: (selectedNodes: Node[]) => void;
};

function CanvasInner({
    nodes,
    edges,
    onNodesChange,
    onEdgesChange,
    editor,
    onConnect,
    onBeforeDelete,
    onNodeDragStart,
    onNodeDragStop,
    onSelectionChange,
}: Props) {
    return (
        <EditorContext.Provider value={editor}>
            <div className="canvas">
                <ReactFlow
                    nodes={nodes}
                    edges={edges}
                    onNodesChange={onNodesChange}
                    onEdgesChange={onEdgesChange}
                    nodeTypes={nodeTypes}
                    fitView
                    nodesDraggable
                    nodesConnectable
                    elementsSelectable
                    deleteKeyCode={['Backspace', 'Delete']}
                    onConnect={onConnect}
                    onBeforeDelete={async () => {
                        onBeforeDelete();
                        return true;
                    }}
                    onNodeDragStart={onNodeDragStart}
                    onNodeDragStop={onNodeDragStop}
                    onSelectionChange={(params: OnSelectionChangeParams) => {
                        onSelectionChange(params.nodes);
                    }}
                >
                    <Background/>
                    <Controls/>
                </ReactFlow>
            </div>
        </EditorContext.Provider>
    );
}

export default function MindMapCanvas(props: Props) {
    return (
        <ReactFlowProvider>
            <CanvasInner {...props} />
        </ReactFlowProvider>
    );
}
