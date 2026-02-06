#!/bin/bash

echo "🚀 Starting Redis Manager..."
echo ""

# Check if node_modules exists
if [ ! -d "node_modules" ]; then
    echo "📦 Installing dependencies..."
    npm install
    echo ""
fi

# Check if dist/main exists and has main.js
if [ ! -d "dist/main" ] || [ ! -f "dist/main/main.js" ]; then
    echo "🔨 Building main process for the first time..."
    npm run build:main
    echo ""
fi

echo "✨ Starting development mode..."
export NODE_ENV=development
npm run dev
