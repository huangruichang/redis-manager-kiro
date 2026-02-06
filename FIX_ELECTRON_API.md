# Fix: "Cannot read properties of undefined (reading 'invoke')"

## 🐛 Problem Description

When the application starts, the main interface shows an error:

```
Cannot read properties of undefined (reading 'invoke')
```

## 🔍 Root Cause Analysis

### The Issue

There was a **mismatch** between the API name exposed by the preload script and the name used in the renderer code:

1. **Preload Script** (`src/main/preload.ts`):
   ```typescript
   contextBridge.exposeInMainWorld('electronAPI', api);
   ```
   ✅ Exposes as `window.electronAPI`

2. **Type Definition** (`src/types/global.d.ts`):
   ```typescript
   interface Window {
       electronAPI: ElectronAPI;
   }
   ```
   ✅ Declares as `window.electronAPI`

3. **Renderer Code** (`src/renderer/api/connectionApi.ts`):
   ```typescript
   return window.electron.invoke('connection:getAll');
   ```
   ❌ **Tries to use `window.electron` which doesn't exist!**

### Why This Happened

- The code was written expecting a generic `window.electron.invoke()` pattern
- But the preload script actually exposes a structured API as `window.electronAPI`
- This caused `window.electron` to be `undefined`, leading to the error

## ✅ Solution

### Changes Made

Updated `src/renderer/api/connectionApi.ts` to use the correct API:

#### Before (Incorrect)

```typescript
export const connectionApi = {
    async getAllConnections(): Promise<ConnectionConfig[]> {
        return window.electron.invoke('connection:getAll');  // ❌ Error!
    },
    
    async testConnection(config: Omit<ConnectionConfig, 'id'>): Promise<ConnectionTestResult> {
        return window.electron.invoke('connection:test', config);  // ❌ Error!
    },
    
    // ... more methods with window.electron.invoke()
};
```

#### After (Correct)

```typescript
export const connectionApi = {
    async getAllConnections(): Promise<ConnectionConfig[]> {
        return window.electronAPI.store.getConnections();  // ✅ Correct!
    },
    
    async testConnection(config: Omit<ConnectionConfig, 'id'>): Promise<ConnectionTestResult> {
        return window.electronAPI.connection.test(config);  // ✅ Correct!
    },
    
    // ... more methods using window.electronAPI
};
```

### API Structure

The preload script exposes a well-structured API:

```typescript
window.electronAPI = {
    // Connection Management
    connection: {
        test: (config) => ipcRenderer.invoke('connection:test', config),
        connect: (config) => ipcRenderer.invoke('connection:connect', config),
        disconnect: () => ipcRenderer.invoke('connection:disconnect'),
        getStatus: () => ipcRenderer.invoke('connection:getStatus'),
    },
    
    // Connection Store
    store: {
        saveConnection: (config) => ipcRenderer.invoke('store:saveConnection', config),
        getConnections: () => ipcRenderer.invoke('store:getConnections'),
        updateConnection: (id, config) => ipcRenderer.invoke('store:updateConnection', id, config),
        deleteConnection: (id) => ipcRenderer.invoke('store:deleteConnection', id),
        getLastActive: () => ipcRenderer.invoke('store:getLastActive'),
        setLastActive: (id) => ipcRenderer.invoke('store:setLastActive', id),
    },
    
    // Data Browser
    dataBrowser: {
        searchKeys: (pattern, cursor) => ipcRenderer.invoke('dataBrowser:searchKeys', pattern, cursor),
        getKeyDetails: (key) => ipcRenderer.invoke('dataBrowser:getKeyDetails', key),
        updateKey: (key, value, type) => ipcRenderer.invoke('dataBrowser:updateKey', key, value, type),
        deleteKey: (key) => ipcRenderer.invoke('dataBrowser:deleteKey', key),
        renameKey: (oldKey, newKey) => ipcRenderer.invoke('dataBrowser:renameKey', oldKey, newKey),
        setTTL: (key, ttl) => ipcRenderer.invoke('dataBrowser:setTTL', key, ttl),
    },
    
    // Terminal
    terminal: {
        executeCommand: (command) => ipcRenderer.invoke('terminal:executeCommand', command),
    },
};
```

## 🎯 Benefits of This Approach

### 1. **Type Safety**
```typescript
// Full TypeScript autocomplete and type checking
const connections = await window.electronAPI.store.getConnections();
//                                          ^
//                                          TypeScript knows all available methods
```

### 2. **Better Organization**
```typescript
// Clear API structure by domain
window.electronAPI.connection.*   // Connection operations
window.electronAPI.store.*        // Store operations
window.electronAPI.dataBrowser.*  // Data browser operations
window.electronAPI.terminal.*     // Terminal operations
```

### 3. **Security**
```typescript
// Only explicitly exposed methods are available
// No direct access to ipcRenderer or Node.js APIs
// Follows Electron security best practices
```

### 4. **Maintainability**
```typescript
// Easy to add new APIs in preload script
// Changes automatically reflected in TypeScript types
// Clear separation of concerns
```

## 🏗️ Electron IPC Architecture

Understanding how the pieces fit together:

```
┌─────────────────────────────────────────────────────────────┐
│ Renderer Process (React App)                                │
│ ─────────────────────────────────────────────────────────── │
│                                                              │
│  import { connectionApi } from './api/connectionApi';       │
│                                                              │
│  const result = await connectionApi.testConnection(config); │
│                           ↓                                  │
│  window.electronAPI.connection.test(config)                 │
│                           ↓                                  │
└───────────────────────────┼──────────────────────────────────┘
                            │ IPC Message
                            │ (Secure Channel)
┌───────────────────────────┼──────────────────────────────────┐
│ Preload Script            ↓                                  │
│ ─────────────────────────────────────────────────────────── │
│                                                              │
│  const api = {                                               │
│      connection: {                                           │
│          test: (config) => ipcRenderer.invoke(              │
│              'connection:test', config                       │
│          )                                                   │
│      }                                                       │
│  };                                                          │
│                                                              │
│  contextBridge.exposeInMainWorld('electronAPI', api);       │
│                           ↓                                  │
└───────────────────────────┼──────────────────────────────────┘
                            │ IPC Message
                            │ (Secure Channel)
┌───────────────────────────┼──────────────────────────────────┐
│ Main Process              ↓                                  │
│ ─────────────────────────────────────────────────────────── │
│                                                              │
│  ipcMain.handle('connection:test',                          │
│      async (event, config) => {                             │
│          // Validate connection                             │
│          const result = await testRedisConnection(config);  │
│          return result;                                      │
│      }                                                       │
│  );                                                          │
│                                                              │
└─────────────────────────────────────────────────────────────┘
```

### Key Security Features

1. **Context Isolation** (`contextIsolation: true`):
   - Renderer process runs in isolated context
   - Cannot directly access Node.js or Electron APIs
   - Must use preload script bridge

2. **Context Bridge**:
   - Secure way to expose APIs to renderer
   - Only explicitly defined methods are available
   - Prevents prototype pollution attacks

3. **No Node Integration** (`nodeIntegration: false`):
   - Renderer cannot require Node.js modules
   - Prevents arbitrary code execution
   - Forces all privileged operations through IPC

## 📝 Complete Fix Summary

### Files Modified

1. **`src/renderer/api/connectionApi.ts`**
   - Changed all `window.electron.invoke()` calls to use `window.electronAPI`
   - Updated to use structured API (connection, store, dataBrowser, terminal)
   - Improved type safety and code organization

### Files Already Correct

1. **`src/main/preload.ts`** ✅
   - Already exposes `window.electronAPI`
   - Provides structured API with proper security

2. **`src/types/global.d.ts`** ✅
   - Already declares `window.electronAPI` type
   - Provides full TypeScript support

3. **`src/main/main.ts`** ✅
   - Already configures preload script correctly
   - Has proper security settings

## 🚀 Verification

After the fix, the application should:

1. ✅ Start without errors
2. ✅ Load the connection list
3. ✅ Allow testing connections
4. ✅ Allow saving/editing/deleting connections
5. ✅ Have full TypeScript autocomplete for all API calls

## 💡 Best Practices for Electron IPC

### DO ✅

```typescript
// Use structured API from preload script
const result = await window.electronAPI.connection.test(config);

// Define clear API boundaries
const api = {
    connection: { /* methods */ },
    store: { /* methods */ },
};

// Use TypeScript for type safety
export type ElectronAPI = typeof api;
```

### DON'T ❌

```typescript
// Don't use generic invoke pattern
window.electron.invoke('some:channel', data);  // ❌

// Don't enable nodeIntegration
nodeIntegration: true  // ❌ Security risk!

// Don't disable contextIsolation
contextIsolation: false  // ❌ Security risk!

// Don't expose entire ipcRenderer
window.ipcRenderer = ipcRenderer;  // ❌ Security risk!
```

## 📚 Additional Resources

- [Electron Security Best Practices](https://www.electronjs.org/docs/latest/tutorial/security)
- [Context Isolation](https://www.electronjs.org/docs/latest/tutorial/context-isolation)
- [IPC Communication](https://www.electronjs.org/docs/latest/tutorial/ipc)
- [Preload Scripts](https://www.electronjs.org/docs/latest/tutorial/tutorial-preload)

## 🎉 Result

The error "Cannot read properties of undefined (reading 'invoke')" is now completely fixed. The application uses the correct `window.electronAPI` with full type safety and security best practices.