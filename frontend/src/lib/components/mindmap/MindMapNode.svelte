<script lang="ts">
    import {Handle, Position, type NodeProps} from '@xyflow/svelte';

    let {data}: NodeProps = $props();
</script>

<div class="mindmap-node">
    <Handle type="target" position={Position.Top}/>
    <span>{data.label}</span>
    <Handle type="source" position={Position.Bottom}/>
</div>

<style>
    .mindmap-node {
        min-width: 120px;
        padding: 0.5rem 0.75rem;
        border: 1px solid #bbb;
        border-radius: 6px;
        background: #fff;
        text-align: center;
    }
</style>
