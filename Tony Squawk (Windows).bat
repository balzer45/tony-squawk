@echo off
rem Double-click to play Tony Squawk on Windows. Keep this file in the game folder. Without Node.js 22 or newer it fetches its own copy.
setlocal
title Tony Squawk
cd /d "%~dp0"
set "NODE=node"
call :good && goto play
set "NODE=%ProgramFiles%\nodejs\node.exe"
call :good && goto play
set "NODE=%LOCALAPPDATA%\Programs\nodejs\node.exe"
call :good && goto play
set "NODE=%~dp0runtime\node.exe"
call :good && goto play
echo Getting Node.js, which the game runs on. About 80 MB, only this once.
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0get-node.ps1"
call :good && goto play
echo.
echo Tony Squawk needs Node.js 22 or newer, and could not get it by itself.
echo Try again, or install it from https://nodejs.org
pause
exit /b 1
:play
"%NODE%" launch.mjs
if errorlevel 1 pause
exit /b
:good
"%NODE%" -e "process.exit(parseInt(process.versions.node) >= 22 ? 0 : 1)" >nul 2>nul
exit /b %errorlevel%
