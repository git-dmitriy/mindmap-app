import './ColorPalette.css';

type Props = {
    value?: string;
    onChange: (color: string | undefined) => void;
};

const colors = [
    {label: 'Default', value: undefined},
    {label: 'Yellow', value: '#fef3c7'},
    {label: 'Green', value: '#dcfce7'},
    {label: 'Blue', value: '#dbeafe'},
    {label: 'Pink', value: '#fce7f3'},
    {label: 'Orange', value: '#fed7aa'},
    {label: 'Purple', value: '#e9d5ff'},
    {label: 'Red', value: '#fecaca'},
];

export default function ColorPalette({value, onChange}: Props) {
    function handleSelect(color: string | undefined) {
        onChange(color);
    }

    return (
        <div
            className="palette"
            aria-label="Node color"
            onMouseDown={(event) => event.preventDefault()}
        >
            {colors.map((color) => (
                <button
                    key={color.label}
                    type="button"
                    className={`swatch${value === color.value ? ' selected' : ''}`}
                    aria-label={color.label}
                    title={color.label}
                    style={{background: color.value ?? '#fff'}}
                    onMouseDown={() => handleSelect(color.value)}
                />
            ))}
        </div>
    );
}
