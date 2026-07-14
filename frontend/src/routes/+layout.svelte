<script lang="ts">
    import '../app.css';

    let {children} = $props();
</script>

<header>
    <div class="header-inner">
        <h1>Mindmap App</h1>
    </div>
</header>

{@render children()}
