/*
 * Scene 3 — projects: circuit boards with current running through them.
 *
 * The cable from the house in the solar scene comes down into this frame and
 * feeds a small regulator board, then a rail that powers two boards:
 *   A) a microcontroller driving a live 7-segment clock (the visitor's local time)
 *   B) a microcontroller blinking an LED through a resistor, once a second
 * Off-board cable is ink; on-board traces are copper; current is blue.
 */
import {
  type Cell,
  type Rect,
  type Sprite,
  COPPER,
  DIRT,
  ELEC,
  GLOW,
  Grid,
  INK,
  PCB,
  SEG_OFF,
  SEG_ON,
  cellsOf,
  drawPulses,
  drawWire,
  seeded,
} from './common';

// --- 7-segment digits ----------------------------------------------------------
// Segment bits: a=0 (top) b=1 c=2 d=3 (bottom) e=4 f=5 g=6 (middle).
const DIGITS = [0x3f, 0x06, 0x5b, 0x4f, 0x66, 0x6d, 0x7d, 0x07, 0x7f, 0x6f];
type Seg = [row: number, col: number, glyph: string, bit: number];
const SEG_SMALL: Seg[] = [
  [0, 1, '_', 0],
  [1, 2, '|', 1],
  [2, 2, '|', 2],
  [2, 1, '_', 3],
  [2, 0, '|', 4],
  [1, 0, '|', 5],
  [1, 1, '_', 6],
];
const SEG_LARGE: Seg[] = [
  [0, 1, '_', 0],
  [0, 2, '_', 0],
  [0, 3, '_', 0],
  [1, 4, '|', 1],
  [2, 4, '|', 1],
  [3, 4, '|', 2],
  [4, 4, '|', 2],
  [4, 1, '_', 3],
  [4, 2, '_', 3],
  [4, 3, '_', 3],
  [3, 0, '|', 4],
  [4, 0, '|', 4],
  [1, 0, '|', 5],
  [2, 0, '|', 5],
  [2, 1, '_', 6],
  [2, 2, '_', 6],
  [2, 3, '_', 6],
];

// --- Parts -----------------------------------------------------------------------------
function board(w: number, h: number): string[] {
  const s = ['.' + '-'.repeat(w - 2) + '.'];
  for (let i = 1; i < h - 1; i++) s.push('|' + ' '.repeat(w - 2) + '|');
  s.push("'" + '-'.repeat(w - 2) + "'");
  // Mounting holes
  for (const [r, c] of [
    [1, 2],
    [1, w - 3],
    [h - 2, 2],
    [h - 2, w - 3],
  ] as const) {
    const row = s[r]!;
    s[r] = row.slice(0, c) + 'o' + row.slice(c + 1);
  }
  return s;
}

/** DIP package with `n` pins per side: 9 wide, n + 2 tall. */
function dip(n: number): string[] {
  const s = [' .--u--. '];
  for (let i = 0; i < n; i++) s.push(i === 0 ? '-|o    |-' : '-|     |-');
  s.push(" '-----' ");
  return s;
}

/** TO-220 voltage regulator, legs at columns 1 (out), 3 (ground), 5 (in). */
const REGULATOR: Sprite = [' _____ ', '| (o) |', '|-----|', '|_____|', ' | | | '];
const RESISTOR = '-/\\/\\/-';

interface Board {
  x: number;
  y: number;
  sp: string[];
}

export class ProjectsScene {
  private cols = 0;
  private t = 0;
  private g!: Grid;

  private large = true;
  private boards: Board[] = [];
  private chips: { x: number; y: number; sp: string[] }[] = [];
  private reg: { x: number; y: number } | null = null;
  private gnds: { x: number; y: number }[] = [];
  private display: { x: number; y: number; w: number; h: number } | null = null;
  private led: { x: number; y: number; resX: number } | null = null;

  private cables: Cell[][] = []; // off-board wiring (ink)
  private traces: Cell[][] = []; // on-board copper
  private data: Cell[][] = []; // MCU → display bus
  private ledPath: Cell[][] = []; // only carries current while the LED is on
  private dirt: { x: number; y: number }[] = [];

  /**
   * `card` is the projects card's blank area in this scene's cells.
   * `feedX` is the column where the cable from the solar scene's house comes down.
   */
  layout(cols: number, rows: number, narrow: boolean, card: Rect, feedX: number) {
    this.cols = cols;

    // Free region: left of the card when it sits on the right; otherwise whichever is
    // taller, the space above the card (phones) or below it (tablets).
    const cardRight = card.x0 > cols * 0.4 && card.y1 > 0;
    const above = { x0: 3, x1: cols - 2, y0: 2, y1: Math.min(rows - 2, card.y0 - 2) };
    const below = { x0: 3, x1: cols - 2, y0: Math.max(2, card.y1 + 2), y1: rows - 2 };
    const region = cardRight
      ? { x0: 3, x1: card.x0 - 3, y0: 2, y1: rows - 2 }
      : above.y1 - above.y0 > below.y1 - below.y0
        ? above
        : below;
    const rw = region.x1 - region.x0;
    const rh = region.y1 - region.y0;

    // Board A: MCU + clock. Large digits when they fit.
    const digitsW = (dw: number) => 6 * dw + 9;
    const largeW = 4 + 9 + 5 + digitsW(5) + 4 + 3;
    this.large = !narrow && rw >= largeW;
    const dw = this.large ? 5 : 3;
    const dh = this.large ? 5 : 3;
    const pins = this.large ? 6 : 4;
    const dispW = digitsW(dw) + 4;
    const dispH = dh + 2;
    const gapA = this.large ? 5 : 3;
    const aw = 4 + 9 + gapA + dispW + 3;
    const ah = 2 + Math.max(pins + 2, dispH) + 2;
    // Board B: MCU + resistor + LED. Board C: regulator on the incoming cable.
    const bw = 40;
    const bh = 9;
    let gapAB = narrow ? 2 : 3;
    const cw = 19;
    const ch = 10;

    // What fits? Ideally C (on the incoming cable) above A above B. Short on height:
    // drop C, then put B beside A, then (last) drop B. The clock board always shows.
    const railRoom = 2;
    const stackH = (c: boolean) => (c ? ch + 2 : railRoom) + ah + gapAB + bh;
    let withB = true;
    let stacked = true;
    let withC = rh >= stackH(true);
    if (!withC && rh < stackH(false) && rh >= railRoom + ah + 1 + bh) gapAB = 1; // squeeze before dropping
    else if (!withC && rh < stackH(false)) {
      stacked = false;
      withB = rw >= aw + 4 + bw && rh >= railRoom + Math.max(ah, bh);
      withC = !withB && rh >= ch + 2 + ah;
    }
    const groupW = !withB ? aw : stacked ? Math.max(aw, bw) : aw + 4 + bw;
    const ax = region.x0 + Math.max(0, Math.round((rw - groupW) / 2));
    // The regulator board needs room on the cable between the feed and board A's rail.
    const cxWanted = Math.min(feedX - cw - 4, region.x1 - cw);
    if (cxWanted < ax + 6) withC = false;
    const groupH = (withC ? ch + 2 : railRoom) + ah + (withB && stacked ? gapAB + bh : 0);
    const gy = region.y0 + Math.max(0, Math.round((rh - groupH) / 2));
    let railY: number;
    let ay: number;
    this.reg = null;
    this.boards = [];
    this.chips = [];
    this.gnds = [];
    if (withC) {
      const cx = cxWanted;
      const cy = gy;
      railY = cy + 6;
      this.boards.push({ x: cx, y: cy, sp: board(cw, ch) });
      this.reg = { x: cx + 6, y: cy + 1 };
      this.gnds.push({ x: cx + 9, y: railY + 1 });
      ay = cy + ch + 2;
    } else {
      railY = gy;
      ay = gy + railRoom;
    }

    // Board A
    this.boards.push({ x: ax, y: ay, sp: board(aw, ah) });
    const mA = { x: ax + 4, y: ay + 2, sp: dip(pins) };
    this.chips.push(mA);
    this.display = { x: mA.x + 9 + gapA, y: ay + 2, w: dispW, h: dispH };

    // Board B: below A, or beside it
    let bx = ax;
    let by = ay + ah + gapAB;
    if (withB && !stacked) {
      bx = ax + aw + 4;
      by = ay;
    }
    if (withB) {
      this.boards.push({ x: bx, y: by, sp: board(bw, bh) });
      this.chips.push({ x: bx + 4, y: by + 2, sp: dip(3) });
      this.led = { x: bx + 27, y: by + 3, resX: bx + 17 };
      this.gnds.push({ x: bx + 33, y: by + 6 });
    } else this.led = null;

    // --- Wiring
    const railX = ax - 2;
    this.cables = [];
    this.traces = [];
    this.data = [];
    this.ledPath = [];
    const feedTop: [number, number][] = [
      [feedX, 0],
      [feedX, railY],
    ];
    if (this.reg) {
      const cRight = this.boards[0]!.x + cw - 1;
      const cLeft = this.boards[0]!.x;
      const { x: rx } = this.reg;
      this.cables.push(cellsOf([...feedTop, [cRight + 1, railY]]));
      this.traces.push(cellsOf([[cRight, railY], [rx + 5, railY], [rx + 5, railY - 1]]));
      this.traces.push(cellsOf([[rx + 1, railY - 1], [rx + 1, railY], [cLeft, railY]]));
      this.cables.push(cellsOf([[cLeft - 1, railY], [railX, railY], [railX, ay + 3], [ax - 1, ay + 3]]));
    } else {
      this.cables.push(cellsOf([...feedTop, [railX, railY], [railX, ay + 3], [ax - 1, ay + 3]]));
    }
    this.traces.push(cellsOf([[ax, ay + 3], [mA.x - 1, ay + 3]]));
    if (withB) {
      const path: [number, number][] = stacked
        ? [
            [railX, ay + 3],
            [railX, by + 3],
            [bx - 1, by + 3],
          ]
        : [
            [railX, railY],
            [bx - 2, railY],
            [bx - 2, by + 3],
            [bx - 1, by + 3],
          ];
      this.cables.push(cellsOf(path));
      this.traces.push(cellsOf([[bx, by + 3], [bx + 3, by + 3]]));
      // MCU pin → resistor → LED → ground
      const L = this.led!;
      this.ledPath.push(cellsOf([[bx + 13, by + 3], [L.resX - 1, by + 3]]));
      this.ledPath.push(cellsOf([[L.resX + RESISTOR.length, by + 3], [L.x - 1, by + 3]]));
      this.ledPath.push(cellsOf([[L.x + 3, by + 3], [bx + 33, by + 3], [bx + 33, by + 5]]));
    }
    // MCU → display: one trace per pin on the right side
    const d = this.display;
    for (let i = 0; i < pins; i++) {
      const y = mA.y + 1 + i;
      if (y < d.y || y >= d.y + d.h) continue;
      this.data.push(cellsOf([[mA.x + 9, y], [d.x - 1, y]]));
    }

    // A little dirt at the top, continuing the ground from the solar scene above.
    const rd = seeded(31);
    this.dirt = [];
    for (let y = 0; y < 3; y++)
      for (let x = 0; x < cols; x++) if (rd() < 0.1 - y * 0.03) this.dirt.push({ x, y });
  }

  update(dt: number) {
    this.t += dt;
  }

  // ---------------------------------------------------------------- drawing
  draw(g: Grid) {
    if (!this.cols) return;
    this.g = g;
    const now = new Date();
    const blinkOn = now.getMilliseconds() < 500;

    for (const d of this.dirt) g.put(d.x, d.y, '.', DIRT);

    // Off-board cables first, then boards over them
    for (const c of this.cables) drawWire(g, c, INK);
    for (const b of this.boards) g.blit(b.sp, b.x, b.y, (ch) => (ch === 'o' ? COPPER : PCB));

    // Copper traces and parts
    for (const c of [...this.traces, ...this.data, ...this.ledPath]) drawWire(g, c, COPPER);
    // DIP pins (outer columns) are copper, the package is ink.
    for (const c of this.chips) g.blit(c.sp, c.x, c.y, (_, __, col) => (col === 0 || col === 8 ? COPPER : INK));
    if (this.reg) g.blit(REGULATOR, this.reg.x, this.reg.y, (ch) => (ch === '|' || ch === '_' || ch === '-' ? INK : COPPER));
    for (const gd of this.gnds) {
      g.put(gd.x, gd.y - 1, '|', COPPER);
      g.text(gd.x - 1, gd.y, '---', INK);
      g.put(gd.x, gd.y + 1, '-', INK);
    }
    if (this.display) this.drawClock(now, blinkOn);
    if (this.led) this.drawLed(blinkOn);

    // Current
    const t = this.t;
    for (const c of this.cables) drawPulses(g, c, t * 9, 5, ELEC);
    for (const c of this.traces) drawPulses(g, c, t * 9, 4, ELEC);
    this.data.forEach((c, i) => drawPulses(g, c, t * 7 + i * 1.3, 4, ELEC));
    if (blinkOn) for (const c of this.ledPath) drawPulses(g, c, t * 9, 3, ELEC);
  }

  private drawClock(now: Date, colonOn: boolean) {
    const g = this.g;
    const d = this.display!;
    g.text(d.x, d.y, '.' + '-'.repeat(d.w - 2) + '.', INK);
    for (let r = 1; r < d.h - 1; r++) {
      g.put(d.x, d.y + r, '|', INK);
      g.put(d.x + d.w - 1, d.y + r, '|', INK);
    }
    g.text(d.x, d.y + d.h - 1, "'" + '-'.repeat(d.w - 2) + "'", INK);

    const h12 = now.getHours() % 12 || 12;
    const vals = [h12 >= 10 ? 1 : -1, h12 % 10, Math.floor(now.getMinutes() / 10), now.getMinutes() % 10];
    vals.push(Math.floor(now.getSeconds() / 10), now.getSeconds() % 10);
    const segs = this.large ? SEG_LARGE : SEG_SMALL;
    const dw = this.large ? 5 : 3;
    let x = d.x + 2;
    const y = d.y + 1;
    for (let i = 0; i < 6; i++) {
      const v = vals[i]!;
      const mask = v < 0 ? 0 : DIGITS[v]!;
      for (const [r, c, glyph, bit] of segs) g.put(x + c, y + r, glyph, mask & (1 << bit) ? SEG_ON : SEG_OFF);
      x += dw;
      if (i % 2 === 0) x += 1;
      else if (i < 5) {
        const cx = x + 1;
        const col = colonOn ? SEG_ON : SEG_OFF;
        if (this.large) {
          g.put(cx, y + 1, 'o', col);
          g.put(cx, y + 3, 'o', col);
        } else g.put(cx, y + 1, ':', col);
        x += 3;
      }
    }
  }

  private drawLed(on: boolean) {
    const g = this.g;
    const L = this.led!;
    g.text(L.resX, L.y, RESISTOR, INK);
    g.put(L.x, L.y, '(', INK);
    g.put(L.x + 1, L.y, on ? '@' : 'o', on ? SEG_ON : SEG_OFF);
    g.put(L.x + 2, L.y, ')', INK);
    if (on) {
      g.put(L.x - 1, L.y - 1, '\\', GLOW);
      g.put(L.x + 1, L.y - 1, '|', GLOW);
      g.put(L.x + 3, L.y - 1, '/', GLOW);
      g.put(L.x - 1, L.y, '-', GLOW);
      g.put(L.x + 3, L.y, '-', GLOW);
    }
  }
}
