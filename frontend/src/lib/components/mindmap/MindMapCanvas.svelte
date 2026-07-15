<script lang="ts">
    import {Background, Controls, SvelteFlow, type Edge, type Node} from '@xyflow/svelte';
    import '@xyflow/svelte/dist/style.css';
    import MindMapNode from './MindMapNode.svelte';

    type Props = {
        nodes: Node[];
        edges: Edge[];
    };

    let {nodes, edges}: Props = $props();

    const nodeTypes = {mindmap: MindMapNode};
</script>

<div class="canvas">
    <SvelteFlow
            {nodes}
            {edges}
            {nodeTypes}
            fitView
            nodesDraggable={false}
            nodesConnectable={false}
            elementsSelectable={false}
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
