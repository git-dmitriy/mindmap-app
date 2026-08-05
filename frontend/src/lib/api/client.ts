import {getToken, clearToken} from '$lib/stores/auth';

const BASE_URL = import.meta.env.VITE_API_BASE_URL ?? '/api/v1';

export class ApiError extends Error {
    status: number;

    constructor(status: number, message: string) {
        super(message);
        this.name = 'ApiError';
        this.status = status;
    }
}

export async function api<T>(path: string, options?: RequestInit): Promise<T> {
    const token = getToken();
    const response = await fetch(`${BASE_URL}${path}`, {
        ...options,
        headers: {
            'Content-Type': 'application/json',
            ...(token ? {Authorization: `Bearer ${token}`} : {}),
            ...options?.headers,
        },
    });

    if (response.status === 401) {
        clearToken();
        if (typeof window !== 'undefined' && !window.location.pathname.startsWith('/login')) {
            window.location.href = '/login';
        }
        throw new ApiError(response.status, 'Unauthorized');
    }

    if (!response.ok) {
        throw new ApiError(response.status, await response.text());
    }

    if (response.status === 204) {
        return undefined as T;
    }

    return response.json();
}
