/*
 * The stage: one sticky full-screen canvas behind the whole home page.
 * Scroll position decides which scene is on screen; scenes are stacked
 * vertically and the "camera" glides from one to the next (slower than the
 * page text, for a little parallax). Elements marked [data-hole] get a blank
 * margin carved around them so the art never touches text.
 */
import { type Rect, Grid, PALETTE, clamp, smooth } from './common';
import { LaunchScene } from './launch';
import { SolarScene } from './solar';
import { ProjectsScene } from './projects';

/** Scene sections, in page order; the canvas stacks their frames top to bottom. */
// The last one (contact) has no art: the camera glides past the boards to blank paper.
const SCENE_SELECTORS = [
  '[data-scene="launch"]',
  '[data-scene="solar"]',
  '[data-scene="projects"]',
  '[data-scene="contact"]',
];

class Stage {
  private grid = new Grid();
  private dpr = 1;
  private fs = 12;
  private cw = 7;
  private chh = 14;
  private ox = 0;
  private oy = 0;
  private cols = 0;
  private rows = 0;
  private frac = 0;
  private font = '';
  private glyphs = new Map<number, string>();
  /** Scroll range (px from the top of the stage) over which each scene is pinned. */
  private holds: { start: number; end: number }[] = [];
  /** Camera position in rows (scene k is at k * rows); eases toward the scroll target. */
  private camD = 0;

  private launch: LaunchScene;
  private solar = new SolarScene();
  private projects = new ProjectsScene();

  private raf = 0;
  private last = 0;
  private lastP = -1;
  private inView = true;
  private animate: boolean;
  private reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

  private sticky: HTMLElement;
  private hint: HTMLElement | null;
  private replay: HTMLButtonElement | null;

  constructor(
    private root: HTMLElement,
    private canvas: HTMLCanvasElement,
    private ctx: CanvasRenderingContext2D,
  ) {
    this.sticky = canvas.parentElement ?? root;
    this.hint = root.querySelector('[data-launch-hint]');
    this.replay = root.querySelector('[data-launch-replay]');
    this.animate = !this.reduced;
    this.launch = new LaunchScene({
      ambient: (on) => {
        if (this.hint) this.hint.hidden = !on;
        if (this.replay && this.animate) this.replay.hidden = !on;
      },
    });
  }

  async start() {
    // Wait for the monospace font (preloaded, so this is quick), but never hold the launch long.
    try {
      await Promise.race([
        document.fonts.load(`500 13px "JetBrains Mono Variable"`).then(() => document.fonts.ready),
        new Promise((r) => setTimeout(r, 400)),
      ]);
    } catch {
      /* fall back to the system monospace */
    }
    this.launch.reset();
    this.resize();
    new ResizeObserver(() => this.resize()).observe(this.sticky);
    new IntersectionObserver(([e]) => {
      this.inView = !!e?.isIntersecting;
      this.kick();
    }).observe(this.root);

    this.replay?.addEventListener('click', () => {
      if (!this.animate) {
        this.animate = true;
        this.solar.still = false;
        this.replay!.textContent = '↻ relaunch';
      }
      this.launch.reset();
      this.kick();
    });

    if (!this.animate) {
      // Reduced motion: a still frame on the pad, the solar scene fully powered,
      // and a button to opt in to the animation.
      this.launch.still();
      this.solar.still = true;
      if (this.replay) {
        this.replay.textContent = '▶ launch';
        this.replay.hidden = false;
      }
      addEventListener('scroll', () => this.animate || this.renderStill(), { passive: true });
      this.sync();
    this.render();
      return;
    }
    this.kick();
  }

  /**
   * Reduced motion: no animation, so the launch can't climb out of the way. Once the
   * reader scrolls past it, swap to the still calm-sky ending instead.
   */
  private renderStill() {
    const leaving = this.progress() * (this.sticky.clientHeight || 1) > (this.holds[0]?.end ?? 0) + 1;
    if (leaving && !this.launch.done) this.launch.skipToSky();
    this.sync();
    this.render();
  }

  /** Dev helper: jump the launch timeline to `seconds` and scroll to `p` screens. */
  seek(seconds: number) {
    this.launch.reset();
    while (this.launch.t < seconds) this.launch.update(1 / 30);
    this.sync();
    this.render();
  }

  private progress() {
    return -this.root.getBoundingClientRect().top / (this.sticky.clientHeight || 1);
  }

  /**
   * Where the scroll position says the camera should be, in rows. Scene k's frame
   * is stacked k screens below the first. While a scene's section is pinned the
   * camera holds on it; between pinned stretches it eases (smoothstep) to the next.
   */
  private targetD(p: number) {
    const S = this.rows;
    const y = p * (this.sticky.clientHeight || 1);
    const h = this.holds;
    let D = Math.max(0, h.length - 1) * S;
    for (let k = 0; k < h.length; k++) {
      const cur = h[k]!;
      const prev = h[k - 1];
      if (prev && y < cur.start) {
        const u = clamp((y - prev.end) / Math.max(1, cur.start - prev.end), 0, 1);
        D = S * (k - 1 + smooth(u));
        break;
      }
      if (y <= cur.end) {
        D = k * S;
        break;
      }
    }
    // The launch always plays: until the rocket has climbed clear of the pad and tower,
    // the camera stays on it, then glides on to wherever the reader has scrolled.
    if (this.animate && !this.launch.padClear) D = 0;
    return D;
  }

  /** Where each scene's row 0 sits on screen for camera position `D`. */
  private split(D: number) {
    const S = this.rows;
    const Di = Math.floor(D);
    return { frac: D - Di, launchDy: -Di, solarDy: S - Di, projectsDy: 2 * S - Di };
  }

  /** Jump the camera straight to the scroll target (no easing). */
  private sync() {
    this.camD = this.targetD(this.progress());
  }

  private measureHolds() {
    const top = this.root.getBoundingClientRect().top;
    const vh = this.sticky.clientHeight;
    this.holds = SCENE_SELECTORS.flatMap((sel) => {
      const sec = this.root.querySelector<HTMLElement>(sel);
      if (!sec) return [];
      const r = sec.getBoundingClientRect();
      const start = r.top - top;
      return [{ start, end: start + Math.max(0, r.height - vh) }];
    });
  }

  private kick() {
    if (this.raf || !this.animate || !this.inView) return;
    this.last = performance.now();
    this.raf = requestAnimationFrame(this.frame);
  }

  private frame = (now: number) => {
    this.raf = 0;
    if (!this.animate || !this.inView) return;
    this.raf = requestAnimationFrame(this.frame);
    const p = this.progress();
    const target = this.targetD(p);
    const moving = Math.abs(p - this.lastP) > 1e-4 || Math.abs(target - this.camD) > 0.01;
    if (now - this.last < 32 && !moving) return; // ~30 fps unless the camera is moving
    const dt = Math.min(0.1, (now - this.last) / 1000);
    this.last = now;
    this.lastP = p;

    // Ease toward the target: smooth with normal scrolling, and a graceful glide
    // when the camera is released after waiting on the launch.
    this.camD += (target - this.camD) * (1 - Math.exp(-dt * 7));
    if (Math.abs(target - this.camD) < 0.01) this.camD = target;

    this.launch.update(dt);
    this.solar.update(dt, this.split(this.camD).solarDy);
    this.projects.update(dt);
    this.render();
  };

  // ---------------------------------------------------------------- layout
  private resize() {
    const W = this.sticky.clientWidth;
    const H = this.sticky.clientHeight;
    if (!W || !H) return;
    this.dpr = Math.min(2, window.devicePixelRatio || 1);
    this.fs = clamp(Math.min(H / 60, W / 36), 8, 13.5);
    this.font = `500 ${this.fs}px "JetBrains Mono Variable", "JetBrains Mono", ui-monospace, monospace`;
    this.ctx.font = this.font;
    this.cw = this.ctx.measureText('M').width;
    this.chh = Math.round(this.fs * 1.2 * 100) / 100;
    this.cols = Math.floor(W / this.cw);
    this.rows = Math.floor(H / this.chh);
    this.ox = (W - this.cols * this.cw) / 2;
    this.oy = (H - this.rows * this.chh) / 2;

    this.canvas.width = Math.round(W * this.dpr);
    this.canvas.height = Math.round(H * this.dpr);
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    this.ctx.font = this.font;
    this.ctx.textBaseline = 'top';

    // One spare row at the bottom for smooth (sub-row) scrolling.
    if (this.grid.cols !== this.cols || this.grid.rows !== this.rows + 1) this.grid.resize(this.cols, this.rows + 1);

    const narrow = !matchMedia('(min-width: 1024px)').matches;
    this.measureHolds();
    const none: Rect = { x0: -9, x1: -9, y0: -9, y1: -9 };
    const title = this.cellsOf('[data-hole="title"]', '[data-scene="launch"]') ?? none;
    const card = this.cellsOf('[data-hole="card"]', '[data-scene="solar"]') ?? none;
    this.launch.layout(this.cols, this.rows, narrow, title);
    this.solar.layout(this.cols, this.rows, narrow, card, this.cw / this.chh);
    const list = this.cellsOf('[data-hole="projects"]', '[data-scene="projects"]') ?? none;
    this.projects.layout(this.cols, this.rows, narrow, list, this.solar.feedX);
    this.sync();
    this.render();
  }

  /** Cell rect of the blank area around `sel`, measured relative to its scene section. */
  private cellsOf(sel: string, sectionSel: string): Rect | null {
    const el = this.root.querySelector<HTMLElement>(sel);
    const section = this.root.querySelector<HTMLElement>(sectionSel);
    // Measure against the scene's pinned screen (if it has one), which may be mid-pin right now.
    const sec = section?.querySelector<HTMLElement>('[data-screen]') ?? section;
    if (!el || !sec) return null;
    const r = el.getBoundingClientRect();
    const s = sec.getBoundingClientRect();
    return this.toCells(r.left - s.left, r.right - s.left, r.top - s.top, r.bottom - s.top, 0);
  }

  private toCells(left: number, right: number, top: number, bottom: number, frac: number): Rect {
    return {
      x0: Math.floor((left - this.ox) / this.cw) - 2,
      x1: Math.ceil((right - this.ox) / this.cw) + 1,
      y0: Math.floor((top - this.oy) / this.chh + frac) - 1,
      y1: Math.ceil((bottom - this.oy) / this.chh + frac),
    };
  }

  private markHoles() {
    const g = this.grid;
    g.mask.fill(0);
    const c = this.canvas.getBoundingClientRect();
    this.root.querySelectorAll<HTMLElement>('[data-hole]').forEach((el) => {
      const r = el.getBoundingClientRect();
      if (!r.width || !r.height || r.bottom < c.top || r.top > c.bottom) return;
      const h = this.toCells(r.left - c.left, r.right - c.left, r.top - c.top, r.bottom - c.top, this.frac);
      for (let y = Math.max(0, h.y0); y <= Math.min(g.rows - 1, h.y1); y++)
        for (let x = Math.max(0, h.x0); x <= Math.min(g.cols - 1, h.x1); x++) g.mask[y * g.cols + x] = 1;
    });
  }

  // ---------------------------------------------------------------- drawing
  private render() {
    const g = this.grid;
    if (!g.cols) return;
    const o = this.split(this.camD);
    this.frac = o.frac;
    g.clear();
    this.markHoles();
    if (o.launchDy > -(this.rows + 2)) {
      g.dy = o.launchDy;
      this.launch.draw(g);
    }
    if (o.solarDy < this.rows + 1 && o.solarDy > -(this.rows + 2)) {
      g.dy = o.solarDy;
      this.solar.draw(g);
    }
    if (o.projectsDy < this.rows + 1 && o.projectsDy > -(this.rows + 2)) {
      g.dy = o.projectsDy;
      this.projects.draw(g);
    }
    g.dy = 0;
    this.paint();
  }

  private paint() {
    const { ctx, grid: g } = this;
    const W = this.canvas.width / this.dpr;
    const H = this.canvas.height / this.dpr;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, W, H);
    const top = this.oy + (this.chh - this.fs) / 2 - this.frac * this.chh;
    let last = -1;
    for (let y = 0; y < g.rows; y++) {
      const row = y * g.cols;
      const py = top + y * this.chh;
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

export function mountStage(root: HTMLElement) {
  const canvas = root.querySelector<HTMLCanvasElement>('[data-stage-canvas]');
  const ctx = canvas?.getContext('2d');
  if (!canvas || !ctx) return;
  const stage = new Stage(root, canvas, ctx);
  void stage.start();
  if (import.meta.env.DEV) (window as unknown as { __stage: Stage }).__stage = stage;
}
