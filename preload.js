
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
  saveData: (table, items) => ipcRenderer.invoke('db-save', { table, items }),
  loadData: (table) => ipcRenderer.invoke('db-load', table),
  saveSettings: (settings) => ipcRenderer.invoke('save-settings', settings),
  loadSettings: () => ipcRenderer.invoke('load-settings')
});
