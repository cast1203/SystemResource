import type { SystemMetrics, StaticInfo } from '../../shared/types';

declare global {
  interface Window {
    api: {
      subscribe: (cb: (m: SystemMetrics) => void) => () => void;
      getStatic: () => Promise<StaticInfo>;
      setInterval: (ms: number) => Promise<number>;
      setGpuEnabled: (enabled: boolean) => Promise<boolean>;
      window: {
        minimize: () => Promise<void>;
        toggleMaximize: () => Promise<boolean>;
        close: () => Promise<void>;
        isMaximized: () => Promise<boolean>;
      };
    };
  }
}

export {};
