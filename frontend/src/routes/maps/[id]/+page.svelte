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

    async function loadEditor(id: string) {
        loading = true;
        error = '';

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

    onMount(() => {
        const id = $page.params.id;
        if (id) {
            loadEditor(id);
        }
    });
</script>

<main class="editor-page">
    <p><a href={resolve('/')}>← Back to maps</a></p>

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
        <h2>{map.title}</h2>

        {#if nodes.length === 0}
            <p class="muted">This map has no nodes yet.</p>
        {/if}

        <div class="canvas-shell">
            <MindMapCanvas {nodes} {edges}/>
        </div>
    {/if}
</main>

<style>
    .editor-page {
        max-width: none;
    }

    .canvas-shell {
        height: 70vh;
        margin-top: 1rem;
        border: 1px solid #ddd;
        border-radius: 6px;
        overflow: hidden;
        background: #fff;
    }
</style>
