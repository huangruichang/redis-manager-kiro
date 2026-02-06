@echo off
echo 🧹 Cleaning Vite cache and build artifacts...
echo.

REM Stop any running processes
echo Stopping any running dev servers...
taskkill /F /IM node.exe 2>nul
taskkill /F /IM electron.exe 2>nul

REM Clean Vite cache
echo Cleaning Vite cache...
if exist node_modules\.vite (
    rmdir /s /q node_modules\.vite
)

REM Clean dist directory
echo Cleaning dist directory...
if exist dist (
    rmdir /s /q dist
)

REM Clean compiled JS files in src directory
echo Cleaning compiled JS files in src directory...
for /r src %%i in (*.js) do del "%%i" 2>nul
for /r src %%i in (*.js.map) do del "%%i" 2>nul

echo.
echo ✅ Cache cleaned successfully!
echo.
echo 🚀 Rebuilding and starting...
echo.

REM Rebuild main process
call npm run build:main

REM Start dev server
call npm run dev
