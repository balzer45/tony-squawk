@echo off
rem Tony Squawk as an application of its own. The first time, it downloads the application frame (about 110 MB).
setlocal
title Tony Squawk
cd /d "%~dp0"
set "NODE=node"
call :good && goto play
set "NODE=%ProgramFiles%\nodejs\node.exe"
call :good && goto play
set "NODE=%~dp0runtime\node.exe"
call :good && goto play
echo Getting Node.js, which the game runs on.
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0get-node.ps1"
call :good && goto play
echo Tony Squawk needs Node.js 22 or newer. Try again, or install it from https://nodejs.org
pause
exit /b 1
:play
"%NODE%" tools/desktop.mjs
if errorlevel 1 pause
exit /b
:good
"%NODE%" -e "process.exit(parseInt(process.versions.node) >= 22 ? 0 : 1)" >nul 2>nul
exit /b %errorlevel%
