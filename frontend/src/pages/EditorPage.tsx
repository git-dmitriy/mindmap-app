import {useParams} from 'react-router-dom';

export default function EditorPage() {
    const {id} = useParams();

    return (
        <main>
            <p className="muted">Editor for map {id} will appear here.</p>
        </main>
    );
}
