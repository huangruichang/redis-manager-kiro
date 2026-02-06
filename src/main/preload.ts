import { contextBridge, ipcRenderer } from 'electron';

/**
 * IPC API exposed to renderer process
 */
const api = {
    // Connection Management
    connection: {
        test: (config: unknown) => ipcRenderer.invoke('connection:test', config),
        connect: (config: unknown) => ipcRenderer.invoke('connection:connect', config),
        disconnect: () => ipcRenderer.invoke('connection:disconnect'),
        getStatus: () => ipcRenderer.invoke('connection:getStatus'),
    },

    // Connection Store
    store: {
        saveConnection: (config: unknown) => ipcRenderer.invoke('store:saveConnection', config),
        getConnections: () => ipcRenderer.invoke('store:getConnections'),
        updateConnection: (id: string, config: unknown) =>
            ipcRenderer.invoke('store:updateConnection', id, config),
        deleteConnection: (id: string) => ipcRenderer.invoke('store:deleteConnection', id),
        getLastActive: () => ipcRenderer.invoke('store:getLastActive'),
        setLastActive: (id: string) => ipcRenderer.invoke('store:setLastActive', id),
    },

    // Data Browser
    dataBrowser: {
        searchKeys: (pattern: string, cursor: string) =>
            ipcRenderer.invoke('dataBrowser:searchKeys', pattern, cursor),
        getKeyDetails: (key: string) => ipcRenderer.invoke('dataBrowser:getKeyDetails', key),
        updateKey: (key: string, value: unknown, type: string) =>
            ipcRenderer.invoke('dataBrowser:updateKey', key, value, type),
        deleteKey: (key: string) => ipcRenderer.invoke('dataBrowser:deleteKey', key),
        renameKey: (oldKey: string, newKey: string) =>
            ipcRenderer.invoke('dataBrowser:renameKey', oldKey, newKey),
        setTTL: (key: string, ttl: number) => ipcRenderer.invoke('dataBrowser:setTTL', key, ttl),
        getDatabaseInfo: () => ipcRenderer.invoke('dataBrowser:getDatabaseInfo'),
    },

    // Terminal
    terminal: {
        executeCommand: (command: string) => ipcRenderer.invoke('terminal:executeCommand', command),
        getCommandSuggestions: (input: string) =>
            ipcRenderer.invoke('terminal:getCommandSuggestions', input),
        getCommandHelp: (command: string) => ipcRenderer.invoke('terminal:getCommandHelp', command),
    },
};

// Expose API to renderer
contextBridge.exposeInMainWorld('electronAPI', api);

// Type declaration for TypeScript
export type ElectronAPI = typeof api;
