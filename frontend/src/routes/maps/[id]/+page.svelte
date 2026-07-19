<script lang="ts">
    import {beforeNavigate} from '$app/navigation';
    import {page} from '$app/stores';
    import {resolve} from '$app/paths';
    import {onMount} from 'svelte';
    import {ApiError} from '$lib/api/client';
    import {getGraph, saveGraph} from '$lib/api/graph';
    import {createGraphSocket, type GraphSocket} from '$lib/api/graphSocket';
    import {getMap} from '$lib/api/maps';
    import MindMapCanvas from '$lib/components/mindmap/MindMapCanvas.svelte';
    import ColorPalette from '$lib/components/mindmap/ColorPalette.svelte';
    import SearchNodes from '$lib/components/mindmap/SearchNodes.svelte';
    import {createHistory} from '$lib/stores/history';
    import {debounce} from '$lib/utils/debounce';
    import {downloadJson, downloadPng, safeFilename} from '$lib/utils/export';
    import type {Edge, Node} from '@xyflow/svelte';
    import type {GraphData, MapRead, NodeData} from '$lib/types/map';

    type SaveStatus = 'saved' | 'saving' | 'unsaved' | 'error';

    let map = $state<MapRead | null>(null);
    let nodes = $state.raw<Node[]>([]);
    let edges = $state.raw<Edge[]>([]);
    let loading = $state(true);
    let error = $state('');
    let isDirty = $state(false);
    let saveStatus = $state<SaveStatus>('saved');
    let newNodeOffset = $state(0);
    let canUndo = $state(false);
    let canRedo = $state(false);
    let selectedNodeId = $state<string | null>(null);
    let canvasShell = $state<HTMLDivElement | null>(null);
    let searchQuery = $state('');
    let searchIndex = $state(0);
    let flowApi = $state<{ fitViewToNode: (id: string) => Promise<boolean> } | null>(null);

    const searchMatches = $derived.by(() => {
        const query = searchQuery.trim().toLowerCase();
        if (!query) {
            return [];
        }

        return nodes
            .filter((node) => String(node.data?.label ?? '').toLowerCase().includes(query))
            .map((node) => node.id);
    });

    const searchActiveId = $derived(searchMatches[searchIndex] ?? null);
    let remoteNotice = $state('');
    let graphSocket = $state<GraphSocket | null>(null);
    let isRemoteUpdate = false;

    const selectedNodeColor = $derived.by(() => {
        if (!selectedNodeId) {
            return undefined;
        }

        const node = nodes.find((item) => item.id === selectedNodeId);
        const color = node?.data?.color;
        return typeof color === 'string' ? color : undefined;
    });

    const history = createHistory(50);

    const scheduleSave = debounce(() => {
        void persistGraph();
    }, 500);

    const scheduleLiveUpdate = debounce(() => {
        graphSocket?.sendUpdate(toGraphData());
    }, 300);

    function syncHistoryState() {
        canUndo = history.canUndo();
        canRedo = history.canRedo();
    }

    function recordChange() {
        history.record(nodes, edges);
        syncHistoryState();
    }

    function beginDrag() {
        history.beginDrag(nodes, edges);
        syncHistoryState();
    }

    function endDrag() {
        history.endDrag();
    }

    function applySnapshot(snapshot: { nodes: Node[]; edges: Edge[] }) {
        nodes = JSON.parse(JSON.stringify(snapshot.nodes)) as Node[];
        edges = JSON.parse(JSON.stringify(snapshot.edges)) as Edge[];
    }

    function cancelPendingSave() {
        scheduleSave.cancel();
        scheduleLiveUpdate.cancel();
    }

    function disconnectGraphSocket() {
        graphSocket?.close();
        graphSocket = null;
    }

    function connectGraphSocket(mapId: string) {
        disconnectGraphSocket();

        graphSocket = createGraphSocket(mapId, {
            onSync: applyRemoteGraph,
            onUpdate: handleRemoteUpdate,
        });
    }

    function applyRemoteGraph(graph: GraphData) {
        cancelPendingSave();
        isRemoteUpdate = true;
        nodes = graph.nodes as Node[];
        edges = graph.edges as Edge[];
        isDirty = false;
        saveStatus = 'saved';
        remoteNotice = '';
        history.reset();
        syncHistoryState();
        isRemoteUpdate = false;
    }

    function handleRemoteUpdate(graph: GraphData) {
        if (isDirty) {
            remoteNotice = 'Map updated by another session';
        }

        applyRemoteGraph(graph);
    }

    function handleUndo() {
        cancelPendingSave();
        const snapshot = history.undo({nodes, edges});
        if (!snapshot) {
            return;
        }

        applySnapshot(snapshot);
        isDirty = true;
        saveStatus = 'unsaved';
        syncHistoryState();
    }

    function handleRedo() {
        cancelPendingSave();
        const snapshot = history.redo({nodes, edges});
        if (!snapshot) {
            return;
        }

        applySnapshot(snapshot);
        isDirty = true;
        saveStatus = 'unsaved';
        syncHistoryState();
    }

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

    function toGraphData(): GraphData {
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

    function handleSelectionChange(selectedNodes: Node[]) {
        selectedNodeId = selectedNodes.length === 1 ? selectedNodes[0].id : null;
    }

    function focusSearchMatch(index: number) {
        if (searchMatches.length === 0) {
            return;
        }

        const nextIndex = ((index % searchMatches.length) + searchMatches.length) % searchMatches.length;
        searchIndex = nextIndex;
        const activeId = searchMatches[nextIndex];
        void flowApi?.fitViewToNode(activeId);
    }

    function handleSearchQueryChange(value: string) {
        searchQuery = value;
        searchIndex = 0;

        if (!value.trim()) {
            return;
        }

        focusSearchMatch(0);
    }

    function handleSearchNext() {
        if (searchMatches.length === 0) {
            return;
        }

        focusSearchMatch(searchIndex + 1);
    }

    function resetSearch() {
        searchQuery = '';
        searchIndex = 0;
    }

    function setNodeColor(color: string | undefined) {
        if (!selectedNodeId) {
            return;
        }

        recordChange();
        nodes = nodes.map((node) => {
            if (node.id !== selectedNodeId) {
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
        });
        markDirty();
    }

    async function loadEditor(id: string) {
        loading = true;
        error = '';
        isDirty = false;
        saveStatus = 'saved';
        cancelPendingSave();
        disconnectGraphSocket();
        history.reset();
        selectedNodeId = null;
        remoteNotice = '';
        resetSearch();
        syncHistoryState();

        try {
            const [mapData, graph] = await Promise.all([getMap(id), getGraph(id)]);
            map = mapData;
            nodes = graph.nodes;
            edges = graph.edges;
            connectGraphSocket(id);
        } catch (err) {
            map = null;
            nodes = [];
            edges = [];
            error = err instanceof ApiError ? err.message : 'Failed to load map';
        } finally {
            loading = false;
        }
    }

    async function persistGraph() {
        const id = $page.params.id;
        if (!id || !isDirty) {
            return;
        }

        saveStatus = 'saving';

        try {
            await saveGraph(id, toGraphData());
            isDirty = false;
            saveStatus = 'saved';
        } catch {
            isDirty = true;
            saveStatus = 'error';
        }
    }

    function markDirty() {
        if (isRemoteUpdate) {
            return;
        }

        isDirty = true;
        saveStatus = 'unsaved';
        scheduleSave();
        scheduleLiveUpdate();
    }

    function addNode() {
        recordChange();
        newNodeOffset += 40;
        nodes = [
            ...nodes,
            {
                id: `node-${crypto.randomUUID()}`,
                type: 'mindmap',
                position: {x: 100 + newNodeOffset, y: 100 + newNodeOffset},
                data: {label: 'New node'},
            },
        ];
        markDirty();
    }

    function exportJson() {
        if (!map) {
            return;
        }

        downloadJson(safeFilename(map.title, 'json'), toGraphData());
    }

    async function exportPng() {
        if (!map || !canvasShell) {
            return;
        }

        await downloadPng(canvasShell, safeFilename(map.title, 'png'));
    }

    beforeNavigate((nav) => {
        if (isDirty && !confirm('You have unsaved changes. Leave anyway?')) {
            nav.cancel();
        }
    });

    onMount(() => {
        const id = $page.params.id;
        if (id) {
            loadEditor(id);
        }

        return () => {
            cancelPendingSave();
            disconnectGraphSocket();
        };
    });
</script>

<svelte:window onkeydown={handleEditorKeydown}/>

<main class="editor-page">
    {#if loading}
        <p class="muted">Loading...</p>
    {:else if error}
        <p class="error">{error}</p>
        <button
                type="button"
                onclick={() => {
        const id = $page.params.id;
        if (id) loadEditor(id);
      }}
        >
            Retry
        </button>
    {:else if map}
        <div class="toolbar">
            <a href={resolve('/')}>← Back</a>
            <h2>{map.title}</h2>
            <button type="button" disabled={!canUndo} onclick={handleUndo}>Undo</button>
            <button type="button" disabled={!canRedo} onclick={handleRedo}>Redo</button>
            <button type="button" onclick={addNode}>+ Node</button>
            {#if selectedNodeId}
                <ColorPalette value={selectedNodeColor} onChange={setNodeColor}/>
            {/if}
            <SearchNodes
                    value={searchQuery}
                    matchCount={searchMatches.length}
                    matchIndex={searchIndex}
                    onValueChange={handleSearchQueryChange}
                    onNext={handleSearchNext}
            />
            <button type="button" onclick={exportJson}>Export JSON</button>
            <button type="button" onclick={() => void exportPng()}>Export PNG</button>
            <button type="button" disabled={!isDirty} onclick={() => persistGraph()}>Save</button>

            {#if saveStatus === 'saved'}
                <span class="saved">Saved</span>
            {:else if saveStatus === 'saving'}
                <span class="muted">Saving...</span>
            {:else if saveStatus === 'error'}
                <span class="error">Error saving</span>
                <button type="button" onclick={() => persistGraph()}>Retry</button>
            {:else if isDirty}
                <span class="muted">Unsaved changes</span>
            {/if}

            {#if remoteNotice}
                <span class="remote-notice">{remoteNotice}</span>
            {/if}
        </div>

        {#if nodes.length === 0}
            <p class="muted">No nodes yet. Use + Node to add one.</p>
        {/if}

        <div class="canvas-shell" bind:this={canvasShell}>
            <MindMapCanvas
                    bind:nodes
                    bind:edges
                    {searchQuery}
                    searchMatchIds={searchMatches}
                    {searchActiveId}
                    onflowready={(api) => (flowApi = api)}
                    onrecord={recordChange}
                    onbegindrag={beginDrag}
                    onenddrag={endDrag}
                    ondirty={markDirty}
                    onselectionchange={handleSelectionChange}
            />
        </div>
    {/if}
</main>

<style>
    .editor-page {
        max-width: none;
        padding: 1.5rem;
    }

    .toolbar {
        display: flex;
        align-items: center;
        gap: 0.75rem;
        flex-wrap: wrap;
        margin-bottom: 1rem;
    }

    .toolbar h2 {
        margin: 0;
        margin-right: auto;
        font-size: 1.25rem;
    }

    .saved {
        color: #1a7f37;
    }

    .remote-notice {
        color: #9a6700;
    }

    .canvas-shell {
        height: 70vh;
        border: 1px solid #ddd;
        border-radius: 6px;
        overflow: hidden;
        background: #fff;
    }
</style>
