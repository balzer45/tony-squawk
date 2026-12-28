# 13. The desktop app

Tony Squawk can run as an application of its own on Windows, Mac and Linux, in its own window with its own icon. It is the same game, the same saves, and the same local server, so LAN guests still join in a browser exactly as before.

## Starting it

- **Windows:** `Tony Squawk (Windows App).bat`
- **Mac:** `Tony Squawk (Mac App).command`
- **Linux:** `Tony Squawk (Linux App).sh`

The first start downloads the application frame (Electron, about 110 MB) into `runtime/electron`, checked against the fingerprints Electron publishes. Nothing else on the computer is changed. The browser launchers keep working, and both share the saves on disk.

## How it works

- `desktop/main.mjs` is the application. It runs the ordinary updater, starts `server.mjs` inside itself if no game is running yet, and opens one window on it. It has no Node access in the page, and no remote content.
- Closing the window stops the game. A second start focuses the window that is already open.
- Wheels and other USB devices are allowed through the same choice list as in Chrome, so force feedback works the same way. The app's gamepad list has the same 32-button limit as Chrome; `src/input/usb.js` reads the rest straight from the wheel.
- `tools/desktop.mjs` fetches and checks the frame. `--get` only downloads it. Tests: `test/desktop.test.mjs`.

## What it does not do

It is not a different game engine. It does not change physics, saves, LAN or updates, and it does not make a controller readable that the system itself cannot see. The frame is not published with the game; each computer fetches it once.

Tried on this Mac: the window opens, the game shows and plays in it, and closing the window stops its server. Windows and Linux have not been tried yet.
