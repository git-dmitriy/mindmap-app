<script lang="ts">
    import {setContext} from 'svelte';
    import {
        Background,
        Controls,
        SvelteFlow,
        type Connection,
        type Edge,
        type Node,
    } from '@xyflow/svelte';
    import '@xyflow/svelte/dist/style.css';
    import MindMapNode from './MindMapNode.svelte';

    type Props = {
        nodes: Node[];
        edges: Edge[];
        onrecord?: () => void;
        onbegindrag?: () => void;
        onenddrag?: () => void;
        ondirty?: () => void;
        onselectionchange?: (selectedNodes: Node[]) => void;
    };

    let {
        nodes = $bindable(),
        edges = $bindable(),
        onrecord,
        onbegindrag,
        onenddrag,
        ondirty,
        onselectionchange,
    }: Props = $props();

    const nodeTypes = {mindmap: MindMapNode};

    setContext('mindmap-editor', {
        recordChange: () => onrecord?.(),
        markDirty: () => ondirty?.(),
    });

    function markDirty() {
        ondirty?.();
    }

    function handleConnect(connection: Connection) {
        onrecord?.();
        edges = [
            ...edges,
            {
                id: `edge-${crypto.randomUUID()}`,
                source: connection.source,
                target: connection.target,
            },
        ];
        markDirty();
    }

    async function handleBeforeDelete() {
        onrecord?.();
        return true;
    }

    function handleSelectionChange({nodes: selectedNodes}: { nodes: Node[]; edges: Edge[] }) {
        onselectionchange?.(selectedNodes);
    }
</script>

<div class="canvas">
    <SvelteFlow
            bind:nodes
            bind:edges
            {nodeTypes}
            fitView
            nodesDraggable={true}
            nodesConnectable={true}
            elementsSelectable={true}
            onconnect={handleConnect}
            onbeforedelete={handleBeforeDelete}
            onnodedragstart={onbegindrag}
            onselectionchange={handleSelectionChange}
            onnodedragstop={() => {
        onenddrag?.();
        markDirty();
      }}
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
