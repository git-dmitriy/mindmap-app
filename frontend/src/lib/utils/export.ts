function downloadBlob(filename: string, blob: Blob) {
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = filename;
    anchor.click();
    URL.revokeObjectURL(url);
}

export function safeFilename(title: string, extension: string) {
    const base = title.trim() || 'mindmap';
    const sanitized = base.replace(/[^\w\-. ]+/g, '_').replace(/\s+/g, ' ').trim();
    return `${sanitized || 'mindmap'}.${extension}`;
}

export function downloadJson(filename: string, data: unknown) {
    const blob = new Blob([JSON.stringify(data, null, 2)], {type: 'application/json'});
    downloadBlob(filename, blob);
}

export async function downloadPng(element: HTMLElement, filename: string) {
    const {toPng} = await import('html-to-image');
    const dataUrl = await toPng(element, {
        backgroundColor: '#ffffff',
        pixelRatio: 2,
    });

    const anchor = document.createElement('a');
    anchor.href = dataUrl;
    anchor.download = filename;
    anchor.click();
}
