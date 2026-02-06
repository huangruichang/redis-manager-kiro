import { create } from 'zustand';
import { ConnectionConfig, ConnectionStatusInfo } from '../../types/connection.types';

interface ConnectionState {
    connections: ConnectionConfig[];
    activeConnectionId: string | null;
    connectionStatus: ConnectionStatusInfo | null;
    loading: boolean;
    error: string | null;

    // Actions
    setConnections: (connections: ConnectionConfig[]) => void;
    setActiveConnection: (id: string | null) => void;
    setConnectionStatus: (status: ConnectionStatusInfo | null) => void;
    setLoading: (loading: boolean) => void;
    setError: (error: string | null) => void;
    addConnection: (connection: ConnectionConfig) => void;
    updateConnection: (connection: ConnectionConfig) => void;
    removeConnection: (id: string) => void;
}

export const useConnectionStore = create<ConnectionState>((set) => ({
    connections: [],
    activeConnectionId: null,
    connectionStatus: null,
    loading: false,
    error: null,

    setConnections: (connections) => set({ connections }),
    setActiveConnection: (id) => set({ activeConnectionId: id }),
    setConnectionStatus: (status) => set({ connectionStatus: status }),
    setLoading: (loading) => set({ loading }),
    setError: (error) => set({ error }),
    addConnection: (connection) =>
        set((state) => ({ connections: [...state.connections, connection] })),
    updateConnection: (connection) =>
        set((state) => ({
            connections: state.connections.map((c) => (c.id === connection.id ? connection : c)),
        })),
    removeConnection: (id) =>
        set((state) => ({
            connections: state.connections.filter((c) => c.id !== id),
        })),
}));
