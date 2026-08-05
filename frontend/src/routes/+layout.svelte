<script lang="ts">
    import {goto} from '$app/navigation';
    import {page} from '$app/stores';
    import '../app.css';
    import {clearToken, isLoggedIn} from '$lib/stores/auth';

    let {children} = $props();

    const showLogout = $derived(
        isLoggedIn() && !['/login', '/register'].includes($page.url.pathname),
    );

    function logout() {
        clearToken();
        void goto('/login');
    }
</script>

<header>
    <div class="header-inner">
        <h1>Mindmap App</h1>
        {#if showLogout}
            <button type="button" class="logout" onclick={logout}>Log out</button>
        {/if}
    </div>
</header>

{@render children()}

<style>
    .header-inner {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 1rem;
    }

    .logout {
        padding: 0.35rem 0.75rem;
        border: 1px solid #ccc;
        border-radius: 4px;
        background: #fff;
    }
</style>
