/*
 * ASCII launch scene for the home page hero.
 *
 * Everything is drawn into a character grid (one glyph + one color per cell)
 * and painted to a <canvas> about 30 times a second. The timeline:
 *   on the pad → ignition → liftoff → hot staging → separation → calm sky
 * after which clouds drift and airplanes / birds pass by forever.
 *
 * Elements marked [data-hole] (the name block, buttons) punch a blank hole in
 * the grid so the art never draws underneath text.
 */

type Sprite = readonly string[];

// --- Palette -----------------------------------------------------------------
const PALETTE = [
  '#ffffff', // 0  (unused: space)
  '#151515', // 1  INK — outlines
  '#4b4b4b', // 2  TILE — heat-shield tiles, hot-staging ring
  '#8db3cc', // 3  FROST — cryogenic frost on the booster
  '#ffc21f', // 4  FLAME_CORE
  '#ff8a1f', // 5  FLAME_MID
  '#e2470f', // 6  FLAME_OUT
  '#7b7b7b', // 7  SMOKE_DARK
  '#a5a5a5', // 8  SMOKE
  '#cdcdcd', // 9  SMOKE_LIGHT
  '#262626', // 10 CLOUD (near/mid)
  '#a9a9a9', // 11 CLOUD_FAR
  '#2f6fb3', // 12 WATER
  '#b3aa98', // 13 DIRT
  '#c2c2c2', // 14 TRAIL
  '#8c8c8c', // 15 FAR_PLANE
] as const;
const INK = 1;
const TILE = 2;
const FROST = 3;
const F_CORE = 4;
const F_MID = 5;
const F_OUT = 6;
const SMOKE_D = 7;
const SMOKE = 8;
const SMOKE_L = 9;
const CLOUD = 10;
const CLOUD_FAR = 11;
const WATER = 12;
const DIRT = 13;
const TRAIL = 14;
const FAR_PLANE = 15;

// --- Timeline (seconds) ------------------------------------------------------
const T_IGN = 1.3; // engines light
const T_LIFT = 2.8; // clears the mount
const T_HS = 7.7; // hot staging: booster throttles down, ship lights
const T_SEP = 8.3; // ship pulls away
const CAM_STOP = 3.2; // camera eases to a stop this long after separation
const T_AMB = T_SEP + 2.8; // ambient sky (planes, birds, hint)

// --- Sprites -------------------------------------------------------------------
function buildShip(body: number): string[] {
  const s = ['    ^    ', '   /:\\   ', '  /::.\\  ', ' /:::  \\ ', '/|::   |\\', '\\|::   |/'];
  for (let i = 0; i < body; i++) s.push(' |::   | ');
  s.push('/|::   |\\', '||::   ||', '||_____||');
  return s;
}

function buildBooster(body: number): string[] {
  const b = [' |=====| ', '#|     |#', '#|     |#'];
  for (let i = 0; i < body; i++) b.push(' |     | ');
  b.push(' |_____| ', '  ^^^^^  ');
  return b;
}

function buildTower(h: number): string[] {
  const t = [' | ', '_|_'];
  for (let i = 0; i < h - 2; i++) t.push(i % 2 ? '|\\|' : '|/|');
  return t;
}

const MOUNT: Sprite = ['[==     ==]', '||       ||', '||       ||'];

const CLOUDS: Sprite[] = [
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

// Airliner and a small distant jet, both nose-right. Mirrored for left-bound flights.
const PLANE_BIG: Sprite = [
  ' __',
  ' \\ \\_______________',
  '  \\_  o o o o o o  `-.',
  "    `-----/ /--------'",
  '         /_/',
];
const PLANE_SMALL: Sprite = ['_', '\\ \\___.', " >-===-'"];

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
function mirror(sp: Sprite): string[] {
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
function width(sp: Sprite): number {
  return sp.reduce((m, l) => Math.max(m, l.length), 0);
}

// --- Small helpers -------------------------------------------------------------
const rnd = (a: number, b: number) => a + Math.random() * (b - a);
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
function seeded(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// --- Character grid --------------------------------------------------------------
class Grid {
  cols = 0;
  rows = 0;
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
    const yi = Math.round(y);
    if (xi < 0 || yi < 0 || xi >= this.cols || yi >= this.rows) return;
    const i = yi * this.cols + xi;
    if (this.mask[i]) return;
    this.ch[i] = typeof c === 'number' ? c : c.charCodeAt(0);
    this.co[i] = color;
  }

  /** Draw a sprite. With `solid`, spaces between a row's first and last glyph erase what's behind. */
  blit(sp: Sprite, x0: number, y0: number, color: (c: string) => number, solid = true) {
    const bx = Math.round(x0);
    const by = Math.round(y0);
    for (let r = 0; r < sp.length; r++) {
      const y = by + r;
      if (y < 0 || y >= this.rows) continue;
      const line = sp[r] ?? '';
      let a = 0;
      while (a < line.length && line.charAt(a) === ' ') a++;
      let b = line.length - 1;
      while (b >= a && line.charAt(b) === ' ') b--;
      for (let c = a; c <= b; c++) {
        const g = line.charAt(c);
        if (g === ' ') {
          if (solid) this.put(bx + c, y, 32, 0);
        } else this.put(bx + c, y, g, color(g));
      }
    }
  }
}

// --- Scene objects -----------------------------------------------------------------
const SMOKE_P = 0;
const EXHAUST_P = 1;
const VAPOR_P = 2;
const CONTRAIL_P = 3;
const PUFF_P = 4;

interface Particle {
  x: number;
  y: number; // world row
  vx: number;
  vy: number;
  age: number;
  life: number;
  k: number;
}

interface Cloud {
  sp: Sprite;
  w: number;
  h: number;
  x: number;
  y: number; // world row (scaled by parallax)
  layer: 0 | 1 | 2;
  vx: number;
}

interface Plane {
  sp: Sprite;
  w: number;
  x: number;
  y: number; // world row
  vx: number;
  far: boolean;
  emit: number;
}

interface Flock {
  x: number;
  y: number;
  vx: number;
  n: number;
  phase: number;
}

const PARALLAX = [0.55, 1, 1.4] as const;
const RAMP = ' .:-=+*#%@';

const rocketColor = (c: string) => (c === ':' || c === '=' || c === '.' ? TILE : INK);
const inkColor = () => INK;

// --- The scene --------------------------------------------------------------------
class LaunchScene {
  private grid = new Grid();
  private dpr = 1;
  private fs = 12;
  private cw = 7;
  private chh = 14;
  private ox = 0;
  private oy = 0;
  private font = '';
  private glyphs = new Map<number, string>();

  // layout
  private narrow = false;
  private ship: string[] = [];
  private booster: string[] = [];
  private tower: string[] = [];
  private frost: { r: number; c: number; g: string }[] = [];
  private dirt: { x: number; y: number; g: string }[] = [];
  private G = 0; // ground row (world)
  private rocketX = 0;
  private towerX = 0;
  private shipTop0 = 0;
  private followFrom = 0;
  private holeTop = 0;
  private holeBottom = 0;
  private waterStart = 0;

  // state
  private t = 0;
  private alt = 0;
  private vel = 0;
  private cam = 0;
  private camV = 0;
  private sep = false;
  private sepCamV = 0;
  private sepShipTop = 0;
  private sepBoosterTop = 0;
  private settled = false;
  private ambientShown = false;
  private particles: Particle[] = [];
  private clouds: Cloud[] = [];
  private planes: Plane[] = [];
  private flocks: Flock[] = [];
  private nextPlane = 0;
  private nextFlock = 0;

  // loop
  private raf = 0;
  private last = 0;
  private playing = false;
  private inView = true;
  private reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

  private hint: HTMLElement | null;
  private replay: HTMLButtonElement | null;

  constructor(
    private root: HTMLElement,
    private canvas: HTMLCanvasElement,
    private ctx: CanvasRenderingContext2D,
  ) {
    this.hint = root.querySelector('[data-launch-hint]');
    this.replay = root.querySelector('[data-launch-replay]');
  }

  async start() {
    try {
      await document.fonts.load(`500 13px "JetBrains Mono Variable"`);
      await document.fonts.ready;
    } catch {
      /* fall back to the system monospace */
    }
    this.resize();
    new ResizeObserver(() => this.resize()).observe(this.root);
    new IntersectionObserver(([e]) => {
      this.inView = !!e?.isIntersecting;
      this.kick();
    }).observe(this.root);

    this.replay?.addEventListener('click', () => {
      this.reset();
      this.playing = true;
      this.kick();
    });

    this.reset();
    if (this.reduced) {
      // Show a still frame on the pad; the button lets people opt in to motion.
      this.t = 0.5;
      this.simulate(0);
      this.render();
      if (this.replay) {
        this.replay.textContent = '▶ launch';
        this.replay.hidden = false;
        this.computeHole();
        this.render();
      }
      return;
    }
    this.playing = true;
    this.kick();
  }

  /** Dev helper: jump the timeline to `seconds` (simulated at 30 fps) and draw it. */
  seek(seconds: number) {
    this.playing = false;
    this.reset();
    while (this.t < seconds) {
      this.t += 1 / 30;
      this.simulate(1 / 30);
    }
    this.render();
  }

  private kick() {
    if (this.raf || !this.playing || !this.inView) return;
    this.last = performance.now();
    this.raf = requestAnimationFrame(this.frame);
  }

  private frame = (now: number) => {
    this.raf = 0;
    if (!this.playing || !this.inView) return;
    this.raf = requestAnimationFrame(this.frame);
    if (now - this.last < 32) return; // ~30 fps is plenty for ASCII
    const dt = Math.min(0.1, (now - this.last) / 1000);
    this.last = now;
    this.t += dt;
    this.simulate(dt);
    this.render();
  };

  // ---------------------------------------------------------------- layout
  private resize() {
    const W = this.root.clientWidth;
    const H = this.root.clientHeight;
    if (!W || !H) return;
    this.dpr = Math.min(2, window.devicePixelRatio || 1);
    this.fs = clamp(Math.min(H / 60, W / 36), 8, 13.5);
    this.font = `500 ${this.fs}px "JetBrains Mono Variable", "JetBrains Mono", ui-monospace, monospace`;
    this.ctx.font = this.font;
    this.cw = this.ctx.measureText('M').width;
    this.chh = Math.round(this.fs * 1.2 * 100) / 100;
    const cols = Math.floor(W / this.cw);
    const rows = Math.floor(H / this.chh);
    this.ox = (W - cols * this.cw) / 2;
    this.oy = (H - rows * this.chh) / 2;

    this.canvas.width = Math.round(W * this.dpr);
    this.canvas.height = Math.round(H * this.dpr);
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    this.ctx.font = this.font;
    this.ctx.textBaseline = 'top';

    const changed = cols !== this.grid.cols || rows !== this.grid.rows;
    if (changed) this.grid.resize(cols, rows);
    this.computeHole();
    if (changed) {
      this.layout();
      this.initClouds();
    }
    this.render();
  }

  private computeHole() {
    const g = this.grid;
    g.mask.fill(0);
    const c = this.canvas.getBoundingClientRect();
    this.holeTop = 0;
    this.holeBottom = 0;
    this.root.querySelectorAll<HTMLElement>('[data-hole]').forEach((el) => {
      const r = el.getBoundingClientRect();
      if (!r.width || !r.height) return;
      const x0 = Math.floor((r.left - c.left - this.ox) / this.cw) - 2;
      const x1 = Math.ceil((r.right - c.left - this.ox) / this.cw) + 1;
      const y0 = Math.floor((r.top - c.top - this.oy) / this.chh) - 1;
      const y1 = Math.ceil((r.bottom - c.top - this.oy) / this.chh);
      for (let y = Math.max(0, y0); y <= Math.min(g.rows - 1, y1); y++)
        for (let x = Math.max(0, x0); x <= Math.min(g.cols - 1, x1); x++) g.mask[y * g.cols + x] = 1;
      if (el.dataset.hole === 'title') {
        this.holeTop = y0;
        this.holeBottom = y1;
      }
    });
  }

  private layout() {
    const { cols, rows } = this.grid;
    this.narrow = !matchMedia('(min-width: 1024px)').matches;
    this.ship = buildShip(this.narrow ? 3 : 5);
    this.booster = buildBooster(this.narrow ? 10 : 15);
    this.G = rows - 3;
    const rocketBottom = this.G - 4; // mount occupies G-3 … G-1
    const boosterTop = rocketBottom - (this.booster.length - 1);
    this.shipTop0 = boosterTop - this.ship.length;
    this.rocketX = this.narrow ? Math.round(cols / 2) - 2 : Math.max(11, Math.round(cols * 0.18));
    this.towerX = this.rocketX - 8;
    const towerTop = this.shipTop0 - 3;
    this.tower = buildTower(this.G - towerTop);
    const holdRow = this.narrow ? this.holeBottom + 2 : Math.max(2, Math.round(rows * 0.07));
    this.followFrom = Math.max(0, this.shipTop0 - holdRow);
    this.waterStart = Math.max(this.rocketX + 24, Math.round(cols * 0.74));

    const r1 = seeded(7);
    this.frost = [];
    const from = Math.floor(this.booster.length * 0.42);
    for (let r = from; r < this.booster.length - 2; r++)
      for (let c = 2; c <= 6; c++)
        if (r1() < 0.22) this.frost.push({ r, c, g: r1() < 0.6 ? '.' : r1() < 0.5 ? ',' : "'" });

    const r2 = seeded(11);
    this.dirt = [];
    for (let y = 1; y <= 2; y++)
      for (let x = 0; x < this.waterStart; x++)
        if (r2() < (y === 1 ? 0.16 : 0.08)) this.dirt.push({ x, y, g: r2() < 0.7 ? '.' : ',' });
  }

  private initClouds() {
    const { cols, rows } = this.grid;
    const n = clamp(Math.round((cols * rows) / 850), 6, 18);
    this.clouds = [];
    for (let i = 0; i < n; i++) {
      const layer: 0 | 1 | 2 = i % 5 === 4 ? 2 : i % 2 ? 1 : 0;
      const sp = CLOUDS[Math.floor(Math.random() * CLOUDS.length)] ?? CLOUDS[0]!;
      const cl: Cloud = {
        sp,
        w: width(sp),
        h: sp.length,
        x: rnd(-10, cols),
        y: 0,
        layer,
        vx: -[0.5, 1.0, 1.6][layer]! * rnd(0.8, 1.25),
      };
      // Start with a few clouds high in the sky and the rest waiting above the frame.
      if (layer !== 2 && i % 3 !== 2) cl.y = rnd(1, Math.max(4, this.shipTop0 - 4));
      else cl.y = -cl.h - rnd(2, rows * 1.4);
      this.clouds.push(cl);
    }
  }

  private reset() {
    this.t = 0;
    this.alt = 0;
    this.vel = 0;
    this.cam = 0;
    this.camV = 0;
    this.sep = false;
    this.settled = false;
    this.particles = [];
    this.planes = [];
    this.flocks = [];
    this.nextPlane = T_AMB + rnd(0.5, 2.5);
    this.nextFlock = T_AMB + rnd(5, 9);
    if (this.ambientShown) {
      this.ambientShown = false;
      if (this.hint) this.hint.hidden = true;
      if (this.replay) this.replay.hidden = true;
      this.computeHole();
    }
    if (this.replay) this.replay.textContent = '↻ relaunch';
    this.initClouds();
  }

  // ---------------------------------------------------------------- simulation
  private boosterFlame() {
    const t = this.t;
    if (t < T_IGN) return 0;
    if (t < T_HS) return Math.min(1, (t - T_IGN) / (T_LIFT - T_IGN - 0.3));
    return Math.max(0, 1 - (t - T_HS) / 0.35);
  }

  private shipFlame() {
    const t = this.t;
    if (t < T_HS + 0.1) return 0;
    return Math.min(1, (t - T_HS - 0.1) / (T_SEP - T_HS));
  }

  /** Screen rows / cols of both stages for the current time. */
  private stages() {
    const shipH = this.ship.length;
    if (!this.sep) {
      const shipTop = Math.round(this.shipTop0 - this.alt + this.cam);
      return { shipTop, shipX: this.rocketX, boosterTop: shipTop + shipH, boosterX: this.rocketX };
    }
    const s = this.t - T_SEP;
    const q = Math.max(0, s - 0.2);
    return {
      shipTop: Math.round(this.sepShipTop - 4.6 * q * q),
      shipX: this.rocketX,
      boosterTop: Math.round(this.sepBoosterTop + 3.2 * s * s),
      boosterX: Math.round(this.rocketX - 0.45 * s * s),
    };
  }

  private emit(rate: number, dt: number, make: () => Particle) {
    let n = rate * dt;
    while (n >= 1) {
      this.particles.push(make());
      n--;
    }
    if (Math.random() < n) this.particles.push(make());
  }

  private simulate(dt: number) {
    const t = this.t;
    const { cols, rows } = this.grid;

    // Ascent
    if (t >= T_LIFT && !this.sep) {
      const tau = t - T_LIFT;
      this.vel = Math.min(46, this.vel + (3 + 2.6 * tau) * dt);
      this.alt += this.vel * dt;
    }

    // Camera
    if (!this.sep) {
      const target = Math.max(0, this.alt - this.followFrom);
      this.camV = target > 0 ? this.vel : 0;
      this.cam = target;
      if (t >= T_SEP) {
        const st = this.stages();
        this.sep = true;
        this.sepCamV = this.camV;
        this.sepShipTop = st.shipTop;
        this.sepBoosterTop = st.boosterTop;
      }
    } else {
      const s = t - T_SEP;
      this.camV = this.sepCamV * Math.max(0, 1 - s / CAM_STOP);
      this.cam += this.camV * dt;
      if (!this.settled && s >= CAM_STOP) this.settle();
    }

    const st = this.stages();
    const bf = this.boosterFlame();
    const sf = this.shipFlame();
    const cx = st.boosterX + 4;
    const ground = this.G + this.cam;
    const bottom = st.boosterTop + this.booster.length - 1;
    const flameLen = 9 + 7 * bf + this.vel / 9;
    const touching = bf > 0 && bottom + 1 + flameLen >= ground;

    // Venting before ignition
    if (t < T_IGN + 0.6) {
      this.emit(9, dt, () => ({
        x: this.rocketX + 9,
        y: st.boosterTop + rnd(1, this.booster.length * 0.8) - this.cam,
        vx: rnd(2.5, 6),
        vy: rnd(-0.4, 0.3),
        age: 0,
        life: rnd(1.2, 2.4),
        k: VAPOR_P,
      }));
    }

    // Smoke billowing along the ground
    if (touching) {
      this.emit(130 * bf, dt, () => {
        const side = Math.random() < 0.5 ? -1 : 1;
        return {
          x: cx + side * rnd(1, 4),
          y: ground - 1 - rnd(0, 1.5) - this.cam,
          vx: side * rnd(7, 28),
          vy: -rnd(0.3, 3.2),
          age: 0,
          life: rnd(2.5, 5.5),
          k: SMOKE_P,
        };
      });
    } else if (bf > 0) {
      const endY = bottom + 1 + flameLen;
      this.emit(48 * bf, dt, () => ({
        x: cx + rnd(-2, 2),
        y: endY + rnd(-1, 1) - this.cam,
        vx: rnd(-2.5, 2.5),
        vy: rnd(-0.5, 1),
        age: 0,
        life: rnd(1.2, 2.6),
        k: EXHAUST_P,
      }));
    }

    // Hot-staging vent puffs and booster cold-gas thrusters
    if (t >= T_HS + 0.1 && t < T_SEP + 0.3) {
      this.emit(26, dt, () => {
        const side = Math.random() < 0.5 ? -1 : 1;
        return {
          x: side < 0 ? st.boosterX - 2 : st.boosterX + 10,
          y: st.boosterTop - this.cam,
          vx: side * rnd(4, 10),
          vy: rnd(-1, 2),
          age: 0,
          life: rnd(0.8, 1.6),
          k: PUFF_P,
        };
      });
    }
    if (this.sep && t < T_SEP + 4.5 && t > T_SEP + 0.6) {
      this.emit(5, dt, () => {
        const side = Math.random() < 0.5 ? -1 : 1;
        return {
          x: side < 0 ? st.boosterX - 1 : st.boosterX + 9,
          y: st.boosterTop + 1 - this.cam,
          vx: side * rnd(2, 5),
          vy: rnd(-0.5, 0.5),
          age: 0,
          life: rnd(0.4, 0.8),
          k: VAPOR_P,
        };
      });
    }

    // Ship exhaust trail (lingers in the sky after the ship is gone)
    if (sf > 0 && this.sep && st.shipTop + this.ship.length > -2) {
      const endY = st.shipTop + this.ship.length + 6;
      this.emit(40 * sf, dt, () => ({
        x: st.shipX + 4 + rnd(-1.2, 1.2),
        y: endY + rnd(-1, 1) - this.cam,
        vx: rnd(-0.8, 0.8),
        vy: rnd(-0.2, 0.4),
        age: 0,
        life: rnd(2.5, 4.5),
        k: EXHAUST_P,
      }));
    }

    // Particles
    const ps = this.particles;
    for (let i = ps.length - 1; i >= 0; i--) {
      const p = ps[i]!;
      p.age += dt;
      const drag = p.k === SMOKE_P ? 1.1 : p.k === EXHAUST_P ? 0.8 : 0.4;
      p.vx *= Math.exp(-drag * dt);
      if (p.k === SMOKE_P) p.vy -= 0.25 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.age >= p.life || p.y + this.cam > rows + 4) ps.splice(i, 1);
    }
    if (ps.length > 1800) ps.splice(0, ps.length - 1800);

    // Clouds: recycle above the frame while climbing, wrap sideways always
    for (const c of this.clouds) {
      c.x += c.vx * dt;
      const sy = c.y + this.cam * PARALLAX[c.layer];
      if (sy > rows + 1 && this.camV > 0) {
        c.y = -c.h - rnd(2, rows * 0.7) - this.cam * PARALLAX[c.layer];
        c.x = rnd(-c.w / 2, cols);
      }
      if (c.x + c.w < -1) {
        c.x = cols + rnd(0, 12);
        if (this.settled) c.y = this.skyRow(c.h) - this.cam * PARALLAX[c.layer];
      }
    }

    // Ambient traffic
    if (t >= T_AMB) {
      if (!this.ambientShown) {
        this.ambientShown = true;
        if (this.hint) this.hint.hidden = false;
        if (this.replay) this.replay.hidden = false;
        this.computeHole();
      }
      if (t >= this.nextPlane) {
        this.spawnPlane();
        this.nextPlane = t + rnd(4, 9);
      }
      if (t >= this.nextFlock) {
        this.spawnFlock();
        this.nextFlock = t + rnd(10, 18);
      }
    }
    for (let i = this.planes.length - 1; i >= 0; i--) {
      const p = this.planes[i]!;
      p.x += p.vx * dt;
      p.emit -= dt;
      if (p.emit <= 0) {
        p.emit = 0.06;
        const tailX = p.vx > 0 ? p.x + 1 : p.x + p.w - 2;
        const tailY = p.y + (p.far ? 1 : 2);
        this.particles.push({ x: tailX, y: tailY, vx: 0, vy: 0, age: 0, life: p.far ? 5 : 3.2, k: CONTRAIL_P });
      }
      if (p.x > cols + 30 || p.x + p.w < -30) this.planes.splice(i, 1);
    }
    for (let i = this.flocks.length - 1; i >= 0; i--) {
      const f = this.flocks[i]!;
      f.x += f.vx * dt;
      f.phase += dt;
      if (f.x > cols + 20 || f.x < -20) this.flocks.splice(i, 1);
    }
  }

  /** Once the camera stops, bring every off-screen cloud back into the visible sky band. */
  private settle() {
    this.settled = true;
    const { cols, rows } = this.grid;
    for (const c of this.clouds) {
      const sy = c.y + this.cam * PARALLAX[c.layer];
      if (sy + c.h < 0 || sy > rows) {
        c.y = this.skyRow(c.h) - this.cam * PARALLAX[c.layer];
        c.x = cols + rnd(0, cols * 0.9);
      }
    }
  }

  private skyRow(h: number) {
    return rnd(1, Math.max(2, this.grid.rows - h - 2));
  }

  private spawnPlane() {
    const far = Math.random() < 0.4;
    const dir = Math.random() < 0.5 ? 1 : -1;
    const base = far ? PLANE_SMALL : PLANE_BIG;
    const sp = dir > 0 ? base : mirror(base);
    const w = width(sp);
    const { cols } = this.grid;
    this.planes.push({
      sp,
      w,
      far,
      x: dir > 0 ? -w - 2 : cols + 2,
      y: this.clearRow(sp.length, far ? 0.45 : 0.8) - this.cam,
      vx: dir * (far ? rnd(5, 7.5) : rnd(9, 13)),
      emit: 0,
    });
  }

  /** A random screen row in the top `frac` of the frame where a sprite of height `h` misses the name block. */
  private clearRow(h: number, frac: number) {
    const max = Math.max(3, this.grid.rows * frac);
    let y = rnd(2, max);
    for (let i = 0; i < 12 && y + h >= this.holeTop - 1 && y <= this.holeBottom + 1; i++) y = rnd(2, max);
    return y;
  }

  private spawnFlock() {
    const dir = Math.random() < 0.5 ? 1 : -1;
    const { cols } = this.grid;
    this.flocks.push({
      x: dir > 0 ? -12 : cols + 12,
      y: this.clearRow(3, 0.6) - this.cam,
      vx: dir * rnd(3.5, 5),
      n: 3 + Math.floor(Math.random() * 3),
      phase: 0,
    });
  }

  // ---------------------------------------------------------------- drawing
  private drawPlume(cx: number, top: number, len: number, w0: number, spread: number, level: number, clip: number) {
    const g = this.grid;
    for (let d = 0; d < len; d++) {
      const y = top + d;
      if (y >= clip || y >= g.rows) break;
      if (y < 0) continue;
      const v = d / len;
      const hw = w0 / 2 + d * spread;
      for (let x = Math.floor(cx - hw); x <= Math.ceil(cx + hw); x++) {
        const u = Math.abs(x - cx) / (hw + 0.5);
        const k = level * Math.pow(1 - v, 0.75) * (1 - u * u) + (Math.random() - 0.5) * 0.38;
        if (k < 0.1) continue;
        const gi = Math.min(9, Math.floor(k * 10));
        g.put(x, y, RAMP.charAt(gi), k > 0.62 ? F_CORE : k > 0.36 ? F_MID : F_OUT);
      }
    }
  }

  private drawGroundSpray(cx: number, row: number, level: number) {
    for (const side of [-1, 1]) {
      const L = 5 + level * rnd(6, 14);
      for (let k = 0; k < L; k++) {
        const f = k / L;
        if (Math.random() < f * 0.5) continue;
        const ch = f < 0.25 ? '#' : f < 0.5 ? '*' : f < 0.75 ? '+' : '-';
        this.grid.put(cx + side * (3 + k), row, ch, f < 0.3 ? F_CORE : f < 0.6 ? F_MID : F_OUT);
      }
    }
  }

  private drawVents(x: number, row: number) {
    for (const side of [-1, 1]) {
      const L = 3 + rnd(2, 7);
      for (let k = 0; k < L; k++) {
        const f = k / L;
        const ch = f < 0.25 ? '#' : f < 0.5 ? '*' : f < 0.8 ? '~' : '-';
        this.grid.put(side < 0 ? x - 1 - k : x + 9 + k, row, ch, f < 0.3 ? F_CORE : f < 0.65 ? F_MID : F_OUT);
      }
    }
  }

  private drawParticles(filter: (k: number) => boolean) {
    const g = this.grid;
    for (const p of this.particles) {
      if (!filter(p.k)) continue;
      const f = p.age / p.life;
      let ch = '.';
      let co = SMOKE_L;
      switch (p.k) {
        case SMOKE_P:
          ch = f < 0.18 ? '@' : f < 0.38 ? 'O' : f < 0.6 ? 'o' : f < 0.8 ? ':' : '.';
          co = f < 0.3 ? SMOKE_D : f < 0.65 ? SMOKE : SMOKE_L;
          break;
        case EXHAUST_P:
          ch = f < 0.1 ? '*' : f < 0.35 ? 'o' : f < 0.7 ? ':' : '.';
          co = f < 0.1 ? F_OUT : f < 0.45 ? SMOKE : SMOKE_L;
          break;
        case VAPOR_P:
          ch = f < 0.5 ? '~' : '-';
          co = SMOKE_L;
          break;
        case CONTRAIL_P:
          ch = f < 0.35 ? '=' : f < 0.7 ? '-' : '.';
          co = TRAIL;
          break;
        case PUFF_P:
          ch = f < 0.4 ? 'o' : '.';
          co = SMOKE;
          break;
      }
      g.put(p.x, p.y + this.cam, ch, co);
    }
  }

  private drawClouds(layer: 0 | 1 | 2) {
    const color = layer === 0 ? () => CLOUD_FAR : () => CLOUD;
    for (const c of this.clouds) {
      if (c.layer !== layer) continue;
      this.grid.blit(c.sp, c.x, c.y + this.cam * PARALLAX[layer], color);
    }
  }

  private drawPlanes(far: boolean) {
    for (const p of this.planes) {
      if (p.far !== far) continue;
      this.grid.blit(p.sp, p.x, p.y + this.cam, far ? () => FAR_PLANE : inkColor);
    }
  }

  private drawFlocks() {
    for (const f of this.flocks) {
      const mid = (f.n - 1) / 2;
      // V formation: the leader in front, the rest trailing above and below it.
      for (let i = 0; i < f.n; i++) {
        const back = Math.abs(i - mid);
        const up = Math.sin(f.phase * 9 + i * 1.7) > 0;
        const x = f.x - Math.sign(f.vx) * back * 3;
        const y = f.y + this.cam + Math.sign(i - mid) * Math.ceil(back);
        this.grid.put(x, y, up ? 'v' : '-', INK);
      }
    }
  }

  private drawGround() {
    const g = this.grid;
    const gy = Math.round(this.G + this.cam);
    if (gy - 1 > g.rows) return;
    const shift = Math.floor(this.t * 2);
    for (let x = 0; x < g.cols; x++) {
      if (x < this.waterStart) g.put(x, gy, '_', INK);
      else if ((x + shift) % 4 !== 0) g.put(x, gy, '~', WATER);
    }
    for (const d of this.dirt) g.put(d.x, gy + d.y, d.g, DIRT);
    for (let y = 1; y <= 2; y++)
      for (let x = this.waterStart; x < g.cols; x++)
        if ((x * 7 + y * 3 - shift * (y === 1 ? -1 : 1)) % 5 === 0) g.put(x, gy + y, '~', WATER);

    // Launch tower with its catch arms, and the mount
    const towerTop = gy - this.tower.length;
    g.blit(this.tower, this.towerX, towerTop, inkColor);
    const armRow = Math.round(this.shipTop0 + this.ship.length + 3 + this.cam);
    for (let x = this.towerX + 3; x < this.rocketX; x++) g.put(x, armRow, '=', INK);
    const qdRow = Math.round(this.shipTop0 + this.ship.length - 4 + this.cam);
    for (let x = this.towerX + 3; x < this.rocketX + 1; x++) g.put(x, qdRow, '-', INK);
  }

  private render() {
    const g = this.grid;
    if (!g.cols) return;
    g.clear();

    const st = this.stages();
    const bf = this.boosterFlame();
    const sf = this.shipFlame();
    const ground = this.G + this.cam;
    const shipH = this.ship.length;
    const bottom = st.boosterTop + this.booster.length - 1;
    const cx = st.boosterX + 4;

    this.drawClouds(0);
    this.drawParticles((k) => k === CONTRAIL_P);
    this.drawPlanes(true);
    this.drawClouds(1);
    this.drawPlanes(false);
    this.drawFlocks();
    this.drawGround();
    this.drawParticles((k) => k !== CONTRAIL_P);

    // Booster flame, mount, booster
    if (bf > 0 && bottom < g.rows + 2) {
      const len = 9 + 7 * bf + this.vel / 9 + rnd(-1.5, 1.5);
      const clip = Math.round(ground);
      this.drawPlume(cx, bottom + 1, len, 5, 0.33, bf, clip);
      if (bottom + 1 + len >= clip) this.drawGroundSpray(cx, clip - 1, bf);
    }
    g.blit(MOUNT, this.rocketX - 1, Math.round(this.G - 3 + this.cam), inkColor, false);
    if (st.boosterTop < g.rows) {
      g.blit(this.booster, st.boosterX, st.boosterTop, rocketColor);
      for (const f of this.frost) g.put(st.boosterX + f.c, st.boosterTop + f.r, f.g, FROST);
    }
    if (this.t >= T_HS + 0.1 && this.t < T_SEP + 0.25) this.drawVents(st.boosterX, st.boosterTop);

    // Ship flame + ship
    if (sf > 0 && this.sep) this.drawPlume(st.shipX + 4, st.shipTop + shipH, 5 + 3 * sf + rnd(0, 2.5), 3, 0.22, sf, 9999);
    if (st.shipTop + shipH > 0) g.blit(this.ship, st.shipX, st.shipTop, rocketColor);

    this.drawClouds(2);
    this.paint();
  }

  private paint() {
    const { ctx, grid: g } = this;
    const W = this.canvas.width / this.dpr;
    const H = this.canvas.height / this.dpr;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, W, H);
    const dy = (this.chh - this.fs) / 2;
    let last = -1;
    for (let y = 0; y < g.rows; y++) {
      const row = y * g.cols;
      const py = this.oy + y * this.chh + dy;
      for (let x = 0; x < g.cols; x++) {
        const code = g.ch[row + x]!;
        if (code === 32) continue;
        const co = g.co[row + x]!;
        if (co !== last) {
          ctx.fillStyle = PALETTE[co] ?? '#000';
          last = co;
        }
        let s = this.glyphs.get(code);
        if (!s) {
          s = String.fromCharCode(code);
          this.glyphs.set(code, s);
        }
        ctx.fillText(s, this.ox + x * this.cw, py);
      }
    }
  }
}

export function mountLaunchScene(root: HTMLElement) {
  const canvas = root.querySelector<HTMLCanvasElement>('[data-launch-canvas]');
  const ctx = canvas?.getContext('2d');
  if (!canvas || !ctx) return;
  const scene = new LaunchScene(root, canvas, ctx);
  void scene.start();
  if (import.meta.env.DEV) (window as unknown as { __launch: unknown }).__launch = scene;
}
