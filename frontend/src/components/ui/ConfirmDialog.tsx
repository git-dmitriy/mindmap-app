import {useEffect} from 'react';
import './ConfirmDialog.css';

type Props = {
    open: boolean;
    title: string;
    message: string;
    confirmLabel?: string;
    onConfirm: () => void;
    onCancel: () => void;
};

export default function ConfirmDialog({
    open,
    title,
    message,
    confirmLabel = 'Delete',
    onConfirm,
    onCancel,
}: Props) {
    useEffect(() => {
        if (!open) {
            return;
        }

        function handleKeydown(event: KeyboardEvent) {
            if (event.key === 'Escape') {
                onCancel();
            }
        }

        window.addEventListener('keydown', handleKeydown);
        return () => window.removeEventListener('keydown', handleKeydown);
    }, [open, onCancel]);

    if (!open) {
        return null;
    }

    return (
        <>
            <div className="dialog-backdrop" role="presentation" onClick={onCancel}/>
            <div className="dialog" role="dialog" aria-modal="true" aria-labelledby="dialog-title">
                <h3 id="dialog-title">{title}</h3>
                <p>{message}</p>
                <div className="dialog-actions">
                    <button type="button" onClick={onCancel}>Cancel</button>
                    <button type="button" className="dialog-danger" onClick={onConfirm}>
                        {confirmLabel}
                    </button>
                </div>
            </div>
        </>
    );
}
