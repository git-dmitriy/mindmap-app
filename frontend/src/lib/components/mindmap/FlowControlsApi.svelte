<script lang="ts">
    import {onMount} from 'svelte';
    import {useSvelteFlow} from '@xyflow/svelte';

    type FlowApi = {
        fitViewToNode: (id: string) => Promise<boolean>;
    };

    type Props = {
        onReady: (api: FlowApi) => void;
    };

    let {onReady}: Props = $props();

    const {fitView} = useSvelteFlow();

    onMount(() => {
        onReady({
            fitViewToNode: (id) =>
                fitView({
                    nodes: [{id}],
                    padding: 0.35,
                    duration: 250,
                    maxZoom: 1.5,
                }),
        });
    });
</script>
