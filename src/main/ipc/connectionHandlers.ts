import { ipcMain } from 'electron';
import { ConnectionManager } from '../services/ConnectionManager';
import { ConnectionStore } from '../store/ConnectionStore';
import { ConnectionConfig } from '../../types/connection.types';

/**
 * Setup IPC handlers for connection management
 */
export function setupConnectionHandlers() {
    const connectionManager = new ConnectionManager();
    const connectionStore = new ConnectionStore();

    // Test connection
    ipcMain.handle('connection:test', async (_, config: Partial<ConnectionConfig>) => {
        try {
            return await connectionManager.testConnection(config);
        } catch (error) {
            return {
                success: false,
                message: (error as Error).message,
            };
        }
    });

    // Connect to Redis
    ipcMain.handle('connection:connect', async (_, config: ConnectionConfig) => {
        try {
            await connectionManager.connect(config);
            connectionStore.setLastActiveConnectionId(config.id);
            return { success: true };
        } catch (error) {
            return {
                success: false,
                error: (error as Error).message,
            };
        }
    });

    // Disconnect from Redis
    ipcMain.handle('connection:disconnect', async () => {
        try {
            await connectionManager.disconnect();
            return { success: true };
        } catch (error) {
            return {
                success: false,
                error: (error as Error).message,
            };
        }
    });

    // Get connection status
    ipcMain.handle('connection:getStatus', () => {
        return connectionManager.getStatus();
    });

    // Save connection configuration
    ipcMain.handle(
        'store:saveConnection',
        (_, config: Omit<ConnectionConfig, 'id' | 'createdAt' | 'updatedAt'>) => {
            try {
                const savedConfig = connectionStore.saveConnection(config);
                return { success: true, data: savedConfig };
            } catch (error) {
                return {
                    success: false,
                    error: (error as Error).message,
                };
            }
        }
    );

    // Get all connections
    ipcMain.handle('store:getConnections', () => {
        try {
            const connections = connectionStore.getConnections();
            return { success: true, data: connections };
        } catch (error) {
            return {
                success: false,
                error: (error as Error).message,
            };
        }
    });

    // Update connection configuration
    ipcMain.handle(
        'store:updateConnection',
        (
            _,
            id: string,
            updates: Partial<Omit<ConnectionConfig, 'id' | 'createdAt' | 'updatedAt'>>
        ) => {
            try {
                const updatedConfig = connectionStore.updateConnection(id, updates);
                return { success: true, data: updatedConfig };
            } catch (error) {
                return {
                    success: false,
                    error: (error as Error).message,
                };
            }
        }
    );

    // Delete connection configuration
    ipcMain.handle('store:deleteConnection', async (_, id: string) => {
        try {
            // Disconnect if this connection is active
            const status = connectionManager.getStatus();
            if (status.config?.id === id) {
                await connectionManager.disconnect();
            }

            connectionStore.deleteConnection(id);
            return { success: true };
        } catch (error) {
            return {
                success: false,
                error: (error as Error).message,
            };
        }
    });

    // Get last active connection
    ipcMain.handle('store:getLastActive', () => {
        try {
            const connection = connectionStore.getLastActiveConnection();
            return { success: true, data: connection };
        } catch (error) {
            return {
                success: false,
                error: (error as Error).message,
            };
        }
    });

    // Set last active connection
    ipcMain.handle('store:setLastActive', (_, id: string | null) => {
        try {
            connectionStore.setLastActiveConnectionId(id);
            return { success: true };
        } catch (error) {
            return {
                success: false,
                error: (error as Error).message,
            };
        }
    });

    // Return connection manager for use by other services
    return connectionManager;
}
