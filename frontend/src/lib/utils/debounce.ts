export function debounce<T extends (...args: never[]) => void>(fn: T, ms: number) {
    let timer: ReturnType<typeof setTimeout> | undefined;

    const debounced = (...args: Parameters<T>) => {
        clearTimeout(timer);
        timer = setTimeout(() => {
            timer = undefined;
            fn(...args);
        }, ms);
    };

    debounced.cancel = () => {
        clearTimeout(timer);
        timer = undefined;
    };

    return debounced as T & { cancel: () => void };
}
