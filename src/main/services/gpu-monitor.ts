import { exec } from 'node:child_process';
import si from 'systeminformation';
import type { GpuMetrics } from '../../shared/types';

const NVSMI_QUERY =
  'nvidia-smi --query-gpu=name,utilization.gpu,memory.used,memory.total,temperature.gpu,power.draw --format=csv,noheader,nounits';

let nvsmiAvailable: boolean | null = null;

function execPromise(cmd: string, timeoutMs: number): Promise<string> {
  return new Promise((resolve, reject) => {
    const child = exec(cmd, { timeout: timeoutMs, windowsHide: true }, (err, stdout) => {
      if (err) reject(err);
      else resolve(stdout);
    });
    child.on('error', reject);
  });
}

function parseNvsmiOutput(stdout: string): GpuMetrics[] {
  const rows: GpuMetrics[] = [];
  for (const line of stdout.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    const parts = trimmed.split(',').map((s) => s.trim());
    if (parts.length < 5) continue;
    const [name, util, memUsed, memTotal, temp, power] = parts;
    rows.push({
      name,
      utilization: Number(util) || 0,
      memoryUsed: Number(memUsed) || 0,
      memoryTotal: Number(memTotal) || 0,
      temperature: Number(temp) || 0,
      power: power !== undefined && power !== '[N/A]' ? Number(power) : undefined,
    });
  }
  return rows;
}

export async function readGpuMetrics(): Promise<{
  gpus: GpuMetrics[];
  source: 'nvidia-smi' | 'systeminformation' | 'none';
  error?: string;
}> {
  if (nvsmiAvailable !== false) {
    try {
      const stdout = await execPromise(NVSMI_QUERY, 500);
      const gpus = parseNvsmiOutput(stdout);
      if (gpus.length > 0) {
        nvsmiAvailable = true;
        return { gpus, source: 'nvidia-smi' };
      }
    } catch {
      nvsmiAvailable = false;
    }
  }

  try {
    const g = await si.graphics();
    const gpus: GpuMetrics[] = g.controllers.map((c) => ({
      name: c.model || 'Unknown GPU',
      utilization: c.utilizationGpu ?? 0,
      memoryUsed: c.memoryUsed ?? 0,
      memoryTotal: c.memoryTotal ?? c.vram ?? 0,
      temperature: c.temperatureGpu ?? 0,
      power: c.powerDraw ?? undefined,
    }));
    if (gpus.length === 0) return { gpus: [], source: 'none' };
    return { gpus, source: 'systeminformation' };
  } catch (e) {
    return { gpus: [], source: 'none', error: (e as Error).message };
  }
}
