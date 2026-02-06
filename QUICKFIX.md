# Quick Fix Guide

## Issue 1: Electron Security Warning (CSP) or Blank Window

If you see these errors:
```
Electron Security Warning (Insecure Content-Security-Policy)
Not allowed to load local resource: file:///path/to/dist/renderer/index.html
```

**Quick Fix**:
```bash
# Clean and rebuild
rm -rf dist
npm run build:main

# Restart using the start script
./start.sh  # macOS/Linux
# or
start.bat   # Windows
```

**What was fixed**:
- Added `NODE_ENV=development` to the start scripts
- Added Content Security Policy configuration in main.ts
- Improved development mode detection

---

## Issue 2: TypeScript error: "File is not under 'rootDir'"

If you see this error:
```
error TS6059: File '/path/to/src/types/connection.types.ts' is not under 'rootDir' '/path/to/src/main'
```

**Cause**: The `rootDir` was set to `src/main`, but the code imports files from `src/types` which is outside of `rootDir`.

**Solution**: This has been fixed in `tsconfig.main.json`:
```json
{
  "compilerOptions": {
    "outDir": "dist",
    "rootDir": "src"  // Changed from "src/main" to "src"
  },
  "include": [
    "src/main/**/*",
    "src/types/**/*"  // Added types directory
  ]
}
```

**Quick Fix**:
```bash
# Clean and rebuild
rm -rf dist
npm run build:main

# Restart development mode
npm run dev
```

---

## Issue 3: Electron Not Starting

If you ran `npm run dev` but Electron didn't start, follow these steps:

### Step 1: Clean and rebuild

```bash
# Remove the dist folder
rm -rf dist

# Rebuild the main process
npm run build:main

# Verify the file is in the correct location
ls -la dist/main/main.js
```

### Step 2: Start development mode

**Option A: Use the quick start script (Recommended)**
```bash
# macOS/Linux
./start.sh

# Windows
start.bat
```

**Option B: Manual start**
```bash
npm run dev
```

## What was fixed?

### CSP and Development Mode Detection

1. **Added NODE_ENV environment variable**: The start scripts now properly set `NODE_ENV=development`
2. **Content Security Policy**: Added CSP configuration in main.ts to allow development tools
3. **Better dev mode detection**: Uses both `NODE_ENV` and `app.isPackaged` to detect development mode

### TypeScript Configuration

The TypeScript compiler now correctly handles imports from both `src/main` and `src/types`:
- `src/main/main.ts` → `dist/main/main.js` ✅
- `src/types/connection.types.ts` → `dist/types/connection.types.js` ✅

### Proper include paths

The `tsconfig.main.json` now includes both directories:
```json
{
  "include": [
    "src/main/**/*",
    "src/types/**/*"
  ]
}
```

---

## Verify it's working

After starting, you should see:
1. ✅ TypeScript compilation completes without errors
2. ✅ Vite dev server starts on http://localhost:3000
3. ✅ Electron window opens with content (not blank)
4. ✅ No CSP warnings in the console
5. ✅ No "Cannot find module" or "not under rootDir" errors

## Still not working?

See the full [TROUBLESHOOTING.md](TROUBLESHOOTING.md) guide for more solutions.
