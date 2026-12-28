// The only thing the game page can reach in the desktop app: Moza force feedback, by asking the main process. No Node, no files, no arbitrary calls.
const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('mozaWheel', {
  available: () => ipcRenderer.invoke('tony-moza-available'),
  progress: () => ipcRenderer.invoke('tony-moza-progress'),
  error: () => ipcRenderer.invoke('tony-moza-error'),
  force: (f, now) => ipcRenderer.send('tony-moza-force', f, now),
  stop: () => ipcRenderer.send('tony-moza-stop'),
});
