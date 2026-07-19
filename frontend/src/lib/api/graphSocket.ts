import {getToken} from '$lib/stores/auth';
import type {GraphData} from '$lib/types/map';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? '/api/v1';

export type GraphSocketMessage =
    | { type: 'graph_sync'; graph: GraphData }
    | { type: 'graph_update'; graph: GraphData };

export type GraphSocketHandlers = {
    onSync: (graph: GraphData) => void;
    onUpdate: (graph: GraphData) => void;
    onClose?: () => void;
};

export type GraphSocket = {
    sendUpdate: (graph: GraphData) => void;
    close: () => void;
};

function buildWsUrl(mapId: string, token: string): string {
    const base = API_BASE_URL.startsWith('http')
        ? new URL(API_BASE_URL)
        : new URL(API_BASE_URL, window.location.origin);

    const protocol = base.protocol === 'https:' ? 'wss:' : 'ws:';
    const pathname = base.pathname.replace(/\/$/, '');

    return `${protocol}//${base.host}${pathname}/maps/${mapId}/graph/ws?token=${encodeURIComponent(token)}`;
}

export function createGraphSocket(mapId: string, handlers: GraphSocketHandlers): GraphSocket {
    let ws: WebSocket | null = null;
    let reconnectTimer: ReturnType<typeof setTimeout> | null = null;
    let closed = false;

    function connect() {
        const token = getToken();
        if (!token || closed) {
            return;
        }

        ws = new WebSocket(buildWsUrl(mapId, token));

        ws.onmessage = (event) => {
            const message = JSON.parse(String(event.data)) as GraphSocketMessage;
            if (message.type === 'graph_sync') {
                handlers.onSync(message.graph);
            } else if (message.type === 'graph_update') {
                handlers.onUpdate(message.graph);
            }
        };

        ws.onclose = () => {
            handlers.onClose?.();
            if (!closed) {
                reconnectTimer = setTimeout(connect, 2000);
            }
        };
    }

    connect();

    return {
        sendUpdate(graph) {
            if (ws?.readyState !== WebSocket.OPEN) {
                return;
            }

            ws.send(JSON.stringify({type: 'graph_update', graph}));
        },
        close() {
            closed = true;
            if (reconnectTimer) {
                clearTimeout(reconnectTimer);
            }
            ws?.close();
            ws = null;
        },
    };
}
