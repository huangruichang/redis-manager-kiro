/**
 * Command execution result interface
 */
export interface CommandResult {
    command: string;
    result: unknown;
    error?: string;
    executionTime: number;
    timestamp: number;
}

/**
 * Terminal API - Wrapper for IPC calls to main process
 */
export const terminalApi = {
    /**
     * Execute a Redis command
     */
    async executeCommand(command: string): Promise<CommandResult> {
        const result = await window.electronAPI.terminal.executeCommand(command);
        if (!result.success) {
            throw new Error(result.error || 'Failed to execute command');
        }
        return result.data;
    },

    /**
     * Get command suggestions based on input
     */
    async getCommandSuggestions(input: string): Promise<string[]> {
        const result = await window.electronAPI.terminal.getCommandSuggestions(input);
        if (!result.success) {
            return [];
        }
        return result.data;
    },

    /**
     * Get command help
     */
    async getCommandHelp(command: string): Promise<string> {
        const result = await window.electronAPI.terminal.getCommandHelp(command);
        if (!result.success) {
            return `No help available for command: ${command}`;
        }
        return result.data;
    },
};
