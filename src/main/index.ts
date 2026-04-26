import { app, BrowserWindow, nativeImage } from 'electron';
import path from 'node:path';
import { registerIpcHandlers, startMetricsLoop, stopMetricsLoop } from './services/ipc-handlers';

const isDev = !app.isPackaged;

function resolveIcon(): string {
  // dist-electron/main/index.js → ../../build/icon.{ico,png}
  const ico = path.join(__dirname, '../../build/icon.ico');
  const png = path.join(__dirname, '../../build/icon.png');
  return process.platform === 'win32' ? ico : png;
}

async function createWindow() {
  const win = new BrowserWindow({
    width: 1440,
    height: 900,
    minWidth: 1100,
    minHeight: 700,
    backgroundColor: '#05060a',
    autoHideMenuBar: true,
    frame: false,
    titleBarStyle: 'hidden',
    trafficLightPosition: { x: 14, y: 14 },
    icon: nativeImage.createFromPath(resolveIcon()),
    webPreferences: {
      preload: path.join(__dirname, '../preload/index.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
    },
  });

  if (isDev && process.env.VITE_DEV_SERVER_URL) {
    await win.loadURL(process.env.VITE_DEV_SERVER_URL);
    win.webContents.openDevTools({ mode: 'detach' });
  } else {
    await win.loadFile(path.join(__dirname, '../../dist/index.html'));
  }

  win.on('ready-to-show', () => win.show());
  startMetricsLoop(win);
  win.on('closed', stopMetricsLoop);
}

if (process.platform === 'win32') {
  app.setAppUserModelId('com.example.systemresourcemonitor');
}

app.whenReady().then(() => {
  registerIpcHandlers();
  createWindow();
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
