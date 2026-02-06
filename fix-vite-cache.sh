#!/bin/bash

echo "🧹 Cleaning Vite cache and build artifacts..."

# Stop any running processes
echo "Stopping any running dev servers..."
pkill -f "vite" 2>/dev/null || true
pkill -f "electron" 2>/dev/null || true

# Clean Vite cache
echo "Cleaning Vite cache..."
rm -rf node_modules/.vite

# Clean dist directory
echo "Cleaning dist directory..."
rm -rf dist

# Clean compiled JS files in src directory
echo "Cleaning compiled JS files in src directory..."
find src -name "*.js" -type f -delete 2>/dev/null || true
find src -name "*.js.map" -type f -delete 2>/dev/null || true

# Clean Electron cache (optional)
echo "Cleaning Electron cache..."
rm -rf ~/.electron-gyp 2>/dev/null || true

echo ""
echo "✅ Cache cleaned successfully!"
echo ""
echo "🚀 Rebuilding and starting..."
echo ""

# Rebuild main process
npm run build:main

# Start dev server
npm run dev
