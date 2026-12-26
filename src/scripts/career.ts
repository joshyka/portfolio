/**
 * The career as a git graph: a main line, and a branch for every job that joins it again when
 * the job ended. The current job is still open. Once the lines are drawn, a signal runs along
 * one branch at a time, from the first job up to today.
 */
import { whenSeen } from './when-seen';

const clamp = (v: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));
const smooth = (t: number) => t * t * (3 - 2 * t);
const ORANGE = '#e8703a';
/** Seconds the signal takes along a branch, seconds each job is lit, and the wait while the lines are drawn. */
const RUN = 2.8, SHOW = 4.2, DRAWING = 2.6;

export function startCareer() {
  const graph = document.querySelector<HTMLElement>('[data-graph]')!;
  const svg = graph.querySelector<SVGSVGElement>('[data-lines]')!;
  const stops = [...graph.querySelectorAll<HTMLElement>('[data-stop]')];
  const toggle = document.querySelector<HTMLButtonElement>('[data-career-toggle]')!;
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let lit: SVGPathElement[] = [], nodes: SVGCircleElement[] = [];
  let signal: SVGGElement;
  let playing = !calm, last = 0, queued = 0;
  /** The lit job, and for how many seconds. */
  let stop = 0, along = -DRAWING;

  const make = <K extends keyof SVGElementTagNameMap>(tag: K, set: Record<string, string | number>, into: SVGElement = svg) => {
    const el = document.createElementNS('http://www.w3.org/2000/svg', tag);
    for (const [k, v] of Object.entries(set)) el.setAttribute(k, String(v));
    into.append(el);
    return el;
  };
  /** A finished job joins the main line again. The current one ends at its dot. */
  function drawGraph() {
    svg.replaceChildren();
    const top = graph.getBoundingClientRect().top;
    const small = innerWidth < 768;
    const main = 8, out = small ? 34 : 56;
    const rows = stops.map((s, i) => {
      const b = s.getBoundingClientRect(), logo = s.querySelector('.logo')!.getBoundingClientRect();
      // Neighbouring branches keep a little distance on the main line.
      return { y1: b.top - top + (i ? 12 : 0), y2: b.bottom - top - 6, node: logo.top + logo.height / 2 - top };
    });
    const bottom = rows.at(-1)!.y2 + 14, height = bottom;
    /** Lines appear in the order things happened: 0 at the bottom, 1 at the top. */
    const wait = (y: number) => `${(0.15 + (1 - y / height) * 1.9).toFixed(2)}s`;
    make('path', { class: 'main', d: `M${main},${bottom} V${2}`, pathLength: 1, 'data-draw': '', style: '--time:2.1s;--wait:0.1s' });
    const curves = rows.map(({ y1, y2, node }, i) => {
      const bend = Math.min(44, (y2 - y1) * 0.32);
      const start = `M${main},${y2} C${main},${y2 - bend * 0.6} ${out},${y2 - bend * 0.4} ${out},${y2 - bend}`;
      return i === 0 ? `${start} V${node}` : `${start} V${y1 + bend} C${out},${y1 + bend * 0.4} ${main},${y1 + bend * 0.6} ${main},${y1}`;
    });
      curves.forEach((d, i) => make('path', { class: 'branch', d, pathLength: 1, stroke: ORANGE, 'data-draw': '', style: `--time:0.9s;--wait:${wait(rows[i]!.y2)}` }));
    lit = curves.map((d) => make('path', { class: 'lit', d, stroke: ORANGE }));
    rows.forEach(({ y1, y2 }, i) => {
      for (const y of i ? [y1, y2] : [y2]) make('circle', { class: 'fork', cx: main, cy: y, r: 4, 'data-pop': '', style: `--wait:${wait(y)}` });
    });
    nodes = rows.map(({ node }) => make('circle', { class: 'node', cx: out, cy: node, r: 7, stroke: ORANGE }));
    signal = make('g', {});
    make('circle', { r: 11, opacity: 0.2 }, signal);
    make('circle', { r: 5.5 }, signal);
    showGraph();
  }
  function showGraph() {
    const k = calm ? 1 : smooth(clamp(along / RUN));
    lit.forEach((p, i) => {
      const long = p.getTotalLength();
      // The last branch fades once the signal has moved on.
      p.style.opacity = i === stop ? '1' : '0';
      if (i !== stop) return;
      p.style.strokeDasharray = `${long * k} ${long + 20}`;
      p.style.visibility = k > 0.005 ? 'visible' : 'hidden';
      const at = p.getPointAtLength(long * k), node = Number(nodes[i]!.getAttribute('cy'));
      signal.setAttribute('transform', `translate(${at.x} ${at.y})`);
      signal.setAttribute('fill', ORANGE);
      signal.style.opacity = String(calm ? 0 : clamp(k * 20) * clamp((RUN + 0.35 - along) / 0.35));
      const passed = at.y <= node + 1;
      nodes[i]!.toggleAttribute('data-active', passed);
      nodes[i]!.style.fill = passed ? ORANGE : '#fff';
    });
    nodes.forEach((n, i) => {
      if (i === stop) return;
      n.removeAttribute('data-active');
      n.style.fill = '#fff';
    });
  }

  function choose(next: number) {
    stop = next;
    along = 0;
    stops.forEach((s, i) => s.toggleAttribute('data-active', i === stop));
  }

  function frame(now: number) {
    const dt = clamp((now - last) / 1000, 0, 0.05);
    last = now;
    if (!graph.hasAttribute('data-go')) along = -DRAWING;
    else if (playing) along += dt;
    // Upwards, from the first job to today, then around again.
    if (along > SHOW) choose((stop - 1 + stops.length) % stops.length);
    showGraph();
    queued = requestAnimationFrame(frame);
  }

  toggle.hidden = calm;
  toggle.addEventListener('click', () => {
    playing = !playing;
    toggle.toggleAttribute('data-paused', !playing);
    toggle.setAttribute('aria-label', playing ? 'Pause work animation' : 'Play work animation');
  });

  // The story starts with the first job, at the bottom.
  choose(calm ? 0 : stops.length - 1);
  along = -DRAWING;
  drawGraph();
  new ResizeObserver(drawGraph).observe(graph);
  whenSeen(graph);
  if (!calm)
    new IntersectionObserver(([entry]) => {
      cancelAnimationFrame(queued);
      last = performance.now();
      if (entry!.isIntersecting) queued = requestAnimationFrame(frame);
    }).observe(graph);
}
