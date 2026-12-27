interface Point { x: number; y: number }
export interface LabelRect { left: number; top: number; right: number; bottom: number }
export interface LabelBounds { left: number; right: number; height: number }
export type LabelSide = 'above' | 'below';

/** Pixels between a dot and its price. */
export const LABEL_GAP = 7;
// How far from its dot the start label may move to clear the curve, in steps, and the space it keeps from it.
const START_MAX_GAP = 39;
const START_GAP_STEP = 4;
const CURVE_CLEARANCE = 3;
// Vertical pixels within which the start counts as level with the high or low.
const START_CLEARANCE = 16;
// How far along the curve the start label looks for the side left free.
const START_LOOK_AHEAD = 72;
// Vertical pixels within which a high or low less than START_LOOK_AHEAD away sideways counts as
// next to the start: two prices so close would read as one price shown twice.
const START_NEARBY = 56;

/** The box of a price over or under its point: centred on it, but kept inside the bounds. */
export function labelRect(point: Point, side: LabelSide, width: number, height: number, bounds: LabelBounds, gap = LABEL_GAP): LabelRect {
  const left = Math.max(bounds.left, Math.min(bounds.right - width, point.x - width / 2));
  const top = side === 'above' ? point.y - gap - height : point.y + gap;
  return { left, top, right: left + width, bottom: top + height };
}

const overlaps = (a: LabelRect, b: LabelRect) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;

/** Whether the curve, given as positions in time order, runs through an area. */
function curveCrosses(positions: Point[], area: LabelRect): boolean {
  for (let i = 1; i < positions.length; i++) {
    const from = positions[i - 1];
    const to = positions[i];
    if (from.x > area.right) return false;
    if (to.x < area.left) continue;
    const yAt = (x: number) => to.x <= from.x ? to.y : from.y + (to.y - from.y) * (x - from.x) / (to.x - from.x);
    // The stretch of this segment within the area's sides.
    const enter = to.x <= from.x ? from.y : yAt(Math.max(from.x, area.left));
    const leave = yAt(Math.min(to.x, area.right));
    if (Math.max(enter, leave) >= area.top && Math.min(enter, leave) <= area.bottom) return true;
  }
  return false;
}

/**
 * Where the opening price reads: as close to its dot as the curve and the other labels leave room
 * for, trying first the side the curve leaves free just after it. Undefined when there is no room,
 * or when the start sits level with, or right next to, the labelled high or low, whose label already
 * reads about the same; the start then shows neither price nor dot.
 */
export function placeStartLabel({ positions, extremes, others, width, height, bounds }: {
  positions: Point[];
  extremes?: { high: number; low: number };
  others: LabelRect[];
  width: number;
  height: number;
  bounds: LabelBounds;
}): { side: LabelSide; gap: number; rect: LabelRect } | undefined {
  const origin = positions[0];
  const place = (side: LabelSide, gap: number) => ({ side, gap, rect: labelRect(origin, side, width, height, bounds, gap) });
  // Nothing lies beyond the range's high or low, so there the first spot does.
  if (extremes?.high === 0) return place('above', LABEL_GAP);
  if (extremes?.low === 0) return place('below', LABEL_GAP);
  if (extremes && [extremes.high, extremes.low].some(index => {
    const dy = Math.abs(positions[index].y - origin.y);
    return dy < START_CLEARANCE || (dy < START_NEARBY && Math.abs(positions[index].x - origin.x) < START_LOOK_AHEAD);
  })) return undefined;
  let rise = 0;
  for (let i = 1; i < positions.length && positions[i].x - origin.x <= START_LOOK_AHEAD; i++) rise += origin.y - positions[i].y;
  const sides: LabelSide[] = rise > 0 ? ['below', 'above'] : ['above', 'below'];
  for (let gap = LABEL_GAP; gap <= START_MAX_GAP; gap += START_GAP_STEP) {
    for (const side of sides) {
      const spot = place(side, gap);
      const { left, top, right, bottom } = spot.rect;
      if (top < 0 || bottom > bounds.height || others.some(other => overlaps(other, spot.rect))) continue;
      const clear = { left: left - CURVE_CLEARANCE, top: top - CURVE_CLEARANCE, right: right + CURVE_CLEARANCE, bottom: bottom + CURVE_CLEARANCE };
      if (!curveCrosses(positions, clear)) return spot;
    }
  }
  return undefined;
}
