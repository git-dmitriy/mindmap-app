import {type KeyboardEvent, useEffect, useRef, useState} from 'react';
import {Link, useNavigate} from 'react-router-dom';
import {ApiError} from '$lib/api/client';
import {createMap, deleteMap, listMaps, updateMap} from '$lib/api/maps';
import type {MapListItem} from '$lib/types/map';
import ConfirmDialog from '../components/ui/ConfirmDialog';
import './maps.css';

function formatEditedAt(value: string) {
    return `Last edited ${new Date(value).toLocaleString()}`;
}

export default function MapsPage() {
    const navigate = useNavigate();
    const skipBlurSave = useRef(false);
    const renameInputRef = useRef<HTMLInputElement>(null);

    const [maps, setMaps] = useState<MapListItem[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [editingId, setEditingId] = useState<string | null>(null);
    const [editTitle, setEditTitle] = useState('');
    const [pendingDelete, setPendingDelete] = useState<{ id: string; title: string } | null>(null);

    useEffect(() => {
        void loadMaps();
    }, []);

    useEffect(() => {
        if (editingId && renameInputRef.current) {
            renameInputRef.current.focus();
            renameInputRef.current.select();
        }
    }, [editingId]);

    async function loadMaps() {
        setLoading(true);
        setError('');

        try {
            setMaps(await listMaps());
        } catch (err) {
            setError(err instanceof ApiError ? err.message : 'Failed to load maps');
        } finally {
            setLoading(false);
        }
    }

    async function handleCreate() {
        setError('');

        try {
            const map = await createMap();
            navigate(`/maps/${map.id}`);
        } catch (err) {
            setError(err instanceof ApiError ? err.message : 'Failed to create map');
        }
    }

    function startRename(map: MapListItem) {
        setEditingId(map.id);
        setEditTitle(map.title);
    }

    function cancelRename() {
        setEditingId(null);
        setEditTitle('');
    }

    async function saveRename(id: string) {
        if (editingId !== id) {
            return;
        }

        const current = maps.find((map) => map.id === id);
        const title = editTitle.trim() || 'Untitled';

        setEditingId(null);
        setEditTitle('');

        if (current?.title === title) {
            return;
        }

        setError('');

        try {
            const updated = await updateMap(id, title);
            setMaps((prev) => prev.map((map) => (map.id === id ? {...map, ...updated} : map)));
        } catch (err) {
            setEditingId(id);
            setEditTitle(title);
            setError(err instanceof ApiError ? err.message : 'Failed to rename map');
        }
    }

    function handleRenameBlur(id: string) {
        if (skipBlurSave.current) {
            skipBlurSave.current = false;
            return;
        }

        void saveRename(id);
    }

    function handleRenameKeydown(event: KeyboardEvent, id: string) {
        if (event.key === 'Enter') {
            event.preventDefault();
            skipBlurSave.current = true;
            void saveRename(id);
        }
        if (event.key === 'Escape') {
            event.preventDefault();
            skipBlurSave.current = true;
            cancelRename();
        }
    }

    async function confirmDelete() {
        if (!pendingDelete) {
            return;
        }

        const {id} = pendingDelete;
        setPendingDelete(null);
        setError('');

        try {
            await deleteMap(id);
            setMaps((prev) => prev.filter((map) => map.id !== id));
            if (editingId === id) {
                cancelRename();
            }
        } catch (err) {
            setError(err instanceof ApiError ? err.message : 'Failed to delete map');
        }
    }

    return (
        <main>
            <div className="toolbar maps-toolbar">
                <h2>Maps</h2>
                <button type="button" onClick={() => void handleCreate()}>+ New map</button>
            </div>

            {loading && <p className="muted">Loading...</p>}

            {!loading && error && (
                <>
                    <p className="error">{error}</p>
                    <button type="button" onClick={() => void loadMaps()}>Retry</button>
                </>
            )}

            {!loading && !error && maps.length === 0 && (
                <p className="muted">No maps yet.</p>
            )}

            {!loading && !error && maps.length > 0 && (
                <ul className="map-list">
                    {maps.map((map) => (
                        <li key={map.id} className="map-item">
                            <div className="map-info">
                                {editingId === map.id ? (
                                    <input
                                        ref={renameInputRef}
                                        type="text"
                                        value={editTitle}
                                        onChange={(event) => setEditTitle(event.target.value)}
                                        onBlur={() => handleRenameBlur(map.id)}
                                        onKeyDown={(event) => handleRenameKeydown(event, map.id)}
                                    />
                                ) : (
                                    <div className="map-title-row">
                                        <Link to={`/maps/${map.id}`}>{map.title}</Link>
                                        <button
                                            type="button"
                                            className="linkish"
                                            onClick={() => startRename(map)}
                                        >
                                            Rename
                                        </button>
                                    </div>
                                )}
                                <div className="muted">{formatEditedAt(map.updated_at)}</div>
                            </div>
                            <button type="button" onClick={() => setPendingDelete({id: map.id, title: map.title})}>
                                Delete
                            </button>
                        </li>
                    ))}
                </ul>
            )}

            <ConfirmDialog
                open={pendingDelete !== null}
                title="Delete map"
                message={pendingDelete ? `Delete "${pendingDelete.title}"? This cannot be undone.` : ''}
                onConfirm={() => void confirmDelete()}
                onCancel={() => setPendingDelete(null)}
            />
        </main>
    );
}
