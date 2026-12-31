// The only things the game page can reach in the desktop app: Moza force feedback and the native CSV file picker, by asking the main process. No Node, no arbitrary files.
const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('rimInput', {
  listen: fn => { ipcRenderer.on('rim-state', (_, state) => fn(state)); },
  level: (force, time) => ipcRenderer.send('rim-level', force, time),
});
contextBridge.exposeInMainWorld('mozaWheel', {
  available: () => ipcRenderer.invoke('tony-moza-available'),
  progress: () => ipcRenderer.invoke('tony-moza-progress'),
  error: () => ipcRenderer.invoke('tony-moza-error'),
  force: (f, now) => ipcRenderer.send('tony-moza-force', f, now),
  stop: () => ipcRenderer.send('tony-moza-stop'),
});
contextBridge.exposeInMainWorld('tonyDesktop', {
  pickCSV: () => ipcRenderer.invoke('tony-pick-csv'),
  saveCSV: (text, name) => ipcRenderer.invoke('tony-save-csv', text, name),
  setFullscreen: (on) => ipcRenderer.send('tony-set-fullscreen', !!on),
});
