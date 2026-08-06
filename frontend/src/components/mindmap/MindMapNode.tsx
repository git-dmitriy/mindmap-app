import {type KeyboardEvent, useContext, useState} from 'react';
import {Handle, Position, useReactFlow, type NodeProps} from '@xyflow/react';
import {EditorContext} from './editorContext';
import {SearchContext} from './searchContext';
import './MindMapNode.css';

type MindMapData = {
    label: string;
    color?: string;
};

export default function MindMapNode({id, data}: NodeProps) {
    const editor = useContext(EditorContext);
    const search = useContext(SearchContext);
    const {updateNodeData} = useReactFlow();
    const nodeData = data as MindMapData;

    const [editing, setEditing] = useState(false);
    const [draft, setDraft] = useState('');

    const background = typeof nodeData.color === 'string' ? nodeData.color : '#fff';
    const isSearchMatch = search.matchIds.includes(id);
    const isSearchActive = search.activeId === id;

    const className = [
        'mindmap-node',
        isSearchMatch ? 'search-match' : '',
        isSearchActive ? 'search-active' : '',
    ].filter(Boolean).join(' ');

    function startEdit() {
        setDraft(String(nodeData.label ?? ''));
        setEditing(true);
    }

    function saveLabel() {
        const label = draft.trim() || 'New node';
        editor?.recordChange();
        updateNodeData(id, {label});
        setEditing(false);
        editor?.markDirty();
    }

    function cancelEdit() {
        setEditing(false);
    }

    function handleKeydown(event: KeyboardEvent) {
        if (event.key === 'Enter') {
            event.preventDefault();
            saveLabel();
        }
        if (event.key === 'Escape') {
            event.preventDefault();
            cancelEdit();
        }
    }

    return (
        <div className={className} style={{background}}>
            <Handle type="target" position={Position.Top}/>
            {editing ? (
                <input
                    className="nodrag nopan"
                    type="text"
                    value={draft}
                    onChange={(event) => setDraft(event.target.value)}
                    onBlur={saveLabel}
                    onKeyDown={handleKeydown}
                    autoFocus
                />
            ) : (
                <button className="label" type="button" onClick={startEdit}>
                    {nodeData.label}
                </button>
            )}
            <Handle type="source" position={Position.Bottom}/>
        </div>
    );
}
