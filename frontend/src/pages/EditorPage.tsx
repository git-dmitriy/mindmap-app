import {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {Link, useBlocker, useParams} from 'react-router-dom';
import {
    applyEdgeChanges,
    applyNodeChanges,
    type Connection,
    type Edge,
    type EdgeChange,
    type Node,
    type NodeChange,
} from '@xyflow/react';
import {ApiError} from '$lib/api/client';
import {getGraph, saveGraph} from '$lib/api/graph';
import {getMap} from '$lib/api/maps';
import MindMapCanvas from '../components/mindmap/MindMapCanvas';
import type {EditorContextValue} from '../components/mindmap/editorContext';
import type {GraphData, MapRead} from '$lib/types/map';
import {debounce} from '$lib/utils/debounce';
import './editor.css';

type SaveStatus = 'saved' | 'saving' | 'unsaved' | 'error';

function toGraphData(nodes: Node[], edges: Edge[]): GraphData {
    return {
        nodes: nodes.map((node) => {
            const data: GraphData['nodes'][number]['data'] = {
                label: String(node.data?.label ?? 'New node'),
            };
            const color = node.data?.color;
            if (typeof color === 'string' && color.length > 0) {
                data.color = color;
            }

            return {
                id: node.id,
                type: 'mindmap',
                position: node.position,
                data,
            };
        }),
        edges: edges.map((edge) => ({
            id: edge.id,
            source: edge.source,
            target: edge.target,
        })),
    };
}

function isGraphChange(changes: Array<NodeChange | EdgeChange>) {
    return changes.some((change) => {
        if (change.type === 'select' || change.type === 'position' || change.type === 'dimensions') {
            return false;
        }
        return true;
    });
}

export default function EditorPage() {
    const {id} = useParams();
    const mapId = id ?? '';

    const [map, setMap] = useState<MapRead | null>(null);
    const [nodes, setNodes] = useState<Node[]>([]);
    const [edges, setEdges] = useState<Edge[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [isDirty, setIsDirty] = useState(false);
    const [saveStatus, setSaveStatus] = useState<SaveStatus>('saved');

    const nodesRef = useRef(nodes);
    const edgesRef = useRef(edges);
    const isDirtyRef = useRef(isDirty);
    const newNodeOffsetRef = useRef(0);
    nodesRef.current = nodes;
    edgesRef.current = edges;
    isDirtyRef.current = isDirty;

    const persistGraph = useCallback(async () => {
        if (!mapId || !isDirtyRef.current) {
            return;
        }

        setSaveStatus('saving');

        try {
            await saveGraph(mapId, toGraphData(nodesRef.current, edgesRef.current));
            setIsDirty(false);
            setSaveStatus('saved');
        } catch {
            setIsDirty(true);
            setSaveStatus('error');
        }
    }, [mapId]);

    const scheduleSave = useMemo(() => debounce(() => {
        void persistGraph();
    }, 500), [persistGraph]);

    const markDirty = useCallback(() => {
        setIsDirty(true);
        setSaveStatus('unsaved');
        scheduleSave();
    }, [scheduleSave]);

    const recordChange = useCallback(() => {
    }, []);

    const editor = useMemo<EditorContextValue>(
        () => ({
            recordChange,
            markDirty,
        }),
        [recordChange, markDirty],
    );

    const blocker = useBlocker(isDirty);

    useEffect(() => {
        if (blocker.state !== 'blocked') {
            return;
        }

        if (window.confirm('You have unsaved changes. Leave anyway?')) {
            blocker.proceed();
        } else {
            blocker.reset();
        }
    }, [blocker]);

    useEffect(() => {
        if (!mapId) {
            return;
        }

        void loadEditor(mapId);

        return () => {
            scheduleSave.cancel();
        };
    }, [mapId, scheduleSave]);

    async function loadEditor(targetId: string) {
        setLoading(true);
        setError('');
        setIsDirty(false);
        setSaveStatus('saved');
        scheduleSave.cancel();
        newNodeOffsetRef.current = 0;

        try {
            const [mapData, graph] = await Promise.all([getMap(targetId), getGraph(targetId)]);
            setMap(mapData);
            setNodes(graph.nodes as Node[]);
            setEdges(graph.edges as Edge[]);
        } catch (err) {
            setMap(null);
            setNodes([]);
            setEdges([]);
            setError(err instanceof ApiError ? err.message : 'Failed to load map');
        } finally {
            setLoading(false);
        }
    }

    function onNodesChange(changes: NodeChange[]) {
        setNodes((current) => applyNodeChanges(changes, current));
        if (isGraphChange(changes)) {
            markDirty();
        }
    }

    function onEdgesChange(changes: EdgeChange[]) {
        setEdges((current) => applyEdgeChanges(changes, current));
        if (isGraphChange(changes)) {
            markDirty();
        }
    }

    function onConnect(connection: Connection) {
        recordChange();
        setEdges((current) => [
            ...current,
            {
                id: `edge-${crypto.randomUUID()}`,
                source: connection.source,
                target: connection.target,
            },
        ]);
        markDirty();
    }

    function onBeforeDelete() {
        recordChange();
    }

    function addNode() {
        recordChange();
        newNodeOffsetRef.current += 40;
        const offset = newNodeOffsetRef.current;
        setNodes((current) => [
            ...current,
            {
                id: `node-${crypto.randomUUID()}`,
                type: 'mindmap',
                position: {x: 100 + offset, y: 100 + offset},
                data: {label: 'New node'},
            },
        ]);
        markDirty();
    }

    return (
        <main className="editor-page">
            {loading && <p className="muted">Loading...</p>}

            {!loading && error && (
                <>
                    <p className="error">{error}</p>
                    <button type="button" onClick={() => void loadEditor(mapId)}>Retry</button>
                </>
            )}

            {!loading && !error && map && (
                <>
                    <div className="toolbar">
                        <Link to="/">← Back</Link>
                        <h2>{map.title}</h2>
                        <button type="button" onClick={addNode}>+ Node</button>
                        <button type="button" disabled={!isDirty} onClick={() => void persistGraph()}>
                            Save
                        </button>

                        {saveStatus === 'saved' && <span className="saved">Saved</span>}
                        {saveStatus === 'saving' && <span className="muted">Saving...</span>}
                        {saveStatus === 'error' && (
                            <>
                                <span className="error">Error saving</span>
                                <button type="button" onClick={() => void persistGraph()}>Retry</button>
                            </>
                        )}
                        {saveStatus === 'unsaved' && isDirty && (
                            <span className="muted">Unsaved changes</span>
                        )}
                    </div>

                    {nodes.length === 0 && (
                        <p className="muted">No nodes yet. Use + Node to add one.</p>
                    )}

                    <div className="canvas-shell">
                        <MindMapCanvas
                            nodes={nodes}
                            edges={edges}
                            onNodesChange={onNodesChange}
                            onEdgesChange={onEdgesChange}
                            editor={editor}
                            onConnect={onConnect}
                            onBeforeDelete={onBeforeDelete}
                            onNodeDragStart={() => recordChange()}
                            onNodeDragStop={() => markDirty()}
                            onSelectionChange={() => {
                            }}
                        />
                    </div>
                </>
            )}
        </main>
    );
}
