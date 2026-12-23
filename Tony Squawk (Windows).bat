@echo off
rem Double-click to play Tony Squawk on Windows. Keep this file in the game folder.
setlocal
title Tony Squawk
cd /d "%~dp0"
set "NODE=node"
where node >nul 2>nul && goto play
if exist "%ProgramFiles%\nodejs\node.exe" set "NODE=%ProgramFiles%\nodejs\node.exe" & goto play
if exist "%LOCALAPPDATA%\Programs\nodejs\node.exe" set "NODE=%LOCALAPPDATA%\Programs\nodejs\node.exe" & goto play
echo Tony Squawk needs Node.js, which is free. Get the LTS version from https://nodejs.org
echo Install it, then double-click this file again.
pause
exit /b 1
:play
"%NODE%" launch.mjs
if errorlevel 1 pause
