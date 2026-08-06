import {FormEvent, useEffect, useState} from 'react';
import {Link, useNavigate} from 'react-router-dom';
import {login} from '$lib/api/auth';
import {isLoggedIn, setToken} from '$lib/stores/auth';
import './auth.css';

export default function LoginPage() {
    const navigate = useNavigate();
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        if (isLoggedIn()) {
            navigate('/', {replace: true});
        }
    }, [navigate]);

    async function handleSubmit(event: FormEvent) {
        event.preventDefault();
        setLoading(true);
        setError('');

        try {
            const response = await login(email.trim(), password);
            setToken(response.access_token);
            navigate('/');
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Login failed');
        } finally {
            setLoading(false);
        }
    }

    return (
        <main className="auth-page">
            <form className="auth-card" onSubmit={handleSubmit}>
                <h2>Sign in</h2>

                {error && <p className="error">{error}</p>}

                <label>
                    Email
                    <input
                        type="email"
                        value={email}
                        onChange={(event) => setEmail(event.target.value)}
                        required
                        autoComplete="email"
                    />
                </label>

                <label>
                    Password
                    <input
                        type="password"
                        value={password}
                        onChange={(event) => setPassword(event.target.value)}
                        required
                        autoComplete="current-password"
                    />
                </label>

                <button type="submit" disabled={loading}>
                    {loading ? 'Signing in...' : 'Sign in'}
                </button>

                <p className="muted">
                    No account? <Link to="/register">Register</Link>
                </p>
            </form>
        </main>
    );
}
