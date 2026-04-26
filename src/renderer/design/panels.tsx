import React from 'react';
import type { SystemMetrics } from '../../shared/types';
import {
  PALETTE, hexA, glow, monoStyle, techStyle, displayStyle,
  Panel, BigNumber, MiniStat, BarMeter,
} from './primitives';
import { LineChart, RadialGauge, BarStrip, StackedBar, Donut } from './charts';

export interface Buffers {
  cpuTotal: number[];
  perCore: number[][];
  memUsedPct: number[];
  gpuUtil: number[];
  netDown: number[];
  netUp: number[];
  diskRead: number[][];
  diskWrite: number[][];
  powerTotal: number[];
}

// ───────── CPU ─────────
export function CPUPanel({
  current, buffers, accent, chartType, cpuModel, threadCount,
}: {
  current: SystemMetrics;
  buffers: Buffers;
  accent: string;
  chartType: 'line' | 'bar' | 'gauge';
  cpuModel: string;
  threadCount: number;
}) {
  const { cpu } = current;
  const freqGhz = cpu.frequency / 1000;
  return (
    <Panel title="CPU · CENTRAL PROCESSOR" accent={accent} tag={cpuModel || 'CPU'} span="span 8">
      <div style={{ display: 'grid', gridTemplateColumns: '260px 1fr', gap: 16, height: '100%' }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div style={{ display: 'flex', gap: 16, alignItems: 'center' }}>
            <RadialGauge value={cpu.total} color={accent} size={96} label="LOAD" sublabel={`${freqGhz.toFixed(2)} GHz`} />
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <MiniStat
                label="TEMP"
                value={cpu.temperature ? cpu.temperature.toFixed(0) : '—'}
                unit="°C"
                color={cpu.temperature && cpu.temperature > 80 ? PALETTE.red : cpu.temperature && cpu.temperature > 70 ? PALETTE.amber : 'var(--text-0)'}
              />
              <MiniStat label="PROC" value={cpu.processCount || '—'} />
              <MiniStat label="THR" value={threadCount.toLocaleString()} />
            </div>
          </div>
          <div style={{ display: 'flex', gap: 14, paddingTop: 6, borderTop: `1px solid ${hexA(accent, 0.12)}` }}>
            <MiniStat label="1M" value={cpu.loadAvg[0].toFixed(2)} />
            <MiniStat label="5M" value={cpu.loadAvg[1].toFixed(2)} />
            <MiniStat label="15M" value={cpu.loadAvg[2].toFixed(2)} />
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 8, minHeight: 0 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div style={{ ...techStyle, fontSize: 9, color: 'var(--text-2)', fontWeight: 600 }}>
              CORE UTILIZATION · {cpu.perCore.length} THREADS
            </div>
            <div style={{ ...monoStyle, fontSize: 9, color: accent }}>REALTIME</div>
          </div>

          {chartType === 'bar' ? (
            <BarStrip items={cpu.perCore.map((c, i) => ({ value: c.value, label: `C${i}` }))} color={accent} height={70} />
          ) : chartType === 'gauge' ? (
            <div style={{
              display: 'grid',
              gridTemplateColumns: `repeat(${Math.min(cpu.perCore.length, 8)}, 1fr)`,
              gap: 6,
            }}>
              {cpu.perCore.slice(0, 16).map((c, i) => (
                <div key={i} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2 }}>
                  <RadialGauge
                    value={c.value}
                    color={c.value > 75 ? PALETTE.red : c.value > 50 ? PALETTE.amber : accent}
                    size={54}
                    thickness={4}
                  />
                  <div style={{ ...techStyle, fontSize: 8, color: 'var(--text-2)', fontWeight: 600 }}>C{i}</div>
                </div>
              ))}
            </div>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 6, flex: 1 }}>
              {cpu.perCore.slice(0, 16).map((c, i) => {
                const col = c.value > 75 ? PALETTE.red : c.value > 50 ? PALETTE.amber : accent;
                const buf = buffers.perCore[i] ?? [c.value];
                return (
                  <div key={i} style={{
                    background: hexA(col, 0.04),
                    border: `1px solid ${hexA(col, 0.15)}`,
                    padding: 4,
                    position: 'relative',
                    overflow: 'hidden',
                  }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 8, marginBottom: 2 }}>
                      <span style={{ ...techStyle, color: 'var(--text-2)', fontWeight: 600 }}>C{i}</span>
                      <span style={{ ...monoStyle, color: col, fontWeight: 600 }}>{c.value.toFixed(0)}%</span>
                    </div>
                    <LineChart data={buf} color={col} height={30} width={80} showGrid={false} showLast={false} strokeWidth={1} />
                    <div style={{ ...monoStyle, fontSize: 7, color: 'var(--text-2)', textAlign: 'right' }}>
                      {(c.freq / 1000).toFixed(1)}G
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </Panel>
  );
}

// ───────── RAM ─────────
export function RAMPanel({ current, buffers, accent, totalGb }: {
  current: SystemMetrics;
  buffers: Buffers;
  accent: string;
  totalGb: number;
}) {
  const mem = current.memory;
  const usedPct = mem.total ? (mem.used / mem.total) * 100 : 0;
  const cachedPct = mem.total ? (mem.cached / mem.total) * 100 : 0;
  const freePct = Math.max(0, 100 - usedPct - cachedPct);
  const swapPct = mem.swapTotal ? (mem.swapUsed / mem.swapTotal) * 100 : 0;
  const toGb = (b: number) => (b / 1024 / 1024 / 1024).toFixed(1);

  return (
    <Panel title="RAM · MEMORY" accent={accent} tag={`${totalGb.toFixed(0)} GB`} span="span 4">
      <div style={{ display: 'flex', flexDirection: 'column', gap: 12, height: '100%' }}>
        <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between' }}>
          <BigNumber value={usedPct} unit="%" color={accent} decimals={1} size={42} label="USAGE" />
          <MiniStat
            label="PRESSURE"
            value={usedPct > 85 ? 'HIGH' : usedPct > 60 ? 'MED' : 'LOW'}
            color={usedPct > 85 ? PALETTE.red : usedPct > 60 ? PALETTE.amber : PALETTE.green}
          />
        </div>

        <LineChart data={buffers.memUsedPct} color={accent} height={50} width={300} />

        <StackedBar segments={[
          { value: usedPct, color: accent },
          { value: cachedPct, color: PALETTE.purple },
          { value: freePct, color: 'rgba(120,140,200,0.2)' },
        ]} />

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 10, fontSize: 11 }}>
          <LegendGb color={accent} label="USED" value={toGb(mem.used)} />
          <LegendGb color={PALETTE.purple} label="CACHED" value={toGb(mem.cached)} />
          <LegendGb color="rgba(120,140,200,0.4)" label="FREE" value={toGb(mem.available)} />
        </div>

        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: 8,
          paddingTop: 6,
          borderTop: `1px solid ${hexA(accent, 0.12)}`,
        }}>
          <div style={{ ...techStyle, fontSize: 9, color: 'var(--text-2)', fontWeight: 600 }}>SWAP</div>
          <div style={{ flex: 1 }}>
            <BarMeter value={swapPct} max={100} color={PALETTE.amber} height={5} />
          </div>
          <div style={{ ...monoStyle, fontSize: 10, color: PALETTE.amber, fontWeight: 600 }}>{swapPct.toFixed(1)}%</div>
        </div>
      </div>
    </Panel>
  );
}

function LegendGb({ color, label, value }: { color: string; label: string; value: string }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
        <div style={{ width: 8, height: 8, background: color, boxShadow: color.startsWith('rgba') ? undefined : glow(color, 0.5) }} />
        <div style={{ ...techStyle, fontSize: 9, color: 'var(--text-2)', fontWeight: 600 }}>{label}</div>
      </div>
      <div style={{ ...monoStyle, fontSize: 13, color: 'var(--text-0)', fontWeight: 600 }}>
        {value} <span style={{ fontSize: 9, color: 'var(--text-2)' }}>GB</span>
      </div>
    </div>
  );
}

// ───────── GPU ─────────
export function GPUPanel({ current, buffers, accent }: { current: SystemMetrics; buffers: Buffers; accent: string }) {
  const gpu = current.gpu[0];

  if (!gpu) {
    return (
      <Panel title="GPU · GRAPHICS" accent={accent} tag="N/A" span="span 4">
        <div style={{
          flex: 1,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          ...monoStyle,
          fontSize: 11,
          color: 'var(--text-2)',
        }}>
          NO GPU DETECTED
        </div>
      </Panel>
    );
  }

  const vramPct = gpu.memoryTotal ? (gpu.memoryUsed / gpu.memoryTotal) * 100 : 0;
  const vramTotalGb = gpu.memoryTotal / 1024;
  const vramUsedGb = gpu.memoryUsed / 1024;

  return (
    <Panel title="GPU · GRAPHICS" accent={accent} tag={gpu.name} span="span 4">
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10, height: '100%' }}>
        <div style={{ display: 'flex', gap: 14, alignItems: 'center' }}>
          <RadialGauge value={gpu.utilization} color={accent} size={86} label="CORE" sublabel={gpu.clock ? `${gpu.clock} MHz` : ''} />
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8, flex: 1 }}>
            <MiniStat label="VRAM" value={`${vramUsedGb.toFixed(1)} / ${vramTotalGb.toFixed(1)} GB`} color={accent} />
            <BarMeter value={vramPct} color={accent} height={4} />
            <div style={{ display: 'flex', gap: 12 }}>
              <MiniStat
                label="TEMP"
                value={gpu.temperature ? gpu.temperature.toFixed(0) : '—'}
                unit="°C"
                color={gpu.temperature && gpu.temperature > 80 ? PALETTE.red : 'var(--text-0)'}
              />
              <MiniStat label="FAN" value={gpu.fan?.toFixed(0) ?? '—'} unit="%" />
              <MiniStat label="PWR" value={gpu.power?.toFixed(0) ?? '—'} unit="W" color={PALETTE.amber} />
            </div>
          </div>
        </div>
        <div style={{ flex: 1, minHeight: 0 }}>
          <LineChart data={buffers.gpuUtil} color={accent} height={60} width={300} />
        </div>
      </div>
    </Panel>
  );
}

// ───────── Storage ─────────
export function StoragePanel({ current, buffers, accent }: { current: SystemMetrics; buffers: Buffers; accent: string }) {
  const disks = current.disk;
  return (
    <Panel title="STORAGE · DRIVES" accent={accent} tag={`${disks.length} DEVICES`} span="span 4">
      <div style={{ display: 'flex', flexDirection: 'column', gap: 12, height: '100%', overflow: 'auto' }}>
        {disks.length === 0 && (
          <div style={{ ...monoStyle, fontSize: 11, color: 'var(--text-2)', textAlign: 'center', padding: 20 }}>
            NO VOLUMES
          </div>
        )}
        {disks.map((d, i) => {
          const col = d.type === 'SSD' ? accent : PALETTE.amber;
          const usedGb = d.used / 1024 / 1024 / 1024;
          const totalGb = d.total / 1024 / 1024 / 1024;
          const readBuf = buffers.diskRead[i] ?? [d.readRate / 1024 / 1024];
          const writeBuf = buffers.diskWrite[i] ?? [d.writeRate / 1024 / 1024];
          const readMax = d.type === 'SSD' ? 3500 : 200;
          const writeMax = d.type === 'SSD' ? 3000 : 180;
          return (
            <div key={d.id} style={{
              display: 'grid',
              gridTemplateColumns: '96px 1fr',
              gap: 12,
              padding: 8,
              background: hexA(col, 0.03),
              border: `1px solid ${hexA(col, 0.12)}`,
            }}>
              <Donut used={usedGb} total={totalGb} color={col} size={86} label={d.type} unit="GB" />
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6, justifyContent: 'space-between', minWidth: 0 }}>
                <div style={{ minWidth: 0 }}>
                  <div style={{
                    ...displayStyle,
                    fontSize: 13,
                    fontWeight: 700,
                    color: 'var(--text-0)',
                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                  }}>{d.name}</div>
                  <div style={{ ...monoStyle, fontSize: 10, color: 'var(--text-2)' }}>
                    {(usedGb / 1024).toFixed(2)} / {(totalGb / 1024).toFixed(2)} TB
                  </div>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
                  <div>
                    <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between' }}>
                      <div style={{ ...techStyle, fontSize: 8, color: PALETTE.cyan, fontWeight: 600 }}>▼ READ</div>
                      <div style={{ ...monoStyle, fontSize: 10, color: PALETTE.cyan, fontWeight: 600 }}>
                        {(d.readRate / 1024 / 1024).toFixed(0)}
                      </div>
                    </div>
                    <LineChart data={readBuf} max={readMax} color={PALETTE.cyan} height={22} width={120} showGrid={false} showLast={false} />
                  </div>
                  <div>
                    <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between' }}>
                      <div style={{ ...techStyle, fontSize: 8, color: PALETTE.magenta, fontWeight: 600 }}>▲ WRITE</div>
                      <div style={{ ...monoStyle, fontSize: 10, color: PALETTE.magenta, fontWeight: 600 }}>
                        {(d.writeRate / 1024 / 1024).toFixed(0)}
                      </div>
                    </div>
                    <LineChart data={writeBuf} max={writeMax} color={PALETTE.magenta} height={22} width={120} showGrid={false} showLast={false} />
                  </div>
                </div>
                <div style={{ ...monoStyle, fontSize: 9, color: 'var(--text-2)', textAlign: 'right' }}>
                  MB/s {d.temperature ? `· ${d.temperature.toFixed(0)}°C` : ''}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </Panel>
  );
}

// ───────── Network ─────────
export function NetworkPanel({ current, buffers, accent }: { current: SystemMetrics; buffers: Buffers; accent: string }) {
  const totalRx = current.network.reduce((s, n) => s + n.rxRate, 0);
  const totalTx = current.network.reduce((s, n) => s + n.txRate, 0);
  const totalRxGb = current.network.reduce((s, n) => s + n.totalRx, 0) / 1024 / 1024 / 1024;
  const totalTxGb = current.network.reduce((s, n) => s + n.totalTx, 0) / 1024 / 1024 / 1024;
  const rxMbps = (totalRx * 8) / 1024 / 1024;
  const txMbps = (totalTx * 8) / 1024 / 1024;
  const primary = current.network[0];

  return (
    <Panel
      title="NETWORK · CONNECTION"
      accent={accent}
      tag={primary?.interface ?? 'NO IFACE'}
      span="span 4"
      right={
        <div style={{ display: 'flex', gap: 4, alignItems: 'center' }}>
          <div style={{
            width: 6,
            height: 6,
            borderRadius: '50%',
            background: PALETTE.green,
            boxShadow: glow(PALETTE.green, 0.8),
            animation: 'pulse 1.5s infinite',
          }} />
          <div style={{ ...techStyle, fontSize: 9, color: PALETTE.green, fontWeight: 600 }}>ONLINE</div>
        </div>
      }
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10, height: '100%' }}>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
          <div style={{
            padding: 8,
            background: hexA(PALETTE.cyan, 0.05),
            border: `1px solid ${hexA(PALETTE.cyan, 0.2)}`,
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 4 }}>
              <svg width="14" height="14" viewBox="0 0 16 16" fill="none">
                <path d="M8 2 L8 13 M3 8 L8 13 L13 8" stroke={PALETTE.cyan} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              <div style={{ ...techStyle, fontSize: 9, color: PALETTE.cyan, fontWeight: 600 }}>DOWNLOAD</div>
            </div>
            <div style={{ ...displayStyle, fontSize: 22, fontWeight: 700, color: PALETTE.cyan, textShadow: `0 0 8px ${hexA(PALETTE.cyan, 0.5)}` }}>
              {rxMbps.toFixed(1)}<span style={{ fontSize: 10, opacity: 0.7, marginLeft: 4 }}>Mbps</span>
            </div>
            <LineChart data={buffers.netDown} max={Math.max(10, ...buffers.netDown, rxMbps * 1.2)} color={PALETTE.cyan} height={36} width={150} showLast={false} />
            <div style={{ ...monoStyle, fontSize: 9, color: 'var(--text-2)', marginTop: 3 }}>TOTAL {totalRxGb.toFixed(2)} GB</div>
          </div>

          <div style={{
            padding: 8,
            background: hexA(PALETTE.magenta, 0.05),
            border: `1px solid ${hexA(PALETTE.magenta, 0.2)}`,
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 4 }}>
              <svg width="14" height="14" viewBox="0 0 16 16" fill="none">
                <path d="M8 13 L8 2 M3 7 L8 2 L13 7" stroke={PALETTE.magenta} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              <div style={{ ...techStyle, fontSize: 9, color: PALETTE.magenta, fontWeight: 600 }}>UPLOAD</div>
            </div>
            <div style={{ ...displayStyle, fontSize: 22, fontWeight: 700, color: PALETTE.magenta, textShadow: `0 0 8px ${hexA(PALETTE.magenta, 0.5)}` }}>
              {txMbps.toFixed(1)}<span style={{ fontSize: 10, opacity: 0.7, marginLeft: 4 }}>Mbps</span>
            </div>
            <LineChart data={buffers.netUp} max={Math.max(10, ...buffers.netUp, txMbps * 1.2)} color={PALETTE.magenta} height={36} width={150} showLast={false} />
            <div style={{ ...monoStyle, fontSize: 9, color: 'var(--text-2)', marginTop: 3 }}>TOTAL {totalTxGb.toFixed(2)} GB</div>
          </div>
        </div>
      </div>
    </Panel>
  );
}

// ───────── Thermal ─────────
export function ThermalPanel({ current, accent }: { current: SystemMetrics; accent: string }) {
  const t = current.thermals;
  const sensors = [
    { label: 'CPU', value: t.cpuTemp, max: 100 },
    { label: 'GPU', value: t.gpuTemp, max: 100 },
    { label: 'SSD', value: t.ssdTemp, max: 80 },
    { label: 'M/B', value: t.mbTemp, max: 80 },
  ];
  return (
    <Panel title="THERMAL · COOLING" accent={accent} tag={t.fans.length ? `${t.fans.length} FANS` : 'SENSORS'} span="span 4">
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10, height: '100%' }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 8 }}>
          {sensors.map((s, i) => {
            const v = s.value;
            const col = v == null
              ? 'var(--text-3)'
              : v > s.max * 0.85 ? PALETTE.red
              : v > s.max * 0.7 ? PALETTE.amber
              : accent;
            return (
              <div key={i} style={{
                padding: 6,
                background: hexA(accent, 0.03),
                border: `1px solid ${hexA(accent, 0.15)}`,
                textAlign: 'center',
              }}>
                <div style={{ ...techStyle, fontSize: 9, color: 'var(--text-2)', fontWeight: 600 }}>{s.label}</div>
                <div style={{ ...displayStyle, fontSize: 20, fontWeight: 700, color: col, textShadow: v != null ? `0 0 6px ${hexA(col, 0.5)}` : undefined, lineHeight: 1.1 }}>
                  {v != null ? v.toFixed(0) : '—'}
                  <span style={{ fontSize: 10, opacity: 0.7 }}>{v != null ? '°C' : ''}</span>
                </div>
                <BarMeter value={v ?? 0} max={s.max} color={v != null ? col : 'rgba(120,140,200,0.2)'} height={3} />
              </div>
            );
          })}
        </div>

        <div style={{
          display: 'flex',
          flexDirection: 'column',
          gap: 6,
          paddingTop: 8,
          borderTop: `1px solid ${hexA(accent, 0.12)}`,
          flex: 1,
          minHeight: 0,
        }}>
          <div style={{ ...techStyle, fontSize: 9, color: 'var(--text-2)', fontWeight: 600, marginBottom: 2 }}>FAN SPEEDS</div>
          {t.fans.length === 0 && (
            <div style={{ ...monoStyle, fontSize: 10, color: 'var(--text-2)' }}>NO FAN DATA FROM SENSORS</div>
          )}
          {t.fans.map((f) => {
            const pct = (f.rpm / f.max) * 100;
            return (
              <div key={f.id} style={{ display: 'grid', gridTemplateColumns: '44px 1fr 60px', gap: 8, alignItems: 'center' }}>
                <div style={{ ...techStyle, fontSize: 9, color: 'var(--text-1)', fontWeight: 600 }}>{f.name}</div>
                <BarMeter value={pct} color={accent} height={4} segments={20} />
                <div style={{ ...monoStyle, fontSize: 10, color: accent, fontWeight: 600, textAlign: 'right' }}>{f.rpm} RPM</div>
              </div>
            );
          })}
        </div>
      </div>
    </Panel>
  );
}

// ───────── Processes ─────────
export function ProcessPanel({ current, accent }: { current: SystemMetrics; accent: string }) {
  const top = current.processes.slice(0, 8);
  return (
    <Panel title="PROCESSES · TOP 8" accent={accent} tag={`${current.processes.length} TRACKED`} span="span 4">
      <div style={{ display: 'flex', flexDirection: 'column', gap: 0, height: '100%' }}>
        <div style={{
          display: 'grid',
          gridTemplateColumns: '52px 1fr 62px 70px 70px 50px',
          gap: 8,
          padding: '4px 6px',
          borderBottom: `1px solid ${hexA(accent, 0.15)}`,
          ...techStyle,
          fontSize: 9,
          color: 'var(--text-2)',
          fontWeight: 600,
        }}>
          <div>PID</div>
          <div>PROCESS</div>
          <div style={{ textAlign: 'right' }}>CPU %</div>
          <div style={{ textAlign: 'right' }}>MEM</div>
          <div style={{ textAlign: 'right' }}>USER</div>
          <div style={{ textAlign: 'right' }}>LOAD</div>
        </div>
        {top.map((p) => {
          const col = p.cpu > 20 ? PALETTE.red : p.cpu > 10 ? PALETTE.amber : accent;
          const memMb = p.memBytes / 1024 / 1024;
          const user = p.user.length > 8 ? p.user.slice(-8) : p.user;
          return (
            <div key={p.pid} style={{
              display: 'grid',
              gridTemplateColumns: '52px 1fr 62px 70px 70px 50px',
              gap: 8,
              padding: '5px 6px',
              alignItems: 'center',
              borderBottom: `1px dashed ${hexA(accent, 0.06)}`,
            }}>
              <div style={{ ...monoStyle, fontSize: 10, color: 'var(--text-2)' }}>{p.pid}</div>
              <div style={{ ...monoStyle, fontSize: 11, color: 'var(--text-0)', fontWeight: 500, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{p.name}</div>
              <div style={{ ...monoStyle, fontSize: 11, color: col, fontWeight: 600, textAlign: 'right' }}>{p.cpu.toFixed(1)}</div>
              <div style={{ ...monoStyle, fontSize: 10, color: 'var(--text-1)', textAlign: 'right' }}>{memMb.toFixed(0)} MB</div>
              <div style={{ ...monoStyle, fontSize: 9, color: 'var(--text-2)', textAlign: 'right', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{user || '—'}</div>
              <div style={{ textAlign: 'right' }}>
                <BarMeter value={p.cpu} max={30} color={col} height={4} />
              </div>
            </div>
          );
        })}
        {top.length === 0 && (
          <div style={{ ...monoStyle, fontSize: 11, color: 'var(--text-2)', textAlign: 'center', padding: 20 }}>
            NO PROCESS DATA
          </div>
        )}
      </div>
    </Panel>
  );
}

// ───────── Power ─────────
export function PowerPanel({ current, buffers, accent }: { current: SystemMetrics; buffers: Buffers; accent: string }) {
  const p = current.power;
  const b = current.battery;
  return (
    <Panel title="POWER · ENERGY" accent={accent} tag="LIVE" span="span 4">
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10, height: '100%' }}>
        <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between' }}>
          <BigNumber value={p.total} unit="W" color={accent} decimals={0} size={38} label="TOTAL DRAW" />
          <div style={{ textAlign: 'right' }}>
            <div style={{ ...techStyle, fontSize: 9, color: 'var(--text-2)', fontWeight: 600 }}>PEAK</div>
            <div style={{ ...monoStyle, fontSize: 13, color: PALETTE.amber, fontWeight: 600 }}>{p.max} W</div>
          </div>
        </div>

        <LineChart data={buffers.powerTotal} max={p.max} color={accent} height={40} width={300} />

        <StackedBar segments={[
          { value: p.cpuW, color: PALETTE.cyan },
          { value: p.gpuW, color: PALETTE.magenta },
          { value: p.otherW, color: PALETTE.purple },
        ]} />

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8 }}>
          <LegendItem color={PALETTE.cyan} label="CPU" value={`${p.cpuW.toFixed(0)}W`} />
          <LegendItem color={PALETTE.magenta} label="GPU" value={`${p.gpuW.toFixed(0)}W`} />
          <LegendItem color={PALETTE.purple} label="OTHER" value={`${p.otherW.toFixed(0)}W`} />
        </div>

        <div style={{
          display: 'flex',
          gap: 10,
          paddingTop: 6,
          borderTop: `1px solid ${hexA(accent, 0.12)}`,
          alignItems: 'center',
        }}>
          <BatteryGlyph level={b.level} charging={b.charging} hasBattery={b.hasBattery} />
          <div style={{ flex: 1 }}>
            <div style={{ ...techStyle, fontSize: 9, color: 'var(--text-2)', fontWeight: 600 }}>
              BATTERY · {b.hasBattery ? (b.charging ? 'CHARGING' : 'DISCHARGING') : 'N/A'}
            </div>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: 6 }}>
              <div style={{ ...displayStyle, fontSize: 18, fontWeight: 700, color: !b.hasBattery ? 'var(--text-2)' : b.level > 30 ? PALETTE.green : PALETTE.amber }}>
                {b.hasBattery ? `${b.level.toFixed(0)}%` : '—'}
              </div>
              <div style={{ ...monoStyle, fontSize: 10, color: 'var(--text-2)' }}>
                {b.hasBattery && b.timeLeftMin ? `· ${Math.floor(b.timeLeftMin / 60)}h ${b.timeLeftMin % 60}m` : ''}
                {b.health ? ` · ${b.health.toFixed(0)}% health` : ''}
              </div>
            </div>
          </div>
        </div>
      </div>
    </Panel>
  );
}

function LegendItem({ color, label, value }: { color: string; label: string; value: string }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
        <div style={{ width: 8, height: 8, background: color, boxShadow: glow(color, 0.5) }} />
        <div style={{ ...techStyle, fontSize: 9, color: 'var(--text-2)', fontWeight: 600 }}>{label}</div>
      </div>
      <div style={{ ...monoStyle, fontSize: 12, color: 'var(--text-0)', fontWeight: 600 }}>{value}</div>
    </div>
  );
}

function BatteryGlyph({ level, charging, hasBattery }: { level: number; charging: boolean; hasBattery: boolean }) {
  const col = !hasBattery
    ? 'rgba(120,140,200,0.4)'
    : level > 30 ? PALETTE.green
    : level > 15 ? PALETTE.amber
    : PALETTE.red;
  return (
    <div style={{ position: 'relative' }}>
      <svg width="42" height="22" viewBox="0 0 42 22">
        <rect x="1" y="1" width="36" height="20" rx="2" fill="none" stroke={col} strokeWidth="1.5" />
        <rect x="38" y="7" width="3" height="8" fill={col} />
        {hasBattery && (
          <rect x="4" y="4" width={Math.max(1, 30 * level / 100)} height="14" fill={col} style={{ filter: `drop-shadow(0 0 4px ${col})` }} />
        )}
      </svg>
      {charging && hasBattery && (
        <svg width="14" height="14" viewBox="0 0 14 14" style={{ position: 'absolute', top: 4, left: 14 }}>
          <path d="M7 1 L3 8 L6 8 L5 13 L11 5 L8 5 L9 1 Z" fill="#fff" stroke="#000" strokeWidth="0.5" />
        </svg>
      )}
    </div>
  );
}
