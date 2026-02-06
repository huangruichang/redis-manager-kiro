/**
 * Key information interface
 */
export interface KeyInfo {
    key: string;
    type: string;
    ttl: number;
    size: number;
}

/**
 * Key details interface
 */
export interface KeyDetails extends KeyInfo {
    value: unknown;
    encoding?: string;
}

/**
 * Search result interface
 */
export interface SearchKeysResult {
    keys: KeyInfo[];
    cursor: string;
    hasMore: boolean;
}

/**
 * Database info interface
 */
export interface DatabaseInfo {
    keyCount: number;
    expires: number;
    avgTTL: number;
}

/**
 * Data Browser API - Wrapper for IPC calls to main process
 */
export const dataBrowserApi = {
    /**
     * Search keys with pattern
     */
    async searchKeys(pattern: string = '*', cursor: string = '0'): Promise<SearchKeysResult> {
        const result = await window.electronAPI.dataBrowser.searchKeys(pattern, cursor);
        if (!result.success) {
            throw new Error(result.error || 'Failed to search keys');
        }
        return result.data;
    },

    /**
     * Get key details
     */
    async getKeyDetails(key: string): Promise<KeyDetails> {
        const result = await window.electronAPI.dataBrowser.getKeyDetails(key);
        if (!result.success) {
            throw new Error(result.error || 'Failed to get key details');
        }
        return result.data;
    },

    /**
     * Update key value
     */
    async updateKey(key: string, value: unknown, type: string): Promise<void> {
        const result = await window.electronAPI.dataBrowser.updateKey(key, value, type);
        if (!result.success) {
            throw new Error(result.error || 'Failed to update key');
        }
    },

    /**
     * Delete key
     */
    async deleteKey(key: string): Promise<void> {
        const result = await window.electronAPI.dataBrowser.deleteKey(key);
        if (!result.success) {
            throw new Error(result.error || 'Failed to delete key');
        }
    },

    /**
     * Rename key
     */
    async renameKey(oldKey: string, newKey: string): Promise<void> {
        const result = await window.electronAPI.dataBrowser.renameKey(oldKey, newKey);
        if (!result.success) {
            throw new Error(result.error || 'Failed to rename key');
        }
    },

    /**
     * Set TTL for key
     */
    async setTTL(key: string, ttl: number): Promise<void> {
        const result = await window.electronAPI.dataBrowser.setTTL(key, ttl);
        if (!result.success) {
            throw new Error(result.error || 'Failed to set TTL');
        }
    },

    /**
     * Get database info
     */
    async getDatabaseInfo(): Promise<DatabaseInfo> {
        const result = await window.electronAPI.dataBrowser.getDatabaseInfo();
        if (!result.success) {
            throw new Error(result.error || 'Failed to get database info');
        }
        return result.data;
    },
};
