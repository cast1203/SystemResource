import { contextBridge, ipcRenderer } from 'electron';
import type { SystemMetrics, StaticInfo } from '../shared/types';

const api = {
  subscribe(cb: (m: SystemMetrics) => void) {
    const listener = (_e: unknown, m: SystemMetrics) => cb(m);
    ipcRenderer.on('metrics:update', listener);
    return () => ipcRenderer.removeListener('metrics:update', listener);
  },
  getStatic(): Promise<StaticInfo> {
    return ipcRenderer.invoke('metrics:get-static');
  },
  setInterval(ms: number): Promise<number> {
    return ipcRenderer.invoke('metrics:set-interval', ms);
  },
  setGpuEnabled(enabled: boolean): Promise<boolean> {
    return ipcRenderer.invoke('metrics:set-gpu-enabled', enabled);
  },
  window: {
    minimize: () => ipcRenderer.invoke('window:minimize'),
    toggleMaximize: () => ipcRenderer.invoke('window:toggle-maximize') as Promise<boolean>,
    close: () => ipcRenderer.invoke('window:close'),
    isMaximized: () => ipcRenderer.invoke('window:is-maximized') as Promise<boolean>,
  },
};

contextBridge.exposeInMainWorld('api', api);

export type Api = typeof api;
