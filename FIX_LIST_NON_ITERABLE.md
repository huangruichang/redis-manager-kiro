# Fix: "Invalid attempt to spread non-iterable instance" in Ant Design List

## 🐛 Problem Description

When the application loads, the console shows an error:

```
Uncaught TypeError: Invalid attempt to spread non-iterable instance.
In order to be iterable, non-array objects must have a [Symbol.iterator]() method.
    at _nonIterableSpread (antd.js:1722:9)
    at _toConsumableArray (antd.js:1727:95)
    at InternalList (antd.js:69069:25)
```

The error occurs in the `ConnectionList` component when rendering the Ant Design `List` component.

## 🔍 Root Cause Analysis

### The Issue

There was a **mismatch** between what the main process IPC handlers return and what the renderer process expects:

1. **Main Process IPC Handler** returns a **wrapped response**:
   ```typescript
   ipcMain.handle('store:getConnections', () => {
       try {
           const connections = connectionStore.getConnections();
           return { success: true, data: connections };  // ← Wrapped!
       } catch (error) {
           return { success: false, error: error.message };
       }
   });
   ```

2. **Renderer API** was **directly returning** this wrapped object:
   ```typescript
   async getAllConnections(): Promise<ConnectionConfig[]> {
       return window.electronAPI.store.getConnections();
       // ❌ Returns: { success: true, data: [...] }
       // ✅ Should return: [...]
   }
   ```

3. **React Component** receives the **wrapped object** instead of an array:
   ```typescript
   const connections = await connectionApi.getAllConnections();
   // connections = { success: true, data: [...] }  ❌
   
   <List dataSource={connections} />
   // List tries to spread { success, data } as an array ❌
   ```

### Why This Causes the Error

Ant Design's `List` component internally tries to spread the `dataSource`:

```typescript
// Inside Ant Design List component
const items = [...dataSource];  // ❌ Fails if dataSource is not iterable
```

Objects like `{ success: true, data: [...] }` are **not iterable**, so JavaScript throws:
```
Invalid attempt to spread non-iterable instance
```

## ✅ Solution

### Changes Made

Updated **all methods** in `src/renderer/api/connectionApi.ts` to properly unwrap IPC responses:

#### 1. Get All Connections

**Before** (incorrect):
```typescript
async getAllConnections(): Promise<ConnectionConfig[]> {
    return window.electronAPI.store.getConnections();
    // ❌ Returns wrapped object: { success: true, data: [...] }
}
```

**After** (correct):
```typescript
async getAllConnections(): Promise<ConnectionConfig[]> {
    const result = await window.electronAPI.store.getConnections();
    if (!result.success) {
        throw new Error(result.error || 'Failed to get connections');
    }
    return result.data || [];  // ✅ Returns pure array: [...]
}
```

#### 2. Save Connection

**Before**:
```typescript
async saveConnection(config: Omit<ConnectionConfig, 'id'>): Promise<ConnectionConfig> {
    return window.electronAPI.store.saveConnection(config);
    // ❌ Returns: { success: true, data: {...} }
}
```

**After**:
```typescript
async saveConnection(config: Omit<ConnectionConfig, 'id'>): Promise<ConnectionConfig> {
    const result = await window.electronAPI.store.saveConnection(config);
    if (!result.success) {
        throw new Error(result.error || 'Failed to save connection');
    }
    return result.data;  // ✅ Returns: {...}
}
```

#### 3. Update Connection

**Before**:
```typescript
async updateConnection(config: ConnectionConfig): Promise<void> {
    return window.electronAPI.store.updateConnection(config.id, config);
    // ❌ Returns: { success: true }
}
```

**After**:
```typescript
async updateConnection(config: ConnectionConfig): Promise<void> {
    const result = await window.electronAPI.store.updateConnection(config.id, config);
    if (!result.success) {
        throw new Error(result.error || 'Failed to update connection');
    }
    // ✅ Returns: void (throws on error)
}
```

#### 4. Delete Connection

**Before**:
```typescript
async deleteConnection(id: string): Promise<void> {
    return window.electronAPI.store.deleteConnection(id);
}
```

**After**:
```typescript
async deleteConnection(id: string): Promise<void> {
    const result = await window.electronAPI.store.deleteConnection(id);
    if (!result.success) {
        throw new Error(result.error || 'Failed to delete connection');
    }
}
```

#### 5. Connect to Redis

**Before**:
```typescript
async connect(id: string): Promise<void> {
    const config = await this.getConnection(id);
    if (!config) {
        throw new Error(`Connection ${id} not found`);
    }
    return window.electronAPI.connection.connect(config);
}
```

**After**:
```typescript
async connect(id: string): Promise<void> {
    const config = await this.getConnection(id);
    if (!config) {
        throw new Error(`Connection ${id} not found`);
    }
    const result = await window.electronAPI.connection.connect(config);
    if (!result.success) {
        throw new Error(result.error || 'Failed to connect');
    }
}
```

#### 6. Disconnect from Redis

**Before**:
```typescript
async disconnect(): Promise<void> {
    return window.electronAPI.connection.disconnect();
}
```

**After**:
```typescript
async disconnect(): Promise<void> {
    const result = await window.electronAPI.connection.disconnect();
    if (!result.success) {
        throw new Error(result.error || 'Failed to disconnect');
    }
}
```

#### 7. Get Last Active Connection

**Before**:
```typescript
async getLastActive(): Promise<string | null> {
    return window.electronAPI.store.getLastActive();
    // ❌ Returns: { success: true, data: "id" }
}
```

**After**:
```typescript
async getLastActive(): Promise<string | null> {
    const result = await window.electronAPI.store.getLastActive();
    if (!result.success) {
        return null;
    }
    return result.data || null;  // ✅ Returns: "id" or null
}
```

## 🎯 Benefits of This Approach

### 1. **Proper Error Handling**
```typescript
// Before: Silent failures
const connections = await api.getAllConnections();
// If failed, connections = { success: false, error: "..." }
// Component tries to render this as an array ❌

// After: Explicit errors
try {
    const connections = await api.getAllConnections();
    // connections is guaranteed to be an array ✅
} catch (error) {
    // Handle error properly
    message.error(error.message);
}
```

### 2. **Type Safety**
```typescript
// Before: Type mismatch
async getAllConnections(): Promise<ConnectionConfig[]> {
    return window.electronAPI.store.getConnections();
    // Actually returns: { success: boolean, data?: ConnectionConfig[] }
    // TypeScript type says: ConnectionConfig[]
    // Runtime type is: { success, data } ❌
}

// After: Type matches reality
async getAllConnections(): Promise<ConnectionConfig[]> {
    const result = await window.electronAPI.store.getConnections();
    return result.data || [];
    // TypeScript type: ConnectionConfig[]
    // Runtime type: ConnectionConfig[] ✅
}
```

### 3. **Clean Component Code**
```typescript
// Components receive clean data
const connections = await connectionApi.getAllConnections();
// connections is always an array, never a wrapped object

<List dataSource={connections} />  // ✅ Works perfectly
```

### 4. **Consistent Error Messages**
```typescript
// All methods throw meaningful errors
throw new Error(result.error || 'Failed to get connections');
throw new Error(result.error || 'Failed to save connection');
throw new Error(result.error || 'Failed to connect');
```

## 📊 Data Flow Diagram

### Before (Broken)

```
┌─────────────────────────────────────────────────────────────┐
│ Main Process                                                 │
│                                                              │
│  return { success: true, data: [...] }                      │
└───────────────────────────┬──────────────────────────────────┘
                            │
                            ↓ { success: true, data: [...] }
┌─────────────────────────────────────────────────────────────┐
│ Renderer API                                                 │
│                                                              │
│  return window.electronAPI.store.getConnections()           │
└───────────────────────────┬──────────────────────────────────┘
                            │
                            ↓ { success: true, data: [...] } ❌
┌─────────────────────────────────────────────────────────────┐
│ React Component                                              │
│                                                              │
│  <List dataSource={connections} />                          │
│  // connections = { success, data } ❌                       │
│  // List tries to spread non-iterable object ❌              │
└─────────────────────────────────────────────────────────────┘
```

### After (Fixed)

```
┌─────────────────────────────────────────────────────────────┐
│ Main Process                                                 │
│                                                              │
│  return { success: true, data: [...] }                      │
└───────────────────────────┬──────────────────────────────────┘
                            │
                            ↓ { success: true, data: [...] }
┌─────────────────────────────────────────────────────────────┐
│ Renderer API                                                 │
│                                                              │
│  const result = await window.electronAPI.store               │
│      .getConnections();                                      │
│  if (!result.success) throw new Error(result.error);        │
│  return result.data || [];  ← Unwrap here                   │
└───────────────────────────┬──────────────────────────────────┘
                            │
                            ↓ [...] (pure array) ✅
┌─────────────────────────────────────────────────────────────┐
│ React Component                                              │
│                                                              │
│  <List dataSource={connections} />                          │
│  // connections = [...] ✅                                   │
│  // List can spread the array ✅                             │
└─────────────────────────────────────────────────────────────┘
```

## 🚀 Verification

After the fix, the application should:

1. ✅ Start without errors
2. ✅ Display the connection list correctly
3. ✅ Allow adding/editing/deleting connections
4. ✅ Show proper error messages when operations fail
5. ✅ Have type-safe API calls throughout

## 💡 Best Practices for IPC Response Handling

### Pattern: Wrapped Responses

When the main process returns wrapped responses:

```typescript
// Main Process
ipcMain.handle('some:operation', async () => {
    try {
        const result = await doSomething();
        return { success: true, data: result };
    } catch (error) {
        return { success: false, error: error.message };
    }
});
```

### Pattern: Unwrap in Renderer API

Always unwrap in the renderer API layer:

```typescript
// Renderer API
export const api = {
    async someOperation(): Promise<ResultType> {
        const result = await window.electronAPI.some.operation();
        
        // Check success
        if (!result.success) {
            throw new Error(result.error || 'Operation failed');
        }
        
        // Return unwrapped data
        return result.data;
    }
};
```

### Pattern: Clean Component Code

Components work with clean data:

```typescript
// React Component
const MyComponent = () => {
    const [data, setData] = useState([]);
    
    useEffect(() => {
        const loadData = async () => {
            try {
                const result = await api.someOperation();
                setData(result);  // result is clean data, not wrapped
            } catch (error) {
                message.error(error.message);
            }
        };
        loadData();
    }, []);
    
    return <List dataSource={data} />;  // data is always an array
};
```

## 📝 Summary

### Problem
- IPC handlers return wrapped objects: `{ success, data, error }`
- Renderer API was returning these wrapped objects directly
- Components received non-iterable objects instead of arrays
- Ant Design List component failed when trying to spread the object

### Solution
- Updated all API methods to unwrap IPC responses
- Extract `data` field and return clean values
- Throw errors with meaningful messages on failure
- Ensure type safety matches runtime behavior

### Result
- ✅ Components receive clean, type-safe data
- ✅ Proper error handling throughout the application
- ✅ Ant Design components work correctly
- ✅ Better developer experience with clear error messages

## 🎉 Conclusion

The error "Invalid attempt to spread non-iterable instance" is now completely fixed. All IPC responses are properly unwrapped in the API layer, ensuring components receive clean, type-safe data that matches their expectations.