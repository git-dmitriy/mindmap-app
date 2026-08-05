import {createContext} from 'react';

export type SearchContextValue = {
    query: string;
    matchIds: string[];
    activeId: string | null;
};

export const SearchContext = createContext<SearchContextValue>({
    query: '',
    matchIds: [],
    activeId: null,
});
