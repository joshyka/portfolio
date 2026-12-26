/**
 * 460 tiles loop through three shapes: four sensors that are each logged on their own track, a terminal
 * that follows the log, and a dashboard. There a check runs over the logged frames and finds the one that is missing.
 * It plays by itself, and each scene can be picked by hand. The name above it never moves.
 */

import { SENSORS, symbol } from './symbols';

const clamp = (v: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const ramp = (v: number, from: number, to: number) => clamp((v - from) / (to - from));
/** A gentle start and stop, without a rush in the middle. */
const ease = (t: number) => 0.5 - 0.5 * Math.cos(Math.PI * t);

type RGB = [number, number, number];
type Pose = { x: number; y: number; w: number; h: number; r: number; color: RGB; a: number; /** 1 when shown as a character. */ t: number };

const ORANGE: RGB = [232, 112, 58];
const INK: RGB = [21, 23, 26];
/** All data is orange. Grey is only for the frame that is missing. */
const GREY: RGB = [139, 145, 154];
const PALE: RGB = [248, 211, 191];
const CHECKED: RGB = [238, 146, 102];

const PER_COL = 20;
const COLS = 23;
const COUNT = PER_COL * COLS;
const GONE = 16; // the frame that never reached the log
/** The dashboard shows this many frames, with the missing one at this place. */
const BARS = 15;
const GONE_BAR = 10;
const ROWS = 8;
/** Size of the sensor symbols in the first scene. */
const ICON = 24;
const CHARS = 28;
/** Typed into the terminal before the log lines arrive, and when: seconds into the scene. */
const COMMAND = 'tail -f sensors.log';
const TYPING = [0.15, 0.7] as const;
/** Terminal: the bar with the dots, the space below, and the height of everything in rows of text. */
const BAR = 36, FOOT = 16, HIGH = 10.6;
/** Seconds spent changing shape. */
const MORPH = 1.25;
/** The scenes in order: which shape each one shows and how many seconds it lasts. */
const SCENES = [
  { shape: 0, time: 3 },
  { shape: 1, time: 3 },
  { shape: 2, time: 3.5 },
];
/** When the check starts and ends, in seconds into its scene. */
const CHECK = [1.05, 2.3] as const;

const css = (c: RGB) => `rgb(${c.map(Math.round).join(' ')})`;

/** Made-up frame sizes, as a share of the chart's height. */
const sizes = Array.from({ length: COLS }, (_, i) => (4.6 + 0.6 * Math.sin(i * 0.55) + 0.3 * Math.sin(i * 1.7)) / 7);
const TALLEST = Math.max(...sizes);
/** The log: two lines for each sensor, one sensor at a time. */
const PER_SENSOR = ROWS / SENSORS;
const lines = Array.from({ length: ROWS }, (_, r) => {
  const sensor = Math.floor(r / PER_SENSOR), n = r % PER_SENSOR;
  // The second sensor's log jumps over the missing frame.
  const i = GONE - 1 + n + (sensor === 1 && n > 0 ? 1 : 0);
  // Frames arrive ten times a second.
  const ms = 900 + i * 100;
  const time = `14:12:${String(Math.floor(ms / 1000)).padStart(2, '0')}.${String(ms % 1000).padStart(3, '0')}`;
  return `${time}  sensor${sensor + 1}  #${1000 + i}`.slice(0, CHARS);
});

export function startData() {
  const stage = document.querySelector<HTMLElement>('[data-stage]')!;
  const canvas = stage.querySelector('canvas')!;
  const above = stage.querySelector<HTMLElement>('[data-top]')!;
  const controls = stage.querySelector<HTMLElement>('[data-controls]')!;
  const steps = [...stage.querySelectorAll<HTMLButtonElement>('[data-step]')];
  const bars = steps.map((s) => s.querySelector('b')!);
  const toggle = stage.querySelector<HTMLButtonElement>('[data-toggle]')!;
  const ctx = canvas.getContext('2d')!;
  const index = Array.from({ length: COUNT }, (_, i) => i);
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

  let W = 0, H = 0, font = '';
  type Box = { x: number; y: number; w: number; h: number };
  let plot: Box = { x: 0, y: 0, w: 0, h: 0 };
  /** The dashboard panel, and the chart inside it. */
  let panel = plot, chart = plot;
  /** Where signals turn into logged frames, the space between frames, and how many fit on a track. */
  let node = 0, gap = 20, blocks = 0;
  /** The grid of characters in the terminal. */
  let cell = { x: 0, y: 0, char: 0, row: 0 };
  const perTrack = Math.floor(COUNT / SENSORS);
  let poses: Pose[][] = [];
  let from: Pose[] = [];
  let shown: Pose[] = [];
  /** True while the shape being left is the moving signal, so waiting tiles keep flowing. */
  let fromSignal = false;
  let step = 0;
  let inStep = 0; // seconds into this scene
  let clock = 0; // seconds of animation so far
  let first = true;
  let morphing = false;
  let playing = !calm;
  let visible = true;
  let last = 0;
  /** How visible the extras of each scene are: sensor symbols, the terminal window, and the dashboard. */
  const extra = [0, 0, 0];
  let checked = 0; // how far the check has come, 0 to 1
  let queued = 0;

  function layout() {
    W = canvas.clientWidth;
    H = canvas.clientHeight;
    const dpr = Math.min(devicePixelRatio || 1, 2);
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    // The same column as the text above it.
    const w = Math.min(W - (W < 640 ? 40 : 64), 1056);
    // Everything between the button and the controls belongs to the animation.
    const box = stage.getBoundingClientRect();
    const top = above.getBoundingClientRect().bottom - box.top + 36;
    const bottom = controls.getBoundingClientRect().top - box.top - 28;
    // The animation uses only part of that, in the middle, so the name keeps the lead.
    const room = Math.max(140, bottom - top), h = Math.min(room, Math.max(230, room * 0.74));
    plot = { x: (W - w) / 2, y: top + (room - h) / 2, w, h };
    const small = w < 640;
    panel = plot;
    const pad = small ? 16 : 24;
    chart = { x: panel.x + pad, y: panel.y + pad + 34, w: panel.w - pad * 2, h: panel.h - pad * 2 - 34 };
    const space = panel.h - BAR - FOOT;
    const char = Math.min(small ? 10.5 : 13, (panel.w - pad * 2) / CHARS, (space / HIGH / 1.25) * 0.602);
    const row = Math.min(space / HIGH, char * 2.5);
    cell = { x: panel.x + pad, y: panel.y + BAR + (space - row * HIGH) / 2, char, row };
    font = `400 ${char / 0.602}px 'Geist Mono Variable', ui-monospace, monospace`;
    const barW = chart.w / BARS, stack = Math.floor(COUNT / BARS);

    node = plot.x + w * (small ? 0.52 : 0.46);
    // The tracks end where the page's content ends.
    const track = plot.x + w - node;
    blocks = Math.round(track / (small ? 15 : 21));
    gap = track / blocks;

    poses = [
      // Sensors: `live` moves these on every frame.
      index.map((i) => {
        const logged = Math.floor(i / SENSORS) >= perTrack - blocks;
        const d = logged ? 6.5 : 3.5;
        return { x: 0, y: 0, w: d, h: d, r: logged ? 2.2 : 1.75, color: ORANGE, a: 1, t: 0 };
      }),
      // Log: one tile per character, below the command.
      index.map((i) => {
        const c = Math.floor(i / ROWS), l = i % ROWS;
        return { x: cell.x + (Math.min(c, CHARS - 1) + 0.5) * char, y: lineY(l), w: char * 0.7, h: char * 1.1, r: 2, color: c > 13 && c < 21 ? ([244, 142, 92] as RGB) : [184, 189, 197], a: c < CHARS ? 1 : 0, t: 1 };
      }),
      // Dashboard: a closer look at the frames around the gap. The gap itself is nine dashes.
      index.map((i) => {
        const b = Math.min(BARS - 1, Math.floor(i / stack)), k = i - b * stack, gone = b === GONE_BAR;
        const parts = gone ? 9 : stack;
        const piece = (sizes[GONE - GONE_BAR + b]! * chart.h) / parts;
        return { x: chart.x + (b + 0.5) * barW, y: chart.y + chart.h - (k + 0.5) * piece, w: barW * 0.62, h: gone ? piece * 0.5 : piece + 0.8, r: gone ? 2 : 0, color: gone ? GREY : PALE, a: k < parts ? 1 : 0, t: 0 };
      }),
    ];
  }

  const lineY = (l: number) => cell.y + (2 + l + Math.floor(l / PER_SENSOR) * 0.35) * cell.row;
  const lane = (n: number) => plot.y + plot.h * (0.14 + n * 0.24);
  /** Four signals, each ending in its own log: dots up to the node, then evenly spaced frames. */
  const live = (i: number, t: number) => {
    const n = i % SENSORS, j = Math.floor(i / SENSORS), signals = perTrack - blocks;
    if (j >= signals) {
      const along = (j - signals + t * 2) % blocks;
      const x = node + along * gap;
      return { x, y: lane(n), a: j < perTrack ? 0.5 * ramp(along, 0.3, 1) * ramp(blocks - along, 0, 4) : 0 };
    }
    const from = plot.x + ICON + 10, x = mix(from, node, j / signals);
    const wave = [Math.sin(x * 0.03 - t * 1.7), Math.sin(x * 0.016 - t * 1.2) + 0.4 * Math.sin(x * 0.09 - t * 2.6), Math.sin(x * 0.06 - t * 2.4), Math.sin(x * 0.02 - t * 1.2)][n]!;
    return { x, y: lane(n) + plot.h * 0.075 * ramp(x, from, from + 60) * ramp(node - x, 8, 60) * wave, a: 1 };
  };

  /** Everything that is not a tile. `behind` draws the panels, and the rest goes on top. */
  function extras(behind: boolean) {
    const size = W < 640 ? 13 : 14;
    const text = (s: string, x: number, y: number, color: RGB, align: CanvasTextAlign = 'left', weight = 400, px = size) => {
      ctx.fillStyle = css(color);
      ctx.textAlign = align;
      ctx.textBaseline = 'alphabetic';
      ctx.font = `${weight} ${px}px 'Geist Variable', sans-serif`;
      ctx.fillText(s, x, y);
    };
    if (behind) {
      ctx.globalAlpha = extra[2]!;
      ctx.fillStyle = '#fdf1ea';
      ctx.beginPath();
      ctx.roundRect(panel.x, panel.y, panel.w, panel.h, 22);
      ctx.fill();
      // The terminal window has the same shape, so it can turn into the dashboard.
      ctx.globalAlpha = extra[1]!;
      ctx.fillStyle = '#1e2125';
      ctx.fill();
      ctx.fillStyle = '#4c5159';
      for (let n = 0; n < 3; n++) {
        ctx.beginPath();
        ctx.arc(panel.x + 23 + n * 16, panel.y + 21, 4.5, 0, Math.PI * 2);
        ctx.fill();
      }
      return;
    }
    if (extra[0]! > 0.01) {
      ctx.globalAlpha = extra[0]!;
      for (let n = 0; n < SENSORS; n++) {
        symbol(ctx, n, plot.x + ICON / 2, lane(n), ICON, css(ORANGE));
        ctx.fillStyle = css(ORANGE);
        ctx.beginPath();
        ctx.roundRect(node - 9, lane(n) - 9, 18, 18, 5);
        ctx.fill();
        ctx.fillStyle = '#fff';
        ctx.beginPath();
        ctx.roundRect(node - 3, lane(n) - 3, 6, 6, 1.5);
        ctx.fill();
      }
    }
    if (extra[1]! > 0.01) {
      const { x, y, char, row } = cell, end = SCENES[step]!.shape === 1;
      const typed = end ? Math.floor(ramp(inStep, ...TYPING) * COMMAND.length) : COMMAND.length;
      ctx.globalAlpha = extra[1]! ** 3;
      ctx.font = font;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      [...`$ ${COMMAND.slice(0, typed)}`].forEach((c, n) => {
        ctx.fillStyle = n ? '#f1f2f4' : css(ORANGE);
        ctx.fillText(c, x + (n + 0.5) * char, y + row / 2);
      });
      // The cursor follows the typing, then waits behind the newest line.
      const arrived = !end || inStep > MORPH;
      if (end && (inStep < TYPING[1] || (arrived && clock % 1.1 < 0.6))) {
        ctx.fillStyle = css(ORANGE);
        ctx.fillRect(x + (arrived ? CHARS + 1 : typed + 2) * char, (arrived ? lineY(ROWS - 1) : y + row / 2) - char * 0.95, char * 0.9, char * 1.9);
      }
    }
    if (extra[2]! > 0.01) {
      const x = chart.x + checked * chart.w, goneX = chart.x + ((GONE_BAR + 0.5) / BARS) * chart.w;
      const top = chart.y + 4, base = chart.y + chart.h;
      // The title waits until the command has gone.
      ctx.globalAlpha = extra[2]! * clamp(1 - extra[1]! * 2.5);
      text(`${Math.round((COLS - 1) * checked)} of ${COLS} frames logged`, chart.x, chart.y - 14, INK, 'left', 500, W < 640 ? 18 : 22);
      ctx.globalAlpha = extra[2]! * clamp((x - goneX) / 24);
      text('1 missing', goneX, chart.y + chart.h * (1 - TALLEST) - 10, [91, 96, 104], 'center', 500, size + 1);
      // The check: a line that turns grey where the frame is missing.
      const hit = 1 - clamp((Math.abs(x - goneX) - chart.w / BARS / 2) / 14);
      ctx.globalAlpha = extra[2]! * Math.min(ramp(checked, 0, 0.03), 1 - ramp(checked, 0.96, 1));
      ctx.strokeStyle = ctx.fillStyle = css(hit > 0.3 ? GREY : ORANGE);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x, top);
      ctx.lineTo(x, base);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(x, top, 4.5 + hit * 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function draw(dt = 0) {
    ctx.clearRect(0, 0, W, H);
    const shape = SCENES[step]!.shape;
    const to = poses[shape]!;
    const t = ramp(inStep, 0, MORPH);
    const drawn = first ? (1 - (1 - ramp(inStep, 0, 0.7)) ** 3) * 1.05 : 2;
    if (shape === 2) checked = ease(ramp(inStep, CHECK[0], CHECK[1])) * 0.35 + ramp(inStep, CHECK[0], CHECK[1]) * 0.65;
    [0, 1, 2].forEach((n) => {
      // The window opens at once, and stays until the dashboard takes its place.
      const on = n === 0 ? shape === 0 && (first || t > 0.65) : n === 1 ? (shape === 1 && t > 0.04) || (shape === 2 && t < 0.4) : shape === 2 && t > 0.3;
      extra[n] = mix(extra[n]!, on ? 1 : 0, playing ? 1 - Math.exp(-6 * dt) : 1);
    });
    extras(true);
    ctx.font = font;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    shown = index.map((i) => {
      const now = shape === 0 || fromSignal ? live(i, clock) : undefined;
      const B = shape === 0 ? { ...to[i]!, ...now } : to[i]!;
      const A = !morphing ? B : fromSignal ? { ...from[i]!, ...now } : from[i]!;
      // Log lines arrive one after the other, once the command is typed.
      const late = shape === 1 ? 0.12 + 0.34 * ((i % ROWS) / ROWS) + 0.04 * ((i * 0.618) % 1) : 0.22 * (i / COUNT) + 0.06 * ((i * 0.618) % 1);
      const k = !morphing ? 1 : ease(clamp((t - late) / (shape === 1 ? 0.5 : 0.72)));
      const lift = Math.sin(Math.PI * k) * (((i * 0.382) % 1) - 0.5) * plot.h * 0.1;
      return {
        x: mix(A.x, B.x, k),
        y: mix(A.y, B.y, k) + lift,
        w: mix(A.w, B.w, k), h: mix(A.h, B.h, k), r: mix(A.r, B.r, k), a: mix(A.a, B.a, k),
        color: [0, 1, 2].map((c) => mix(A.color[c]!, B.color[c]!, k)) as RGB,
        t: B.t ? Math.max(A.t * (1 - ramp(k, 0, 0.2)), ramp(k, 0.8, 1)) : A.t * (1 - ramp(k, 0, 0.2)),
      };
    });
    shown.forEach((p, i) => {
      if (shape === 2) {
        // Frames are pale until they are checked, and the gap shows only when the check finds it.
        const bar = Math.min(BARS - 1, Math.floor(i / Math.floor(COUNT / BARS)));
        const passed = clamp(checked * BARS - bar);
        if (bar === GONE_BAR) p.a *= passed;
        else p.color = p.color.map((c, n) => mix(c, CHECKED[n]!, passed)) as RGB;
      }
      // Nothing crosses the command while it is typed.
      if (shape === 1) p.a *= 1 - extra[1]! * (1 - ramp(p.y, cell.y + cell.row * 1.1, cell.y + cell.row * 1.7));
      if (p.a < 0.01 || i / COUNT > drawn) return;
      ctx.fillStyle = css(p.color);
      if (p.t > 0) {
        ctx.globalAlpha = p.a * p.t;
        ctx.fillText(lines[i % ROWS]![Math.floor(i / ROWS)] ?? '', p.x, p.y);
      }
      if (p.t < 1) {
        ctx.globalAlpha = p.a * (1 - p.t);
        ctx.beginPath();
        ctx.roundRect(p.x - p.w / 2, p.y - p.h / 2, p.w, p.h, Math.min(p.r, p.w / 2, p.h / 2));
        ctx.fill();
      }
    });

    extras(false);
    bars.forEach((b, i) => (b.style.transform = `scaleX(${i === step ? clamp(inStep / SCENES[step]!.time) : 0})`));
  }

  function go(next: number) {
    if (next === step) return void (inStep = Math.max(inStep, 0.8));
    const old = SCENES[step]!.shape;
    fromSignal = old === 0 && (!morphing || inStep >= MORPH);
    morphing = old !== SCENES[next]!.shape;
    from = shown;
    step = next;
    inStep = 0;
    first = false;
    steps.forEach((s, i) => (i === step ? s.setAttribute('aria-current', 'step') : s.removeAttribute('aria-current')));
  }

  function frame(now: number) {
    if (!visible || !playing) return;
    const dt = clamp((now - last) / 1000, 0, 0.05);
    last = now;
    clock += dt;
    inStep += dt;
    if (inStep >= SCENES[step]!.time) {
      go((step + 1) % SCENES.length);
    }
    draw(dt);
    queued = requestAnimationFrame(frame);
  }
  const run = () => {
    cancelAnimationFrame(queued);
    last = performance.now();
    queued = requestAnimationFrame(frame);
  };
  const setPlaying = (on: boolean) => {
    playing = on;
    toggle.toggleAttribute('data-paused', !on);
    toggle.setAttribute('aria-label', on ? 'Pause animation' : 'Play animation');
    if (on) run();
  };

  toggle.addEventListener('click', () => setPlaying(!playing));
  steps.forEach((s, i) =>
    s.addEventListener('click', () => {
      go(i);
      if (playing) return;
      // Paused: show the finished scene at once.
      inStep = SCENES[i]!.time;
      draw();
    }),
  );
  if (calm) {
    // Reduced motion: wait for the visitor to press play.
    inStep = MORPH;
    setPlaying(false);
  }

  const relayout = () => {
    layout();
    // A shape in transit was measured for the old size, so finish it.
    morphing = false;
    draw();
  };
  new ResizeObserver(relayout).observe(stage);
  relayout();
  // A canvas does not ask for web fonts by itself.
  void Promise.all([document.fonts.load("400 16px 'Geist Mono Variable'"), document.fonts.load("500 16px 'Geist Variable'")]).then(relayout);
  new IntersectionObserver(([entry]) => {
    visible = entry!.isIntersecting;
    if (visible && playing) run();
  }).observe(stage);
}
