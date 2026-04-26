// app.jsx — Main desktop app composition

const { useState, useEffect, useMemo } = React;

const TWEAKS_DEFAULTS = /*EDITMODE-BEGIN*/{
  "accent": "cyan",
  "theme": "dark",
  "chartType": "line"
}/*EDITMODE-END*/;

const ACCENT_MAP = {
  cyan:    { primary: '#00eaff', secondary: '#ff2bd6', name: 'ICE CYAN' },
  magenta: { primary: '#ff2bd6', secondary: '#00eaff', name: 'NEON PINK' },
  green:   { primary: '#39ff88', secondary: '#9b5cff', name: 'MATRIX GREEN' },
  amber:   { primary: '#ffb020', secondary: '#ff3355', name: 'AMBER ALERT' },
  purple:  { primary: '#9b5cff', secondary: '#00eaff', name: 'VAPOR PURPLE' },
};

function App() {
  const state = useSim();
  const [time, setTime] = useState(new Date());
  const [tweaks, setTweaks] = useState(() => {
    try { return JSON.parse(localStorage.getItem('nexus-tweaks')) || TWEAKS_DEFAULTS; }
    catch { return TWEAKS_DEFAULTS; }
  });
  const [tweaksOpen, setTweaksOpen] = useState(false);

  useEffect(() => {
    const t = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    localStorage.setItem('nexus-tweaks', JSON.stringify(tweaks));
  }, [tweaks]);

  // edit mode protocol
  useEffect(() => {
    const onMsg = (e) => {
      if (e.data?.type === '__activate_edit_mode') setTweaksOpen(true);
      if (e.data?.type === '__deactivate_edit_mode') setTweaksOpen(false);
    };
    window.addEventListener('message', onMsg);
    window.parent.postMessage({ type: '__edit_mode_available' }, '*');
    return () => window.removeEventListener('message', onMsg);
  }, []);

  const accent = ACCENT_MAP[tweaks.accent].primary;
  const accent2 = ACCENT_MAP[tweaks.accent].secondary;

  const theme = tweaks.theme;
  const isDark = theme === 'dark';

  const updateTweak = (k, v) => {
    setTweaks(t => {
      const next = { ...t, [k]: v };
      window.parent.postMessage({ type: '__edit_mode_set_keys', edits: { [k]: v } }, '*');
      return next;
    });
  };

  return (
    <div style={{
      '--accent': accent,
      '--accent2': accent2,
    }}>
      {/* keyframes */}
      <style>{`
        @keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
        @keyframes pulse { 0%, 100% { opacity: 1; } 50% { opacity: 0.3; } }
        @keyframes scanline {
          0% { transform: translateY(-100%); }
          100% { transform: translateY(100%); }
        }
        @keyframes flicker {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.92; }
        }
        @keyframes marquee {
          0% { transform: translateX(0); }
          100% { transform: translateX(-50%); }
        }
      `}</style>

      <WindowChrome
        state={state}
        time={time}
        accent={accent}
        accent2={accent2}
        isDark={isDark}
        tweaks={tweaks}
        updateTweak={updateTweak}
        tweaksOpen={tweaksOpen}
        setTweaksOpen={setTweaksOpen}
      />
    </div>
  );
}

function WindowChrome({ state, time, accent, accent2, isDark, tweaks, updateTweak, tweaksOpen, setTweaksOpen }) {
  const bg = isDark
    ? 'linear-gradient(180deg, #05060a 0%, #0a0d14 100%)'
    : 'linear-gradient(180deg, #f0f4fb 0%, #e2e8f4 100%)';

  const textColor = isDark ? 'var(--text-0)' : '#1a1f3a';

  return (
    <div style={{
      width: 1280,
      height: 820,
      background: '#000',
      borderRadius: 10,
      overflow: 'hidden',
      boxShadow: `0 0 0 1px ${hexA(accent, 0.25)}, 0 40px 120px rgba(0,0,0,0.8), 0 0 80px ${hexA(accent, 0.15)}`,
      display: 'flex',
      flexDirection: 'column',
      position: 'relative',
      fontFamily: '"Rajdhani", sans-serif',
    }}>
      {/* subtle scanline effect */}
      <div style={{
        position: 'absolute', inset: 0, pointerEvents: 'none', zIndex: 100,
        backgroundImage: 'repeating-linear-gradient(0deg, transparent 0px, transparent 2px, rgba(255,255,255,0.015) 2px, rgba(255,255,255,0.015) 3px)',
      }} />

      {/* Title bar */}
      <TitleBar accent={accent} time={time} state={state} onTweaks={() => setTweaksOpen(v => !v)} tweaksOpen={tweaksOpen} />

      {/* Status strip */}
      <StatusStrip state={state} accent={accent} accent2={accent2} />

      {/* Main grid */}
      <div style={{
        flex: 1,
        padding: 12,
        display: 'grid',
        gridTemplateColumns: 'repeat(12, 1fr)',
        gridAutoRows: '1fr',
        gap: 10,
        background: bg,
        overflow: 'hidden',
        minHeight: 0,
      }}>
        {/* Row 1 — CPU wide, RAM */}
        <CPUPanel cpu={state.cpu} accent={accent} chartType={tweaks.chartType} />
        <RAMPanel ram={state.ram} accent={accent2} />

        {/* Row 2 — GPU, Storage, Network */}
        <GPUPanel gpu={state.gpu} accent={PALETTE.green} />
        <StoragePanel disks={state.disks} accent={PALETTE.amber} />
        <NetworkPanel net={state.net} accent={accent} />

        {/* Row 3 — Thermal, Processes wide, Power */}
        <ThermalPanel thermals={state.thermals} accent={PALETTE.amber} />
        <ProcessPanel processes={state.processes} accent={accent} />
        <PowerPanel power={state.power} battery={state.battery} accent={accent2} />
      </div>

      {tweaksOpen && (
        <TweaksPanel
          tweaks={tweaks}
          updateTweak={updateTweak}
          onClose={() => setTweaksOpen(false)}
          accent={accent}
        />
      )}
    </div>
  );
}

// ───────── Title bar ─────────
function TitleBar({ accent, time, state, onTweaks, tweaksOpen }) {
  const ts = time.toLocaleTimeString('en-US', { hour12: false });
  const ds = time.toLocaleDateString('en-US', { month: '2-digit', day: '2-digit', year: 'numeric' });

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
    }}>
      <TrafficLights />

      <div style={{ width: 24 }} />

      {/* Brand mark */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none">
          <path d="M4 4 L12 2 L20 4 L20 14 L12 22 L4 14 Z" stroke={accent} strokeWidth="1.5" fill={hexA(accent, 0.1)} />
          <path d="M8 8 L12 6 L16 8 L16 13 L12 17 L8 13 Z" stroke={accent} strokeWidth="1" fill={accent} fillOpacity="0.3" />
          <circle cx="12" cy="11" r="1.5" fill={accent} />
        </svg>
        <div style={{
          ...displayStyle,
          fontSize: 15,
          fontWeight: 800,
          color: 'var(--text-0)',
          textShadow: `0 0 10px ${hexA(accent, 0.6)}`,
        }}>NEXUS<span style={{ color: accent }}>::</span>MONITOR</div>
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

      {/* Center status */}
      <div style={{ display: 'flex', gap: 14, alignItems: 'center' }}>
        <StatusBit label="UPTIME" value="14d 06:42:17" accent={accent} />
        <StatusBit label="KERNEL" value="6.8.0-LINUX" accent={accent} />
      </div>

      <div style={{ flex: 1 }} />

      {/* Right — clock + tweaks */}
      <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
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
          }}
        >⚙ TWEAKS</button>

        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 0, lineHeight: 1 }}>
          <div style={{ ...displayStyle, fontSize: 16, fontWeight: 700, color: accent, textShadow: `0 0 8px ${hexA(accent, 0.6)}` }}>{ts}</div>
          <div style={{ ...monoStyle, fontSize: 9, color: 'var(--text-2)' }}>{ds} UTC</div>
        </div>
      </div>
    </div>
  );
}

function StatusBit({ label, value, accent }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 1, lineHeight: 1 }}>
      <div style={{ ...techStyle, fontSize: 8, color: 'var(--text-2)', fontWeight: 600 }}>{label}</div>
      <div style={{ ...monoStyle, fontSize: 11, color: 'var(--text-0)', fontWeight: 500 }}>{value}</div>
    </div>
  );
}

// ───────── Status strip (secondary bar) ─────────
function StatusStrip({ state, accent, accent2 }) {
  const items = [
    { label: 'CPU', value: state.cpu.total.toFixed(0) + '%', color: state.cpu.total > 80 ? PALETTE.red : accent },
    { label: 'GPU', value: state.gpu.util.toFixed(0) + '%', color: PALETTE.green },
    { label: 'MEM', value: state.ram.used.toFixed(0) + '%', color: accent2 },
    { label: 'NET↓', value: state.net.down.toFixed(0) + 'M', color: accent },
    { label: 'NET↑', value: state.net.up.toFixed(0) + 'M', color: PALETTE.magenta },
    { label: 'PWR', value: state.power.total.toFixed(0) + 'W', color: PALETTE.amber },
    { label: 'TEMP', value: state.cpu.temp.toFixed(0) + '°C', color: state.cpu.temp > 80 ? PALETTE.red : PALETTE.green },
    { label: 'BATT', value: state.battery.level.toFixed(0) + '%', color: state.battery.level > 30 ? PALETTE.green : PALETTE.red },
  ];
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
        display: 'flex', alignItems: 'center', gap: 5,
      }}>
        <div style={{
          width: 6, height: 6, borderRadius: '50%',
          background: PALETTE.green, boxShadow: glow(PALETTE.green, 1),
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
        ▸ TRANSMITTING :: 0x{(state.t * 1000 | 0).toString(16).toUpperCase().padStart(8, '0')}
      </div>
    </div>
  );
}

// ───────── Tweaks panel ─────────
function TweaksPanel({ tweaks, updateTweak, onClose, accent }) {
  return (
    <div style={{
      position: 'absolute',
      top: 80, right: 14,
      width: 240,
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
        display: 'flex', alignItems: 'center',
        padding: '10px 14px',
        borderBottom: `1px solid ${hexA(accent, 0.2)}`,
      }}>
        <div style={{
          ...techStyle, fontSize: 11, fontWeight: 700, color: accent,
          textShadow: `0 0 6px ${hexA(accent, 0.5)}`,
        }}>◆ TWEAKS</div>
        <div style={{ flex: 1 }} />
        <button onClick={onClose} style={{
          background: 'transparent',
          border: 'none',
          color: 'var(--text-1)',
          cursor: 'pointer',
          fontSize: 16, lineHeight: 1,
        }}>×</button>
      </div>
      <div style={{ padding: 14, display: 'flex', flexDirection: 'column', gap: 16 }}>
        <TweakGroup label="ACCENT COLOR">
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: 6 }}>
            {Object.entries(ACCENT_MAP).map(([k, v]) => (
              <button key={k} onClick={() => updateTweak('accent', k)} style={{
                height: 28,
                background: hexA(v.primary, tweaks.accent === k ? 0.3 : 0.08),
                border: `1.5px solid ${tweaks.accent === k ? v.primary : hexA(v.primary, 0.3)}`,
                cursor: 'pointer',
                borderRadius: 2,
                boxShadow: tweaks.accent === k ? `0 0 12px ${hexA(v.primary, 0.6)}` : 'none',
                padding: 0,
              }}>
                <div style={{
                  width: '100%', height: '100%',
                  background: `linear-gradient(135deg, ${v.primary}, ${v.secondary})`,
                  opacity: tweaks.accent === k ? 1 : 0.6,
                }} />
              </button>
            ))}
          </div>
          <div style={{ ...monoStyle, fontSize: 9, color: accent, textAlign: 'center', marginTop: 4 }}>
            {ACCENT_MAP[tweaks.accent].name}
          </div>
        </TweakGroup>

        <TweakGroup label="THEME">
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
            {['dark', 'light'].map(t => (
              <button key={t} onClick={() => updateTweak('theme', t)} style={{
                padding: '8px',
                background: tweaks.theme === t ? hexA(accent, 0.2) : 'rgba(20,26,42,0.6)',
                border: `1px solid ${tweaks.theme === t ? accent : hexA(accent, 0.2)}`,
                color: tweaks.theme === t ? accent : 'var(--text-1)',
                cursor: 'pointer',
                ...techStyle,
                fontSize: 10,
                fontWeight: 600,
              }}>{t.toUpperCase()}</button>
            ))}
          </div>
        </TweakGroup>

        <TweakGroup label="CPU CORE VIEW">
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 6 }}>
            {['line', 'bar', 'gauge'].map(t => (
              <button key={t} onClick={() => updateTweak('chartType', t)} style={{
                padding: '8px 4px',
                background: tweaks.chartType === t ? hexA(accent, 0.2) : 'rgba(20,26,42,0.6)',
                border: `1px solid ${tweaks.chartType === t ? accent : hexA(accent, 0.2)}`,
                color: tweaks.chartType === t ? accent : 'var(--text-1)',
                cursor: 'pointer',
                ...techStyle,
                fontSize: 9,
                fontWeight: 600,
              }}>{t.toUpperCase()}</button>
            ))}
          </div>
        </TweakGroup>
      </div>
    </div>
  );
}

function TweakGroup({ label, children }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
      <div style={{ ...techStyle, fontSize: 9, color: 'var(--text-2)', fontWeight: 600 }}>{label}</div>
      {children}
    </div>
  );
}

ReactDOM.createRoot(document.getElementById('root')).render(<App />);
