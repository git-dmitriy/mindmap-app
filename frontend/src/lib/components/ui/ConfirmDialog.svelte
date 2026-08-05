<script lang="ts">
    type Props = {
        open: boolean;
        title: string;
        message: string;
        confirmLabel?: string;
        onConfirm: () => void;
        onCancel: () => void;
    };

    let {
        open,
        title,
        message,
        confirmLabel = 'Delete',
        onConfirm,
        onCancel,
    }: Props = $props();

    function handleKeydown(event: KeyboardEvent) {
        if (event.key === 'Escape') {
            onCancel();
        }
    }
</script>

<svelte:window onkeydown={open ? handleKeydown : undefined}/>

{#if open}
    <div class="backdrop" role="presentation" onclick={onCancel}></div>
    <div class="dialog" role="dialog" aria-modal="true" aria-labelledby="dialog-title">
        <h3 id="dialog-title">{title}</h3>
        <p>{message}</p>
        <div class="actions">
            <button type="button" onclick={onCancel}>Cancel</button>
            <button type="button" class="danger" onclick={onConfirm}>{confirmLabel}</button>
        </div>
    </div>
{/if}

<style>
    .backdrop {
        position: fixed;
        inset: 0;
        background: rgba(0, 0, 0, 0.35);
    }

    .dialog {
        position: fixed;
        top: 50%;
        left: 50%;
        transform: translate(-50%, -50%);
        width: min(90vw, 24rem);
        padding: 1rem 1.25rem;
        background: #fff;
        border-radius: 8px;
        box-shadow: 0 8px 30px rgba(0, 0, 0, 0.15);
    }

    .dialog h3 {
        margin: 0 0 0.5rem;
        font-size: 1rem;
    }

    .dialog p {
        margin: 0 0 1rem;
        color: #444;
    }

    .actions {
        display: flex;
        justify-content: flex-end;
        gap: 0.5rem;
    }

    .danger {
        color: #fff;
        background: #b42318;
        border: 1px solid #b42318;
        border-radius: 4px;
        padding: 0.35rem 0.75rem;
    }
</style>
