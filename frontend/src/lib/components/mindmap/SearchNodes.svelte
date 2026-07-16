<script lang="ts">
    type Props = {
        value: string;
        matchCount: number;
        matchIndex: number;
        onValueChange: (value: string) => void;
        onNext: () => void;
    };

    let {value, matchCount, matchIndex, onValueChange, onNext}: Props = $props();

    function handleInput(event: Event) {
        onValueChange((event.currentTarget as HTMLInputElement).value);
    }

    function handleKeydown(event: KeyboardEvent) {
        if (event.key === 'Enter') {
            event.preventDefault();
            onNext();
        }
    }
</script>

<div class="search">
    <input
            type="search"
            placeholder="Search nodes..."
            {value}
            oninput={handleInput}
            onkeydown={handleKeydown}
    />
    {#if value.trim()}
        <span class="count">{matchCount > 0 ? `${matchIndex + 1}/${matchCount}` : '0'}</span>
    {/if}
    <button type="button" disabled={matchCount === 0} onclick={onNext}>Go</button>
</div>

<style>
    .search {
        display: flex;
        align-items: center;
        gap: 0.35rem;
    }

    input {
        width: 10rem;
        padding: 0.25rem 0.5rem;
        border: 1px solid #ccc;
        border-radius: 4px;
    }

    .count {
        font-size: 0.875rem;
        color: #666;
        min-width: 2.5rem;
    }
</style>
