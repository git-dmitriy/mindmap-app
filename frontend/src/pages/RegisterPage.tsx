import {FormEvent, useState} from 'react';
import {Link, useNavigate} from 'react-router-dom';
import {login, register} from '$lib/api/auth';
import {setToken} from '$lib/stores/auth';
import './auth.css';

export default function RegisterPage() {
    const navigate = useNavigate();
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);

    async function handleSubmit(event: FormEvent) {
        event.preventDefault();
        setLoading(true);
        setError('');

        try {
            await register(email.trim(), password);
            const response = await login(email.trim(), password);
            setToken(response.access_token);
            navigate('/');
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Registration failed');
        } finally {
            setLoading(false);
        }
    }

    return (
        <main className="auth-page">
            <form className="auth-card" onSubmit={handleSubmit}>
                <h2>Create account</h2>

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
                        minLength={8}
                        autoComplete="new-password"
                    />
                </label>

                <button type="submit" disabled={loading}>
                    {loading ? 'Creating...' : 'Register'}
                </button>

                <p className="muted">
                    Already have an account? <Link to="/login">Sign in</Link>
                </p>
            </form>
        </main>
    );
}
