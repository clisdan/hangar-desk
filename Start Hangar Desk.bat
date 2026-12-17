@echo off
title Hangar Desk
cd /d "%~dp0"

where node >nul 2>nul
if errorlevel 1 (
  echo Hangar Desk needs Node.js, which is not installed on this computer.
  echo.
  echo 1. Your browser will open the Node.js download page.
  echo 2. Download and run the Windows installer ^(LTS, version 22 or later^).
  echo 3. When it finishes, double-click Start Hangar Desk again.
  echo.
  start "" "https://nodejs.org/en/download"
  pause
  exit /b 1
)

node -e "process.exit(Number(process.versions.node.split('.')[0]) >= 22 ? 0 : 1)"
if errorlevel 1 (
  echo Hangar Desk needs Node.js 22 or later. This computer has this version:
  node --version
  echo.
  echo Your browser will open the Node.js download page. Install the LTS version,
  echo then double-click Start Hangar Desk again.
  echo.
  start "" "https://nodejs.org/en/download"
  pause
  exit /b 1
)

node launch.cjs
echo.
echo Hangar Desk has stopped.
pause
