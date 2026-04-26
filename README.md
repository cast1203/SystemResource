# System Resource Monitor

Real-time desktop monitor for CPU, RAM, GPU, Disk, and Network — built with Electron + React + TypeScript + Vite + Tailwind.

> **Design source note:** the referenced design URL (`api.anthropic.com/v1/design/h/SgU8qd0bXA_qAfeqzVamIA`) returned HTTP 404 at build time. The dashboard layout here follows the CLAUDE.md guidance (dark theme, card-based grid, per-core breakdown, GPU VRAM gauge, network throughput chart) and can be restyled once the design is accessible.

## Stack

- Electron 30 + Vite + React 18
- `systeminformation` for CPU / RAM / Disk / Network
- `nvidia-smi` CLI parsing (primary) with graceful fallback to `systeminformation.graphics()`
- `recharts` for sparklines and throughput chart
- `sql.js` reserved for optional historical logging (not native-compiled)

## Setup

```bash
npm install
npm run dev        # start Vite + Electron in dev mode (live metrics)
npm run package    # build installer via electron-builder (Windows NSIS)
```

## Architecture

```
src/
  main/                 Electron main process
    index.ts            BrowserWindow + app lifecycle
    services/
      system-monitor.ts systeminformation wrapper
      gpu-monitor.ts    nvidia-smi parser with SI fallback
      ipc-handlers.ts   metrics loop + IPC registration
  preload/
    index.ts            contextBridge API
  renderer/             React app
    App.tsx
    components/         CpuCard, MemoryCard, GpuCard, NetworkCard, DiskCard, SettingsPanel
    hooks/useMetrics.ts IPC subscription + 60-sample history buffer
  shared/types.ts       SystemMetrics + API types shared across processes
```

### IPC contract

- `metrics:update` — main → renderer, pushed each interval tick
- `metrics:get-static` — one-shot CPU model / core count / OS info
- `metrics:set-interval` — 500–5000 ms (clamped in main)
- `metrics:set-gpu-enabled` — toggle GPU probing

### Security

- `contextIsolation: true`, `nodeIntegration: false`
- All native access (systeminformation, `nvidia-smi` exec) runs only in the main process
- Renderer touches the system via `window.api` exposed by preload

## GPU monitoring

NVIDIA is preferred via:

```
nvidia-smi --query-gpu=name,utilization.gpu,memory.used,memory.total,temperature.gpu,power.draw \
  --format=csv,noheader,nounits
```

500 ms timeout per call. If `nvidia-smi` is missing or errors, we flip a latch and fall back to `si.graphics()` for AMD / Intel / laptop GPUs.

## Settings

- Update interval slider (0.5 s – 5 s)
- Per-core CPU toggle
- GPU monitoring toggle

## Notes

- History buffer is capped at 60 samples in memory.
- Disk read/write rates are aggregated system-wide via `fsStats()` and shown on the first volume row.
- `sql.js` persistence scaffolding is reserved but not wired in this deliverable.
