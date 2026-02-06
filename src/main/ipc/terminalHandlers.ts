import { ipcMain } from 'electron';
import { ConnectionManager } from '../services/ConnectionManager';
import { TerminalService } from '../services/TerminalService';

/**
 * Setup IPC handlers for terminal operations
 */
export function setupTerminalHandlers(connectionManager: ConnectionManager) {
    // Execute command
    ipcMain.handle('terminal:executeCommand', async (_, command: string) => {
        try {
            const client = connectionManager.getClient();
            if (!client) {
                return {
                    success: false,
                    error: 'Not connected to Redis',
                };
            }

            const service = new TerminalService(client);
            const result = await service.executeCommand(command);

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

    // Get command suggestions
    ipcMain.handle('terminal:getCommandSuggestions', async (_, input: string) => {
        try {
            const client = connectionManager.getClient();
            if (!client) {
                return {
                    success: false,
                    error: 'Not connected to Redis',
                };
            }

            const service = new TerminalService(client);
            const suggestions = service.getCommandSuggestions(input);

            return {
                success: true,
                data: suggestions,
            };
        } catch (error) {
            return {
                success: false,
                error: (error as Error).message,
            };
        }
    });

    // Get command help
    ipcMain.handle('terminal:getCommandHelp', async (_, command: string) => {
        try {
            const client = connectionManager.getClient();
            if (!client) {
                return {
                    success: false,
                    error: 'Not connected to Redis',
                };
            }

            const service = new TerminalService(client);
            const help = service.getCommandHelp(command);

            return {
                success: true,
                data: help,
            };
        } catch (error) {
            return {
                success: false,
                error: (error as Error).message,
            };
        }
    });
}
