import './SearchNodes.css';

type Props = {
    value: string;
    matchCount: number;
    matchIndex: number;
    onValueChange: (value: string) => void;
    onNext: () => void;
};

export default function SearchNodes({
    value,
    matchCount,
    matchIndex,
    onValueChange,
    onNext,
}: Props) {
    function handleKeydown(event: React.KeyboardEvent<HTMLInputElement>) {
        if (event.key === 'Enter') {
            event.preventDefault();
            onNext();
        }
    }

    return (
        <div className="search">
            <input
                type="search"
                placeholder="Search nodes..."
                value={value}
                onChange={(event) => onValueChange(event.target.value)}
                onKeyDown={handleKeydown}
            />
            {value.trim() && (
                <span className="count">
                    {matchCount > 0 ? `${matchIndex + 1}/${matchCount}` : '0'}
                </span>
            )}
            <button type="button" disabled={matchCount === 0} onClick={onNext}>
                Go
            </button>
        </div>
    );
}
