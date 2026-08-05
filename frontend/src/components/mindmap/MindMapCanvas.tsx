import {useMemo} from 'react';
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
import {SearchContext} from './searchContext';
import FlowControlsApi, {type FlowApi} from './FlowControlsApi';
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
    onBeginDrag: () => void;
    onEndDrag: () => void;
    onSelectionChange: (selectedNodes: Node[]) => void;
    onPaneClick?: () => void;
    searchQuery?: string;
    searchMatchIds?: string[];
    searchActiveId?: string | null;
    onFlowReady?: (api: FlowApi) => void;
};

function CanvasInner({
    nodes,
    edges,
    onNodesChange,
    onEdgesChange,
    editor,
    onConnect,
    onBeforeDelete,
    onBeginDrag,
    onEndDrag,
    onSelectionChange,
    onPaneClick,
    searchQuery = '',
    searchMatchIds = [],
    searchActiveId = null,
    onFlowReady,
}: Props) {
    const search = useMemo(
        () => ({
            query: searchQuery,
            matchIds: searchMatchIds,
            activeId: searchActiveId,
        }),
        [searchQuery, searchMatchIds, searchActiveId],
    );

    return (
        <EditorContext.Provider value={editor}>
            <SearchContext.Provider value={search}>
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
                        onNodeDragStart={onBeginDrag}
                        onNodeDragStop={onEndDrag}
                        onSelectionChange={(params: OnSelectionChangeParams) => {
                            onSelectionChange(params.nodes);
                        }}
                        onPaneClick={onPaneClick}
                    >
                        {onFlowReady && <FlowControlsApi onReady={onFlowReady}/>}
                        <Background/>
                        <Controls/>
                    </ReactFlow>
                </div>
            </SearchContext.Provider>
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
