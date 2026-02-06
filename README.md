# Redis Manager

A cross-platform Redis management desktop application built with Electron, React, and TypeScript.

## Features

- **Connection Management**: Manage multiple Redis connections (standalone and cluster modes)
- **Data Browser**: Browse, search, and edit Redis keys and values
- **Redis Terminal**: Interactive command-line interface for Redis operations

## Tech Stack

- **Frontend**: React + TypeScript + Ant Design
- **Desktop**: Electron
- **Redis Client**: ioredis
- **State Management**: Zustand
- **Build Tool**: Vite
- **Testing**: Jest + fast-check

## Development

### Prerequisites

- Node.js >= 18
- npm or yarn

### Installation

```bash
npm install
```

**Note**: After installation, if you encounter TypeScript errors related to Jest types, make sure all dependencies are properly installed. The project includes `@types/jest` and `ts-jest` for testing support.

### Run Development Mode

**First time setup**: The project needs to compile the main process before starting Electron.

**Option 1: Quick Start (Recommended for first time)**

macOS/Linux:
```bash
./start.sh
```

Windows:
```cmd
start.bat
```

**Option 2: Manual Start**
```bash
npm run dev
```

This command will:
1. Build the main process (TypeScript → JavaScript)
2. Start the Vite dev server for the renderer process
3. Watch for changes in the main process
4. Launch Electron when ready

**Troubleshooting**: 

If you see "Cannot find module" errors:
- All dependencies are installed: `npm install`
- The `dist/main` directory exists after the first build
- Wait for the TypeScript compilation to complete before Electron starts

If you see "does not provide an export" errors (Vite cache issue):
```bash
# Quick fix - clean Vite cache and restart
./fix-vite-cache.sh  # macOS/Linux
fix-vite-cache.bat   # Windows
```

📖 For more troubleshooting tips, see [TROUBLESHOOTING.md](TROUBLESHOOTING.md) or [QUICK_FIX_VITE.md](QUICK_FIX_VITE.md)

### Build

```bash
npm run build
npm run package
```

### Testing

```bash
npm test
npm run test:watch
```

### Code Quality

```bash
npm run lint
npm run format
```

## Project Structure

```
redis-manager-kiro/
├── src/
│   ├── main/              # Electron main process
│   │   ├── main.ts        # Main entry point
│   │   ├── preload.ts     # Preload script
│   │   ├── services/      # Business logic services
│   │   └── store/         # Data persistence
│   ├── renderer/          # React renderer process
│   │   ├── components/    # React components
│   │   ├── pages/         # Page components
│   │   ├── store/         # State management
│   │   └── utils/         # Utility functions
│   └── types/             # TypeScript type definitions
├── dist/                  # Build output
├── release/               # Packaged applications
└── .kiro/                 # Project specifications
```

## License

MIT
