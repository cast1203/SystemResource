import si from 'systeminformation';
import os from 'node:os';
import { readGpuMetrics } from './gpu-monitor';
import type { SystemMetrics, StaticInfo, DiskMetrics } from '../../shared/types';

let gpuEnabled = true;
const prevNetTotals = new Map<string, { rx: number; tx: number }>();

export function setGpuEnabled(v: boolean) {
  gpuEnabled = v;
}

export async function getStaticInfo(): Promise<StaticInfo> {
  const [cpu, mem, osInfo] = await Promise.all([si.cpu(), si.mem(), si.osInfo()]);
  return {
    cpuModel: `${cpu.manufacturer} ${cpu.brand}`.trim(),
    cpuCores: cpu.physicalCores,
    cpuThreads: cpu.cores,
    osPlatform: os.platform(),
    osRelease: os.release(),
    kernel: `${osInfo.kernel ?? os.release()}`,
    hostname: os.hostname(),
    totalMemory: mem.total,
  };
}

function classifyDiskType(type: string): DiskMetrics['type'] {
  const t = (type || '').toUpperCase();
  if (t.includes('SSD') || t.includes('NVME')) return 'SSD';
  if (t.includes('HDD')) return 'HDD';
  return 'UNK';
}

export async function collectMetrics(): Promise<SystemMetrics> {
  const errors: string[] = [];
  const timestamp = Date.now();

  const [load, mem, temp, speed, fsStats, fsSize, net, procs, battery, diskLayout] = await Promise.all([
    si.currentLoad().catch((e) => { errors.push(`cpu: ${e.message}`); return null; }),
    si.mem().catch((e) => { errors.push(`mem: ${e.message}`); return null; }),
    si.cpuTemperature().catch(() => null),
    si.cpuCurrentSpeed().catch(() => null),
    si.fsStats().catch(() => null),
    si.fsSize().catch(() => []),
    si.networkStats().catch(() => []),
    si.processes().catch(() => null),
    si.battery().catch(() => null),
    si.diskLayout().catch(() => []),
  ]);

  const gpuResult = gpuEnabled
    ? await readGpuMetrics()
    : { gpus: [], source: 'none' as const };
  if (gpuResult.error) errors.push(`gpu: ${gpuResult.error}`);

  const loadAvg = os.loadavg() as [number, number, number];

  const perCore = (load?.cpus ?? []).map((c) => ({
    value: c.load,
    freq: (speed?.avg ?? 0),
  }));

  const diskTypeByIdx = (i: number) => classifyDiskType(diskLayout[i]?.type || diskLayout[i]?.interfaceType || '');

  const diskEntries: DiskMetrics[] = (fsSize ?? []).slice(0, 4).map((d, i) => ({
    id: d.fs || d.mount || `d${i}`,
    name: diskLayout[i]?.name || d.fs || d.mount || `Drive ${i}`,
    type: diskTypeByIdx(i),
    mount: d.mount,
    used: d.used,
    total: d.size,
    readRate: (fsStats && i === 0 ? fsStats.rx_sec : 0) ?? 0,
    writeRate: (fsStats && i === 0 ? fsStats.wx_sec : 0) ?? 0,
    temperature: undefined,
  }));

  const network = (net ?? []).map((n) => {
    const prev = prevNetTotals.get(n.iface);
    prevNetTotals.set(n.iface, { rx: n.rx_bytes ?? 0, tx: n.tx_bytes ?? 0 });
    return {
      interface: n.iface,
      rxRate: n.rx_sec ?? 0,
      txRate: n.tx_sec ?? 0,
      totalRx: n.rx_bytes ?? prev?.rx ?? 0,
      totalTx: n.tx_bytes ?? prev?.tx ?? 0,
    };
  });

  const topProcs = (procs?.list ?? [])
    .slice()
    .sort((a, b) => (b.cpu ?? 0) - (a.cpu ?? 0))
    .slice(0, 16)
    .map((p) => ({
      pid: p.pid,
      name: p.name,
      cpu: p.cpu ?? 0,
      memBytes: (p.memRss ?? p.mem ?? 0) * 1024,
      user: p.user || '',
    }));

  const cpuUsage = load?.currentLoad ?? 0;
  const gpuPrimary = gpuResult.gpus[0];
  const cpuW = 15 + cpuUsage * 1.2;
  const gpuW = gpuPrimary?.power ?? (gpuPrimary ? 40 + gpuPrimary.utilization * 2 : 0);
  const otherW = 20;

  return {
    timestamp,
    cpu: {
      total: cpuUsage,
      perCore,
      temperature: temp?.main && temp.main > 0 ? temp.main : undefined,
      frequency: (speed?.avg ?? 0) * 1000,
      processCount: procs?.all ?? 0,
      threadCount: (procs as { threads?: number } | null)?.threads ?? 0,
      loadAvg,
    },
    memory: {
      total: mem?.total ?? 0,
      used: mem?.active ?? mem?.used ?? 0,
      available: mem?.available ?? 0,
      cached: mem?.cached ?? mem?.buffers ?? 0,
      swapUsed: mem?.swapused ?? 0,
      swapTotal: mem?.swaptotal ?? 0,
    },
    gpu: gpuResult.gpus,
    gpuSource: gpuResult.source,
    disk: diskEntries,
    network,
    processes: topProcs,
    battery: {
      hasBattery: !!battery?.hasBattery,
      level: battery?.percent ?? 0,
      charging: !!battery?.isCharging,
      timeLeftMin: battery?.timeRemaining ?? undefined,
      health: battery?.maxCapacity && battery?.designedCapacity
        ? (battery.maxCapacity / battery.designedCapacity) * 100
        : undefined,
    },
    thermals: {
      cpuTemp: temp?.main && temp.main > 0 ? temp.main : undefined,
      gpuTemp: gpuPrimary?.temperature,
      ssdTemp: undefined,
      mbTemp: undefined,
      fans: [],
    },
    power: {
      cpuW,
      gpuW,
      otherW,
      total: cpuW + gpuW + otherW,
      max: 450,
    },
    uptimeSec: os.uptime(),
    errors,
  };
}
