/*
 * Shared pieces for the ASCII scenes: palette, the character grid, sprite
 * helpers and clouds. Every scene draws into one Grid; the stage paints it.
 */

export type Sprite = readonly string[];

export interface Rect {
  x0: number;
  x1: number;
  y0: number;
  y1: number;
}

// --- Palette (index = color id stored per cell) ---------------------------------
export const PALETTE = [
  '#ffffff', // 0  unused (space)
  '#151515', // 1  INK — outlines
  '#4b4b4b', // 2  TILE — heat-shield tiles, staging ring
  '#8db3cc', // 3  FROST
  '#ffc21f', // 4  FLAME_CORE
  '#ff8a1f', // 5  FLAME_MID
  '#e2470f', // 6  FLAME_OUT
  '#7b7b7b', // 7  SMOKE_DARK
  '#a5a5a5', // 8  SMOKE
  '#cdcdcd', // 9  SMOKE_LIGHT
  '#262626', // 10 CLOUD
  '#a9a9a9', // 11 CLOUD_FAR
  '#2f6fb3', // 12 WATER
  '#b3aa98', // 13 DIRT
  '#c2c2c2', // 14 TRAIL
  '#8c8c8c', // 15 FAR_PLANE
  '#1d4ed8', // 16 PANEL — solar cells
  '#f08c00', // 17 SUN — sun body
  '#f5b301', // 18 SUNRAY — rays, photon trails
  '#0a84c6', // 19 ELEC — current on the wires
  '#4d8b3a', // 20 GRASS
  '#8a8a8a', // 21 LABEL
  '#f5b301', // 22 LIT — windows with the lights on
  '#2e7d32', // 23 PCB — board outline (solder mask green)
  '#c0782f', // 24 COPPER — traces and pads
  '#e0182d', // 25 SEG_ON — lit 7-segment / LED
  '#e4e4e4', // 26 SEG_OFF — unlit segments
  '#fb7185', // 27 GLOW — LED light
] as const;

export const INK = 1;
export const TILE = 2;
export const FROST = 3;
export const F_CORE = 4;
export const F_MID = 5;
export const F_OUT = 6;
export const SMOKE_D = 7;
export const SMOKE = 8;
export const SMOKE_L = 9;
export const CLOUD = 10;
export const CLOUD_FAR = 11;
export const WATER = 12;
export const DIRT = 13;
export const TRAIL = 14;
export const FAR_PLANE = 15;
export const PANEL = 16;
export const SUN = 17;
export const SUNRAY = 18;
export const ELEC = 19;
export const GRASS = 20;
export const LABEL = 21;
export const LIT = 22;
export const PCB = 23;
export const COPPER = 24;
export const SEG_ON = 25;
export const SEG_OFF = 26;
export const GLOW = 27;

// --- Helpers ---------------------------------------------------------------------
export const rnd = (a: number, b: number) => a + Math.random() * (b - a);
export const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
export const smooth = (u: number) => u * u * (3 - 2 * u);

/** Small deterministic RNG so static textures don't flicker between layouts. */
export function seeded(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function width(sp: Sprite): number {
  return sp.reduce((m, l) => Math.max(m, l.length), 0);
}

const MIRROR: Record<string, string> = {
  '/': '\\',
  '\\': '/',
  '(': ')',
  ')': '(',
  '<': '>',
  '>': '<',
  '[': ']',
  ']': '[',
  '`': "'",
  "'": '`',
};

/** Flip a sprite left↔right, swapping slanted / bracketed glyphs. */
export function mirror(sp: Sprite): string[] {
  const w = width(sp);
  return sp.map((l) =>
    l
      .padEnd(w)
      .split('')
      .reverse()
      .map((c) => MIRROR[c] ?? c)
      .join(''),
  );
}

// --- Character grid ------------------------------------------------------------------
export class Grid {
  cols = 0;
  rows = 0;
  /** Row offset added to every draw call (lets each scene draw in its own coordinates). */
  dy = 0;
  ch = new Uint16Array(0);
  co = new Uint8Array(0);
  mask = new Uint8Array(0);

  resize(cols: number, rows: number) {
    this.cols = cols;
    this.rows = rows;
    this.ch = new Uint16Array(cols * rows).fill(32);
    this.co = new Uint8Array(cols * rows);
    this.mask = new Uint8Array(cols * rows);
  }

  clear() {
    this.ch.fill(32);
  }

  put(x: number, y: number, c: string | number, color: number) {
    const xi = Math.round(x);
    const yi = Math.round(y + this.dy);
    if (xi < 0 || yi < 0 || xi >= this.cols || yi >= this.rows) return;
    const i = yi * this.cols + xi;
    if (this.mask[i]) return;
    this.ch[i] = typeof c === 'number' ? c : c.charCodeAt(0);
    this.co[i] = color;
  }

  /**
   * Draw a sprite. With `solid`, spaces between a row's first and last glyph
   * erase what's behind, so shapes are opaque.
   */
  blit(sp: Sprite, x0: number, y0: number, color: (c: string, r: number, col: number) => number, solid = true) {
    const bx = Math.round(x0);
    const by = Math.round(y0);
    for (let r = 0; r < sp.length; r++) {
      const y = by + r;
      const sy = y + this.dy;
      if (sy < 0 || sy >= this.rows) continue;
      const line = sp[r] ?? '';
      let a = 0;
      while (a < line.length && line.charAt(a) === ' ') a++;
      let b = line.length - 1;
      while (b >= a && line.charAt(b) === ' ') b--;
      for (let c = a; c <= b; c++) {
        const g = line.charAt(c);
        if (g === ' ') {
          if (solid) this.put(bx + c, y, 32, 0);
        } else this.put(bx + c, y, g, color(g, r, c));
      }
    }
  }

  text(x: number, y: number, s: string, color: number) {
    for (let i = 0; i < s.length; i++) {
      const g = s.charAt(i);
      if (g !== ' ') this.put(x + i, y, g, color);
    }
  }
}

// --- Wires ---------------------------------------------------------------------------
export interface Cell {
  x: number;
  y: number;
  d: string; // direction of travel: > < v ^
  w: string; // static wire glyph
}

/** Expand a polyline of grid points into cells, one per step. */
export function cellsOf(pts: [number, number][]): Cell[] {
  const out: Cell[] = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const [ax, ay] = pts[i]!;
    const [bx, by] = pts[i + 1]!;
    const sx = Math.sign(bx - ax);
    const sy = Math.sign(by - ay);
    if (!sx && !sy) continue;
    const d = sx > 0 ? '>' : sx < 0 ? '<' : sy > 0 ? 'v' : '^';
    let x = ax + (i > 0 ? sx : 0);
    let y = ay + (i > 0 ? sy : 0);
    for (;;) {
      out.push({ x, y, d, w: sx ? '-' : '|' });
      if (x === bx && y === by) break;
      x += sx;
      y += sy;
    }
  }
  for (let i = 0; i < out.length - 1; i++) if (out[i]!.d !== out[i + 1]!.d) out[i]!.w = '+';
  return out;
}

/** Draw current flowing along a wire: a glyph every `spacing` cells, advancing with `phase`. */
export function drawPulses(g: Grid, path: Cell[], phase: number, spacing: number, color: number, glyph: string | null = null) {
  const start = ((phase % spacing) + spacing) % spacing;
  for (let s = start; s < path.length; s += spacing) {
    const c = path[Math.floor(s)];
    if (c) g.put(c.x, c.y, glyph ?? c.d, color);
  }
}

/** Draw a wire's static glyphs. */
export function drawWire(g: Grid, path: Cell[], color: number) {
  for (const c of path) g.put(c.x, c.y, c.w, color);
}

// --- Clouds ----------------------------------------------------------------------------
export const CLOUDS: Sprite[] = [
  ['   .--.', '.-(    ).', '(___.__)__)'],
  [
    '         .-~~~~~-.',
    '  .- ~ ~-(        )_ _',
    ' /                    ~ -.',
    '|                          \\',
    " \\                        .'",
    '   ~- . ______________ . -~',
  ],
  ['       _.-----._', '   .--(         )--.', '  (                 )', "   `-.___________.-'"],
  ['  .-~~-.', ' (      )~.', " `-.__.-'"],
  ['     .-------.', ' .--(         )-----.', '(____________________)'],
];

export interface Cloud {
  sp: Sprite;
  w: number;
  h: number;
  x: number;
  y: number;
  layer: 0 | 1 | 2; // far, mid, near
  vx: number;
}

/** Vertical parallax per cloud layer while the launch camera climbs. */
export const PARALLAX = [0.55, 1, 1.4] as const;

export function makeCloud(layer: 0 | 1 | 2, x: number, y: number, small = false): Cloud {
  const pool = small ? [CLOUDS[0]!, CLOUDS[3]!] : CLOUDS;
  const sp = pool[Math.floor(Math.random() * pool.length)] ?? CLOUDS[0]!;
  return { sp, w: width(sp), h: sp.length, x, y, layer, vx: -[0.5, 1.0, 1.6][layer]! * rnd(0.8, 1.25) };
}

export function drawCloud(g: Grid, c: Cloud, y: number) {
  const color = c.layer === 0 ? CLOUD_FAR : CLOUD;
  g.blit(c.sp, c.x, y, () => color);
}
