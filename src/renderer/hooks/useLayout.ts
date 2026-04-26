import { useCallback, useEffect, useState } from 'react';

export const MODULE_IDS = [
  'cpu', 'ram', 'gpu', 'storage', 'network', 'thermal', 'processes', 'power',
] as const;
export type ModuleId = typeof MODULE_IDS[number];

export const MODULE_LABEL: Record<ModuleId, string> = {
  cpu: 'CPU',
  ram: 'RAM',
  gpu: 'GPU',
  storage: 'STORAGE',
  network: 'NETWORK',
  thermal: 'THERMAL',
  processes: 'PROCESSES',
  power: 'POWER',
};

export interface ModuleCfg {
  col: number;       // 0..2
  row: number;       // 0..2
  w: 1 | 2;
  h: 1 | 2;
  hidden: boolean;
}

export type Layout = Record<ModuleId, ModuleCfg>;

export const DEFAULT_LAYOUT: Layout = {
  cpu:       { col: 0, row: 0, w: 2, h: 1, hidden: false },
  ram:       { col: 2, row: 0, w: 1, h: 1, hidden: false },
  gpu:       { col: 0, row: 1, w: 1, h: 1, hidden: false },
  storage:   { col: 1, row: 1, w: 1, h: 1, hidden: false },
  network:   { col: 2, row: 1, w: 1, h: 1, hidden: false },
  thermal:   { col: 0, row: 2, w: 1, h: 1, hidden: false },
  processes: { col: 1, row: 2, w: 1, h: 1, hidden: false },
  power:     { col: 2, row: 2, w: 1, h: 1, hidden: false },
};

const STORAGE_KEY = 'nexus-layout';

function load(): Layout {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_LAYOUT;
    const parsed = JSON.parse(raw) as Partial<Layout>;
    const merged = { ...DEFAULT_LAYOUT };
    for (const id of MODULE_IDS) {
      const c = parsed[id];
      if (c) merged[id] = { ...DEFAULT_LAYOUT[id], ...c };
    }
    return merged;
  } catch {
    return DEFAULT_LAYOUT;
  }
}

const SIZE_CYCLE: Array<{ w: 1 | 2; h: 1 | 2 }> = [
  { w: 1, h: 1 },
  { w: 2, h: 1 },
  { w: 1, h: 2 },
];

export function useLayout() {
  const [layout, setLayout] = useState<Layout>(load);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(layout));
  }, [layout]);

  // swap two modules' positions and sizes
  const swap = useCallback((a: ModuleId, b: ModuleId) => {
    setLayout((l) => {
      const A = l[a];
      const B = l[b];
      return {
        ...l,
        [a]: { ...A, col: B.col, row: B.row, w: B.w, h: B.h },
        [b]: { ...B, col: A.col, row: A.row, w: A.w, h: A.h },
      };
    });
  }, []);

  // cycle 1x1 → 2x1 → 1x2 → 1x1; clamp position to fit in 3x3
  const cycleSize = useCallback((id: ModuleId) => {
    setLayout((l) => {
      const c = l[id];
      const cur = SIZE_CYCLE.findIndex((s) => s.w === c.w && s.h === c.h);
      const next = SIZE_CYCLE[(cur + 1) % SIZE_CYCLE.length];
      const col = Math.min(c.col, 3 - next.w);
      const row = Math.min(c.row, 3 - next.h);
      return { ...l, [id]: { ...c, w: next.w, h: next.h, col, row } };
    });
  }, []);

  const toggleHidden = useCallback((id: ModuleId) => {
    setLayout((l) => ({ ...l, [id]: { ...l[id], hidden: !l[id].hidden } }));
  }, []);

  // move a module's top-left to (col,row); if it would overlap another visible
  // module, push that module into the dragged module's old slot.
  const moveTo = useCallback((id: ModuleId, targetCol: number, targetRow: number) => {
    setLayout((l) => {
      const c = l[id];
      const col = Math.min(Math.max(0, targetCol), 3 - c.w);
      const row = Math.min(Math.max(0, targetRow), 3 - c.h);
      if (col === c.col && row === c.row) return l;

      const overlapId = MODULE_IDS.find((other) => {
        if (other === id) return false;
        const o = l[other];
        if (o.hidden) return false;
        return col < o.col + o.w && col + c.w > o.col && row < o.row + o.h && row + c.h > o.row;
      });

      if (overlapId) {
        const o = l[overlapId];
        return {
          ...l,
          [id]: { ...c, col, row },
          [overlapId]: { ...o, col: c.col, row: c.row },
        };
      }
      return { ...l, [id]: { ...c, col, row } };
    });
  }, []);

  const reset = useCallback(() => setLayout(DEFAULT_LAYOUT), []);

  return { layout, swap, cycleSize, toggleHidden, moveTo, reset };
}
