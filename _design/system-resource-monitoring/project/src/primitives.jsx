// primitives.jsx — Reusable cyberpunk UI atoms

const PALETTE = {
  cyan: '#00eaff',
  magenta: '#ff2bd6',
  green: '#39ff88',
  amber: '#ffb020',
  red: '#ff3355',
  purple: '#9b5cff',
  blue: '#3d7bff',
};

function glow(color, strength = 1) {
  return `0 0 ${8 * strength}px ${color}aa, 0 0 ${24 * strength}px ${color}55`;
}

// Hex with alpha (0-1)
function hexA(hex, a) {
  const n = parseInt(hex.slice(1), 16);
  const r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
  return `rgba(${r},${g},${b},${a})`;
}

// Monospace tabular digit style
const monoStyle = {
  fontFamily: '"JetBrains Mono", ui-monospace, monospace',
  fontVariantNumeric: 'tabular-nums',
  letterSpacing: '0.02em',
};

const techStyle = {
  fontFamily: '"Rajdhani", sans-serif',
  letterSpacing: '0.12em',
  textTransform: 'uppercase',
};

const displayStyle = {
  fontFamily: '"Orbitron", sans-serif',
  letterSpacing: '0.08em',
};

// ───────── Panel — bordered container with neon accent ─────────
function Panel({ title, accent = PALETTE.cyan, children, style = {}, right, tag, span }) {
  return (
    <div style={{
      background: 'linear-gradient(180deg, rgba(15,19,32,0.85) 0%, rgba(10,13,20,0.95) 100%)',
      border: `1px solid ${hexA(accent, 0.18)}`,
      borderRadius: 4,
      position: 'relative',
      display: 'flex',
      flexDirection: 'column',
      minHeight: 0,
      gridColumn: span,
      boxShadow: `inset 0 1px 0 ${hexA(accent, 0.08)}, 0 1px 12px ${hexA(accent, 0.04)}`,
      ...style,
    }}>
      {/* corner notches */}
      <Notches accent={accent} />

      {/* header */}
      {title && (
        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: 10,
          padding: '8px 12px',
          borderBottom: `1px solid ${hexA(accent, 0.12)}`,
          minHeight: 34,
          flexShrink: 0,
        }}>
          <div style={{
            width: 3, height: 12,
            background: accent,
            boxShadow: glow(accent, 0.8),
          }} />
          <div style={{
            ...techStyle,
            fontSize: 11,
            fontWeight: 600,
            color: 'var(--text-0)',
          }}>{title}</div>
          {tag && (
            <div style={{
              ...monoStyle,
              fontSize: 9,
              fontWeight: 500,
              padding: '2px 6px',
              border: `1px solid ${hexA(accent, 0.3)}`,
              color: accent,
              borderRadius: 2,
              letterSpacing: '0.1em',
            }}>{tag}</div>
          )}
          <div style={{ flex: 1 }} />
          {right}
        </div>
      )}

      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minHeight: 0, padding: 12 }}>
        {children}
      </div>
    </div>
  );
}

// Decorative corner brackets
function Notches({ accent }) {
  const len = 10;
  const c = { position: 'absolute', width: len, height: len, borderColor: accent, pointerEvents: 'none' };
  return (
    <React.Fragment>
      <div style={{ ...c, top: -1, left: -1, borderTop: `1.5px solid ${accent}`, borderLeft: `1.5px solid ${accent}` }} />
      <div style={{ ...c, top: -1, right: -1, borderTop: `1.5px solid ${accent}`, borderRight: `1.5px solid ${accent}` }} />
      <div style={{ ...c, bottom: -1, left: -1, borderBottom: `1.5px solid ${accent}`, borderLeft: `1.5px solid ${accent}` }} />
      <div style={{ ...c, bottom: -1, right: -1, borderBottom: `1.5px solid ${accent}`, borderRight: `1.5px solid ${accent}` }} />
    </React.Fragment>
  );
}

// ───────── Big neon number ─────────
function BigNumber({ value, unit, color = PALETTE.cyan, decimals = 0, size = 38, label }) {
  const v = typeof value === 'number' ? value.toFixed(decimals) : value;
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 2, lineHeight: 1 }}>
      {label && (
        <div style={{ ...techStyle, fontSize: 9, color: 'var(--text-2)', fontWeight: 500 }}>{label}</div>
      )}
      <div style={{ display: 'flex', alignItems: 'baseline', gap: 6 }}>
        <div style={{
          ...displayStyle,
          fontSize: size,
          fontWeight: 700,
          color: color,
          textShadow: `0 0 14px ${hexA(color, 0.5)}`,
          lineHeight: 1,
        }}>{v}</div>
        {unit && (
          <div style={{
            ...techStyle,
            fontSize: 10,
            color: 'var(--text-1)',
            fontWeight: 600,
          }}>{unit}</div>
        )}
      </div>
    </div>
  );
}

// ───────── Mini stat — compact label+number ─────────
function MiniStat({ label, value, unit, color = 'var(--text-0)', size = 14 }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 2, lineHeight: 1 }}>
      <div style={{ ...techStyle, fontSize: 9, color: 'var(--text-2)', fontWeight: 500 }}>{label}</div>
      <div style={{ display: 'flex', alignItems: 'baseline', gap: 3 }}>
        <div style={{ ...monoStyle, fontSize: size, fontWeight: 600, color }}>{value}</div>
        {unit && <div style={{ ...techStyle, fontSize: 9, color: 'var(--text-2)', fontWeight: 500 }}>{unit}</div>}
      </div>
    </div>
  );
}

// ───────── Progress bar — neon segmented ─────────
function BarMeter({ value, max = 100, color = PALETTE.cyan, height = 6, segments = 0, showValue = false }) {
  const pct = Math.max(0, Math.min(100, (value / max) * 100));

  if (segments > 0) {
    const filledCount = Math.round((pct / 100) * segments);
    return (
      <div style={{ display: 'flex', gap: 2, height, width: '100%' }}>
        {Array.from({ length: segments }).map((_, i) => {
          const active = i < filledCount;
          return (
            <div key={i} style={{
              flex: 1,
              background: active ? color : hexA(color, 0.08),
              boxShadow: active ? `0 0 6px ${hexA(color, 0.6)}` : 'none',
              transition: 'background 0.1s',
            }} />
          );
        })}
      </div>
    );
  }

  return (
    <div style={{
      width: '100%', height, background: hexA(color, 0.08),
      border: `1px solid ${hexA(color, 0.2)}`,
      position: 'relative', overflow: 'hidden',
    }}>
      <div style={{
        width: `${pct}%`, height: '100%',
        background: `linear-gradient(90deg, ${hexA(color, 0.6)}, ${color})`,
        boxShadow: `0 0 8px ${hexA(color, 0.8)}`,
        transition: 'width 0.15s linear',
      }} />
    </div>
  );
}

// ───────── Traffic lights (macOS) ─────────
function TrafficLights() {
  const dot = (bg) => (
    <div style={{
      width: 12, height: 12, borderRadius: '50%',
      background: bg,
      border: `1px solid ${hexA(bg, 0.8)}`,
      boxShadow: `inset 0 0 2px rgba(0,0,0,0.4), 0 0 6px ${hexA(bg, 0.3)}`,
    }} />
  );
  return (
    <div style={{ display: 'flex', gap: 7, alignItems: 'center' }}>
      {dot('#ff3355')}{dot('#ffb020')}{dot('#39ff88')}
    </div>
  );
}

Object.assign(window, {
  PALETTE, hexA, glow, monoStyle, techStyle, displayStyle,
  Panel, Notches, BigNumber, MiniStat, BarMeter, TrafficLights,
});
