import React, { useEffect, useMemo, useState } from 'react';
import { useMetrics } from './hooks/useMetrics';
import { useLayout, MODULE_IDS, MODULE_LABEL, type ModuleId, type ModuleCfg, type Layout } from './hooks/useLayout';
import type { AppSettings, SystemMetrics } from '../shared/types';
import { PALETTE, hexA, glow, monoStyle, techStyle, displayStyle, TrafficLights, Notches } from './design/primitives';
import { CPUPanel, RAMPanel, GPUPanel, StoragePanel, NetworkPanel, ThermalPanel, ProcessPanel, PowerPanel, type Buffers } from './design/panels';
import tcatLogo from './assets/tcat.png';

const ACCENT_MAP = {
  cyan: { primary: '#00eaff', secondary: '#ff2bd6', name: 'ICE CYAN' },
  magenta: { primary: '#ff2bd6', secondary: '#00eaff', name: 'NEON PINK' },
  green: { primary: '#39ff88', secondary: '#9b5cff', name: 'MATRIX GREEN' },
  amber: { primary: '#ffb020', secondary: '#ff3355', name: 'AMBER ALERT' },
  purple: { primary: '#9b5cff', secondary: '#00eaff', name: 'VAPOR PURPLE' },
} as const;

const DEFAULT_SETTINGS: AppSettings = {
  intervalMs: 1000,
  accent: 'cyan',
  theme: 'dark',
  chartType: 'line',
};

function loadSettings(): AppSettings {
  try {
    const raw = localStorage.getItem('nexus-tweaks');
    if (!raw) return DEFAULT_SETTINGS;
    return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function App() {
  const { current, buffers, staticInfo, connected } = useMetrics();
  const layoutApi = useLayout();
  const [time, setTime] = useState(new Date());
  const [settings, setSettings] = useState<AppSettings>(loadSettings);
  const [tweaksOpen, setTweaksOpen] = useState(false);

  useEffect(() => {
    const t = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    localStorage.setItem('nexus-tweaks', JSON.stringify(settings));
  }, [settings]);

  useEffect(() => {
    window.api?.setInterval(settings.intervalMs).catch(() => undefined);
  }, [settings.intervalMs]);

  const accent = ACCENT_MAP[settings.accent].primary;
  const accent2 = ACCENT_MAP[settings.accent].secondary;

  const updateTweak = <K extends keyof AppSettings>(k: K, v: AppSettings[K]) => {
    setSettings((s) => ({ ...s, [k]: v }));
  };

  return (
    <div style={{ ['--accent' as string]: accent, ['--accent2' as string]: accent2 } as React.CSSProperties}>
      <style>{`
        @keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
        @keyframes pulse { 0%, 100% { opacity: 1; } 50% { opacity: 0.3; } }
      `}</style>

      <WindowChrome
        current={current}
        buffers={buffers}
        staticInfo={staticInfo}
        connected={connected}
        time={time}
        accent={accent}
        accent2={accent2}
        settings={settings}
        updateTweak={updateTweak}
        tweaksOpen={tweaksOpen}
        setTweaksOpen={setTweaksOpen}
        layoutApi={layoutApi}
      />
    </div>
  );
}

interface ChromeProps {
  current: SystemMetrics | null;
  buffers: ReturnType<typeof useMetrics>['buffers'];
  staticInfo: ReturnType<typeof useMetrics>['staticInfo'];
  connected: boolean;
  time: Date;
  accent: string;
  accent2: string;
  settings: AppSettings;
  updateTweak: <K extends keyof AppSettings>(k: K, v: AppSettings[K]) => void;
  tweaksOpen: boolean;
  setTweaksOpen: React.Dispatch<React.SetStateAction<boolean>>;
  layoutApi: ReturnType<typeof useLayout>;
}

function WindowChrome({
  current, buffers, staticInfo, connected, time, accent, accent2,
  settings, updateTweak, tweaksOpen, setTweaksOpen, layoutApi,
}: ChromeProps) {
  const bg = 'linear-gradient(180deg, #05060a 0%, #0a0d14 100%)';

  const totalMemGb = staticInfo ? staticInfo.totalMemory / 1024 / 1024 / 1024 : 0;

  return (
    <div style={{
      width: '100vw',
      height: '100vh',
      background: '#000',
      overflow: 'hidden',
      boxShadow: `0 0 0 1px ${hexA(accent, 0.25)}, 0 0 80px ${hexA(accent, 0.15)}`,
      display: 'flex',
      flexDirection: 'column',
      position: 'relative',
      fontFamily: '"Rajdhani", sans-serif',
    }}>
      <div style={{
        position: 'absolute',
        inset: 0,
        pointerEvents: 'none',
        zIndex: 100,
        backgroundImage: 'repeating-linear-gradient(0deg, transparent 0px, transparent 2px, rgba(255,255,255,0.015) 2px, rgba(255,255,255,0.015) 3px)',
      }} />

      <TitleBar
        accent={accent}
        time={time}
        staticInfo={staticInfo}
        connected={connected}
        uptimeSec={current?.uptimeSec ?? 0}
        onTweaks={() => setTweaksOpen((v) => !v)}
        tweaksOpen={tweaksOpen}
      />

      <StatusStrip current={current} accent={accent} accent2={accent2} />

      <div style={{
        flex: 1,
        padding: 12,
        display: 'grid',
        gridTemplateColumns: 'repeat(3, 1fr)',
        gridTemplateRows: 'repeat(3, 1fr)',
        gap: 10,
        background: bg,
        overflow: 'hidden',
        minHeight: 0,
      }}>
        {current ? (
          <>
            {Array.from({ length: 9 }, (_, i) => {
              const col = i % 3;
              const row = Math.floor(i / 3);
              return (
                <CellDrop
                  key={`cell-${col}-${row}`}
                  col={col}
                  row={row}
                  accent={accent}
                  onDropMove={(src) => layoutApi.moveTo(src, col, row)}
                />
              );
            })}
            {MODULE_IDS.filter((id) => !layoutApi.layout[id].hidden).map((id) => (
              <ModuleFrame
                key={id}
                id={id}
                cfg={layoutApi.layout[id]}
                accent={accent}
                onSwap={layoutApi.swap}
                onCycleSize={layoutApi.cycleSize}
                onHide={layoutApi.toggleHidden}
              >
                {renderPanel(id, {
                  current,
                  buffers,
                  accent,
                  accent2,
                  chartType: settings.chartType,
                  cpuModel: staticInfo?.cpuModel ?? '',
                  threadCount: staticInfo?.cpuThreads ?? current.cpu.perCore.length,
                  totalMemGb,
                })}
              </ModuleFrame>
            ))}
          </>
        ) : (
          <div style={{
            gridColumn: 'span 3',
            gridRow: 'span 3',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            ...techStyle,
            fontSize: 12,
            color: accent,
            letterSpacing: '0.3em',
          }}>
            ▸ INITIALIZING TELEMETRY LINK…
          </div>
        )}
      </div>

      {tweaksOpen && (
        <TweaksPanel
          settings={settings}
          updateTweak={updateTweak}
          onClose={() => setTweaksOpen(false)}
          accent={accent}
          layoutApi={layoutApi}
        />
      )}
    </div>
  );
}

function TitleBar({
  accent, time, staticInfo, connected, uptimeSec, onTweaks, tweaksOpen,
}: {
  accent: string;
  time: Date;
  staticInfo: ReturnType<typeof useMetrics>['staticInfo'];
  connected: boolean;
  uptimeSec: number;
  onTweaks: () => void;
  tweaksOpen: boolean;
}) {
  const ts = time.toLocaleTimeString('en-US', { hour12: false });
  const ds = time.toLocaleDateString('en-US', { month: '2-digit', day: '2-digit', year: 'numeric' });
  const uptime = formatUptime(uptimeSec);

  return (
    <div style={{
      height: 44,
      display: 'flex',
      alignItems: 'center',
      padding: '0 14px',
      background: 'linear-gradient(180deg, #0a0d14, #05060a)',
      borderBottom: `1px solid ${hexA(accent, 0.25)}`,
      position: 'relative',
      flexShrink: 0,
      WebkitAppRegion: 'drag',
    } as React.CSSProperties}>
      <TrafficLights />
      <div style={{ width: 24 }} />

      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
        <div style={{
          width: 26,
          height: 26,
          borderRadius: 4,
          overflow: 'hidden',
          border: `1px solid ${hexA(accent, 0.4)}`,
          boxShadow: `0 0 10px ${hexA(accent, 0.4)}`,
          flexShrink: 0,
        }}>
          <img
            src={tcatLogo}
            alt="Tcat"
            draggable={false}
            style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
          />
        </div>
        <div style={{
          ...displayStyle,
          fontSize: 15,
          fontWeight: 800,
          color: 'var(--text-0)',
          textShadow: `0 0 10px ${hexA(accent, 0.6)}`,
        }}>
          TCAT<span style={{ color: accent }}>::</span>MONITOR
        </div>
        <div style={{
          ...monoStyle,
          fontSize: 9,
          color: 'var(--text-2)',
          padding: '1px 5px',
          border: `1px solid ${hexA(accent, 0.3)}`,
          letterSpacing: '0.1em',
        }}>v4.2.1_ALPHA</div>
      </div>

      <div style={{ flex: 1 }} />

      <div style={{ display: 'flex', gap: 14, alignItems: 'center' }}>
        <StatusBit label="UPTIME" value={uptime} />
        <StatusBit label="KERNEL" value={(staticInfo?.kernel ?? '—').slice(0, 20).toUpperCase()} />
        <StatusBit label="HOST" value={(staticInfo?.hostname ?? '—').slice(0, 16)} />
      </div>

      <div style={{ flex: 1 }} />

      <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
        <div style={{
          display: 'flex',
          gap: 5,
          alignItems: 'center',
          padding: '3px 8px',
          border: `1px solid ${hexA(connected ? PALETTE.green : PALETTE.red, 0.4)}`,
          borderRadius: 2,
        }}>
          <div style={{
            width: 6,
            height: 6,
            borderRadius: '50%',
            background: connected ? PALETTE.green : PALETTE.red,
            boxShadow: glow(connected ? PALETTE.green : PALETTE.red, 1),
            animation: 'pulse 1.2s infinite',
          }} />
          <div style={{ ...techStyle, fontSize: 9, color: connected ? PALETTE.green : PALETTE.red, fontWeight: 600 }}>
            {connected ? 'LIVE' : 'OFFLINE'}
          </div>
        </div>

        <button
          onClick={onTweaks}
          style={{
            background: tweaksOpen ? hexA(accent, 0.2) : 'transparent',
            border: `1px solid ${hexA(accent, 0.4)}`,
            color: accent,
            ...techStyle,
            fontSize: 10,
            fontWeight: 600,
            padding: '5px 10px',
            cursor: 'pointer',
            borderRadius: 2,
            letterSpacing: '0.15em',
            WebkitAppRegion: 'no-drag',
          } as React.CSSProperties}
        >⚙ TWEAKS</button>

        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 0, lineHeight: 1 }}>
          <div style={{ ...displayStyle, fontSize: 16, fontWeight: 700, color: accent, textShadow: `0 0 8px ${hexA(accent, 0.6)}` }}>{ts}</div>
          <div style={{ ...monoStyle, fontSize: 9, color: 'var(--text-2)' }}>{ds}</div>
        </div>
      </div>
    </div>
  );
}

function StatusBit({ label, value }: { label: string; value: string }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 1, lineHeight: 1 }}>
      <div style={{ ...techStyle, fontSize: 8, color: 'var(--text-2)', fontWeight: 600 }}>{label}</div>
      <div style={{ ...monoStyle, fontSize: 11, color: 'var(--text-0)', fontWeight: 500 }}>{value}</div>
    </div>
  );
}

function formatUptime(sec: number): string {
  if (!sec) return '—';
  const d = Math.floor(sec / 86400);
  const h = Math.floor((sec % 86400) / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = Math.floor(sec % 60);
  return `${d}d ${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
}

function StatusStrip({ current, accent, accent2 }: { current: SystemMetrics | null; accent: string; accent2: string }) {
  const items = useMemo(() => {
    if (!current) return [];
    const memPct = current.memory.total ? (current.memory.used / current.memory.total) * 100 : 0;
    const rxMbps = (current.network.reduce((s, n) => s + n.rxRate, 0) * 8) / 1024 / 1024;
    const txMbps = (current.network.reduce((s, n) => s + n.txRate, 0) * 8) / 1024 / 1024;
    return [
      { label: 'CPU', value: current.cpu.total.toFixed(0) + '%', color: current.cpu.total > 80 ? PALETTE.red : accent },
      { label: 'GPU', value: (current.gpu[0]?.utilization ?? 0).toFixed(0) + '%', color: PALETTE.green },
      { label: 'MEM', value: memPct.toFixed(0) + '%', color: accent2 },
      { label: 'NET↓', value: rxMbps.toFixed(0) + 'M', color: accent },
      { label: 'NET↑', value: txMbps.toFixed(0) + 'M', color: PALETTE.magenta },
      { label: 'PWR', value: current.power.total.toFixed(0) + 'W', color: PALETTE.amber },
      {
        label: 'TEMP',
        value: current.cpu.temperature ? current.cpu.temperature.toFixed(0) + '°C' : '—',
        color: current.cpu.temperature && current.cpu.temperature > 80 ? PALETTE.red : PALETTE.green,
      },
      {
        label: 'BATT',
        value: current.battery.hasBattery ? current.battery.level.toFixed(0) + '%' : 'AC',
        color: !current.battery.hasBattery ? PALETTE.green : current.battery.level > 30 ? PALETTE.green : PALETTE.red,
      },
    ];
  }, [current, accent, accent2]);

  const hashSeed = current ? current.timestamp : 0;

  return (
    <div style={{
      height: 28,
      display: 'flex',
      alignItems: 'center',
      padding: '0 14px',
      gap: 18,
      background: 'linear-gradient(180deg, #0a0d14, #07090f)',
      borderBottom: `1px solid ${hexA(accent, 0.15)}`,
      flexShrink: 0,
      overflow: 'hidden',
    }}>
      <div style={{
        ...techStyle,
        fontSize: 9,
        color: PALETTE.green,
        fontWeight: 700,
        display: 'flex',
        alignItems: 'center',
        gap: 5,
      }}>
        <div style={{
          width: 6,
          height: 6,
          borderRadius: '50%',
          background: PALETTE.green,
          boxShadow: glow(PALETTE.green, 1),
          animation: 'pulse 1.2s infinite',
        }} />
        SYSTEM NOMINAL
      </div>

      <div style={{ width: 1, height: 12, background: hexA(accent, 0.2) }} />

      {items.map((it, i) => (
        <div key={i} style={{ display: 'flex', alignItems: 'baseline', gap: 4 }}>
          <span style={{ ...techStyle, fontSize: 9, color: 'var(--text-2)', fontWeight: 600 }}>{it.label}</span>
          <span style={{ ...monoStyle, fontSize: 11, color: it.color, fontWeight: 600 }}>{it.value}</span>
        </div>
      ))}

      <div style={{ flex: 1 }} />
      <div style={{ ...monoStyle, fontSize: 9, color: 'var(--text-2)' }}>
        ▸ TRANSMITTING :: 0x{hashSeed.toString(16).toUpperCase().slice(-8).padStart(8, '0')}
      </div>
    </div>
  );
}

interface PanelRenderArgs {
  current: SystemMetrics;
  buffers: Buffers;
  accent: string;
  accent2: string;
  chartType: AppSettings['chartType'];
  cpuModel: string;
  threadCount: number;
  totalMemGb: number;
}

function renderPanel(id: ModuleId, a: PanelRenderArgs) {
  switch (id) {
    case 'cpu':
      return <CPUPanel current={a.current} buffers={a.buffers} accent={a.accent} chartType={a.chartType} cpuModel={a.cpuModel} threadCount={a.threadCount} />;
    case 'ram':
      return <RAMPanel current={a.current} buffers={a.buffers} accent={a.accent2} totalGb={a.totalMemGb} />;
    case 'gpu':
      return <GPUPanel current={a.current} buffers={a.buffers} accent={PALETTE.green} />;
    case 'storage':
      return <StoragePanel current={a.current} buffers={a.buffers} accent={PALETTE.amber} />;
    case 'network':
      return <NetworkPanel current={a.current} buffers={a.buffers} accent={a.accent} />;
    case 'thermal':
      return <ThermalPanel current={a.current} accent={PALETTE.amber} />;
    case 'processes':
      return <ProcessPanel current={a.current} accent={a.accent} />;
    case 'power':
      return <PowerPanel current={a.current} buffers={a.buffers} accent={a.accent2} />;
  }
}

interface ModuleFrameProps {
  id: ModuleId;
  cfg: ModuleCfg;
  accent: string;
  onSwap: (a: ModuleId, b: ModuleId) => void;
  onCycleSize: (id: ModuleId) => void;
  onHide: (id: ModuleId) => void;
  children: React.ReactNode;
}

function CellDrop({
  col, row, accent, onDropMove,
}: {
  col: number;
  row: number;
  accent: string;
  onDropMove: (src: ModuleId) => void;
}) {
  const [over, setOver] = useState(false);
  return (
    <div
      onDragOver={(e) => {
        if (e.dataTransfer.types.includes('application/x-nexus-module')) {
          e.preventDefault();
          e.dataTransfer.dropEffect = 'move';
          setOver(true);
        }
      }}
      onDragLeave={() => setOver(false)}
      onDrop={(e) => {
        e.preventDefault();
        setOver(false);
        const src = e.dataTransfer.getData('application/x-nexus-module') as ModuleId;
        if (src) onDropMove(src);
      }}
      style={{
        gridColumn: `${col + 1}`,
        gridRow: `${row + 1}`,
        minHeight: 0,
        position: 'relative',
        zIndex: 0,
        border: over ? `2px dashed ${accent}` : `1px dashed ${hexA(accent, 0.08)}`,
        background: over ? hexA(accent, 0.06) : 'transparent',
        borderRadius: 4,
        transition: 'background 0.1s, border 0.1s',
      }}
    />
  );
}

function ModuleFrame({ id, cfg, accent, onSwap, onCycleSize, onHide, children }: ModuleFrameProps) {
  const [over, setOver] = useState(false);
  const [dragging, setDragging] = useState(false);

  return (
    <div
      draggable
      onDragStart={(e) => {
        e.dataTransfer.setData('application/x-nexus-module', id);
        e.dataTransfer.effectAllowed = 'move';
        setDragging(true);
      }}
      onDragEnd={() => setDragging(false)}
      onDragOver={(e) => {
        if (e.dataTransfer.types.includes('application/x-nexus-module')) {
          e.preventDefault();
          e.dataTransfer.dropEffect = 'move';
          setOver(true);
        }
      }}
      onDragLeave={() => setOver(false)}
      onDrop={(e) => {
        e.preventDefault();
        setOver(false);
        const src = e.dataTransfer.getData('application/x-nexus-module') as ModuleId;
        if (src && src !== id) onSwap(src, id);
      }}
      style={{
        gridColumn: `${cfg.col + 1} / span ${cfg.w}`,
        gridRow: `${cfg.row + 1} / span ${cfg.h}`,
        position: 'relative',
        zIndex: 1,
        minHeight: 0,
        display: 'flex',
        flexDirection: 'column',
        cursor: dragging ? 'grabbing' : 'grab',
        opacity: dragging ? 0.55 : 1,
        outline: over ? `2px dashed ${accent}` : 'none',
        outlineOffset: -3,
        transition: 'opacity 0.1s, outline 0.1s',
      }}
    >
      {children}
      <ModuleFrameControls accent={accent} onCycleSize={() => onCycleSize(id)} onHide={() => onHide(id)} />
    </div>
  );
}

function ModuleFrameControls({ accent, onCycleSize, onHide }: { accent: string; onCycleSize: () => void; onHide: () => void }) {
  const btn: React.CSSProperties = {
    width: 18,
    height: 18,
    background: 'rgba(15,19,32,0.85)',
    border: `1px solid ${hexA(accent, 0.4)}`,
    color: accent,
    cursor: 'pointer',
    padding: 0,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontSize: 11,
    lineHeight: 1,
    borderRadius: 2,
  };
  return (
    <div
      onMouseDown={(e) => e.stopPropagation()}
      style={{
        position: 'absolute',
        top: 8,
        right: 16,
        display: 'flex',
        gap: 4,
        zIndex: 5,
      }}
    >
      <button
        draggable={false}
        onClick={onCycleSize}
        style={btn}
        title="Cycle size (1×1 / 2×1 / 1×2)"
      >⊞</button>
      <button
        draggable={false}
        onClick={onHide}
        style={btn}
        title="Hide module"
      >−</button>
    </div>
  );
}

function TweaksPanel({
  settings, updateTweak, onClose, accent, layoutApi,
}: {
  settings: AppSettings;
  updateTweak: <K extends keyof AppSettings>(k: K, v: AppSettings[K]) => void;
  onClose: () => void;
  accent: string;
  layoutApi: ReturnType<typeof useLayout>;
}) {
  const hiddenIds = MODULE_IDS.filter((id) => layoutApi.layout[id].hidden);
  return (
    <div style={{
      position: 'absolute',
      top: 80,
      right: 14,
      width: 260,
      background: 'linear-gradient(180deg, rgba(15,19,32,0.98), rgba(10,13,20,0.98))',
      border: `1px solid ${hexA(accent, 0.4)}`,
      borderRadius: 4,
      padding: 0,
      zIndex: 1000,
      boxShadow: `0 0 0 1px ${hexA(accent, 0.15)}, 0 20px 60px rgba(0,0,0,0.6), 0 0 40px ${hexA(accent, 0.2)}`,
      backdropFilter: 'blur(10px)',
    }}>
      <Notches accent={accent} />
      <div style={{
        display: 'flex',
        alignItems: 'center',
        padding: '10px 14px',
        borderBottom: `1px solid ${hexA(accent, 0.2)}`,
      }}>
        <div style={{
          ...techStyle,
          fontSize: 11,
          fontWeight: 700,
          color: accent,
          textShadow: `0 0 6px ${hexA(accent, 0.5)}`,
        }}>◆ TWEAKS</div>
        <div style={{ flex: 1 }} />
        <button
          onClick={onClose}
          style={{ background: 'transparent', border: 'none', color: 'var(--text-1)', cursor: 'pointer', fontSize: 16, lineHeight: 1 }}
        >×</button>
      </div>

      <div style={{ padding: 14, display: 'flex', flexDirection: 'column', gap: 16 }}>
        <TweakGroup label="ACCENT COLOR">
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: 6 }}>
            {(Object.entries(ACCENT_MAP) as Array<[AppSettings['accent'], typeof ACCENT_MAP[keyof typeof ACCENT_MAP]]>).map(([k, v]) => (
              <button
                key={k}
                onClick={() => updateTweak('accent', k)}
                style={{
                  height: 28,
                  background: hexA(v.primary, settings.accent === k ? 0.3 : 0.08),
                  border: `1.5px solid ${settings.accent === k ? v.primary : hexA(v.primary, 0.3)}`,
                  cursor: 'pointer',
                  borderRadius: 2,
                  boxShadow: settings.accent === k ? `0 0 12px ${hexA(v.primary, 0.6)}` : 'none',
                  padding: 0,
                }}
              >
                <div style={{
                  width: '100%',
                  height: '100%',
                  background: `linear-gradient(135deg, ${v.primary}, ${v.secondary})`,
                  opacity: settings.accent === k ? 1 : 0.6,
                }} />
              </button>
            ))}
          </div>
          <div style={{ ...monoStyle, fontSize: 9, color: accent, textAlign: 'center', marginTop: 4 }}>
            {ACCENT_MAP[settings.accent].name}
          </div>
        </TweakGroup>

        <TweakGroup label="CPU CORE VIEW">
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 6 }}>
            {(['line', 'bar', 'gauge'] as const).map((t) => (
              <button
                key={t}
                onClick={() => updateTweak('chartType', t)}
                style={{
                  padding: '8px 4px',
                  background: settings.chartType === t ? hexA(accent, 0.2) : 'rgba(20,26,42,0.6)',
                  border: `1px solid ${settings.chartType === t ? accent : hexA(accent, 0.2)}`,
                  color: settings.chartType === t ? accent : 'var(--text-1)',
                  cursor: 'pointer',
                  ...techStyle,
                  fontSize: 9,
                  fontWeight: 600,
                }}
              >{t.toUpperCase()}</button>
            ))}
          </div>
        </TweakGroup>

        <TweakGroup label={`UPDATE INTERVAL · ${(settings.intervalMs / 1000).toFixed(1)}s`}>
          <input
            type="range"
            min={500}
            max={5000}
            step={100}
            value={settings.intervalMs}
            onChange={(e) => updateTweak('intervalMs', Number(e.target.value))}
            style={{ width: '100%', accentColor: accent }}
          />
        </TweakGroup>

        <TweakGroup label={`HIDDEN MODULES · ${hiddenIds.length}`}>
          {hiddenIds.length === 0 ? (
            <div style={{ ...monoStyle, fontSize: 10, color: 'var(--text-2)' }}>NONE</div>
          ) : (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
              {hiddenIds.map((id) => (
                <button
                  key={id}
                  onClick={() => layoutApi.toggleHidden(id)}
                  style={{
                    padding: '5px 8px',
                    background: hexA(accent, 0.1),
                    border: `1px solid ${hexA(accent, 0.4)}`,
                    color: accent,
                    cursor: 'pointer',
                    ...techStyle,
                    fontSize: 9,
                    fontWeight: 600,
                  }}
                  title="Restore"
                >+ {MODULE_LABEL[id]}</button>
              ))}
            </div>
          )}
        </TweakGroup>

        <TweakGroup label="LAYOUT">
          <button
            onClick={() => layoutApi.reset()}
            style={{
              padding: '8px',
              background: 'rgba(20,26,42,0.6)',
              border: `1px solid ${hexA(accent, 0.3)}`,
              color: 'var(--text-1)',
              cursor: 'pointer',
              ...techStyle,
              fontSize: 10,
              fontWeight: 600,
            }}
          >↻ RESET LAYOUT</button>
        </TweakGroup>
      </div>
    </div>
  );
}

function TweakGroup({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
      <div style={{ ...techStyle, fontSize: 9, color: 'var(--text-2)', fontWeight: 600 }}>{label}</div>
      {children}
    </div>
  );
}
