@echo off
echo 🚀 Starting Redis Manager...
echo.

REM Check if node_modules exists
if not exist "node_modules" (
    echo 📦 Installing dependencies...
    call npm install
    echo.
)

REM Check if dist/main exists and has main.js
if not exist "dist\main" (
    echo 🔨 Building main process for the first time...
    call npm run build:main
    echo.
) else if not exist "dist\main\main.js" (
    echo 🔨 Building main process for the first time...
    call npm run build:main
    echo.
)

echo ✨ Starting development mode...
set NODE_ENV=development
call npm run dev