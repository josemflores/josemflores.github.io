/*
 * Scene 2 — sunlight to electricity.
 * The sun fires photons at a solar array; every hit flashes a cell. As the
 * hits add up, current starts flowing down the panel posts and along the DC
 * bus into an inverter, out as AC to a house, and the house lights switch on.
 * Labels spell the chain out: sunlight → solar panels → DC → inverter → AC → home.
 */
import {
  type Cloud,
  type Rect,
  type Sprite,
  ELEC,
  F_CORE,
  F_MID,
  GRASS,
  Grid,
  INK,
  LABEL,
  LIT,
  PANEL,
  SUN,
  SUNRAY,
  drawCloud,
  makeCloud,
  rnd,
  seeded,
  width,
} from './common';

// --- Sprites -------------------------------------------------------------------
const SUN_BIG: Sprite[] = [
  [
    '        |        ',
    '   \\    |    /   ',
    "     .-'''-.     ",
    '    /       \\    ',
    '---|         |---',
    '    \\       /    ',
    "     `-...-'     ",
    '   /    |    \\   ',
    '        |        ',
  ],
  [
    '                 ',
    '    \\   |   /    ',
    "     .-'''-.     ",
    '    /       \\    ',
    ' --|         |-- ',
    '    \\       /    ',
    "     `-...-'     ",
    '    /   |   \\    ',
    '                 ',
  ],
];
const SUN_SMALL: Sprite[] = [
  [' \\  |  / ', '  .---.  ', '-(     )-', "  `---'  ", ' /  |  \\ '],
  ['    |    ', '  .---.  ', ' (     ) ', "  `---'  ", '    |    '],
];

/** A tilted panel: `c` cells across, `r` rows deep, on two legs with a back post. */
function buildPanel(c: number, r: number): string[] {
  const post = r + 3 * c + 1;
  const s = [' '.repeat(r + 1) + '_'.repeat(3 * c - 1)];
  for (let k = 1; k <= r; k++) s.push((' '.repeat(r + 1 - k) + '/__'.repeat(c) + '/').padEnd(post) + '|');
  for (let k = 0; k < 2; k++) {
    const row = Array.from({ length: post + 1 }, () => ' ');
    row[2] = '|';
    row[3 * c] = '|';
    row[post] = '|';
    s.push(row.join(''));
  }
  return s;
}

const INV_BIG: Sprite = ['.------------.', '|  INVERTER  |', '|  =  -->  ~ |', "'------------'"];
const INV_SMALL: Sprite = ['.-------.', '|  INV  |', '| = > ~ |', "'-------'"];

const HOUSE_BIG: Sprite = [
  '    _________   ',
  '   /         \\  ',
  '  /           \\ ',
  ' /_____________\\',
  '  | [##] [##] | ',
  '  |   ____    | ',
  '  |___|  |____| ',
];
const HOUSE_SMALL: Sprite = ['   ______   ', '  /      \\  ', ' /________\\ ', '  |[#][#]|  ', '  |_|  |_|  '];
const unlit = (sp: Sprite) => sp.map((l) => l.replace(/#/g, ' '));

// --- Wires ---------------------------------------------------------------------------
interface Cell {
  x: number;
  y: number;
  d: string; // direction of travel: > < v ^
  w: string; // static wire glyph
}

/** Expand a polyline of grid points into cells, one per step. */
function cellsOf(pts: [number, number][]): Cell[] {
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

interface Panel {
  x: number;
  y: number;
  post: number; // column of the back post (the DC drop)
  cells: { x: number; y: number }[];
}

interface Photon {
  x: number;
  y: number;
  vx: number;
  vy: number;
  left: number;
  tx: number;
  ty: number;
}

export class SolarScene {
  /** Reduced motion: draw the finished state, nothing moves. */
  still = false;

  private cols = 0;
  private rows = 0;
  private gr = 0; // ground row
  private narrow = false;
  private t = 0;
  private power = 0;

  private sun = { x: 0, y: 0, cx: 0, cy: 0, big: true };
  private panel: string[] = [];
  private panels: Panel[] = [];
  private inv: { x: number; sp: Sprite } | null = null;
  private house = { x: 0, sp: HOUSE_BIG as Sprite, dark: unlit(HOUSE_BIG) as Sprite };
  private dc: Cell[][] = [];
  private ac: Cell[] = [];
  private labels: { x: number; y: number; s: string }[] = [];
  private grass: { x: number; y: number; g: string }[] = [];
  private clouds: Cloud[] = [];
  private photons: Photon[] = [];
  private flashes: { x: number; y: number; ttl: number }[] = [];
  private kwAt = { x: 0, y: 0 };
  private g!: Grid;

  // ---------------------------------------------------------------- layout
  /** `card` is the story card's blank area (in this scene's cells), including its border. */
  layout(cols: number, rows: number, narrow: boolean, card: Rect) {
    this.cols = cols;
    this.rows = rows;
    this.narrow = narrow;
    const gr = rows - 5;
    this.gr = gr;

    const r = narrow ? 3 : 4;
    const c = narrow ? 3 : 5;
    this.panel = buildPanel(c, r);
    const panelW = width(this.panel);
    const panelH = this.panel.length;
    const invSp = narrow ? INV_SMALL : INV_BIG;
    const houseSp = narrow ? HOUSE_SMALL : HOUSE_BIG;
    const bandTop = gr - Math.max(panelH, houseSp.length) - 1;
    // If the card reaches down into the machinery band, keep everything left of it.
    const right = card.y1 >= bandTop ? card.x0 - 2 : cols - 2;

    // Sun: top-left on wide screens; on phones between the card and the band, or in the band.
    const sunSp = narrow ? SUN_SMALL[0]! : SUN_BIG[0]!;
    const sunW = width(sunSp);
    const sunH = sunSp.length;
    let startX: number;
    if (!narrow) {
      this.sun = { x: 3, y: 2, cx: 11, cy: 6, big: true };
      startX = 16;
    } else if (bandTop - (card.y1 + 2) >= sunH) {
      const y = card.y1 + 2;
      this.sun = { x: 1, y, cx: 5, cy: y + 2, big: false };
      startX = 4;
    } else {
      const y = bandTop - 1;
      this.sun = { x: 1, y, cx: 5, cy: y + 2, big: false };
      startX = sunW + 3;
    }

    // Fit: as many panels as possible, then the inverter, then the house.
    const gap = narrow ? 2 : 4;
    const acLen = narrow ? 5 : 10;
    const houseW = width(houseSp);
    const need = (n: number, inv: boolean) =>
      n * panelW + (n - 1) * gap + 3 + (inv ? width(invSp) + acLen : 2) + houseW;
    let n = narrow ? 2 : 3;
    while (n > 1 && startX + need(n, true) > right) n--;
    const useInv = startX + need(n, true) <= right;

    this.panels = [];
    let x = startX;
    for (let i = 0; i < n; i++) {
      const y = gr - panelH;
      const cells: { x: number; y: number }[] = [];
      for (let k = 1; k <= r; k++) for (let j = 0; j < c; j++) cells.push({ x: x + (r + 1 - k) + 3 * j + 1, y: y + k });
      this.panels.push({ x, y, post: x + r + 3 * c + 1, cells });
      x += panelW + gap;
    }
    x += 3 - gap;
    this.inv = useInv ? { x, sp: invSp } : null;
    if (useInv) x += width(invSp) + acLen;
    else x += 2;
    this.house = { x, sp: houseSp, dark: unlit(houseSp) };

    // Wiring: each post drops below ground to a DC bus that rises into the inverter
    // (or straight into the house if there's no room for one).
    const bus = gr + 1;
    const sinkX = this.inv ? this.inv.x + 2 : this.house.x + 4;
    this.dc = this.panels.map((p) =>
      cellsOf([
        [p.post, p.y + 2],
        [p.post, bus],
        [sinkX, bus],
        [sinkX, gr],
      ]),
    );
    this.ac = this.inv
      ? cellsOf([
          [this.inv.x + width(invSp), gr - 2],
          [this.house.x + 1, gr - 2],
        ])
      : [];

    // Labels
    const first = this.panels[0]!;
    const last = this.panels[this.panels.length - 1]!;
    const center = (x0: number, x1: number, s: string) => Math.round((x0 + x1) / 2 - s.length / 2);
    this.labels = [];
    const sunLabel = 'sunlight';
    this.labels.push(
      narrow
        ? { x: this.sun.x + sunW + 1, y: this.sun.y + 2, s: sunLabel }
        : { x: this.sun.x + sunW - 1, y: this.sun.y + sunH - 1, s: sunLabel },
    );
    const arr = 'solar panels';
    this.labels.push({ x: center(first.x, last.x + panelW, arr), y: gr + 3, s: arr });
    this.labels.push({ x: last.post + 2, y: gr + 2, s: 'DC' });
    if (this.inv) {
      const iw = width(this.inv.sp);
      this.labels.push({ x: center(this.inv.x, this.inv.x + iw, 'inverter'), y: gr + 3, s: 'inverter' });
      this.labels.push({ x: center(this.inv.x + iw, this.house.x + 1, 'AC'), y: gr - 3, s: 'AC' });
      this.kwAt = { x: this.inv.x + Math.round(iw / 2) - 3, y: gr - 6 };
    } else {
      this.kwAt = { x: this.house.x, y: gr - houseSp.length - 2 };
    }
    this.labels.push({ x: center(this.house.x, this.house.x + houseW, 'home'), y: gr + 3, s: 'home' });

    // Grass and a few slow clouds in the upper sky
    const rg = seeded(23);
    this.grass = [];
    for (let xx = 0; xx < cols; xx++) {
      if (rg() < 0.1) this.grass.push({ x: xx, y: gr - 1, g: rg() < 0.5 ? ',' : '"' });
      if (rg() < 0.22) this.grass.push({ x: xx, y: gr + 2, g: rg() < 0.6 ? ',' : "'" });
    }
    this.clouds = [];
    const skyBottom = Math.max(4, bandTop - 10);
    for (let i = 0; i < (narrow ? 3 : 5); i++) {
      const cl = makeCloud(i % 2 ? 1 : 0, rnd(this.sun.x + 20, cols), 0, narrow);
      cl.y = rnd(1, skyBottom);
      cl.vx *= 0.6;
      this.clouds.push(cl);
    }
  }

  // ---------------------------------------------------------------- simulation
  /** `dy` is where this scene's row 0 sits on screen (rows); ≥ rows means hidden. */
  update(dt: number, dy: number) {
    if (this.still) {
      this.power = 1;
      return;
    }
    this.t += dt;
    for (const c of this.clouds) {
      c.x += c.vx * dt;
      if (c.x + c.w < -1) c.x = this.cols + rnd(0, 10);
    }

    if (dy >= this.rows) {
      // Off screen: reset so the sequence plays again on the next visit.
      this.power = 0;
      this.photons = [];
      this.flashes = [];
      return;
    }

    // Sunlight only starts once the panels are on screen, so the cause comes before the effect.
    const panelsVisible = dy + this.gr <= this.rows;
    if (panelsVisible) {
      let n = (this.narrow ? 9 : 15) * dt;
      while (n > 0) {
        if (n >= 1 || Math.random() < n) this.spawnPhoton();
        n--;
      }
    }

    for (let i = this.photons.length - 1; i >= 0; i--) {
      const p = this.photons[i]!;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.left -= dt;
      if (p.left <= 0) {
        this.flashes.push({ x: p.tx, y: p.ty, ttl: 0.28 });
        this.power = Math.min(1, this.power + 0.022);
        this.photons.splice(i, 1);
      }
    }
    for (let i = this.flashes.length - 1; i >= 0; i--) {
      const f = this.flashes[i]!;
      f.ttl -= dt;
      if (f.ttl <= 0) this.flashes.splice(i, 1);
    }
  }

  private spawnPhoton() {
    const p = this.panels[Math.floor(Math.random() * this.panels.length)];
    const cell = p?.cells[Math.floor(Math.random() * p.cells.length)];
    if (!cell) return;
    const { cx, cy, big } = this.sun;
    // Direction in physical units (a cell is about twice as tall as it is wide).
    const dx = cell.x - cx;
    const dy = (cell.y - cy) * 2;
    const len = Math.hypot(dx, dy) || 1;
    const rad = big ? 5.5 : 3.5;
    const sx = cx + (dx / len) * rad + rnd(-0.8, 0.8);
    const sy = cy + ((dy / len) * rad) / 2;
    const time = Math.hypot(cell.x - sx, (cell.y - sy) * 2) / (this.narrow ? 24 : 34);
    this.photons.push({
      x: sx,
      y: sy,
      vx: (cell.x - sx) / time,
      vy: (cell.y - sy) / time,
      left: time,
      tx: cell.x,
      ty: cell.y,
    });
  }

  // ---------------------------------------------------------------- drawing
  draw(g: Grid) {
    if (!this.cols) return;
    this.g = g;
    const { gr, t } = this;

    for (const c of this.clouds) drawCloud(g, c, c.y);

    // Sun with pulsing rays
    const frames = this.sun.big ? SUN_BIG : SUN_SMALL;
    const sunSp = frames[Math.floor(t / 0.6) % 2]!;
    const body = this.sun.big ? [2, 6, 3, 13] : [1, 3, 1, 7];
    g.blit(sunSp, this.sun.x, this.sun.y, (_, r, c) =>
      r >= body[0]! && r <= body[1]! && c >= body[2]! && c <= body[3]! ? SUN : SUNRAY,
    );

    // Ground and grass
    for (let x = 0; x < this.cols; x++) g.put(x, gr, '_', INK);
    for (const s of this.grass) g.put(s.x, s.y, s.g, GRASS);

    // Panels, then where photons just landed
    for (const p of this.panels)
      g.blit(this.panel, p.x, p.y, (ch, r) => (r === 0 || ch === '|' ? INK : PANEL));
    for (const f of this.flashes) {
      g.put(f.x, f.y, '*', F_CORE);
      g.put(f.x + 1, f.y, '*', F_MID);
    }

    // Photons in flight with a short trail
    for (const p of this.photons) {
      for (let k = 3; k >= 1; k--) g.put(p.x - p.vx * 0.025 * k, p.y - p.vy * 0.025 * k, '.', SUNRAY);
      g.put(p.x, p.y, '*', F_MID);
    }

    // Wires and the current flowing through them
    for (const path of this.dc) for (const c of path) g.put(c.x, c.y, c.w, INK);
    for (const c of this.ac) g.put(c.x, c.y, c.w, INK);
    if (this.power > 0.15) {
      const speed = 6 + 6 * this.power;
      this.dc.forEach((path, i) => this.pulses(path, t * speed + i * 1.7, 5, null));
      if (this.power > 0.35) this.pulses(this.ac, t * speed, 3, '~');
    }

    if (this.inv) g.blit(this.inv.sp, this.inv.x, gr - this.inv.sp.length, () => INK);
    const lit = this.power > 0.7;
    const hs = lit ? this.house.sp : this.house.dark;
    g.blit(hs, this.house.x, gr - hs.length, (ch) => (ch === '#' ? LIT : INK));

    // Readout and labels
    const kw = this.power * (4.6 + 0.25 * Math.sin(t * 2.3));
    g.text(this.kwAt.x, this.kwAt.y, `${kw.toFixed(1)} kW`, this.power > 0.15 ? ELEC : LABEL);
    for (const l of this.labels) g.text(l.x, l.y, l.s, LABEL);
  }

  private pulses(path: Cell[], phase: number, spacing: number, glyph: string | null) {
    const start = ((phase % spacing) + spacing) % spacing;
    for (let s = start; s < path.length; s += spacing) {
      const c = path[Math.floor(s)];
      if (c) this.g.put(c.x, c.y, glyph ?? c.d, ELEC);
    }
  }
}
