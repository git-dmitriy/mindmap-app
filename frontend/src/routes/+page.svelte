<script lang="ts">
    import {goto} from '$app/navigation';
    import {resolve} from '$app/paths';
    import {onMount} from 'svelte';
    import {ApiError} from '$lib/api/client';
    import {createMap, deleteMap, listMaps} from '$lib/api/maps';
    import type {MapListItem} from '$lib/types/map';

    let maps = $state<MapListItem[]>([]);
    let loading = $state(true);
    let error = $state('');

    async function loadMaps() {
        loading = true;
        error = '';

        try {
            maps = await listMaps();
        } catch (err) {
            error = err instanceof ApiError ? err.message : 'Failed to load maps';
        } finally {
            loading = false;
        }
    }

    async function handleCreate() {
        error = '';

        try {
            const map = await createMap();
            await goto(resolve('/maps/[id]', {id: map.id}));
        } catch (err) {
            error = err instanceof ApiError ? err.message : 'Failed to create map';
        }
    }

    async function handleDelete(id: string, title: string) {
        if (!confirm(`Delete "${title}"?`)) {
            return;
        }

        error = '';

        try {
            await deleteMap(id);
            maps = maps.filter((map) => map.id !== id);
        } catch (err) {
            error = err instanceof ApiError ? err.message : 'Failed to delete map';
        }
    }

    function formatDate(value: string) {
        return new Date(value).toLocaleString();
    }

    onMount(loadMaps);
</script>

<main>
    <div class="toolbar">
        <h2>Maps</h2>
        <button type="button" onclick={handleCreate}>+ New map</button>
    </div>

    {#if loading}
        <p class="muted">Loading...</p>
    {:else if error}
        <p class="error">{error}</p>
        <button type="button" onclick={loadMaps}>Retry</button>
    {:else if maps.length === 0}
        <p class="muted">No maps yet.</p>
    {:else}
        <ul class="map-list">
            {#each maps as map (map.id)}
                <li class="map-item">
                    <div>
                        <a href={resolve('/maps/[id]', { id: map.id })}>{map.title}</a>
                        <div class="muted">{formatDate(map.updated_at)}</div>
                    </div>
                    <button type="button" onclick={() => handleDelete(map.id, map.title)}>Delete</button>
                </li>
            {/each}
        </ul>
    {/if}
</main>
