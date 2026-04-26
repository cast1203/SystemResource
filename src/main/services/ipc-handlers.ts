import { ipcMain, BrowserWindow } from 'electron';
import { collectMetrics, getStaticInfo, setGpuEnabled } from './system-monitor';

function senderWindow(e: Electron.IpcMainInvokeEvent): BrowserWindow | null {
  return BrowserWindow.fromWebContents(e.sender);
}

let timer: NodeJS.Timeout | null = null;
let intervalMs = 1000;
let running = false;

function scheduleNext(win: BrowserWindow) {
  if (timer) clearTimeout(timer);
  timer = setTimeout(async () => {
    if (!running) return;
    try {
      const metrics = await collectMetrics();
      if (!win.isDestroyed()) win.webContents.send('metrics:update', metrics);
    } catch (err) {
      console.error('[metrics] collect failed', err);
    }
    if (running) scheduleNext(win);
  }, intervalMs);
}

export function startMetricsLoop(win: BrowserWindow) {
  running = true;
  scheduleNext(win);
}

export function stopMetricsLoop() {
  running = false;
  if (timer) clearTimeout(timer);
  timer = null;
}

export function registerIpcHandlers() {
  ipcMain.handle('metrics:get-static', async () => getStaticInfo());
  ipcMain.handle('metrics:set-interval', (_e, ms: number) => {
    intervalMs = Math.max(500, Math.min(5000, Math.round(ms)));
    return intervalMs;
  });
  ipcMain.handle('metrics:set-gpu-enabled', (_e, enabled: boolean) => {
    setGpuEnabled(!!enabled);
    return enabled;
  });

  ipcMain.handle('window:minimize', (e) => senderWindow(e)?.minimize());
  ipcMain.handle('window:toggle-maximize', (e) => {
    const w = senderWindow(e);
    if (!w) return false;
    if (w.isMaximized()) w.unmaximize(); else w.maximize();
    return w.isMaximized();
  });
  ipcMain.handle('window:close', (e) => senderWindow(e)?.close());
  ipcMain.handle('window:is-maximized', (e) => !!senderWindow(e)?.isMaximized());
}
