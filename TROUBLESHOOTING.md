# Troubleshooting Guide

## Common Issues and Solutions

### 1. "Cannot find module '/path/to/dist/main/main.js'"

**Problem**: Electron cannot find the compiled main process file.

**Solution**:
```bash
# Build the main process first
npm run build:main

# Then start development mode
npm run dev
```

Or use the quick start script:
```bash
# macOS/Linux
./start.sh

# Windows
start.bat
```

**Why this happens**: 
- The main process TypeScript files need to be compiled to JavaScript before Electron can run
- The `dist/main` directory is created during the first build
- The development script now automatically builds before starting

---

### 2. Electron Security Warning (CSP) or "Not allowed to load local resource"

**Problem**: 
```
Electron Security Warning (Insecure Content-Security-Policy)
Not allowed to load local resource: file:///path/to/dist/renderer/index.html
```

**Cause**: 
1. The `NODE_ENV` environment variable is not set, so Electron doesn't know it's in development mode
2. Missing Content Security Policy configuration

**Solution**: This has been fixed in the code:

1. **package.json** now sets `NODE_ENV=development`:
```json
{
  "scripts": {
    "start:electron": "cross-env NODE_ENV=development electron . --no-sandbox"
  }
}
```

2. **main.ts** now includes CSP configuration and better dev mode detection:
```typescript
const isDev = process.env.NODE_ENV === 'development' || !app.isPackaged;

mainWindow.webContents.session.webRequest.onHeadersReceived((details, callback) => {
    callback({
        responseHeaders: {
            ...details.responseHeaders,
            'Content-Security-Policy': [
                isDev
                    ? "default-src 'self' 'unsafe-inline' 'unsafe-eval' http://localhost:* ws://localhost:*"
                    : "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'",
            ],
        },
    });
});
```

**To apply the fix**:
```bash
# Clean and rebuild
rm -rf dist
npm run build:main

# Restart development mode
npm run dev
# or
./start.sh
```

---

### 3. TypeScript error: "File is not under 'rootDir'"

**Problem**: 
```
error TS6059: File '/path/to/src/types/connection.types.ts' is not under 'rootDir' '/path/to/src/main'
```

**Cause**: The `rootDir` in `tsconfig.main.json` is set to `src/main`, but the code imports files from `src/types` which is outside of the rootDir.

**Solution**: Update `tsconfig.main.json`:

```json
{
  "compilerOptions": {
    "outDir": "dist",
    "rootDir": "src"  // Changed from "src/main" to "src"
  },
  "include": [
    "src/main/**/*",
    "src/types/**/*"  // Added to include shared types
  ]
}
```

This allows TypeScript to compile files from both `src/main` and `src/types` while maintaining the correct output structure:
- `src/main/main.ts` → `dist/main/main.js`
- `src/types/connection.types.ts` → `dist/types/connection.types.js`

After making this change:
```bash
rm -rf dist
npm run build:main
```

---

### 4. Electron doesn't start after running `npm run dev`

**Problem**: The development command runs but Electron window never appears.

**Possible causes and solutions**:

**A. Wrong directory structure in dist folder**

Check if `main.js` is in the wrong location:
```bash
# Check the file location
find dist -name "main.js"
```

If you see `dist/main/main/main.js` instead of `dist/main/main.js`, the TypeScript compiler is preserving the source directory structure.

**Solution**:
```bash
# Clean the dist folder
rm -rf dist

# Rebuild with the correct configuration
npm run build:main

# Start development mode
npm run dev
```

The `tsconfig.main.json` should have `rootDir` set to `src/main`:
```json
{
  "compilerOptions": {
    "outDir": "dist/main",
    "rootDir": "src/main"
  }
}
```

**B. wait-on is waiting indefinitely**

The `start:electron` script uses `wait-on` to wait for `dist/main/main.js`. If the file is in the wrong location, it will wait forever.

**Solution**: Use the quick start script which handles this automatically:
```bash
./start.sh  # macOS/Linux
start.bat   # Windows
```

---

### 5. TypeScript errors about Jest types (describe, it, expect)

**Problem**: TypeScript cannot find Jest type definitions.

**Solution**:
```bash
# Install all dependencies including @types/jest
npm install
```

**Why this happens**: 
- The project uses Jest for testing
- TypeScript needs `@types/jest` to recognize Jest globals
- This package is now included in `devDependencies`

---

### 6. "Module not found" errors in the renderer process

**Problem**: Import errors in React components.

**Solution**:
```bash
# Clear cache and reinstall
rm -rf node_modules package-lock.json
npm install

# Restart development mode
npm run dev
```

---

### 7. Electron window is blank or shows errors

**Problem**: The renderer process failed to load.

**Solution**:
1. Check the browser console in Electron (View → Toggle Developer Tools)
2. Make sure Vite dev server is running (should see output on port 3000)
3. Restart the development mode:
   ```bash
   npm run dev
   ```

---

### 8. Hot reload not working

**Problem**: Changes to code don't reflect in the running application.

**Solution**:
- **Renderer process**: Vite hot reload should work automatically. If not, refresh the Electron window (Cmd+R / Ctrl+R)
- **Main process**: You need to restart Electron. The watch mode will recompile, but you need to close and restart the app

---

### 9. Port 3000 already in use

**Problem**: Another application is using port 3000.

**Solution**:
```bash
# Find and kill the process using port 3000
# macOS/Linux
lsof -ti:3000 | xargs kill -9

# Windows
netstat -ano | findstr :3000
taskkill /PID <PID> /F
```

Or change the port in `vite.config.ts`:
```typescript
server: {
    port: 3001, // Change to any available port
}
```

---

### 10. Build fails with TypeScript errors

**Problem**: TypeScript compilation errors during build.

**Solution**:
```bash
# Check for errors
npm run lint

# Fix formatting
npm run format

# Check TypeScript compilation
npx tsc --noEmit
```

---

### 11. "The requested module does not provide an export named 'ConnectionMode'"

**Problem**: 
```
Uncaught SyntaxError: The requested module '/@fs/.../src/types/connection.types.js' 
does not provide an export named 'ConnectionMode'
```

**Cause**: 
- TypeScript `enum` types are compiled to JavaScript objects at runtime
- In Vite's development mode, `.ts` files are transformed on-the-fly
- The import path gets converted to `.js`, but the enum exports may not be properly handled

**Solution**: This has been fixed by converting enums to const objects:

**Before** (using enum):
```typescript
export enum ConnectionMode {
    STANDALONE = 'standalone',
    CLUSTER = 'cluster',
}
```

**After** (using const object):
```typescript
export const ConnectionMode = {
    STANDALONE: 'standalone',
    CLUSTER: 'cluster',
} as const;

export type ConnectionMode = (typeof ConnectionMode)[keyof typeof ConnectionMode];
```

**Benefits of this approach**:
- ✅ Works seamlessly with Vite's dev mode
- ✅ Better tree-shaking in production builds
- ✅ More idiomatic modern TypeScript
- ✅ Same type safety as enums
- ✅ Can still use like: `ConnectionMode.STANDALONE`

**To apply the fix**:

**Option 1: Quick Fix (Recommended)**

Use the cache cleaning script:

macOS/Linux:
```bash
./fix-vite-cache.sh
```

Windows:
```cmd
fix-vite-cache.bat
```

This script will:
- Stop all running dev servers
- Clean Vite cache (`node_modules/.vite`)
- Clean build output (`dist/`)
- Rebuild and restart the dev server

**Option 2: Manual Fix**

```bash
# 1. Stop the current dev server (Ctrl+C)

# 2. Clean Vite cache
rm -rf node_modules/.vite

# 3. Clean dist directory
rm -rf dist

# 4. Rebuild main process
npm run build:main

# 5. Restart dev server
npm run dev
```

**Why cleaning cache is necessary**:
- Vite caches transformed modules in `node_modules/.vite`
- When you change from `enum` to `const`, the old cached version may still be used
- Cleaning the cache forces Vite to re-transform all modules

---

### 12. Ant Design Static API Warning

**Problem**:
```
Warning: [antd: message] Static function can not consume context like dynamic theme. 
Please use 'App' component instead.
```

**Cause**: Using static methods like `message.success()` directly without the `App` component context.

**Solution**: This has been fixed in the code. The application now uses the `App` component and `App.useApp()` hook:

1. **Root component** (`src/renderer/App.tsx`) wraps everything with `<App>`:
```typescript
import { App as AntApp } from 'antd';

const App: React.FC = () => {
    return (
        <AntApp>
            {/* Your app content */}
        </AntApp>
    );
};
```

2. **Child components** use `App.useApp()` hook:
```typescript
import { App } from 'antd';

export const MyComponent: React.FC = () => {
    const { message } = App.useApp();
    
    // Now you can use message without warnings
    message.success('Success!');
};
```

**Benefits**:
- ✅ No warnings in console
- ✅ Supports dynamic theme
- ✅ Better TypeScript support
- ✅ Follows Ant Design 5.x best practices

**Note**: This warning only appears in development mode and doesn't affect functionality. However, using the `App` component is the recommended approach.

📖 For more details, see [FIX_ANTD_STATIC_API.md](FIX_ANTD_STATIC_API.md)

---

### 13. "Cannot read properties of undefined (reading 'invoke')"

**Problem**:
```
Cannot read properties of undefined (reading 'invoke')
```

**Cause**: 
- The renderer process is trying to access `window.electron.invoke()`, but the preload script exposes the API as `window.electronAPI`
- This is a mismatch between the API name exposed by the preload script and the name used in the renderer code

**Root Cause**:
1. **Preload script** (`src/main/preload.ts`) exposes: `window.electronAPI`
2. **Type definition** (`src/types/global.d.ts`) declares: `window.electronAPI`
3. **But the code** was using: `window.electron.invoke()` ❌

**Solution**: This has been fixed in `src/renderer/api/connectionApi.ts`:

**Before** (incorrect):
```typescript
async getAllConnections(): Promise<ConnectionConfig[]> {
    return window.electron.invoke('connection:getAll');  // ❌ window.electron is undefined
}
```

**After** (correct):
```typescript
async getAllConnections(): Promise<ConnectionConfig[]> {
    return window.electronAPI.store.getConnections();  // ✅ Uses the correct API
}
```

**Key Changes**:
1. Changed from `window.electron.invoke()` to `window.electronAPI`
2. Used the structured API provided by preload script:
   - `window.electronAPI.connection.*` - Connection management
   - `window.electronAPI.store.*` - Connection store operations
   - `window.electronAPI.dataBrowser.*` - Data browser operations
   - `window.electronAPI.terminal.*` - Terminal operations

**Benefits**:
- ✅ Type-safe API calls with full TypeScript support
- ✅ Better code organization with structured API
- ✅ No runtime errors from undefined objects
- ✅ Consistent with Electron security best practices

**To verify the fix**:
```bash
# Restart the development server
npm run dev
```

The error should no longer appear, and all IPC communication should work correctly.

**Understanding the Electron IPC Architecture**:

```
┌─────────────────────────────────────────────────────────────┐
│ Renderer Process (React App)                                │
│                                                              │
│  window.electronAPI.connection.test(config)                 │
│                           ↓                                  │
└───────────────────────────┼──────────────────────────────────┘
                            │
┌───────────────────────────┼──────────────────────────────────┐
│ Preload Script            ↓                                  │
│                                                              │
│  contextBridge.exposeInMainWorld('electronAPI', {           │
│      connection: {                                           │
│          test: (config) => ipcRenderer.invoke(...)          │
│      }                                                       │
│  })                       ↓                                  │
└───────────────────────────┼──────────────────────────────────┘
                            │
┌───────────────────────────┼──────────────────────────────────┐
│ Main Process              ↓                                  │
│                                                              │
│  ipcMain.handle('connection:test', async (event, config) => │
│      // Handle the request                                   │
│  })                                                          │
└─────────────────────────────────────────────────────────────┘
```

**Important Notes**:
- The preload script acts as a secure bridge between renderer and main process
- `contextBridge` ensures only explicitly exposed APIs are available
- Never use `nodeIntegration: true` - it's a security risk
- Always use `contextIsolation: true` with a preload script

---

### 14. "Invalid attempt to spread non-iterable instance" in Ant Design List

**Problem**:
```
Uncaught TypeError: Invalid attempt to spread non-iterable instance.
In order to be iterable, non-array objects must have a [Symbol.iterator]() method.
    at InternalList (antd.js:69069:25)
```

**Cause**: 
The Ant Design `List` component's `dataSource` prop is receiving a non-array value. This happens when the IPC handler returns a wrapped response object `{ success: true, data: [...] }`, but the renderer code doesn't extract the `data` field.

**Root Cause**:
1. **Main Process** IPC handlers return:
   ```typescript
   return { success: true, data: connections };  // Wrapped response
   ```

2. **Renderer Process** API was directly returning this object:
   ```typescript
   return window.electronAPI.store.getConnections();  // Returns { success, data }
   ```

3. **Component** receives the wrapped object instead of the array:
   ```typescript
   <List dataSource={connections} />  // connections = { success, data } ❌
   ```

**Solution**: This has been fixed in `src/renderer/api/connectionApi.ts`:

**Before** (incorrect):
```typescript
async getAllConnections(): Promise<ConnectionConfig[]> {
    return window.electronAPI.store.getConnections();  // ❌ Returns wrapped object
}
```

**After** (correct):
```typescript
async getAllConnections(): Promise<ConnectionConfig[]> {
    const result = await window.electronAPI.store.getConnections();
    if (!result.success) {
        throw new Error(result.error || 'Failed to get connections');
    }
    return result.data || [];  // ✅ Extract and return the array
}
```

**All Fixed Methods**:
- `getAllConnections()` - Extracts `data` array
- `saveConnection()` - Extracts `data` and handles errors
- `updateConnection()` - Handles success/error response
- `deleteConnection()` - Handles success/error response
- `connect()` - Handles success/error response
- `disconnect()` - Handles success/error response
- `getLastActive()` - Extracts `data` with null fallback

**Benefits**:
- ✅ Proper error handling with meaningful error messages
- ✅ Type-safe array returns for List components
- ✅ Consistent API response handling
- ✅ Graceful fallbacks for missing data

**To verify the fix**:
```bash
# Restart the development server
npm run dev
```

The List component should now render correctly with the connections array.

**Understanding the Response Flow**:

```
┌─────────────────────────────────────────────────────────────┐
│ Main Process (IPC Handler)                                  │
│                                                              │
│  ipcMain.handle('store:getConnections', () => {            │
│      const connections = store.getConnections();            │
│      return { success: true, data: connections };  ← Wrapped│
│  });                                                         │
└───────────────────────────┬──────────────────────────────────┘
                            │
                            ↓ { success: true, data: [...] }
┌─────────────────────────────────────────────────────────────┐
│ Renderer API (connectionApi.ts)                             │
│                                                              │
│  const result = await window.electronAPI.store              │
│      .getConnections();                                      │
│  if (!result.success) throw new Error(result.error);        │
│  return result.data || [];  ← Extract array                 │
└───────────────────────────┬──────────────────────────────────┘
                            │
                            ↓ [...] (pure array)
┌─────────────────────────────────────────────────────────────┐
│ React Component                                              │
│                                                              │
│  const connections = await connectionApi                     │
│      .getAllConnections();                                   │
│  <List dataSource={connections} />  ← Receives array ✅      │
└─────────────────────────────────────────────────────────────┘
```

**Best Practice for IPC Response Handling**:

When main process returns wrapped responses:
```typescript
// Main Process
return { success: true, data: result };
return { success: false, error: 'Error message' };
```

Always unwrap in the renderer API:
```typescript
// Renderer API
const result = await window.electronAPI.someMethod();
if (!result.success) {
    throw new Error(result.error || 'Operation failed');
}
return result.data;
```

This ensures:
- Components receive clean data types
- Errors are properly propagated
- Type safety is maintained
- Code is easier to test

---

### 15. Can Still Edit Redis Content After Disconnecting

**Problem**: 
After connecting to Redis and opening the Data Browser, if you disconnect from the server, you can still edit, rename, delete keys, or the Save button is still clickable in edit mode.

**Cause**: 
The UI doesn't properly disable editing controls when the connection is lost, or doesn't exit edit mode automatically when disconnected.

**Solution**: This has been fixed with multi-layer protection:

**1. Frontend UI Protection** (`KeyViewer.tsx`):
- All action buttons (Edit, Rename, TTL, Delete) are disabled when `connected=false`
- Save button is disabled in edit mode when connection is lost
- A red "Disconnected" tag appears in the key viewer header
- Edit mode is automatically cancelled when connection is lost
- Rename and TTL modals are automatically closed when disconnected

**2. Page-Level Monitoring** (`DataBrowserPage.tsx`):
- Monitors connection status changes via `connectionStatus?.status`
- Automatically resets state when disconnected
- Displays warning message: "Disconnected from Redis server"
- Passes connection status to child components

**3. Backend Validation** (`dataBrowserHandlers.ts`):
- All IPC handlers check connection status before operations
- Returns error: "Not connected to Redis" if client is null
- This is the last line of defense against any bypass attempts

**How It Works**:

```typescript
// KeyViewer.tsx - Auto-exit edit mode on disconnect
React.useEffect(() => {
    if (!connected) {
        if (editing) {
            setEditing(false);
            setEditedValue(null);
            message.warning('Connection lost. Edit mode cancelled.');
        }
        if (renameModalVisible) {
            setRenameModalVisible(false);
            message.warning('Connection lost. Rename cancelled.');
        }
        if (ttlModalVisible) {
            setTTLModalVisible(false);
            message.warning('Connection lost. TTL update cancelled.');
        }
    }
}, [connected, editing, renameModalVisible, ttlModalVisible]);

// Disable buttons when not connected
<Button 
    icon={<EditOutlined />} 
    onClick={handleEdit}
    disabled={!connected}  // ← Disabled when disconnected
>
    Edit
</Button>
```

**User Experience**:

**When Connected**:
- ✅ All buttons are enabled
- ✅ Can edit, delete, rename keys
- ✅ Normal operation

**When Disconnected**:
- 🚫 All action buttons are disabled (grayed out)
- 🔴 Red "Disconnected" tag appears
- ⚠️ Warning message is displayed
- 🛡️ Backend rejects all operations

**When Connection is Lost During Editing**:
- 🔄 Edit mode is automatically cancelled
- 💾 Unsaved changes are discarded
- ⚠️ Warning message: "Connection lost. Edit mode cancelled."
- 🔒 All modals are automatically closed

**To verify the fix**:

1. Connect to Redis and open Data Browser
2. Select a key and click "Edit"
3. Go back to Connection page and click "Disconnect"
4. Return to Data Browser
5. Verify:
   - ✅ Edit mode should be cancelled
   - ✅ All buttons should be disabled
   - ✅ "Disconnected" tag should appear
   - ✅ Warning message should be displayed

**Testing**:

See [docs/TEST_CONNECTION_DISCONNECT.md](docs/TEST_CONNECTION_DISCONNECT.md) for detailed test cases.

**Related Documentation**:
- [docs/CONNECTION_STATE_PROTECTION.md](docs/CONNECTION_STATE_PROTECTION.md) - Detailed architecture
- [docs/TEST_CONNECTION_DISCONNECT.md](docs/TEST_CONNECTION_DISCONNECT.md) - Test cases

---

## Getting Help

If you encounter issues not covered here:

1. Check the [GitHub Issues](https://github.com/your-repo/redis-manager/issues)
2. Review the error messages carefully
3. Check the Electron and Vite documentation
4. Make sure all dependencies are up to date: `npm update`

## Development Tips

### Clean Build
```bash
# Remove all build artifacts
rm -rf dist node_modules package-lock.json

# Fresh install
npm install

# Build from scratch
npm run build
```

### Debug Mode
```bash
# Run Electron with debugging enabled
npm run dev

# Then in Electron:
# - Main process: View → Toggle Developer Tools
# - Renderer process: Already has DevTools open
```

### Testing
```bash
# Run all tests
npm test

# Watch mode for development
npm run test:watch

# Run specific test file
npm test -- crypto.test.ts
```
