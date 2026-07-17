import {redirect} from '@sveltejs/kit';
import {getToken} from '$lib/stores/auth';

export const ssr = false;

const publicPaths = new Set(['/login', '/register']);

export const load = ({url}: { url: URL }) => {
    if (publicPaths.has(url.pathname)) {
        return;
    }

    if (!getToken()) {
        throw redirect(303, '/login');
    }
};
