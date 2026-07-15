<script lang="ts">
    import {onMount} from 'svelte';
    import {page} from '$app/stores';
    import {resolve} from '$app/paths';
    import {ApiError} from '$lib/api/client';
    import {getGraph} from '$lib/api/graph';
    import {getMap} from '$lib/api/maps';
    import MindMapCanvas from '$lib/components/mindmap/MindMapCanvas.svelte';
    import type {Edge, Node} from '@xyflow/svelte';
    import type {MapRead} from '$lib/types/map';

    let map = $state<MapRead | null>(null);
    let nodes = $state<Node[]>([]);
    let edges = $state<Edge[]>([]);
    let loading = $state(true);
    let error = $state('');
    let isDirty = $state(false);
    let newNodeOffset = $state(0);

    async function loadEditor(id: string) {
        loading = true;
        error = '';
        isDirty = false;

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
        isDirty = true;
    }

    function markDirty() {
        isDirty = true;
    }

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
            <button type="button" disabled title="Saving comes in the next step">Save</button>
            {#if isDirty}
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

    .canvas-shell {
        height: 70vh;
        border: 1px solid #ddd;
        border-radius: 6px;
        overflow: hidden;
        background: #fff;
    }
</style>
