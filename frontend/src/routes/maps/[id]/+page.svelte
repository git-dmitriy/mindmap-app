<script lang="ts">
    import {beforeNavigate} from '$app/navigation';
    import {page} from '$app/stores';
    import {resolve} from '$app/paths';
    import {onMount} from 'svelte';
    import {ApiError} from '$lib/api/client';
    import {getGraph, saveGraph} from '$lib/api/graph';
    import {getMap} from '$lib/api/maps';
    import MindMapCanvas from '$lib/components/mindmap/MindMapCanvas.svelte';
    import {debounce} from '$lib/utils/debounce';
    import type {Edge, Node} from '@xyflow/svelte';
    import type {GraphData, MapRead} from '$lib/types/map';

    type SaveStatus = 'saved' | 'saving' | 'unsaved' | 'error';

    let map = $state<MapRead | null>(null);
    let nodes = $state<Node[]>([]);
    let edges = $state<Edge[]>([]);
    let loading = $state(true);
    let error = $state('');
    let isDirty = $state(false);
    let saveStatus = $state<SaveStatus>('saved');
    let newNodeOffset = $state(0);

    const scheduleSave = debounce(() => {
        void persistGraph();
    }, 500);

    function toGraphData(): GraphData {
        return {
            nodes: nodes.map((node) => ({
                id: node.id,
                type: 'mindmap',
                position: node.position,
                data: {label: String(node.data?.label ?? 'New node')},
            })),
            edges: edges.map((edge) => ({
                id: edge.id,
                source: edge.source,
                target: edge.target,
            })),
        };
    }

    async function loadEditor(id: string) {
        loading = true;
        error = '';
        isDirty = false;
        saveStatus = 'saved';

        try {
            const [mapData, graph] = await Promise.all([getMap(id), getGraph(id)]);
            map = mapData;
            nodes = graph.nodes;
            edges = graph.edges;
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
        isDirty = true;
        saveStatus = 'unsaved';
        scheduleSave();
    }

    function addNode() {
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
    });
</script>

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
            <button type="button" onclick={addNode}>+ Node</button>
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
        </div>

        {#if nodes.length === 0}
            <p class="muted">No nodes yet. Use + Node to add one.</p>
        {/if}

        <div class="canvas-shell">
            <MindMapCanvas bind:nodes bind:edges ondirty={markDirty}/>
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

    .canvas-shell {
        height: 70vh;
        border: 1px solid #ddd;
        border-radius: 6px;
        overflow: hidden;
        background: #fff;
    }
</style>
