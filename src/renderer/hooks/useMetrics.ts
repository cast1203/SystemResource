import { useEffect, useRef, useState } from 'react';
import type { SystemMetrics, StaticInfo } from '../../shared/types';
import type { Buffers } from '../design/panels';

const HISTORY = 120;

function push(buf: number[], v: number): number[] {
  const next = buf.length >= HISTORY ? buf.slice(1) : buf.slice();
  next.push(v);
  return next;
}

function emptyBuffers(): Buffers {
  return {
    cpuTotal: [],
    perCore: [],
    memUsedPct: [],
    gpuUtil: [],
    netDown: [],
    netUp: [],
    diskRead: [],
    diskWrite: [],
    powerTotal: [],
  };
}

export function useMetrics() {
  const [current, setCurrent] = useState<SystemMetrics | null>(null);
  const [buffers, setBuffers] = useState<Buffers>(emptyBuffers);
  const [staticInfo, setStaticInfo] = useState<StaticInfo | null>(null);
  const [connected, setConnected] = useState(false);
  const bufRef = useRef<Buffers>(emptyBuffers());

  useEffect(() => {
    if (!window.api) return;
    window.api.getStatic().then(setStaticInfo).catch(() => undefined);
    const unsub = window.api.subscribe((m) => {
      setConnected(true);
      setCurrent(m);

      const next = bufRef.current;
      next.cpuTotal = push(next.cpuTotal, m.cpu.total);
      next.memUsedPct = push(next.memUsedPct, m.memory.total ? (m.memory.used / m.memory.total) * 100 : 0);
      next.gpuUtil = push(next.gpuUtil, m.gpu[0]?.utilization ?? 0);

      const rxSum = m.network.reduce((s, n) => s + n.rxRate, 0);
      const txSum = m.network.reduce((s, n) => s + n.txRate, 0);
      next.netDown = push(next.netDown, (rxSum * 8) / 1024 / 1024);
      next.netUp = push(next.netUp, (txSum * 8) / 1024 / 1024);

      next.perCore = m.cpu.perCore.map((c, i) => push(next.perCore[i] ?? [], c.value));
      next.diskRead = m.disk.map((d, i) => push(next.diskRead[i] ?? [], d.readRate / 1024 / 1024));
      next.diskWrite = m.disk.map((d, i) => push(next.diskWrite[i] ?? [], d.writeRate / 1024 / 1024));
      next.powerTotal = push(next.powerTotal, m.power.total);

      bufRef.current = { ...next };
      setBuffers(bufRef.current);
    });
    return () => {
      unsub();
    };
  }, []);

  return { current, buffers, staticInfo, connected };
}
