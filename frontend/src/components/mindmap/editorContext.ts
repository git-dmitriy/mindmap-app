import {createContext} from 'react';

export type EditorContextValue = {
    recordChange: () => void;
    markDirty: () => void;
};

export const EditorContext = createContext<EditorContextValue | null>(null);
