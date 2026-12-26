/** Line symbols for four kinds of sensor, on a 24 by 24 grid: camera, laser scanner, radar and satellite positioning. */
const SHAPES = [
  'M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3zM15 13a3 3 0 1 1-6 0a3 3 0 0 1 6 0',
  'M8 11h8a1 1 0 0 1 1 1v8H7v-8a1 1 0 0 1 1-1M4 20h16M7 15.500h10M12 7.500V3M7.500 7.500 5 4M16.500 7.500 19 4',
  'M5 12h.01M9 8a5.700 5.700 0 0 1 0 8M13 5a10 10 0 0 1 0 14M17 2.500a14 14 0 0 1 0 19',
  'M13 7 9 3 5 7l4 4M17 11l4 4-4 4-4-4M8 12l4 4 6-6-4-4zM16 8l3-3M9 21a6 6 0 0 0-6-6',
];
let paths: Path2D[] | undefined;

/** How many sensors there are. */
export const SENSORS = SHAPES.length;

/** Draws symbol n with its middle at x, y. */
export function symbol(ctx: CanvasRenderingContext2D, n: number, x: number, y: number, size: number, color: string) {
  paths ??= SHAPES.map((d) => new Path2D(d));
  ctx.save();
  ctx.translate(x - size / 2, y - size / 2);
  ctx.scale(size / 24, size / 24);
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.8;
  ctx.lineCap = ctx.lineJoin = 'round';
  ctx.stroke(paths[n]!);
  ctx.restore();
}
