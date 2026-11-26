/*
 * The stage: one sticky full-screen canvas behind the whole home page.
 * Scroll position decides which scene is on screen; scenes are stacked
 * vertically and the "camera" glides from one to the next (slower than the
 * page text, for a little parallax). Elements marked [data-hole] get a blank
 * space carved around them; [data-hole="frame"] also gets an ASCII border.
 */
import { type Rect, Grid, INK, PALETTE, clamp, smooth } from './common';
import { LaunchScene } from './launch';
import { SolarScene } from './solar';

/** Scroll distance (in screens) between the launch scene and the solar scene. */
const SOLAR_AT = 2;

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
  private frames: Rect[] = [];

  private launch: LaunchScene;
  private solar = new SolarScene();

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
    try {
      await document.fonts.load(`500 13px "JetBrains Mono Variable"`);
      await document.fonts.ready;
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
      this.launch.update(0.5);
      this.solar.still = true;
      if (this.replay) {
        this.replay.textContent = '▶ launch';
        this.replay.hidden = false;
      }
      addEventListener('scroll', () => this.animate || this.render(this.progress()), { passive: true });
      this.render(this.progress());
      return;
    }
    this.kick();
  }

  /** Dev helper: jump the launch timeline to `seconds` and scroll to `p` screens. */
  seek(seconds: number) {
    this.launch.reset();
    while (this.launch.t < seconds) this.launch.update(1 / 30);
    this.render(this.progress());
  }

  private progress() {
    return -this.root.getBoundingClientRect().top / (this.sticky.clientHeight || 1);
  }

  private offsets(p: number) {
    const S = this.rows;
    const D = S * smooth(clamp(p / SOLAR_AT, 0, 1));
    const Di = Math.floor(D);
    return { frac: D - Di, launchDy: -Di, solarDy: S - Di };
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
    const scrolled = Math.abs(p - this.lastP) > 1e-4;
    if (now - this.last < 32 && !scrolled) return; // ~30 fps unless the page is scrolling
    const dt = Math.min(0.1, (now - this.last) / 1000);
    this.last = now;
    this.lastP = p;

    // If someone scrolls away mid-launch, fast-forward so the sky above the solar scene is clear.
    let left = dt * (p > 0.08 && !this.launch.done ? 6 : 1);
    while (left > 0) {
      const step = Math.min(left, 0.05);
      this.launch.update(step);
      left -= step;
    }
    this.solar.update(dt, this.offsets(p).solarDy);
    this.render(p);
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
    const none: Rect = { x0: -9, x1: -9, y0: -9, y1: -9 };
    const title = this.cellsOf('[data-hole="title"]', '[data-scene="launch"]') ?? none;
    const card = this.cellsOf('[data-hole="frame"]', '[data-scene="solar"]') ?? none;
    this.launch.layout(this.cols, this.rows, narrow, title);
    // The card's border sits one cell outside its blank area.
    this.solar.layout(this.cols, this.rows, narrow, { x0: card.x0 - 1, x1: card.x1 + 1, y0: card.y0 - 1, y1: card.y1 + 1 });
    this.render(this.progress());
  }

  /** Cell rect of the blank area around `sel`, measured relative to its scene section. */
  private cellsOf(sel: string, sectionSel: string): Rect | null {
    const el = this.root.querySelector<HTMLElement>(sel);
    const sec = this.root.querySelector<HTMLElement>(sectionSel);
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
    this.frames = [];
    const c = this.canvas.getBoundingClientRect();
    this.root.querySelectorAll<HTMLElement>('[data-hole]').forEach((el) => {
      const r = el.getBoundingClientRect();
      if (!r.width || !r.height || r.bottom < c.top || r.top > c.bottom) return;
      const h = this.toCells(r.left - c.left, r.right - c.left, r.top - c.top, r.bottom - c.top, this.frac);
      for (let y = Math.max(0, h.y0); y <= Math.min(g.rows - 1, h.y1); y++)
        for (let x = Math.max(0, h.x0); x <= Math.min(g.cols - 1, h.x1); x++) g.mask[y * g.cols + x] = 1;
      if (el.dataset.hole === 'frame') this.frames.push(h);
    });
  }

  private drawFrames() {
    const g = this.grid;
    for (const f of this.frames) {
      const x0 = f.x0 - 1;
      const x1 = f.x1 + 1;
      const y0 = f.y0 - 1;
      const y1 = f.y1 + 1;
      for (let x = x0 + 1; x < x1; x++) {
        g.put(x, y0, '-', INK);
        g.put(x, y1, '-', INK);
      }
      for (let y = y0 + 1; y < y1; y++) {
        g.put(x0, y, '|', INK);
        g.put(x1, y, '|', INK);
      }
      for (const [x, y] of [
        [x0, y0],
        [x1, y0],
        [x0, y1],
        [x1, y1],
      ] as const)
        g.put(x, y, '+', INK);
    }
  }

  // ---------------------------------------------------------------- drawing
  private render(p: number) {
    const g = this.grid;
    if (!g.cols) return;
    const o = this.offsets(p);
    this.frac = o.frac;
    g.clear();
    this.markHoles();
    if (o.launchDy > -(this.rows + 2)) {
      g.dy = o.launchDy;
      this.launch.draw(g);
    }
    if (o.solarDy < this.rows + 1) {
      g.dy = o.solarDy;
      this.solar.draw(g);
    }
    g.dy = 0;
    this.drawFrames();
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
