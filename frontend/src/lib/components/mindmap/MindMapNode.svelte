<script lang="ts">
    import {getContext} from 'svelte';
    import {Handle, Position, useSvelteFlow, type NodeProps} from '@xyflow/svelte';

    let {id, data}: NodeProps = $props();

    const {updateNodeData} = useSvelteFlow();
    const editor = getContext<{ recordChange: () => void; markDirty: () => void }>('mindmap-editor');
    const search = getContext<{
        query: string;
        matchIds: string[];
        activeId: string | null;
    }>('mindmap-search');

    const isSearchMatch = $derived(search.matchIds.includes(id));
    const isSearchActive = $derived(search.activeId === id);

    let editing = $state(false);
    let draft = $state('');

    function startEdit() {
        draft = String(data.label ?? '');
        editing = true;
    }

    function saveLabel() {
        const label = draft.trim() || 'New node';
        editor?.recordChange();
        updateNodeData(id, {label});
        editing = false;
        editor?.markDirty();
    }

    function cancelEdit() {
        editing = false;
    }

    function handleKeydown(event: KeyboardEvent) {
        if (event.key === 'Enter') {
            event.preventDefault();
            saveLabel();
        }
        if (event.key === 'Escape') {
            event.preventDefault();
            cancelEdit();
        }
    }
</script>

<div
        class="mindmap-node"
        class:search-match={isSearchMatch}
        class:search-active={isSearchActive}
        style:background={typeof data.color === 'string' ? data.color : '#fff'}
>
    <Handle type="target" position={Position.Top}/>
    {#if editing}
        <input
                class="nodrag nopan"
                type="text"
                bind:value={draft}
                onblur={saveLabel}
                onkeydown={handleKeydown}
        />
    {:else}
        <button class="label" type="button" onclick={startEdit}>
            {data.label}
        </button>
    {/if}
    <Handle type="source" position={Position.Bottom}/>
</div>

<style>
    .mindmap-node {
        min-width: 120px;
        padding: 0.5rem 0.75rem;
        border: 1px solid #bbb;
        border-radius: 6px;
        text-align: center;
    }

    .label {
        border: none;
        background: transparent;
        padding: 0;
        width: 100%;
        cursor: text;
    }

    input {
        width: 100%;
        border: 1px solid #ccc;
        border-radius: 4px;
        padding: 0.15rem 0.35rem;
        text-align: center;
    }

    .search-match {
        outline: 2px solid #f59e0b;
        outline-offset: 2px;
    }

    .search-active {
        outline: 3px solid #d97706;
        outline-offset: 2px;
        box-shadow: 0 0 0 4px rgba(245, 158, 11, 0.25);
    }
</style>
