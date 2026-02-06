import { ConnectionConfig, ConnectionTestResult, ConnectionStatusInfo } from '../../types/connection.types';

/**
 * Connection API - Wrapper for IPC calls to main process
 */
export const connectionApi = {
    /**
     * Get all saved connections
     */
    async getAllConnections(): Promise<ConnectionConfig[]> {
        const result = await window.electronAPI.store.getConnections();
        if (!result.success) {
            throw new Error(result.error || 'Failed to get connections');
        }
        return result.data || [];
    },

    /**
     * Get a connection by ID
     */
    async getConnection(id: string): Promise<ConnectionConfig | undefined> {
        const connections = await this.getAllConnections();
        return connections.find(conn => conn.id === id);
    },

    /**
     * Save a new connection
     */
    async saveConnection(config: Omit<ConnectionConfig, 'id'>): Promise<ConnectionConfig> {
        const result = await window.electronAPI.store.saveConnection(config);
        if (!result.success) {
            throw new Error(result.error || 'Failed to save connection');
        }
        return result.data;
    },

    /**
     * Update an existing connection
     */
    async updateConnection(config: ConnectionConfig): Promise<void> {
        const result = await window.electronAPI.store.updateConnection(config.id, config);
        if (!result.success) {
            throw new Error(result.error || 'Failed to update connection');
        }
    },

    /**
     * Delete a connection
     */
    async deleteConnection(id: string): Promise<void> {
        const result = await window.electronAPI.store.deleteConnection(id);
        if (!result.success) {
            throw new Error(result.error || 'Failed to delete connection');
        }
    },

    /**
     * Test a connection
     */
    async testConnection(config: Omit<ConnectionConfig, 'id'>): Promise<ConnectionTestResult> {
        return window.electronAPI.connection.test(config);
    },

    /**
     * Connect to Redis
     */
    async connect(id: string): Promise<void> {
        const config = await this.getConnection(id);
        if (!config) {
            throw new Error(`Connection ${id} not found`);
        }
        const result = await window.electronAPI.connection.connect(config);
        if (!result.success) {
            throw new Error(result.error || 'Failed to connect');
        }
    },

    /**
     * Disconnect from Redis
     */
    async disconnect(): Promise<void> {
        const result = await window.electronAPI.connection.disconnect();
        if (!result.success) {
            throw new Error(result.error || 'Failed to disconnect');
        }
    },

    /**
     * Get connection status
     */
    async getStatus(): Promise<ConnectionStatusInfo> {
        return window.electronAPI.connection.getStatus();
    },

    /**
     * Get last active connection ID
     */
    async getLastActive(): Promise<string | null> {
        const result = await window.electronAPI.store.getLastActive();
        if (!result.success) {
            return null;
        }
        return result.data || null;
    },
};
