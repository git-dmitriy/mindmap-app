<script lang="ts">
    import {goto} from '$app/navigation';
    import {resolve} from '$app/paths';
    import {onMount} from 'svelte';
    import {ApiError} from '$lib/api/client';
    import {createMap, deleteMap, listMaps, updateMap} from '$lib/api/maps';
    import ConfirmDialog from '$lib/components/ui/ConfirmDialog.svelte';
    import type {MapListItem} from '$lib/types/map';

    let maps = $state<MapListItem[]>([]);
    let loading = $state(true);
    let error = $state('');
    let editingId = $state<string | null>(null);
    let editTitle = $state('');
    let skipBlurSave = false;
    let pendingDelete = $state<{ id: string; title: string } | null>(null);

    function focusRenameInput(input: HTMLInputElement) {
        input.focus();
        input.select();
    }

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

    function startRename(map: MapListItem) {
        editingId = map.id;
        editTitle = map.title;
    }

    function cancelRename() {
        editingId = null;
        editTitle = '';
    }

    async function saveRename(id: string) {
        if (editingId !== id) {
            return;
        }

        const current = maps.find((map) => map.id === id);
        const title = editTitle.trim() || 'Untitled';

        editingId = null;
        editTitle = '';

        if (current?.title === title) {
            return;
        }

        error = '';

        try {
            const updated = await updateMap(id, title);
            maps = maps.map((map) => (map.id === id ? {...map, ...updated} : map));
        } catch (err) {
            editingId = id;
            editTitle = title;
            error = err instanceof ApiError ? err.message : 'Failed to rename map';
        }
    }

    function handleRenameBlur(id: string) {
        if (skipBlurSave) {
            skipBlurSave = false;
            return;
        }

        void saveRename(id);
    }

    function handleRenameKeydown(event: KeyboardEvent, id: string) {
        if (event.key === 'Enter') {
            event.preventDefault();
            skipBlurSave = true;
            void saveRename(id);
        }
        if (event.key === 'Escape') {
            event.preventDefault();
            skipBlurSave = true;
            cancelRename();
        }
    }

    function requestDelete(map: MapListItem) {
        pendingDelete = {id: map.id, title: map.title};
    }

    async function confirmDelete() {
        if (!pendingDelete) {
            return;
        }

        const {id} = pendingDelete;
        pendingDelete = null;
        error = '';

        try {
            await deleteMap(id);
            maps = maps.filter((map) => map.id !== id);
            if (editingId === id) {
                cancelRename();
            }
        } catch (err) {
            error = err instanceof ApiError ? err.message : 'Failed to delete map';
        }
    }

    function formatEditedAt(value: string) {
        return `Last edited ${new Date(value).toLocaleString()}`;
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
                    <div class="map-info">
                        {#if editingId === map.id}
                            <input
                                    type="text"
                                    bind:value={editTitle}
                                    use:focusRenameInput
                                    onblur={() => handleRenameBlur(map.id)}
                                    onkeydown={(event) => handleRenameKeydown(event, map.id)}
                            />
                        {:else}
                            <div class="map-title-row">
                                <a href={resolve('/maps/[id]', { id: map.id })}>{map.title}</a>
                                <button type="button" class="linkish" onclick={() => startRename(map)}>
                                    Rename
                                </button>
                            </div>
                        {/if}
                        <div class="muted">{formatEditedAt(map.updated_at)}</div>
                    </div>
                    <button type="button" onclick={() => requestDelete(map)}>Delete</button>
                </li>
            {/each}
        </ul>
    {/if}
</main>

<ConfirmDialog
        open={pendingDelete !== null}
        title="Delete map"
        message={pendingDelete ? `Delete "${pendingDelete.title}"? This cannot be undone.` : ''}
        onConfirm={confirmDelete}
        onCancel={() => (pendingDelete = null)}
/>

<style>
    .map-info {
        flex: 1;
        min-width: 0;
    }

    .map-title-row {
        display: flex;
        align-items: center;
        gap: 0.75rem;
    }

    .map-title-row a {
        text-decoration: none;
        font-weight: 500;
    }

    .map-title-row a:hover {
        text-decoration: underline;
    }

    .linkish {
        padding: 0;
        border: none;
        background: none;
        color: #666;
        font-size: 0.875rem;
    }

    .linkish:hover {
        color: #1a1a1a;
        text-decoration: underline;
    }

    .map-info input {
        width: 100%;
        max-width: 20rem;
        padding: 0.25rem 0.5rem;
        border: 1px solid #ccc;
        border-radius: 4px;
    }
</style>
