<script lang="ts">
    import {onMount} from 'svelte';
    import {page} from '$app/stores';
    import {resolve} from '$app/paths';
    import {ApiError} from '$lib/api/client';
    import {getMap} from '$lib/api/maps';
    import type {MapRead} from '$lib/types/map';

    let map = $state<MapRead | null>(null);
    let loading = $state(true);
    let error = $state('');

    async function loadMap(id: string) {
        loading = true;
        error = '';

        try {
            map = await getMap(id);
        } catch (err) {
            map = null;
            error = err instanceof ApiError ? err.message : 'Failed to load map';
        } finally {
            loading = false;
        }
    }

    onMount(() => {
        const id = $page.params.id;
        if (id) {
            loadMap(id);
        }
    });
</script>

<main>
    <p><a href={resolve('/')}>← Back to maps</a></p>

    {#if loading}
        <p class="muted">Loading...</p>
    {:else if error}
        <p class="error">{error}</p>
    {:else if map}
        <h2>{map.title}</h2>
        <p class="muted">Editor will be here.</p>
    {/if}
</main>
