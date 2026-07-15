<script lang="ts">
    import {setContext} from 'svelte';
    import {Background, Controls, SvelteFlow, type Edge, type Node} from '@xyflow/svelte';
    import '@xyflow/svelte/dist/style.css';
    import MindMapNode from './MindMapNode.svelte';

    type Props = {
        nodes: Node[];
        edges: Edge[];
        ondirty?: () => void;
    };

    let {nodes = $bindable(), edges = $bindable(), ondirty}: Props = $props();

    const nodeTypes = {mindmap: MindMapNode};

    setContext('mindmap-editor', {
        markDirty: () => ondirty?.(),
    });

    function markDirty() {
        ondirty?.();
    }
</script>

<div class="canvas">
    <SvelteFlow
            bind:nodes
            bind:edges
            {nodeTypes}
            fitView
            nodesDraggable={true}
            nodesConnectable={false}
            elementsSelectable={true}
            onnodedragstop={markDirty}
            ondelete={markDirty}
    >
        <Background/>
        <Controls/>
    </SvelteFlow>
</div>

<style>
    .canvas {
        width: 100%;
        height: 100%;
    }
</style>
