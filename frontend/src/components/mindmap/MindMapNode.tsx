import {type KeyboardEvent, useContext, useState} from 'react';
import {Handle, Position, useReactFlow, type NodeProps} from '@xyflow/react';
import {EditorContext} from './editorContext';
import './MindMapNode.css';

type MindMapData = {
    label: string;
    color?: string;
};

export default function MindMapNode({id, data}: NodeProps) {
    const editor = useContext(EditorContext);
    const {updateNodeData} = useReactFlow();
    const nodeData = data as MindMapData;

    const [editing, setEditing] = useState(false);
    const [draft, setDraft] = useState('');

    const background = typeof nodeData.color === 'string' ? nodeData.color : '#fff';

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
        <div className="mindmap-node" style={{background}}>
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
