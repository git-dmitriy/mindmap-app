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
    import FlowControlsApi from './FlowControlsApi.svelte';
    import MindMapNode from './MindMapNode.svelte';

    type FlowApi = {
        fitViewToNode: (id: string) => Promise<boolean>;
    };

    type Props = {
        nodes: Node[];
        edges: Edge[];
        searchQuery?: string;
        searchMatchIds?: string[];
        searchActiveId?: string | null;
        onflowready?: (api: FlowApi) => void;
        onrecord?: () => void;
        onbegindrag?: () => void;
        onenddrag?: () => void;
        ondirty?: () => void;
        onselectionchange?: (selectedNodes: Node[]) => void;
    };

    let {
        nodes = $bindable(),
        edges = $bindable(),
        searchQuery = '',
        searchMatchIds = [],
        searchActiveId = null,
        onflowready,
        onrecord,
        onbegindrag,
        onenddrag,
        ondirty,
        onselectionchange,
    }: Props = $props();

    const nodeTypes = {mindmap: MindMapNode};

    const search = $state({
        query: '',
        matchIds: [] as string[],
        activeId: null as string | null,
    });

    setContext('mindmap-editor', {
        recordChange: () => onrecord?.(),
        markDirty: () => ondirty?.(),
    });

    setContext('mindmap-search', search);

    $effect(() => {
        search.query = searchQuery;
        search.matchIds = searchMatchIds;
        search.activeId = searchActiveId;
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
        <FlowControlsApi onReady={(api) => onflowready?.(api)}/>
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
