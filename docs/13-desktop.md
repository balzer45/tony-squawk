# 13. The desktop app

Tony Squawk can run as an application of its own on Windows, Mac and Linux, in its own window with its own icon. It is the same game, the same saves, and the same local server, so LAN guests still join in a browser exactly as before.

## Starting it

- **Windows:** `Tony Squawk (Windows App).bat`
- **Mac:** `Tony Squawk (Mac App).command`
- **Linux:** `Tony Squawk (Linux App).sh`

The first start downloads the application frame (Electron, about 110 MB) into `runtime/electron`, checked against the fingerprints Electron publishes. Nothing else on the computer is changed. The browser launchers keep working, and both share the saves on disk.

## How it works

- On Windows, Moza wheels can use Moza's official SDK: the first force-feedback connection downloads the SDK and koffi (including its Windows native part) into `runtime/moza`, both checked against pinned fingerprints. The garage says when the ~60 MB Moza download is needed and shows its percentage and megabytes live. The SDK runs in its own process (`desktop/mozaWorker.mjs`), so a slow download or a stubborn DLL cannot freeze the window. `desktop/moza.cjs` calls the plain C bridge (`MOZA_API_C.dll`), and `desktop/preload.cjs` lets the page ask only for force, stop and availability. The effect dies after a second unless driving refreshes it, and the force is stopped when the app closes. If the SDK cannot be used, the ordinary USB path is tried next. PXN has no public SDK and keeps the USB path. Tests: `test/moza.test.mjs`.
- `desktop/main.mjs` is the application. It runs the ordinary updater, starts `server.mjs` inside itself if no game is running yet, and opens one window on it. It has no Node access in the page, and no remote content.
- Closing the window stops the game. A second start focuses the window that is already open.
- Wheels and other USB devices are allowed through the same choice list as in Chrome, so force feedback works the same way. The app's gamepad list has the same 32-button limit as Chrome; `src/input/usb.js` reads the rest straight from the wheel.
- `tools/desktop.mjs` fetches and checks the frame. `--get` only downloads it. Tests: `test/desktop.test.mjs`.

## What it does not do

It is not a different game engine. It does not change physics, saves, LAN or updates, and it does not make a controller readable that the system itself cannot see. The frame is not published with the game; each computer fetches it once.

Tried on this Mac before the Moza bridge was added: the window opens, the game shows and plays in it, and closing the window stops its server. Windows, Linux and the Moza SDK on a real wheel have not been tried yet.

## The Windows installer

`.github/workflows/windows-installer.yml` builds a per-user NSIS installer with electron-builder on a Windows runner. Start it from the repository's Actions tab (**Windows installer → Run workflow**) or with `gh workflow run windows-installer.yml`. The installer lands in the run's artifacts as `TonySquawk-Setup-<version>.exe`.

- It installs under `%LOCALAPPDATA%\Programs` with a Start Menu and desktop shortcut, so there is no `.bat`, no Node and no visible PowerShell.
- three's one addon is kept in `src/vendor/three/` because electron-builder drops `node_modules/**/examples` by default.
- `asar: false` keeps the game as loose files in the installed app folder, which is writable, so the normal in-game updater keeps working; saves stay in the shared saves folder.
- The Moza SDK is still downloaded on demand, never bundled in the installer.
- If loading Moza's DLL or koffi fails, the garage shows links to Microsoft's Visual C++ v14 Redistributable and Moza Pit House. Nothing is checked at startup.
- The `.bat` launchers stay as they are for anyone who prefers them.
- The installer is not code-signed, so Windows SmartScreen may ask for confirmation the first time.

## Debug mode

Start with `--debug` (for example `"C:\Users\<you>\AppData\Local\Programs\Tony Squawk\TonySquawk.exe" --debug`, or `node tools/desktop.mjs --debug` for the .bat app) to open Developer Tools in a separate window and show the menu bar. F12 toggles Developer Tools at any time. The app always writes console errors, load failures and Moza SDK worker errors to `tony-squawk.log` in its logs folder (on Windows `%APPDATA%\tony-squawk\logs`).

Moza's SDK needs 3 seconds after `installMozaSDK` and 500 ms after creating the force effect before `Effect_start`, and a shown window. Moza's SDK starts Pit House itself. A Pit House already running holds the wheel and makes Effect_start abort, so the app closes Pit House before loading the SDK and acquires the wheel before the SDK's fresh copy starts.
