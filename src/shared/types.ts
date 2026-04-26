export interface CpuCoreMetrics {
  value: number;
  freq: number;
}

export interface CpuMetrics {
  total: number;
  perCore: CpuCoreMetrics[];
  temperature?: number;
  frequency: number;
  processCount: number;
  threadCount: number;
  loadAvg: [number, number, number];
}

export interface MemoryMetrics {
  total: number;
  used: number;
  available: number;
  cached: number;
  swapUsed: number;
  swapTotal: number;
}

export interface GpuMetrics {
  name: string;
  utilization: number;
  memoryUsed: number;
  memoryTotal: number;
  temperature: number;
  power?: number;
  fan?: number;
  clock?: number;
}

export interface DiskMetrics {
  id: string;
  name: string;
  type: 'SSD' | 'HDD' | 'UNK';
  mount: string;
  used: number;
  total: number;
  readRate: number;
  writeRate: number;
  temperature?: number;
}

export interface NetworkMetrics {
  interface: string;
  rxRate: number;
  txRate: number;
  ssid?: string;
  ping?: number;
  totalRx: number;
  totalTx: number;
}

export interface ProcessEntry {
  pid: number;
  name: string;
  cpu: number;
  memBytes: number;
  user: string;
}

export interface BatteryMetrics {
  hasBattery: boolean;
  level: number;
  charging: boolean;
  timeLeftMin?: number;
  health?: number;
}

export interface ThermalMetrics {
  cpuTemp?: number;
  gpuTemp?: number;
  ssdTemp?: number;
  mbTemp?: number;
  fans: Array<{ id: string; name: string; rpm: number; max: number }>;
}

export interface PowerMetrics {
  cpuW: number;
  gpuW: number;
  otherW: number;
  total: number;
  max: number;
}

export interface SystemMetrics {
  timestamp: number;
  cpu: CpuMetrics;
  memory: MemoryMetrics;
  gpu: GpuMetrics[];
  disk: DiskMetrics[];
  network: NetworkMetrics[];
  processes: ProcessEntry[];
  battery: BatteryMetrics;
  thermals: ThermalMetrics;
  power: PowerMetrics;
  uptimeSec: number;
  gpuSource: 'nvidia-smi' | 'systeminformation' | 'none';
  errors: string[];
}

export interface StaticInfo {
  cpuModel: string;
  cpuCores: number;
  cpuThreads: number;
  osPlatform: string;
  osRelease: string;
  kernel: string;
  hostname: string;
  totalMemory: number;
}

export interface AppSettings {
  intervalMs: number;
  accent: 'cyan' | 'magenta' | 'green' | 'amber' | 'purple';
  theme: 'dark' | 'light';
  chartType: 'line' | 'bar' | 'gauge';
}
