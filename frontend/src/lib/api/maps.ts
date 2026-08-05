import {api} from './client';
import type {MapListItem, MapRead} from '$lib/types/map';

export function listMaps() {
    return api<MapListItem[]>('/maps');
}

export function createMap(title = 'Untitled') {
    return api<MapRead>('/maps', {
        method: 'POST',
        body: JSON.stringify({title}),
    });
}

export function getMap(id: string) {
    return api<MapRead>(`/maps/${id}`);
}

export function updateMap(id: string, title: string) {
    return api<MapRead>(`/maps/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({title}),
    });
}

export function deleteMap(id: string) {
    return api<void>(`/maps/${id}`, {method: 'DELETE'});
}
