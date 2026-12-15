/**
 * src/main/main.js - Electron main process
 * - Creates the window
 * - Grants WebHID permissions ONLY to verified Hydra devices (SinoWealth/Compx)
 * - Provides safe file dialogs for profile import/export via IPC
 */
const { app, BrowserWindow, ipcMain, dialog, session, Tray, Menu, nativeImage } = require('electron');
const path = require('path');
const fs = require('fs');

let tray = null;
let isQuitting = false;

// Keyboards are on Chromium's HID blocklist; lift it so the vendor RGB interface is accessible.
app.commandLine.appendSwitch('disable-hid-blocklist');

const ALLOWED_VIDS = new Set([0x258A, 0x3554]); // SinoWealth wired, Compx 2.4GHz receiver

function createWindow() {
  const win = new BrowserWindow({
    width: 1400,
    height: 900,
    minWidth: 1100,
    minHeight: 720,
    backgroundColor: '#f3f3f1',
    title: 'Hydra 10 RGB Controller',
    autoHideMenuBar: true,
    frame: false,
    show: false,
    skipTaskbar: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false, // needed for preload IPC in this simple setup
      backgroundThrottling: false, // keep RGB effect loop running when unfocused/minimized
    },
  });

  win.once('ready-to-show', () => win.show());

  // Keep app running when window is closed so the selected RGB effect remains active.
  win.on('close', (e) => {
    if (!isQuitting) {
      e.preventDefault();
      win.hide();
    }
  });

  // WebHID permission handling (mirrors Electron docs + reference project)
  const ses = win.webContents.session;

  ses.setPermissionCheckHandler((webContents, permission) => {
    if (permission === 'hid') return true;
    return false;
  });

  ses.setDevicePermissionHandler((details) => {
    if (details.deviceType !== 'hid') return false;
    return ALLOWED_VIDS.has(details.device.vendorId);
  });

  // Let Electron show its built-in HID chooser (no select-hid-device handler).
  // This keeps device selection explicit and user-driven.

  win.webContents.on('console-message', (_e, level, message) => {
    console.log(`[renderer:${level}] ${message}`);
  });

  win.loadFile(path.join(__dirname, '..', 'renderer', 'index.html'));
  return win;
}

// Window controls (frameless window)
ipcMain.handle('window:minimize', () => { const w = BrowserWindow.getFocusedWindow(); if (w) w.minimize(); });
ipcMain.handle('window:maximize', () => {
  const w = BrowserWindow.getFocusedWindow();
  if (!w) return;
  if (w.isMaximized()) w.unmaximize(); else w.maximize();
});
ipcMain.handle('window:close', () => { const w = BrowserWindow.getFocusedWindow(); if (w) w.close(); });
ipcMain.handle('window:isMaximized', () => { const w = BrowserWindow.getFocusedWindow(); return w ? w.isMaximized() : false; });

// Safe profile export/import (user-driven dialogs, no arbitrary writes without consent)
ipcMain.handle('profile:export', async (_event, { suggestedName, data }) => {
  const win = BrowserWindow.getFocusedWindow();
  const { canceled, filePath } = await dialog.showSaveDialog(win, {
    title: 'Export RGB Profile',
    defaultPath: suggestedName || 'hydra10-profile.json',
    filters: [{ name: 'JSON Profile', extensions: ['json'] }],
  });
  if (canceled || !filePath) return { ok: false, canceled: true };
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf-8');
  return { ok: true, filePath };
});

ipcMain.handle('profile:import', async () => {
  const win = BrowserWindow.getFocusedWindow();
  const { canceled, filePaths } = await dialog.showOpenDialog(win, {
    title: 'Import RGB Profile',
    properties: ['openFile'],
    filters: [{ name: 'JSON Profile', extensions: ['json'] }],
  });
  if (canceled || !filePaths || !filePaths[0]) return { ok: false, canceled: true };
  const raw = fs.readFileSync(filePaths[0], 'utf-8');
  const data = JSON.parse(raw);
  return { ok: true, data, filePath: filePaths[0] };
});

ipcMain.handle('app:version', () => app.getVersion());

// Small monochrome keyboard glyph for the system tray (32x32 PNG, generated locally).
// Kept in code so the build has no external asset dependency.
const TRAY_ICON_PNG = 'iVBORw0KGgoAAAANSUhEUgAAACAAAAAgCAYAAABzenr0AAAAAXNSR0IArs4c6QAAAARnQU1BAACxjwv8YQUAAAAJcEhZcwAADsMAAA7DAcdvqGQAAAExSURBVFhH7ZYhr8IwEMcnkU8i+QjIJ5F8BBySrU+AROKQ+wgTvJaEpOtHQD6JRCKRSCTcLdeGvdCNjQuEpL/kn6WX2/8u1yZtFAgEfPyY9SDWapZoueAQ+o2zrEP2fiZm3RO5+gNduJXkah/r1TeVug8kuuKJVjv4bplETcjj1GRfVK6M0GpIiWdhfvsUZkFsNl0sjv64tRQuI3I5pwa2FGIF/FP0h63IKFQGD0tlwpPU+vsS8ATbk9xmbfH5O3wJLg7fNmuLi3/cBLgIDbRuwO5pU7GdARtvKvyPLApaN/D2CXDxcAMgQyFW4HZdVjYQazkqErQ6PfR4aAhd7+i/pFCZ4sqE4sUUtDzgRLgEnu5NUHnV0xTOLplZ3rfALTQJ3K//r5onJNPa51gg8Hqi6Ap9XQe2cdKiGwAAAABJRU5ErkJggg==';

function createTray() {
  if (tray) return tray;
  // Visible tray icon: closing the window hides it, so this is the way back in.
  const icon = nativeImage.createFromDataURL(`data:image/png;base64,${TRAY_ICON_PNG}`);
  tray = new Tray(icon);
  const contextMenu = Menu.buildFromTemplate([
    { label: 'Show Hydra RGB', click: () => { const w = BrowserWindow.getAllWindows()[0]; if (w) { w.show(); w.focus(); } } },
    { type: 'separator' },
    { label: 'Quit (stop effects control)', click: () => { isQuitting = true; app.quit(); } },
  ]);
  tray.setToolTip('Hydra 10 RGB Controller (running)');
  tray.setContextMenu(contextMenu);
  tray.on('double-click', () => { const w = BrowserWindow.getAllWindows()[0]; if (w) { w.show(); w.focus(); } });
  return tray;
}

app.whenReady().then(() => {
  createWindow();
  createTray();
  app.on('activate', () => {
    const w = BrowserWindow.getAllWindows()[0];
    if (w) w.show();
    else createWindow();
  });
});

app.on('before-quit', () => { isQuitting = true; });

app.on('window-all-closed', () => {
  // Keep running in tray so effects persist. Quit only via tray menu.
  if (process.platform === 'darwin') return;
});
