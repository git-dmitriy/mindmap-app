import {api} from './client';
import type {GraphData} from '$lib/types/map';

export function getGraph(mapId: string) {
    return api<GraphData>(`/maps/${mapId}/graph`);
}

export function saveGraph(mapId: string, graph: GraphData) {
    return api<GraphData>(`/maps/${mapId}/graph`, {
        method: 'PUT',
        body: JSON.stringify(graph),
    });
}
