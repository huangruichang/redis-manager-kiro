import { ipcMain } from 'electron';
import { ConnectionManager } from '../services/ConnectionManager';
import { DataBrowserService } from '../services/DataBrowserService';

/**
 * Setup IPC handlers for data browser operations
 */
export function setupDataBrowserHandlers(connectionManager: ConnectionManager) {
    // Search keys
    ipcMain.handle('dataBrowser:searchKeys', async (_, pattern: string, cursor: string = '0') => {
        try {
            const client = connectionManager.getClient();
            if (!client) {
                return {
                    success: false,
                    error: 'Not connected to Redis',
                };
            }

            const service = new DataBrowserService(client);
            const result = await service.searchKeys(pattern, cursor);

            return {
                success: true,
                data: result,
            };
        } catch (error) {
            return {
                success: false,
                error: (error as Error).message,
            };
        }
    });

    // Get key details
    ipcMain.handle('dataBrowser:getKeyDetails', async (_, key: string) => {
        try {
            const client = connectionManager.getClient();
            if (!client) {
                return {
                    success: false,
                    error: 'Not connected to Redis',
                };
            }

            const service = new DataBrowserService(client);
            const details = await service.getKeyDetails(key);

            return {
                success: true,
                data: details,
            };
        } catch (error) {
            return {
                success: false,
                error: (error as Error).message,
            };
        }
    });

    // Update key
    ipcMain.handle('dataBrowser:updateKey', async (_, key: string, value: unknown, type: string) => {
        try {
            const client = connectionManager.getClient();
            if (!client) {
                return {
                    success: false,
                    error: 'Not connected to Redis',
                };
            }

            const service = new DataBrowserService(client);
            await service.updateKey(key, value, type);

            return {
                success: true,
            };
        } catch (error) {
            return {
                success: false,
                error: (error as Error).message,
            };
        }
    });

    // Delete key
    ipcMain.handle('dataBrowser:deleteKey', async (_, key: string) => {
        try {
            const client = connectionManager.getClient();
            if (!client) {
                return {
                    success: false,
                    error: 'Not connected to Redis',
                };
            }

            const service = new DataBrowserService(client);
            await service.deleteKey(key);

            return {
                success: true,
            };
        } catch (error) {
            return {
                success: false,
                error: (error as Error).message,
            };
        }
    });

    // Rename key
    ipcMain.handle('dataBrowser:renameKey', async (_, oldKey: string, newKey: string) => {
        try {
            const client = connectionManager.getClient();
            if (!client) {
                return {
                    success: false,
                    error: 'Not connected to Redis',
                };
            }

            const service = new DataBrowserService(client);
            await service.renameKey(oldKey, newKey);

            return {
                success: true,
            };
        } catch (error) {
            return {
                success: false,
                error: (error as Error).message,
            };
        }
    });

    // Set TTL
    ipcMain.handle('dataBrowser:setTTL', async (_, key: string, ttl: number) => {
        try {
            const client = connectionManager.getClient();
            if (!client) {
                return {
                    success: false,
                    error: 'Not connected to Redis',
                };
            }

            const service = new DataBrowserService(client);
            await service.setTTL(key, ttl);

            return {
                success: true,
            };
        } catch (error) {
            return {
                success: false,
                error: (error as Error).message,
            };
        }
    });

    // Get database info
    ipcMain.handle('dataBrowser:getDatabaseInfo', async () => {
        try {
            const client = connectionManager.getClient();
            if (!client) {
                return {
                    success: false,
                    error: 'Not connected to Redis',
                };
            }

            const service = new DataBrowserService(client);
            const info = await service.getDatabaseInfo();

            return {
                success: true,
                data: info,
            };
        } catch (error) {
            return {
                success: false,
                error: (error as Error).message,
            };
        }
    });
}
