// sim.jsx — Simulated realtime system metrics
// Maintains rolling buffers and emits updates at 10Hz.
// Everything is faked with plausible-looking waveforms (sines + drift + noise).

const HISTORY = 120; // 12 seconds @ 10Hz
const TICK_MS = 100;

function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
function noise(amp = 1) { return (Math.random() - 0.5) * 2 * amp; }

// Generate a plausible time series step
function step(prev, target, inertia = 0.15, jitter = 2) {
  const next = prev + (target - prev) * inertia + noise(jitter);
  return clamp(next, 0, 100);
}

function createBuffer(initial = 0) {
  return Array(HISTORY).fill(initial);
}

function createSim() {
  const t0 = performance.now();

  // 8 CPU cores, each with its own phase/target
  const cores = Array.from({ length: 8 }, (_, i) => ({
    id: i,
    value: 20 + Math.random() * 20,
    target: 20 + Math.random() * 40,
    phase: Math.random() * Math.PI * 2,
    freq: 2.8 + Math.random() * 1.4, // GHz
    buffer: createBuffer(20 + Math.random() * 20),
  }));

  const state = {
    t: 0,
    cpu: {
      total: 34,
      buffer: createBuffer(34),
      cores,
      temp: 58,
      freq: 3.2,
      processes: 428,
      threads: 3218,
      load: [1.84, 2.12, 1.96], // 1m, 5m, 15m
    },
    ram: {
      usedBuffer: createBuffer(55),
      used: 55,        // %
      cached: 18,
      swap: 6,
      totalGb: 32,
      pressure: 'low',
    },
    disks: [
      { id: 'ssd', name: 'NVMe SSD', type: 'SSD', total: 2048, used: 1287, read: 120, write: 64, readBuf: createBuffer(30), writeBuf: createBuffer(20), temp: 52 },
      { id: 'hdd', name: 'Seagate HDD', type: 'HDD', total: 8192, used: 5123, read: 18, write: 9, readBuf: createBuffer(10), writeBuf: createBuffer(5), temp: 38 },
    ],
    gpu: {
      name: 'RTX 4080 Super',
      util: 42,
      utilBuffer: createBuffer(42),
      vram: 58,
      vramTotal: 16,
      temp: 64,
      tempBuffer: createBuffer(64),
      power: 180,
      fan: 42,
      clock: 2310,
    },
    net: {
      down: 24,
      up: 8,
      downBuffer: createBuffer(12),
      upBuffer: createBuffer(4),
      downMax: 1000,
      upMax: 1000,
      ping: 18,
      totalDown: 142.8, // GB session
      totalUp: 38.4,
      ssid: 'NEXUS-5G-7842',
    },
    thermals: {
      cpuTemp: 58, gpuTemp: 64, mbTemp: 42, ssdTemp: 52,
      fans: [
        { id: 'cpu', name: 'CPU', rpm: 1820, max: 3000 },
        { id: 'gpu1', name: 'GPU 1', rpm: 1420, max: 2800 },
        { id: 'gpu2', name: 'GPU 2', rpm: 1380, max: 2800 },
        { id: 'case', name: 'CASE', rpm: 980, max: 2000 },
      ],
    },
    battery: {
      level: 74, charging: false, wattsIn: 0, wattsOut: 14.8,
      timeLeft: '4h 12m', health: 94, cycles: 284,
    },
    power: {
      total: 186,     // watts
      buffer: createBuffer(186),
      cpuW: 42, gpuW: 120, otherW: 24,
      max: 450,
    },
    processes: [
      { pid: 1284, name: 'chrome.exe',         cpu: 18.4, mem: 2840, user: 'user' },
      { pid:  482, name: 'code.exe',           cpu: 12.1, mem: 1920, user: 'user' },
      { pid: 3401, name: 'blender.exe',        cpu: 28.7, mem: 3120, user: 'user' },
      { pid:  128, name: 'System',             cpu:  4.2, mem:  480, user: 'SYSTEM' },
      { pid: 2210, name: 'spotify.exe',        cpu:  2.8, mem:  380, user: 'user' },
      { pid: 4588, name: 'discord.exe',        cpu:  3.4, mem:  512, user: 'user' },
      { pid:  902, name: 'docker.exe',         cpu:  6.1, mem: 1240, user: 'user' },
      { pid: 1022, name: 'ffmpeg.exe',         cpu: 22.0, mem:  680, user: 'user' },
      { pid:  344, name: 'explorer.exe',       cpu:  1.2, mem:  420, user: 'user' },
      { pid: 5001, name: 'node.exe',           cpu:  8.8, mem:  940, user: 'user' },
    ],
  };

  const listeners = new Set();

  function advance() {
    state.t += TICK_MS / 1000;
    const tt = state.t;

    // CPU cores
    let coreSum = 0;
    state.cpu.cores.forEach((c, i) => {
      // slowly changing target with some cores spiking
      if (Math.random() < 0.03) c.target = Math.random() < 0.3 ? 80 + Math.random() * 15 : 10 + Math.random() * 40;
      const wave = 8 * Math.sin(tt * 0.8 + c.phase);
      c.value = step(c.value, c.target + wave, 0.18, 3);
      c.buffer.push(c.value);
      c.buffer.shift();
      c.freq = 2.4 + (c.value / 100) * 2.4 + noise(0.05);
      coreSum += c.value;
    });
    state.cpu.total = coreSum / state.cpu.cores.length;
    state.cpu.buffer.push(state.cpu.total); state.cpu.buffer.shift();
    state.cpu.freq = 2.8 + (state.cpu.total / 100) * 2.2;
    state.cpu.temp = clamp(45 + state.cpu.total * 0.4 + noise(1.5), 40, 95);

    // RAM
    if (Math.random() < 0.01) state.ram.target = 40 + Math.random() * 40;
    state.ram.used = step(state.ram.used, state.ram.target || 58, 0.08, 0.8);
    state.ram.usedBuffer.push(state.ram.used); state.ram.usedBuffer.shift();
    state.ram.cached = clamp(15 + 6 * Math.sin(tt * 0.2) + noise(0.3), 10, 30);

    // Disks
    state.disks.forEach(d => {
      const spiky = Math.random() < 0.15 ? Math.random() * (d.type === 'SSD' ? 400 : 60) : 0;
      d.read = clamp((d.read * 0.7) + spiky * 0.8 + noise(3), 0, d.type === 'SSD' ? 3500 : 200);
      d.write = clamp((d.write * 0.75) + (spiky * 0.3) + noise(2), 0, d.type === 'SSD' ? 3000 : 180);
      d.readBuf.push(d.read); d.readBuf.shift();
      d.writeBuf.push(d.write); d.writeBuf.shift();
    });

    // GPU
    if (Math.random() < 0.02) state.gpu.target = Math.random() < 0.4 ? 70 + Math.random() * 25 : 20 + Math.random() * 40;
    state.gpu.util = step(state.gpu.util, state.gpu.target || 55, 0.15, 2.5);
    state.gpu.utilBuffer.push(state.gpu.util); state.gpu.utilBuffer.shift();
    state.gpu.temp = clamp(55 + state.gpu.util * 0.3 + noise(1), 50, 88);
    state.gpu.tempBuffer.push(state.gpu.temp); state.gpu.tempBuffer.shift();
    state.gpu.vram = clamp(45 + state.gpu.util * 0.25 + noise(0.5), 30, 90);
    state.gpu.power = clamp(80 + state.gpu.util * 2.4 + noise(8), 40, 450);
    state.gpu.fan = clamp(20 + state.gpu.util * 0.7, 20, 95);
    state.gpu.clock = Math.round(1800 + state.gpu.util * 6 + noise(20));

    // Network (Mbps)
    const spike = Math.random() < 0.05 ? Math.random() * 400 : 0;
    state.net.down = clamp(state.net.down * 0.7 + spike + 10 + noise(4), 0, 1000);
    state.net.up = clamp(state.net.up * 0.7 + (spike * 0.2) + 3 + noise(2), 0, 1000);
    state.net.downBuffer.push(state.net.down); state.net.downBuffer.shift();
    state.net.upBuffer.push(state.net.up); state.net.upBuffer.shift();
    state.net.ping = clamp(16 + noise(4), 8, 60);
    state.net.totalDown += state.net.down / 8 / 1024 * (TICK_MS / 1000); // rough GB
    state.net.totalUp += state.net.up / 8 / 1024 * (TICK_MS / 1000);

    // Thermals
    state.thermals.cpuTemp = state.cpu.temp;
    state.thermals.gpuTemp = state.gpu.temp;
    state.thermals.mbTemp = clamp(38 + noise(1), 30, 55);
    state.thermals.ssdTemp = state.disks[0].temp = clamp(48 + state.disks[0].read * 0.01 + noise(1), 40, 75);
    state.thermals.fans.forEach(f => {
      const target = f.id === 'cpu' ? 800 + state.cpu.total * 25 :
                     f.id.startsWith('gpu') ? 800 + state.gpu.util * 20 :
                     800 + (state.cpu.total + state.gpu.util) * 6;
      f.rpm = Math.round(clamp(f.rpm + (target - f.rpm) * 0.08 + noise(20), 500, f.max));
    });

    // Power
    state.power.cpuW = 15 + state.cpu.total * 1.2;
    state.power.gpuW = state.gpu.power;
    state.power.otherW = 20 + noise(2);
    state.power.total = state.power.cpuW + state.power.gpuW + state.power.otherW;
    state.power.buffer.push(state.power.total); state.power.buffer.shift();

    // Battery - slow drain
    if (!state.battery.charging) {
      state.battery.level = clamp(state.battery.level - 0.002, 0, 100);
      state.battery.wattsOut = 12 + state.cpu.total * 0.08 + noise(0.4);
    }

    // Processes - shuffle CPU a bit
    state.processes.forEach(p => {
      p.cpu = clamp(p.cpu + noise(1.5), 0, 90);
      p.mem = clamp(p.mem + noise(8), 100, 6000);
    });
    // keep sorted by cpu descending
    state.processes.sort((a, b) => b.cpu - a.cpu);

    listeners.forEach(fn => fn(state));
  }

  let timer = null;
  function start() {
    if (timer) return;
    timer = setInterval(advance, TICK_MS);
  }
  function stop() { clearInterval(timer); timer = null; }

  return {
    state,
    subscribe(fn) { listeners.add(fn); return () => listeners.delete(fn); },
    start, stop,
    HISTORY, TICK_MS,
  };
}

// Singleton
window.__sim = window.__sim || createSim();
window.__sim.start();

// Hook
function useSim() {
  const [, force] = React.useState(0);
  React.useEffect(() => {
    return window.__sim.subscribe(() => force(x => x + 1));
  }, []);
  return window.__sim.state;
}

Object.assign(window, { useSim, HISTORY, TICK_MS });
