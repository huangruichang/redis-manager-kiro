import { create } from 'zustand';
import { KeyInfo, KeyDetails } from '../api/dataBrowserApi';

interface DataBrowserState {
    // Key list
    keys: KeyInfo[];
    searchPattern: string;
    cursor: string;
    hasMore: boolean;
    loading: boolean;

    // Selected key
    selectedKey: string | null;
    keyDetails: KeyDetails | null;
    detailsLoading: boolean;

    // Database info
    keyCount: number;
    expires: number;
    avgTTL: number;

    // Actions
    setKeys: (keys: KeyInfo[]) => void;
    appendKeys: (keys: KeyInfo[]) => void;
    setSearchPattern: (pattern: string) => void;
    setCursor: (cursor: string) => void;
    setHasMore: (hasMore: boolean) => void;
    setLoading: (loading: boolean) => void;
    setSelectedKey: (key: string | null) => void;
    setKeyDetails: (details: KeyDetails | null) => void;
    setDetailsLoading: (loading: boolean) => void;
    setDatabaseInfo: (info: { keyCount: number; expires: number; avgTTL: number }) => void;
    removeKey: (key: string) => void;
    updateKeyInList: (key: string, updates: Partial<KeyInfo>) => void;
    reset: () => void;
}

const initialState = {
    keys: [],
    searchPattern: '*',
    cursor: '0',
    hasMore: false,
    loading: false,
    selectedKey: null,
    keyDetails: null,
    detailsLoading: false,
    keyCount: 0,
    expires: 0,
    avgTTL: 0,
};

export const useDataBrowserStore = create<DataBrowserState>((set) => ({
    ...initialState,

    setKeys: (keys) => set({ keys }),
    appendKeys: (newKeys) => set((state) => ({ keys: [...state.keys, ...newKeys] })),
    setSearchPattern: (pattern) => set({ searchPattern: pattern }),
    setCursor: (cursor) => set({ cursor }),
    setHasMore: (hasMore) => set({ hasMore }),
    setLoading: (loading) => set({ loading }),
    setSelectedKey: (key) => set({ selectedKey: key }),
    setKeyDetails: (details) => set({ keyDetails: details }),
    setDetailsLoading: (loading) => set({ detailsLoading: loading }),
    setDatabaseInfo: (info) => set(info),
    removeKey: (key) =>
        set((state) => ({
            keys: state.keys.filter((k) => k.key !== key),
            selectedKey: state.selectedKey === key ? null : state.selectedKey,
            keyDetails: state.selectedKey === key ? null : state.keyDetails,
        })),
    updateKeyInList: (key, updates) =>
        set((state) => ({
            keys: state.keys.map((k) => (k.key === key ? { ...k, ...updates } : k)),
        })),
    reset: () => set(initialState),
}));
