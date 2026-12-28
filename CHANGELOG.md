# Changelog

What changed for the player in each version. Small fixes bump the last number; new features bump the middle one.

## 0.155.1
- Moza force feedback works on Windows: the game closes MOZA Pit House before loading Moza's SDK (the SDK starts Pit House itself, and an old copy holds the wheel), waits while the SDK sets up, uses full gain and a long duration, and drives the wheel continuously.
- Bug fixes from 0.155.0 and the Windows installer fix are included.

## 0.155.0
- Fixed the Moza SDK crash on Windows: the window handle is passed as a number instead of bytes.
- Moza worker exits and errors are written to the log.

## 0.154.0
- Moza's support files unpack with Windows' built-in tar instead of slow PowerShell Expand-Archive.
- The command-line downloader shows progress.
- Moza SDK errors are written to `tony-squawk.log`.

## 0.153.0
- Fixed the Windows installer opening a blank purple window: the game's only three.js addon now lives in `src/vendor` so the installer keeps it.

## 0.152.0
- Added debug mode: `--debug`, F12 for DevTools, and a log file at `%APPDATA%\tony-squawk\logs\tony-squawk.log`.

## 0.151.0
- Added a proper per-user Windows installer built by GitHub Actions, keeping game files loose so the updater still works.
- Shows links to Microsoft's VC++ redistributable or Moza Pit House only if loading the Moza files fails.

## 0.150.0
- Fixed the Moza download on Windows failing with "chunk.copy is not a function".

## 0.149.0
- The garage announces the Moza download and shows live percentages and megabytes.

## 0.148.0
- Added koffi's separate Windows native module to the Moza download.

## 0.147.0
- Moza support runs in a separate process so downloads and DLL calls cannot freeze the game window.

## 0.146.0
- Added Moza's official SDK force feedback for Windows, downloaded on first connect, with the generic USB path as fallback.

## 0.145.0
- One refused USB interface no longer makes the whole wheel fail; the force interface is tried first.

## 0.144.0
- Wheel setup ignores jittery axes, pedals are read steadily, and PL and R are read directly from USB reports past the 32-button limit.

## 0.143.0
- Added the Electron desktop app for Windows, macOS and Linux.

## 0.142.0
- Wheel fixes: Windows PID selector order, full-lock calibration, steering range, and a live button readout.
