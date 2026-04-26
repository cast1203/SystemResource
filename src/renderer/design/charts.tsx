import React from 'react';
import { PALETTE, hexA, displayStyle, monoStyle, techStyle } from './primitives';

interface LineChartProps {
  data: number[];
  max?: number;
  color?: string;
  height?: number;
  width?: number;
  showGrid?: boolean;
  strokeWidth?: number;
  showArea?: boolean;
  showLast?: boolean;
  minY?: number;
  pad?: number;
}

export function LineChart({
  data,
  max = 100,
  color = PALETTE.cyan,
  height = 80,
  width = 300,
  showGrid = true,
  strokeWidth = 1.5,
  showArea = true,
  showLast = true,
  minY = 0,
  pad = 0,
}: LineChartProps) {
  const gradId = React.useId();
  if (!data || data.length === 0) return null;
  const n = data.length;
  const w = width;
  const h = height;
  const range = max - minY || 1;
  const x = (i: number) => (i / Math.max(1, n - 1)) * w;
  const y = (v: number) => h - ((Math.max(minY, Math.min(max, v)) - minY) / range) * (h - pad * 2) - pad;
  const points = data.map((v, i) => `${x(i)},${y(v)}`).join(' ');
  const areaPath = `M 0,${h} L ${points.split(' ').join(' L ')} L ${w},${h} Z`;

  return (
    <svg width="100%" height={h} viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none" style={{ display: 'block', overflow: 'visible' }}>
      <defs>
        <linearGradient id={gradId} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.4" />
          <stop offset="100%" stopColor={color} stopOpacity="0" />
        </linearGradient>
        <filter id={gradId + 'glow'}>
          <feGaussianBlur stdDeviation="1.5" result="glow" />
          <feMerge>
            <feMergeNode in="glow" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>
      {showGrid && (
        <g stroke={hexA(color, 0.08)} strokeWidth="0.5">
          {[0.25, 0.5, 0.75].map((p) => (
            <line key={p} x1={0} x2={w} y1={h * p} y2={h * p} />
          ))}
          {[0.25, 0.5, 0.75].map((p) => (
            <line key={'v' + p} x1={w * p} x2={w * p} y1={0} y2={h} strokeDasharray="2,3" />
          ))}
        </g>
      )}
      {showArea && <path d={areaPath} fill={`url(#${gradId})`} />}
      <polyline
        points={points}
        fill="none"
        stroke={color}
        strokeWidth={strokeWidth}
        strokeLinejoin="round"
        strokeLinecap="round"
        filter={`url(#${gradId}glow)`}
      />
      {showLast && (
        <g>
          <circle cx={x(n - 1)} cy={y(data[n - 1])} r="2.5" fill={color} />
          <circle cx={x(n - 1)} cy={y(data[n - 1])} r="5" fill={color} opacity="0.3" />
        </g>
      )}
    </svg>
  );
}

interface RadialGaugeProps {
  value: number;
  max?: number;
  color?: string;
  size?: number;
  label?: string;
  sublabel?: string;
  thickness?: number;
}

export function RadialGauge({
  value,
  max = 100,
  color = PALETTE.cyan,
  size = 80,
  label,
  sublabel,
  thickness = 6,
}: RadialGaugeProps) {
  const gradId = React.useId();
  const pct = Math.max(0, Math.min(100, (value / max) * 100));
  const r = (size - thickness) / 2;
  const c = 2 * Math.PI * r;
  const arc = 0.75;
  const arcLen = c * arc;
  const filled = arcLen * (pct / 100);

  return (
    <div style={{ position: 'relative', width: size, height: size }}>
      <svg width={size} height={size} style={{ transform: 'rotate(135deg)' }}>
        <defs>
          <linearGradient id={gradId} x1="0" x2="1">
            <stop offset="0%" stopColor={hexA(color, 0.5)} />
            <stop offset="100%" stopColor={color} />
          </linearGradient>
        </defs>
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={hexA(color, 0.1)}
          strokeWidth={thickness}
          strokeDasharray={`${arcLen} ${c}`}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={`url(#${gradId})`}
          strokeWidth={thickness}
          strokeDasharray={`${filled} ${c}`}
          strokeLinecap="round"
          style={{
            transition: 'stroke-dasharray 0.15s linear',
            filter: `drop-shadow(0 0 4px ${hexA(color, 0.8)})`,
          }}
        />
      </svg>
      <div style={{
        position: 'absolute',
        inset: 0,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 2,
        lineHeight: 1,
      }}>
        <div style={{
          ...displayStyle,
          fontSize: size * 0.26,
          fontWeight: 700,
          color,
          textShadow: `0 0 8px ${hexA(color, 0.6)}`,
        }}>
          {Math.round(pct)}
          <span style={{ fontSize: size * 0.13, opacity: 0.7 }}>%</span>
        </div>
        {label && <div style={{ ...techStyle, fontSize: size * 0.1, color: 'var(--text-2)', fontWeight: 600 }}>{label}</div>}
        {sublabel && <div style={{ ...monoStyle, fontSize: size * 0.09, color: 'var(--text-1)' }}>{sublabel}</div>}
      </div>
    </div>
  );
}

interface BarStripProps {
  items: Array<{ value: number; label?: string }>;
  max?: number;
  height?: number;
  color?: string;
  labels?: boolean;
  valueLabels?: boolean;
}

export function BarStrip({ items, max = 100, height = 60, color = PALETTE.cyan, labels = true, valueLabels = true }: BarStripProps) {
  return (
    <div style={{
      display: 'grid',
      gridTemplateColumns: `repeat(${items.length}, 1fr)`,
      gap: 4,
      width: '100%',
    }}>
      {items.map((item, i) => {
        const pct = Math.max(2, (item.value / max) * 100);
        const heat = item.value > 75 ? PALETTE.red : item.value > 50 ? PALETTE.amber : color;
        return (
          <div key={i} style={{ display: 'flex', flexDirection: 'column', gap: 3, alignItems: 'center' }}>
            <div style={{
              height,
              width: '100%',
              background: hexA(heat, 0.06),
              border: `1px solid ${hexA(heat, 0.15)}`,
              position: 'relative',
              display: 'flex',
              flexDirection: 'column-reverse',
            }}>
              <div style={{
                width: '100%',
                height: `${pct}%`,
                background: `linear-gradient(0deg, ${heat}, ${hexA(heat, 0.5)})`,
                boxShadow: `0 0 6px ${hexA(heat, 0.6)}`,
                transition: 'height 0.15s linear, background 0.3s',
              }} />
              {[0.25, 0.5, 0.75].map((p) => (
                <div key={p} style={{
                  position: 'absolute',
                  left: 0,
                  right: 0,
                  top: `${p * 100}%`,
                  height: 1,
                  background: hexA(heat, 0.12),
                }} />
              ))}
            </div>
            {valueLabels && (
              <div style={{ ...monoStyle, fontSize: 9, fontWeight: 600, color: heat }}>{Math.round(item.value)}</div>
            )}
            {labels && item.label && (
              <div style={{ ...techStyle, fontSize: 8, color: 'var(--text-2)', fontWeight: 500 }}>{item.label}</div>
            )}
          </div>
        );
      })}
    </div>
  );
}

interface StackedBarProps {
  segments: Array<{ value: number; color: string }>;
  height?: number;
}

export function StackedBar({ segments, height = 14 }: StackedBarProps) {
  const total = segments.reduce((s, x) => s + x.value, 0) || 1;
  return (
    <div style={{
      display: 'flex',
      width: '100%',
      height,
      border: '1px solid rgba(120,140,200,0.2)',
      background: 'rgba(10,13,20,0.6)',
      overflow: 'hidden',
    }}>
      {segments.map((s, i) => {
        const pct = (s.value / total) * 100;
        return (
          <div key={i} style={{
            width: `${pct}%`,
            background: `linear-gradient(90deg, ${hexA(s.color, 0.7)}, ${s.color})`,
            boxShadow: `inset 0 0 8px ${hexA(s.color, 0.5)}`,
            transition: 'width 0.2s',
          }} />
        );
      })}
    </div>
  );
}

interface DonutProps {
  used: number;
  total: number;
  color?: string;
  size?: number;
  label?: string;
  unit?: string;
}

export function Donut({ used, total, color = PALETTE.cyan, size = 96, label, unit = 'GB' }: DonutProps) {
  const gradId = React.useId();
  const pct = total ? (used / total) * 100 : 0;
  const r = size / 2 - 6;
  const c = 2 * Math.PI * r;
  const filled = c * (pct / 100);

  return (
    <div style={{ position: 'relative', width: size, height: size }}>
      <svg width={size} height={size} style={{ transform: 'rotate(-90deg)' }}>
        <defs>
          <linearGradient id={gradId} x1="0" x2="1">
            <stop offset="0%" stopColor={hexA(color, 0.4)} />
            <stop offset="100%" stopColor={color} />
          </linearGradient>
        </defs>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={hexA(color, 0.1)} strokeWidth="4" />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={`url(#${gradId})`}
          strokeWidth="4"
          strokeDasharray={`${filled} ${c}`}
          strokeLinecap="round"
          style={{ filter: `drop-shadow(0 0 4px ${hexA(color, 0.6)})` }}
        />
        {Array.from({ length: 40 }).map((_, i) => {
          const angle = (i / 40) * 2 * Math.PI;
          const x1 = size / 2 + Math.cos(angle) * (r + 4);
          const y1 = size / 2 + Math.sin(angle) * (r + 4);
          const x2 = size / 2 + Math.cos(angle) * (r + (i % 5 === 0 ? 8 : 6));
          const y2 = size / 2 + Math.sin(angle) * (r + (i % 5 === 0 ? 8 : 6));
          return <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} stroke={hexA(color, 0.25)} strokeWidth="0.5" />;
        })}
      </svg>
      <div style={{
        position: 'absolute',
        inset: 0,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        lineHeight: 1.1,
      }}>
        <div style={{ ...displayStyle, fontSize: 18, fontWeight: 700, color, textShadow: `0 0 8px ${hexA(color, 0.5)}` }}>
          {pct.toFixed(0)}%
        </div>
        <div style={{ ...monoStyle, fontSize: 9, color: 'var(--text-1)', marginTop: 2 }}>
          {used.toFixed(0)}/{total.toFixed(0)} {unit}
        </div>
        {label && <div style={{ ...techStyle, fontSize: 8, color: 'var(--text-2)', marginTop: 2, fontWeight: 600 }}>{label}</div>}
      </div>
    </div>
  );
}
