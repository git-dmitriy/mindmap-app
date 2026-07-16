<script lang="ts">
    type Props = {
        value?: string;
        onChange: (color: string | undefined) => void;
    };

    let {value, onChange}: Props = $props();

    const colors = [
        {label: 'Default', value: undefined},
        {label: 'Yellow', value: '#fef3c7'},
        {label: 'Green', value: '#dcfce7'},
        {label: 'Blue', value: '#dbeafe'},
        {label: 'Pink', value: '#fce7f3'},
        {label: 'Orange', value: '#fed7aa'},
        {label: 'Purple', value: '#e9d5ff'},
        {label: 'Red', value: '#fecaca'},
    ];
</script>

<div class="palette" aria-label="Node color">
    {#each colors as color (color.label)}
        <button
                type="button"
                class="swatch"
                class:selected={value === color.value}
                aria-label={color.label}
                title={color.label}
                style:background={color.value ?? '#fff'}
                onclick={() => onChange(color.value)}
        ></button>
    {/each}
</div>

<style>
    .palette {
        display: flex;
        align-items: center;
        gap: 0.35rem;
    }

    .swatch {
        width: 1.25rem;
        height: 1.25rem;
        padding: 0;
        border: 1px solid #bbb;
        border-radius: 999px;
        cursor: pointer;
    }

    .swatch.selected {
        outline: 2px solid #1a1a1a;
        outline-offset: 1px;
    }
</style>
