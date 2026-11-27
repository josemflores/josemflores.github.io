/*
 * Scene 2 — sunlight to electricity.
 * The sun fires photons at a solar array; every hit flashes a cell. As the
 * hits add up, current starts flowing down the panel posts and along the DC
 * bus into an inverter, out as AC to a house, and the house lights switch on.
 */
import {
  type Cell,
  type Cloud,
  type Rect,
  type Sprite,
  cellsOf,
  clamp,
  ELEC,
  F_CORE,
  F_MID,
  GRASS,
  Grid,
  INK,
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
// Sun outlines. Cells are about twice as tall as wide, so these are twice as
// wide as they are tall to read as circles.
const SUN_BIG: Sprite = [
  '      _______      ',
  "   .-'       '-.   ",
  " .'             '. ",
  '/                 \\',
  '|                 |',
  '|                 |',
  '|                 |',
  '\\                 /',
  " '.             .' ",
  "   '-._______.-'   ",
];
// Built like the big one ('_' on the top and bottom rows) so it is as tall as it is
// wide; the old 5-row version read as a squashed oval on phones.
const SUN_SMALL: Sprite = [
  '   _____   ',
  " .'     '. ",
  '/         \\',
  '|         |',
  '\\         /',
  " '._____.' ",
];

interface Sun {
  sp: Sprite;
  R: number; // radius in rows
  ray: [start: number, short: number, long: number]; // ray extent past the rim, in rows
  reach: number; // rim + longest ray, in rows
  reachX: number; // the same in columns
  cx: number;
  cy: number;
}

function makeSun(sp: Sprite, aspect: number): Omit<Sun, 'cx' | 'cy'> {
  const R = sp.length / 2;
  const ray: Sun['ray'] = sp === SUN_BIG ? [1, 1.3, 2.7] : [0.7, 0.6, 1.1];
  const reach = R + ray[0] + ray[2];
  return { sp, R, ray, reach, reachX: Math.ceil(reach / aspect) };
}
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

/** DC goes in the bottom, AC comes out the right side. */
const INVERTER: Sprite = ['.--.', '|=~|', "'--'"];

const HOUSE_BIG: Sprite = [
  '      ______________      ',
  '     /              \\     ',
  '    /                \\    ',
  '   /                  \\   ',
  '  /____________________\\  ',
  '   |                  |   ',
  '   |  [##]  __  [##]  |   ',
  '   |  [##] |  | [##]  |   ',
  '   |       | .|       |   ',
  '   |_______|__|_______|   ',
];
const HOUSE_MED: Sprite = [
  '    _________   ',
  '   /         \\  ',
  '  /           \\ ',
  ' /_____________\\',
  '  | [##] [##] | ',
  '  |   ____    | ',
  '  |___|  |____| ',
];
const unlit = (sp: Sprite) => sp.map((l) => l.replace(/#/g, ' '));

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

  private aspect = 0.5; // cell width / cell height
  private sun: Sun = { ...makeSun(SUN_BIG, 0.5), cx: 0, cy: 0 };
  private panel: string[] = [];
  private panels: Panel[] = [];
  private inv: { x: number } | null = null;
  private house = { x: 0, wall: 3, sp: HOUSE_BIG as Sprite, dark: unlit(HOUSE_BIG) as Sprite };
  private dc: Cell[][] = [];
  private ac: Cell[] = [];
  private feed: Cell[] = [];
  /** Column of the cable that continues into the projects scene below. */
  feedX = 0;
  private grass: { x: number; y: number; g: string }[] = [];
  private clouds: Cloud[] = [];
  private photons: Photon[] = [];
  private flashes: { x: number; y: number; ttl: number }[] = [];
  private kwAt = { x: 0, y: 0 };
  private cloudBand: [number, number] = [1, 4];
  private g!: Grid;

  // ---------------------------------------------------------------- layout
  /** `card` is the story card's blank area in this scene's cells; `aspect` = cell width / height. */
  layout(cols: number, rows: number, narrow: boolean, card: Rect, aspect: number) {
    this.aspect = aspect;
    this.cols = cols;
    this.rows = rows;
    this.narrow = narrow;
    const gr = rows - 3;
    this.gr = gr;

    const r = narrow ? 3 : 4;
    const c = narrow ? 3 : 5;
    this.panel = buildPanel(c, r);
    const panelW = width(this.panel);
    const panelH = this.panel.length;
    const houseSp = narrow ? HOUSE_MED : HOUSE_BIG;
    const houseW = width(houseSp);
    const bandTop = gr - Math.max(panelH, houseSp.length) - 1; // highest row the machinery uses
    const gap = narrow ? 1 : 4;
    const acLen = narrow ? 3 : 10;
    const need = (n: number, inv: boolean) =>
      n * panelW + (n - 1) * gap + 3 + (inv ? width(INVERTER) + acLen : 2) + houseW;
    // If the card reaches down into the machinery band, keep everything left of it.
    const right = card.y1 >= bandTop - 1 ? card.x0 - 2 : cols - 2;

    // Sun. It must always clear the machinery by a couple of rows. Try, in order:
    //   A) top-left, beside the card      B) in the gap under the card
    //   C) last resort: down in the band, to the left of the panels
    // `left` is the first column the machinery may use.
    let left = 2;
    let sun: Sun | null = null;
    for (const sp of narrow ? [SUN_SMALL] : [SUN_BIG, SUN_SMALL]) {
      const s = makeSun(sp, aspect);
      const cx = s.reachX + 1;
      const cyA = Math.ceil(s.reach) + 1;
      const besideCard = card.x0 >= cx + s.reachX + 2 || card.y0 > cyA + s.reach;
      if (besideCard && cyA + s.reach <= bandTop - 2) {
        sun = { ...s, cx, cy: cyA };
        break;
      }
      const cyB = Math.ceil(card.y1 + 1 + s.reach);
      const lowest = Math.floor(bandTop - 2 - s.reach);
      if (cyB <= lowest) {
        // A third of the way down the gap: balanced, and still well clear of the panels.
        sun = { ...s, cx, cy: Math.round(cyB + (lowest - cyB) * 0.35) };
        break;
      }
    }
    if (!sun) {
      const s = makeSun(SUN_SMALL, aspect);
      sun = { ...s, cx: s.reachX + 1, cy: Math.floor(gr - 1 - s.reach) };
      left = 2 * s.reachX + 3;
    }
    this.sun = sun;

    // Fit: as many panels as possible, then the inverter box, then the house.
    const fits = (n: number, inv: boolean) => left + need(n, inv) <= right;
    let n = narrow ? 2 : 3;
    while (n > 1 && !fits(n, true)) n--;
    const useInv = fits(n, true) || !fits(n, false);
    // The group is centered when there's room (and always starts a little right of the
    // sun, so light comes in at an angle); it slides left if the house would go off screen.
    const span = need(n, useInv);
    const centered = Math.round((left + right - span) / 2);
    let startX = Math.max(left, Math.min(Math.max(sun.cx + (narrow ? 2 : 5), centered), right - span));
    if (startX + span > right) startX = Math.max(1, right - span);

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
    this.inv = useInv ? { x } : null;
    if (useInv) x += width(INVERTER) + acLen;
    else x += 2;
    this.house = { x, wall: narrow ? 2 : 3, sp: houseSp, dark: unlit(houseSp) };
    // A cable leaves the house through the ground and runs down into the next scene.
    this.feedX = Math.min(cols - 2, x + houseW - (narrow ? 4 : 6));
    this.feed = cellsOf([
      [this.feedX, gr],
      [this.feedX, rows + 1],
    ]);

    // Wiring: each post drops below ground to a DC bus that rises into the inverter
    // (or straight into the house if there's no room for one).
    const bus = gr + 1;
    const sinkX = this.inv ? this.inv.x + 1 : this.house.x + this.house.wall + 2;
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
          [this.inv.x + width(INVERTER), gr - 2],
          [this.house.x + this.house.wall - 1, gr - 2],
        ])
      : [];

    // Power readout above the inverter (or the house)
    const kwX = this.inv ? this.inv.x + 2 : this.house.x + Math.round(houseW / 2);
    this.kwAt = { x: kwX - 3, y: gr - houseSp.length - 2 };
    if (this.inv) this.kwAt.y = gr - 5;

    // Grass and a few slow clouds in the upper sky
    const rg = seeded(23);
    this.grass = [];
    for (let xx = 0; xx < cols; xx++) {
      if (rg() < 0.1) this.grass.push({ x: xx, y: gr - 1, g: rg() < 0.5 ? ',' : '"' });
      if (rg() < 0.22) this.grass.push({ x: xx, y: gr + 2, g: rg() < 0.6 ? ',' : "'" });
    }
    // Clouds: the upper sky on wide screens; on phones, the strip between the card and the ground.
    this.clouds = [];
    const skyTop = narrow ? card.y1 + 2 : 1;
    const skyBottom = narrow ? bandTop - 2 : Math.max(4, bandTop - 10);
    this.cloudBand = [skyTop, skyBottom];
    const count = skyBottom - skyTop < 3 ? 0 : narrow ? 3 : 5;
    for (let i = 0; i < count; i++) {
      const cl = makeCloud(i % 2 ? 1 : 0, 0, 0, narrow);
      cl.y = this.cloudRow(cl.h);
      const minX = this.cloudMinX(cl);
      cl.x = Math.max(minX + 1, ((i + rnd(0.1, 0.6)) / count) * cols);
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
      if (c.x < this.cloudMinX(c)) {
        c.x = this.cols + rnd(0, 10);
        c.y = this.cloudRow(c.h);
      }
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

  /**
   * A row for a cloud `h` tall inside the cloud band, preferring rows clear of the
   * sun. On phones the band is mostly sun rows, so clouds may share them; those
   * never reach the sun (see cloudMinX).
   */
  private cloudRow(h: number) {
    const [a, b] = this.cloudBand;
    const pick = () => clamp(rnd(a, b - h), a, Math.max(a, b - h));
    for (let i = 0; i < 24; i++) {
      const y = pick();
      if (!this.inSunRows(y, h)) return y;
    }
    return pick();
  }

  private inSunRows(y: number, h: number) {
    const { cy, reach } = this.sun;
    return y + h >= cy - reach - 1 && y <= cy + reach + 1;
  }

  /** Clouds wrap around before their left edge gets here, so none ever crosses the sun. */
  private cloudMinX(c: Cloud) {
    return this.inSunRows(c.y, c.h) ? this.sun.cx + this.sun.reachX + 2 : -c.w - 1;
  }

  private spawnPhoton() {
    const p = this.panels[Math.floor(Math.random() * this.panels.length)];
    const cell = p?.cells[Math.floor(Math.random() * p.cells.length)];
    if (!cell) return;
    const { cx, cy, R } = this.sun;
    const a = this.aspect;
    // Work in column units so the photon leaves from the sun's round edge.
    const dx = cell.x - cx;
    const dy = (cell.y - cy) / a;
    const len = Math.hypot(dx, dy) || 1;
    const rad = R / a;
    const sx = cx + (dx / len) * rad + rnd(-0.8, 0.8);
    const sy = cy + (dy / len) * rad * a;
    const time = Math.hypot(cell.x - sx, (cell.y - sy) / a) / (this.narrow ? 24 : 34);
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

    this.drawSun();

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
    for (const c of this.feed) g.put(c.x, c.y, c.w, INK);
    if (this.power > 0.15) {
      const speed = 6 + 6 * this.power;
      this.dc.forEach((path, i) => this.pulses(path, t * speed + i * 1.7, 5, null));
      if (this.power > 0.35) this.pulses(this.ac, t * speed, 3, '~');
      if (this.power > 0.7) this.pulses(this.feed, t * 9, 5, null);
    }

    if (this.inv) g.blit(INVERTER, this.inv.x, gr - INVERTER.length, () => INK);
    const lit = this.power > 0.7;
    const hs = lit ? this.house.sp : this.house.dark;
    g.blit(hs, this.house.x, gr - hs.length, (ch) => (ch === '#' ? LIT : INK));

    // Power readout
    const kw = this.power * (4.6 + 0.25 * Math.sin(t * 2.3));
    if (this.power > 0.15) g.text(this.kwAt.x, this.kwAt.y, `${kw.toFixed(1)} kW`, ELEC);
  }

  /** A round sun: just its orange outline (opaque inside, so clouds pass behind) and pulsing rays. */
  private drawSun() {
    const g = this.g;
    const { cx, cy, R, sp, ray } = this.sun;
    const a = this.aspect;
    g.blit(sp, cx - (width(sp) - 1) / 2, cy - (sp.length - 1) / 2, () => SUN);
    const [start, short, long] = ray;
    const n = 8;
    for (let i = 0; i < n; i++) {
      const th = (i / n) * Math.PI * 2;
      const c = Math.cos(th);
      const s = Math.sin(th);
      const glyph = Math.abs(s) < 0.3 ? '-' : Math.abs(c) < 0.3 ? '|' : c * s > 0 ? '\\' : '/';
      const pulse = 0.5 + 0.5 * Math.sin(this.t * 2.4 + (i % 2) * Math.PI);
      const r1 = R + start + (i % 2 ? short : long) * (0.6 + 0.4 * pulse);
      for (let r = R + start; r <= r1; r += 0.6) g.put(cx + (c * r) / a, cy + s * r, glyph, SUNRAY);
    }
  }

  private pulses(path: Cell[], phase: number, spacing: number, glyph: string | null) {
    const start = ((phase % spacing) + spacing) % spacing;
    for (let s = start; s < path.length; s += spacing) {
      const c = path[Math.floor(s)];
      if (c) this.g.put(c.x, c.y, glyph ?? c.d, ELEC);
    }
  }
}
