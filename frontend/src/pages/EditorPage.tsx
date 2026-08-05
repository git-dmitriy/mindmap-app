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
import {createGraphSocket, type GraphSocket} from '$lib/api/graphSocket';
import {getMap} from '$lib/api/maps';
import {createHistory} from '$lib/stores/history';
import {debounce} from '$lib/utils/debounce';
import {downloadJson, downloadPng, safeFilename} from '$lib/utils/export';
import ColorPalette from '../components/mindmap/ColorPalette';
import SearchNodes from '../components/mindmap/SearchNodes';
import MindMapCanvas from '../components/mindmap/MindMapCanvas';
import type {FlowApi} from '../components/mindmap/FlowControlsApi';
import type {EditorContextValue} from '../components/mindmap/editorContext';
import type {GraphData, MapRead, NodeData} from '$lib/types/map';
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

function cloneSnapshot(nodes: Node[], edges: Edge[]) {
    return {
        nodes: JSON.parse(JSON.stringify(nodes)) as Node[],
        edges: JSON.parse(JSON.stringify(edges)) as Edge[],
    };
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
    const [canUndo, setCanUndo] = useState(false);
    const [canRedo, setCanRedo] = useState(false);
    const [colorTargetNodeId, setColorTargetNodeId] = useState<string | null>(null);
    const [searchQuery, setSearchQuery] = useState('');
    const [searchIndex, setSearchIndex] = useState(0);
    const [remoteNotice, setRemoteNotice] = useState('');

    const nodesRef = useRef(nodes);
    const edgesRef = useRef(edges);
    const isDirtyRef = useRef(isDirty);
    const newNodeOffsetRef = useRef(0);
    const canvasShellRef = useRef<HTMLDivElement>(null);
    const flowApiRef = useRef<FlowApi | null>(null);
    const graphSocketRef = useRef<GraphSocket | null>(null);
    const isRemoteUpdateRef = useRef(false);
    const colorTargetNodeIdRef = useRef<string | null>(null);
    const historyRef = useRef(createHistory(50));

    nodesRef.current = nodes;
    edgesRef.current = edges;
    isDirtyRef.current = isDirty;

    const searchMatches = useMemo(() => {
        const query = searchQuery.trim().toLowerCase();
        if (!query) {
            return [];
        }

        return nodes
            .filter((node) => String(node.data?.label ?? '').toLowerCase().includes(query))
            .map((node) => node.id);
    }, [nodes, searchQuery]);

    const searchActiveId = searchMatches[searchIndex] ?? null;

    const selectedNodeColor = useMemo(() => {
        if (!colorTargetNodeId) {
            return undefined;
        }

        const node = nodes.find((item) => item.id === colorTargetNodeId);
        const color = node?.data?.color;
        return typeof color === 'string' ? color : undefined;
    }, [nodes, colorTargetNodeId]);

    const syncHistoryState = useCallback(() => {
        const history = historyRef.current;
        setCanUndo(history.canUndo());
        setCanRedo(history.canRedo());
    }, []);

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

    const scheduleLiveUpdate = useMemo(() => debounce(() => {
        graphSocketRef.current?.sendUpdate(toGraphData(nodesRef.current, edgesRef.current));
    }, 300), []);

    const disconnectGraphSocket = useCallback(() => {
        graphSocketRef.current?.close();
        graphSocketRef.current = null;
    }, []);

    const applyRemoteGraph = useCallback((graph: GraphData) => {
        scheduleSave.cancel();
        scheduleLiveUpdate.cancel();
        isRemoteUpdateRef.current = true;
        setNodes(graph.nodes as Node[]);
        setEdges(graph.edges as Edge[]);
        setIsDirty(false);
        setSaveStatus('saved');
        setRemoteNotice('');
        historyRef.current.reset();
        syncHistoryState();
        isRemoteUpdateRef.current = false;
    }, [scheduleSave, scheduleLiveUpdate, syncHistoryState]);

    const handleGraphSync = useCallback((graph: GraphData) => {
        if (isDirtyRef.current) {
            return;
        }

        applyRemoteGraph(graph);
    }, [applyRemoteGraph]);

    const handleRemoteUpdate = useCallback((graph: GraphData) => {
        if (isDirtyRef.current) {
            setRemoteNotice('Map updated by another session');
            return;
        }

        applyRemoteGraph(graph);
    }, [applyRemoteGraph]);

    const connectGraphSocket = useCallback((targetMapId: string) => {
        disconnectGraphSocket();

        graphSocketRef.current = createGraphSocket(targetMapId, {
            onSync: handleGraphSync,
            onUpdate: handleRemoteUpdate,
        });
    }, [disconnectGraphSocket, handleGraphSync, handleRemoteUpdate]);

    const markDirty = useCallback(() => {
        if (isRemoteUpdateRef.current) {
            return;
        }

        setIsDirty(true);
        setSaveStatus('unsaved');
        scheduleSave();
        scheduleLiveUpdate();
    }, [scheduleSave, scheduleLiveUpdate]);

    const recordChange = useCallback(() => {
        historyRef.current.record(nodesRef.current, edgesRef.current);
        syncHistoryState();
    }, [syncHistoryState]);

    const beginDrag = useCallback(() => {
        historyRef.current.beginDrag(nodesRef.current, edgesRef.current);
        syncHistoryState();
    }, [syncHistoryState]);

    const endDrag = useCallback(() => {
        historyRef.current.endDrag();
        markDirty();
    }, [markDirty]);

    const applySnapshot = useCallback((snapshot: { nodes: Node[]; edges: Edge[] }) => {
        const cloned = cloneSnapshot(snapshot.nodes, snapshot.edges);
        setNodes(cloned.nodes);
        setEdges(cloned.edges);
    }, []);

    const handleUndo = useCallback(() => {
        scheduleSave.cancel();
        scheduleLiveUpdate.cancel();

        const snapshot = historyRef.current.undo({
            nodes: nodesRef.current,
            edges: edgesRef.current,
        });
        if (!snapshot) {
            return;
        }

        applySnapshot(snapshot);
        setIsDirty(true);
        setSaveStatus('unsaved');
        syncHistoryState();
    }, [applySnapshot, scheduleLiveUpdate, scheduleSave, syncHistoryState]);

    const handleRedo = useCallback(() => {
        scheduleSave.cancel();
        scheduleLiveUpdate.cancel();

        const snapshot = historyRef.current.redo({
            nodes: nodesRef.current,
            edges: edgesRef.current,
        });
        if (!snapshot) {
            return;
        }

        applySnapshot(snapshot);
        setIsDirty(true);
        setSaveStatus('unsaved');
        syncHistoryState();
    }, [applySnapshot, scheduleLiveUpdate, scheduleSave, syncHistoryState]);

    const editor = useMemo<EditorContextValue>(
        () => ({
            recordChange,
            markDirty,
        }),
        [recordChange, markDirty],
    );

    const handleFlowReady = useCallback((api: FlowApi) => {
        flowApiRef.current = api;
    }, []);

    const focusSearchMatch = useCallback((index: number) => {
        if (searchMatches.length === 0) {
            return;
        }

        const nextIndex = ((index % searchMatches.length) + searchMatches.length) % searchMatches.length;
        setSearchIndex(nextIndex);
        const activeId = searchMatches[nextIndex];
        void flowApiRef.current?.fitViewToNode(activeId);
    }, [searchMatches]);

    const handleSearchQueryChange = useCallback((value: string) => {
        setSearchQuery(value);
        setSearchIndex(0);

        if (!value.trim()) {
            return;
        }

        const query = value.trim().toLowerCase();
        const matches = nodesRef.current
            .filter((node) => String(node.data?.label ?? '').toLowerCase().includes(query))
            .map((node) => node.id);

        if (matches.length === 0) {
            return;
        }

        setSearchIndex(0);
        void flowApiRef.current?.fitViewToNode(matches[0]);
    }, []);

    const handleSearchNext = useCallback(() => {
        if (searchMatches.length === 0) {
            return;
        }

        focusSearchMatch(searchIndex + 1);
    }, [focusSearchMatch, searchIndex, searchMatches.length]);

    const setNodeColor = useCallback((color: string | undefined) => {
        const targetId = colorTargetNodeIdRef.current;
        if (!targetId) {
            return;
        }

        recordChange();
        setNodes((current) => current.map((node) => {
            if (node.id !== targetId) {
                return node;
            }

            const nextData: NodeData = {
                ...node.data,
                label: String(node.data?.label ?? 'New node'),
            };
            if (color) {
                nextData.color = color;
            } else {
                delete nextData.color;
            }

            return {...node, data: nextData};
        }));
        markDirty();
    }, [markDirty, recordChange]);

    const handleSelectionChange = useCallback((selectedNodes: Node[]) => {
        if (selectedNodes.length === 1) {
            const nodeId = selectedNodes[0].id;
            setColorTargetNodeId(nodeId);
            colorTargetNodeIdRef.current = nodeId;
            return;
        }

        if (selectedNodes.length === 0) {
            return;
        }

        setColorTargetNodeId(null);
        colorTargetNodeIdRef.current = null;
    }, []);

    const handlePaneClick = useCallback(() => {
        setColorTargetNodeId(null);
        colorTargetNodeIdRef.current = null;
    }, []);

    const blocker = useBlocker(isDirty);

    useEffect(() => {
        if (colorTargetNodeId && !nodes.some((node) => node.id === colorTargetNodeId)) {
            setColorTargetNodeId(null);
            colorTargetNodeIdRef.current = null;
        }
    }, [nodes, colorTargetNodeId]);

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
        function handleEditorKeydown(event: KeyboardEvent) {
            if (event.target instanceof HTMLInputElement) {
                return;
            }

            const mod = event.metaKey || event.ctrlKey;
            if (!mod || event.key.toLowerCase() !== 'z') {
                return;
            }

            event.preventDefault();
            if (event.shiftKey) {
                handleRedo();
            } else {
                handleUndo();
            }
        }

        window.addEventListener('keydown', handleEditorKeydown);
        return () => window.removeEventListener('keydown', handleEditorKeydown);
    }, [handleRedo, handleUndo]);

    useEffect(() => {
        if (!mapId) {
            return;
        }

        void loadEditor(mapId);

        return () => {
            scheduleSave.cancel();
            scheduleLiveUpdate.cancel();
            disconnectGraphSocket();
        };
    }, [mapId, disconnectGraphSocket, scheduleLiveUpdate, scheduleSave]);

    async function loadEditor(targetId: string) {
        setLoading(true);
        setError('');
        setIsDirty(false);
        setSaveStatus('saved');
        scheduleSave.cancel();
        scheduleLiveUpdate.cancel();
        disconnectGraphSocket();
        historyRef.current.reset();
        setColorTargetNodeId(null);
        colorTargetNodeIdRef.current = null;
        setRemoteNotice('');
        setSearchQuery('');
        setSearchIndex(0);
        syncHistoryState();
        newNodeOffsetRef.current = 0;

        try {
            const [mapData, graph] = await Promise.all([getMap(targetId), getGraph(targetId)]);
            setMap(mapData);
            setNodes(graph.nodes as Node[]);
            setEdges(graph.edges as Edge[]);
            connectGraphSocket(targetId);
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

    function exportJson() {
        if (!map) {
            return;
        }

        downloadJson(safeFilename(map.title, 'json'), toGraphData(nodes, edges));
    }

    async function exportPng() {
        if (!map || !canvasShellRef.current) {
            return;
        }

        await downloadPng(canvasShellRef.current, safeFilename(map.title, 'png'));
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
                        <button type="button" disabled={!canUndo} onClick={handleUndo}>Undo</button>
                        <button type="button" disabled={!canRedo} onClick={handleRedo}>Redo</button>
                        <button type="button" onClick={addNode}>+ Node</button>
                        {colorTargetNodeId && (
                            <ColorPalette value={selectedNodeColor} onChange={setNodeColor}/>
                        )}
                        <SearchNodes
                            value={searchQuery}
                            matchCount={searchMatches.length}
                            matchIndex={searchIndex}
                            onValueChange={handleSearchQueryChange}
                            onNext={handleSearchNext}
                        />
                        <button type="button" onClick={exportJson}>Export JSON</button>
                        <button type="button" onClick={() => void exportPng()}>Export PNG</button>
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

                        {remoteNotice && (
                            <span className="remote-notice">{remoteNotice}</span>
                        )}
                    </div>

                    {nodes.length === 0 && (
                        <p className="muted">No nodes yet. Use + Node to add one.</p>
                    )}

                    <div className="canvas-shell" ref={canvasShellRef}>
                        <MindMapCanvas
                            nodes={nodes}
                            edges={edges}
                            onNodesChange={onNodesChange}
                            onEdgesChange={onEdgesChange}
                            editor={editor}
                            onConnect={onConnect}
                            onBeforeDelete={onBeforeDelete}
                            onBeginDrag={beginDrag}
                            onEndDrag={endDrag}
                            onSelectionChange={handleSelectionChange}
                            onPaneClick={handlePaneClick}
                            searchQuery={searchQuery}
                            searchMatchIds={searchMatches}
                            searchActiveId={searchActiveId}
                            onFlowReady={handleFlowReady}
                        />
                    </div>
                </>
            )}
        </main>
    );
}
