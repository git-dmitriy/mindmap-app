const BASE_URL = import.meta.env.VITE_API_BASE_URL ?? '/api/v1';

type AuthUser = {
    id: string;
    email: string;
    is_active: boolean;
    is_superuser: boolean;
    is_verified: boolean;
};

type LoginResponse = {
    access_token: string;
    token_type: string;
};

async function authRequest<T>(path: string, options: RequestInit): Promise<T> {
    const response = await fetch(`${BASE_URL}${path}`, options);

    if (!response.ok) {
        const message = await response.text();
        throw new Error(message || `Request failed (${response.status})`);
    }

    return response.json() as Promise<T>;
}

export function register(email: string, password: string) {
    return authRequest<AuthUser>('/auth/register', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({email, password}),
    });
}

export function login(email: string, password: string) {
    const body = new URLSearchParams({username: email, password});

    return authRequest<LoginResponse>('/auth/jwt/login', {
        method: 'POST',
        headers: {'Content-Type': 'application/x-www-form-urlencoded'},
        body,
    });
}
