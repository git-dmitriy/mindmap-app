<script lang="ts">
    import {goto} from '$app/navigation';
    import {login, register} from '$lib/api/auth';
    import {setToken} from '$lib/stores/auth';

    let email = $state('');
    let password = $state('');
    let error = $state('');
    let loading = $state(false);

    async function handleSubmit(event: SubmitEvent) {
        event.preventDefault();
        loading = true;
        error = '';

        try {
            await register(email.trim(), password);
            const response = await login(email.trim(), password);
            setToken(response.access_token);
            await goto('/');
        } catch (err) {
            error = err instanceof Error ? err.message : 'Registration failed';
        } finally {
            loading = false;
        }
    }
</script>

<main class="auth-page">
    <form class="auth-card" onsubmit={handleSubmit}>
        <h2>Create account</h2>

        {#if error}
            <p class="error">{error}</p>
        {/if}

        <label>
            Email
            <input type="email" bind:value={email} required autocomplete="email"/>
        </label>

        <label>
            Password
            <input type="password" bind:value={password} required minlength="8" autocomplete="new-password"/>
        </label>

        <button type="submit" disabled={loading}>{loading ? 'Creating...' : 'Register'}</button>

        <p class="muted">
            Already have an account?
            <a href="/login">Sign in</a>
        </p>
    </form>
</main>

<style>
    .auth-page {
        display: flex;
        justify-content: center;
        padding: 2rem 1rem;
    }

    .auth-card {
        width: min(100%, 24rem);
        display: flex;
        flex-direction: column;
        gap: 0.75rem;
        padding: 1.5rem;
        border: 1px solid #ddd;
        border-radius: 8px;
        background: #fff;
    }

    .auth-card h2 {
        margin: 0;
    }

    label {
        display: flex;
        flex-direction: column;
        gap: 0.35rem;
        font-size: 0.9rem;
    }

    input {
        padding: 0.45rem 0.6rem;
        border: 1px solid #ccc;
        border-radius: 4px;
    }
</style>
