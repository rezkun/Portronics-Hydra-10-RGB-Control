/**
 * src/main/preload.js - minimal, safe bridge for file dialogs + app/window info.
 * No nodeIntegration exposed to the renderer.
 */
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('hydraApp', {
  exportProfile: (payload) => ipcRenderer.invoke('profile:export', payload),
  importProfile: () => ipcRenderer.invoke('profile:import'),
  version: () => ipcRenderer.invoke('app:version'),
  platform: process.platform,
  minimize: () => ipcRenderer.invoke('window:minimize'),
  maximize: () => ipcRenderer.invoke('window:maximize'),
  close: () => ipcRenderer.invoke('window:close'),
  isMaximized: () => ipcRenderer.invoke('window:isMaximized'),
});
