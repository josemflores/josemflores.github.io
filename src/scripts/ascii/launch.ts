/*
 * Scene 1 — the launch.
 *   on the pad → ignition → liftoff → hot staging → separation → calm sky
 * After that, clouds drift and airplanes / birds pass by forever.
 * Coordinates are in grid cells of this scene's own frame (row 0 = top).
 */
import {
  type Cloud,
  type Rect,
  type Sprite,
  F_CORE,
  F_MID,
  F_OUT,
  FAR_PLANE,
  FROST,
  Grid,
  INK,
  DIRT,
  PARALLAX,
  SMOKE,
  SMOKE_D,
  SMOKE_L,
  TILE,
  TRAIL,
  WATER,
  clamp,
  drawCloud,
  makeCloud,
  mirror,
  rnd,
  seeded,
  width,
} from './common';

// --- Timeline (seconds) ------------------------------------------------------
const T_IGN = 0; // engines light the moment the page opens
const T_LIFT = 0.8; // clears the mount
const T_HS = 5.7; // hot staging: booster throttles down, ship lights
const T_SEP = 6.3; // ship pulls away
const CAM_STOP = 3.2; // camera eases to a stop this long after separation
export const T_AMB = T_SEP + 2.8; // ambient sky (planes, birds, hint)
const T_CLEAR = T_SEP + 7; // booster has fallen out of view and the exhaust trail has faded
// Boostback: shortly after separation the booster fires its engines sideways and
// veers off to the left (seconds after separation).
const BB_START = 0.7;
const BB_END = 2.6;
const BB_ACCEL = 14; // columns / s²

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

// Airliner and a small distant jet, both nose-right. Mirrored for left-bound flights.
const PLANE_BIG: Sprite = [
  ' __',
  ' \\ \\_______________',
  '  \\_  o o o o o o  `-.',
  "    `-----/ /--------'",
  '         /_/',
];
const PLANE_SMALL: Sprite = ['_', '\\ \\___.', " >-===-'"];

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

interface Plane {
  sp: Sprite;
  w: number;
  h: number;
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

const RAMP = ' .:-=+*#%@';
const rocketColor = (c: string) => (c === ':' || c === '=' || c === '.' ? TILE : INK);
const inkColor = () => INK;

/** How far left (columns) the booster has moved `s` seconds after separation. */
function boostbackShift(s: number) {
  if (s <= BB_START) return 0;
  const burn = Math.min(s, BB_END) - BB_START;
  const coast = Math.max(0, s - BB_END);
  return 0.5 * BB_ACCEL * burn * burn + BB_ACCEL * (BB_END - BB_START) * coast;
}

/** Boostback engine level 0..1 (quick ramp up and down). */
function boostbackLevel(s: number) {
  if (s < BB_START || s > BB_END) return 0;
  return Math.min(1, (s - BB_START) / 0.2, (BB_END - s) / 0.25);
}

export interface LaunchHooks {
  /** Called when the calm-sky phase starts (true) or the launch is reset (false). */
  ambient(on: boolean): void;
}

export class LaunchScene {
  t = 0;

  // layout
  private cols = 0;
  private rows = 0;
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
  private title: Rect = { x0: 0, x1: 0, y0: 0, y1: 0 };
  private waterStart = 0;

  // state
  private alt = 0;
  private vel = 0;
  private cam = 0;
  private camV = 0;
  private sep = false;
  private sepCamV = 0;
  private sepShipTop = 0;
  private sepBoosterTop = 0;
  private settled = false;
  private ambientOn = false;
  private particles: Particle[] = [];
  private clouds: Cloud[] = [];
  private planes: Plane[] = [];
  private flocks: Flock[] = [];
  private nextPlane = 0;
  private nextFlock = 0;
  private g!: Grid;

  constructor(private hooks: LaunchHooks) {}

  /** The sky is clear: nothing left of the launch that could slide into the next scene. */
  get done() {
    return this.t >= T_CLEAR;
  }

  /** The pad, tower and ground smoke have scrolled out of this scene's frame. */
  get padClear() {
    return this.G - this.tower.length + this.cam > this.rows + 1;
  }

  // ---------------------------------------------------------------- layout
  layout(cols: number, rows: number, narrow: boolean, title: Rect) {
    const changed = cols !== this.cols || rows !== this.rows;
    this.cols = cols;
    this.rows = rows;
    this.title = title;
    this.ship = buildShip(narrow ? 3 : 5);
    this.booster = buildBooster(narrow ? 10 : 15);
    this.G = rows - 3;
    const rocketBottom = this.G - 4; // mount occupies G-3 … G-1
    const boosterTop = rocketBottom - (this.booster.length - 1);
    this.shipTop0 = boosterTop - this.ship.length;
    this.rocketX = narrow ? Math.round(cols / 2) - 2 : Math.max(11, Math.round(cols * 0.18));
    this.towerX = this.rocketX - 8;
    this.tower = buildTower(this.G - (this.shipTop0 - 3));
    // While climbing, the camera holds the nose at this row (below the name on phones).
    const holdRow = narrow ? title.y1 + 2 : Math.max(2, Math.round(rows * 0.07));
    this.followFrom = Math.max(0, this.shipTop0 - holdRow);
    this.waterStart = Math.max(this.rocketX + 24, Math.round(cols * 0.74));

    const r1 = seeded(7);
    this.frost = [];
    for (let r = Math.floor(this.booster.length * 0.42); r < this.booster.length - 2; r++)
      for (let c = 2; c <= 6; c++)
        if (r1() < 0.22) this.frost.push({ r, c, g: r1() < 0.6 ? '.' : r1() < 0.5 ? ',' : "'" });

    const r2 = seeded(11);
    this.dirt = [];
    for (let y = 1; y <= 2; y++)
      for (let x = 0; x < this.waterStart; x++)
        if (r2() < (y === 1 ? 0.16 : 0.08)) this.dirt.push({ x, y, g: r2() < 0.7 ? '.' : ',' });

    if (changed) this.initClouds();
  }

  private initClouds() {
    const { cols, rows } = this;
    const n = clamp(Math.round((cols * rows) / 850), 6, 18);
    this.clouds = [];
    for (let i = 0; i < n; i++) {
      const layer: 0 | 1 | 2 = i % 5 === 4 ? 2 : i % 2 ? 1 : 0;
      const c = makeCloud(layer, rnd(-10, cols), 0);
      // A few clouds start high in the sky; the rest wait above the frame for the climb.
      c.y = layer !== 2 && i % 3 !== 2 ? rnd(1, Math.max(4, this.shipTop0 - 4)) : -c.h - rnd(2, rows * 1.4);
      this.clouds.push(c);
    }
  }

  /** Jump to the calm-sky ending (rocket gone, ground far below, clouds settled). */
  skipToSky() {
    if (this.t < T_IGN) this.t = T_IGN;
    while (this.t < T_CLEAR) this.update(0.05);
    this.particles = this.particles.filter((p) => p.k !== SMOKE_P && p.k !== VAPOR_P);
  }

  /** Reduced motion: sit on the pad, engines off. */
  still() {
    this.reset();
    this.t = T_IGN - 0.01;
  }

  reset() {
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
    if (this.ambientOn) {
      this.ambientOn = false;
      this.hooks.ambient(false);
    }
    if (this.cols) this.initClouds();
  }

  // ---------------------------------------------------------------- simulation
  private boosterFlame() {
    const t = this.t;
    if (t < T_IGN) return 0;
    if (t < T_HS) return Math.min(1, 0.25 + (t - T_IGN) / 0.5);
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
      boosterTop: Math.round(this.sepBoosterTop + 2.4 * s * s),
      boosterX: Math.round(this.rocketX - boostbackShift(s)),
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

  update(dt: number) {
    this.t += dt;
    const t = this.t;
    const { cols, rows } = this;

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

    // Smoke billowing along the ground, or an exhaust trail once airborne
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
    const bb = this.sep ? boostbackLevel(t - T_SEP) : 0;
    if (bb > 0) {
      const ey = st.boosterTop + this.booster.length - 1;
      this.emit(30 * bb, dt, () => ({
        x: st.boosterX + 10 + rnd(4, 9),
        y: ey + rnd(-1, 0.5) - this.cam,
        vx: rnd(3, 8),
        vy: rnd(-0.6, 0.6),
        age: 0,
        life: rnd(0.8, 1.8),
        k: EXHAUST_P,
      }));
    }
    if (this.sep && t < T_SEP + BB_START && t > T_SEP + 0.3) {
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
        if (this.settled) c.y = rnd(1, Math.max(2, rows - c.h - 2)) - this.cam * PARALLAX[c.layer];
      }
    }

    // Ambient traffic
    if (t >= T_AMB) {
      if (!this.ambientOn) {
        this.ambientOn = true;
        this.hooks.ambient(true);
      }
      if (t >= this.nextPlane) this.nextPlane = t + (this.spawnPlane() ? rnd(4, 9) : 1);
      if (t >= this.nextFlock) this.nextFlock = t + (this.spawnFlock() ? rnd(10, 18) : 2);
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
    const { cols, rows } = this;
    for (const c of this.clouds) {
      const sy = c.y + this.cam * PARALLAX[c.layer];
      if (sy + c.h < 0 || sy > rows) {
        c.y = rnd(1, Math.max(2, rows - c.h - 2)) - this.cam * PARALLAX[c.layer];
        c.x = cols + rnd(0, cols * 0.9);
      }
    }
  }

  /**
   * A screen row for something `h` rows tall that misses the name block and
   * every plane / flock already in the sky (so nothing flies into anything).
   * Returns null when the sky is too busy right now.
   */
  private freeRow(h: number, frac: number): number | null {
    const max = Math.max(3, this.rows * frac);
    const taken: [number, number][] = [[this.title.y0 - 1, this.title.y1 + 1]];
    for (const p of this.planes) taken.push([p.y + this.cam - 2, p.y + this.cam + p.h + 1]);
    for (const f of this.flocks) taken.push([f.y + this.cam - 3, f.y + this.cam + 3]);
    for (let i = 0; i < 20; i++) {
      const y = rnd(2, max);
      if (taken.every(([a, b]) => y + h < a || y > b)) return y;
    }
    return null;
  }

  private spawnPlane() {
    const far = Math.random() < 0.4;
    const dir = Math.random() < 0.5 ? 1 : -1;
    const base = far ? PLANE_SMALL : PLANE_BIG;
    const sp = dir > 0 ? base : mirror(base);
    const y = this.freeRow(sp.length, far ? 0.45 : 0.8);
    if (y === null) return false;
    const w = width(sp);
    this.planes.push({
      sp,
      w,
      h: sp.length,
      far,
      x: dir > 0 ? -w - 2 : this.cols + 2,
      y: y - this.cam,
      vx: dir * (far ? rnd(5, 7.5) : rnd(9, 13)),
      emit: 0,
    });
    return true;
  }

  private spawnFlock() {
    const dir = Math.random() < 0.5 ? 1 : -1;
    const y = this.freeRow(3, 0.6);
    if (y === null) return false;
    this.flocks.push({
      x: dir > 0 ? -12 : this.cols + 12,
      y: y - this.cam,
      vx: dir * rnd(3.5, 5),
      n: 3 + Math.floor(Math.random() * 3),
      phase: 0,
    });
    return true;
  }

  // ---------------------------------------------------------------- drawing
  private drawPlume(cx: number, top: number, len: number, w0: number, spread: number, level: number, clip: number) {
    for (let d = 0; d < len; d++) {
      const y = top + d;
      if (y >= clip || y > this.rows + 1) break;
      if (y < 0) continue;
      const v = d / len;
      const hw = w0 / 2 + d * spread;
      for (let x = Math.floor(cx - hw); x <= Math.ceil(cx + hw); x++) {
        const u = Math.abs(x - cx) / (hw + 0.5);
        const k = level * Math.pow(1 - v, 0.75) * (1 - u * u) + (Math.random() - 0.5) * 0.38;
        if (k < 0.1) continue;
        this.g.put(x, y, RAMP.charAt(Math.min(9, Math.floor(k * 10))), k > 0.62 ? F_CORE : k > 0.36 ? F_MID : F_OUT);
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
        this.g.put(cx + side * (3 + k), row, ch, f < 0.3 ? F_CORE : f < 0.6 ? F_MID : F_OUT);
      }
    }
  }

  private drawVents(x: number, row: number) {
    for (const side of [-1, 1]) {
      const L = 3 + rnd(2, 7);
      for (let k = 0; k < L; k++) {
        const f = k / L;
        const ch = f < 0.25 ? '#' : f < 0.5 ? '*' : f < 0.8 ? '~' : '-';
        this.g.put(side < 0 ? x - 1 - k : x + 9 + k, row, ch, f < 0.3 ? F_CORE : f < 0.65 ? F_MID : F_OUT);
      }
    }
  }

  /** Boostback plume: engines push the booster left, so the flame streams out to the right. */
  private drawBoostback(x: number, row: number, level: number) {
    for (const dr of [-1, 0]) {
      const L = Math.round((4 + rnd(3, 8)) * level) - (dr ? 2 : 0);
      for (let k = 0; k < L; k++) {
        const f = k / Math.max(1, L);
        const ch = f < 0.25 ? '#' : f < 0.5 ? '*' : f < 0.8 ? '=' : '-';
        this.g.put(x + 9 + k, row + dr, ch, f < 0.3 ? F_CORE : f < 0.65 ? F_MID : F_OUT);
      }
    }
  }

  private drawParticles(contrails: boolean) {
    for (const p of this.particles) {
      if ((p.k === CONTRAIL_P) !== contrails) continue;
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
      this.g.put(p.x, p.y + this.cam, ch, co);
    }
  }

  private drawClouds(layer: 0 | 1 | 2) {
    for (const c of this.clouds) if (c.layer === layer) drawCloud(this.g, c, c.y + this.cam * PARALLAX[layer]);
  }

  private drawPlanes(far: boolean) {
    for (const p of this.planes) {
      if (p.far === far) this.g.blit(p.sp, p.x, p.y + this.cam, far ? () => FAR_PLANE : inkColor);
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
        this.g.put(x, y, up ? 'v' : '-', INK);
      }
    }
  }

  private drawGround() {
    const g = this.g;
    const gy = Math.round(this.G + this.cam);
    if (gy - this.tower.length > this.rows + 1) return;
    const shift = Math.floor(this.t * 2);
    for (let x = 0; x < this.cols; x++) {
      if (x < this.waterStart) g.put(x, gy, '_', INK);
      else if ((x + shift) % 4 !== 0) g.put(x, gy, '~', WATER);
    }
    for (const d of this.dirt) g.put(d.x, gy + d.y, d.g, DIRT);
    for (let y = 1; y <= 2; y++)
      for (let x = this.waterStart; x < this.cols; x++)
        if ((x * 7 + y * 3 - shift * (y === 1 ? -1 : 1)) % 5 === 0) g.put(x, gy + y, '~', WATER);

    // Launch tower with its catch arms, and the mount
    g.blit(this.tower, this.towerX, gy - this.tower.length, inkColor);
    const armRow = Math.round(this.shipTop0 + this.ship.length + 3 + this.cam);
    for (let x = this.towerX + 3; x < this.rocketX; x++) g.put(x, armRow, '=', INK);
    const qdRow = Math.round(this.shipTop0 + this.ship.length - 4 + this.cam);
    for (let x = this.towerX + 3; x < this.rocketX + 1; x++) g.put(x, qdRow, '-', INK);
  }

  draw(g: Grid) {
    if (!this.cols) return;
    this.g = g;
    const st = this.stages();
    const bf = this.boosterFlame();
    const sf = this.shipFlame();
    const ground = this.G + this.cam;
    const shipH = this.ship.length;
    const bottom = st.boosterTop + this.booster.length - 1;
    const cx = st.boosterX + 4;

    this.drawClouds(0);
    this.drawParticles(true);
    this.drawPlanes(true);
    this.drawClouds(1);
    this.drawPlanes(false);
    this.drawFlocks();
    this.drawGround();
    this.drawParticles(false);

    // Booster flame, mount, booster
    if (bf > 0 && bottom < this.rows + 2) {
      const len = 9 + 7 * bf + this.vel / 9 + rnd(-1.5, 1.5);
      const clip = Math.round(ground);
      this.drawPlume(cx, bottom + 1, len, 5, 0.33, bf, clip);
      if (bottom + 1 + len >= clip) this.drawGroundSpray(cx, clip - 1, bf);
    }
    g.blit(MOUNT, this.rocketX - 1, Math.round(this.G - 3 + this.cam), inkColor, false);
    if (st.boosterTop < this.rows + 1) {
      g.blit(this.booster, st.boosterX, st.boosterTop, rocketColor);
      for (const f of this.frost) g.put(st.boosterX + f.c, st.boosterTop + f.r, f.g, FROST);
    }
    if (this.t >= T_HS + 0.1 && this.t < T_SEP + 0.25) this.drawVents(st.boosterX, st.boosterTop);
    const bb = this.sep ? boostbackLevel(this.t - T_SEP) : 0;
    if (bb > 0) this.drawBoostback(st.boosterX, st.boosterTop + this.booster.length - 1, bb);

    // Ship flame + ship
    if (sf > 0 && this.sep)
      this.drawPlume(st.shipX + 4, st.shipTop + shipH, 5 + 3 * sf + rnd(0, 2.5), 3, 0.22, sf, 9999);
    if (st.shipTop + shipH > 0) g.blit(this.ship, st.shipX, st.shipTop, rocketColor);

    this.drawClouds(2);
  }
}

