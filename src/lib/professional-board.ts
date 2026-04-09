export type BoardMode = "manual" | "camera";
export type Stage = "intro" | "split" | "reveal" | "line-complete" | "finished";

export type Token = {
  id: number;
  x: number;
  y: number;
};

export type Point = {
  x: number;
  y: number;
};

export type HandCursor = {
  x: number;
  y: number;
  visible: boolean;
};

export const TOTAL_LINES = 6;
export const CHANGES_PER_LINE = 3;
export const BOARD_WIDTH = 1080;
export const BOARD_HEIGHT = 620;
export const TOKEN_SIZE = 28;
export const MIN_POINT_DISTANCE = 8;
export const TOKEN_SCATTER_GAP = 38;
export const CAMERA_PUSH_RADIUS = 84;
export const HAND_LANDMARKER_MODEL =
  "https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/latest/hand_landmarker.task";
export const HAND_LANDMARKER_WASM =
  "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@latest/wasm";

export function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

export function remainderOf(count: number) {
  return count % 4 === 0 ? 4 : count % 4;
}

export function createSeededRandom(seed: number) {
  let value = seed * 9301 + 49297;

  return () => {
    value = (value * 1664525 + 1013904223) % 4294967296;
    return value / 4294967296;
  };
}

export function lineLabel(value: number | null) {
  if (value === 6) return "老阴";
  if (value === 7) return "少阳";
  if (value === 8) return "少阴";
  if (value === 9) return "老阳";
  return "待成爻";
}

export function buildScatterTokens(count: number, seed: number) {
  const random = createSeededRandom(seed);
  const placed: Array<{ x: number; y: number }> = [];

  return Array.from({ length: count }, (_, index) => {
    let attempts = 0;
    let x = 0;
    let y = 0;

    do {
      x = 110 + random() * 840;
      y = 68 + random() * 454;
      attempts += 1;
    } while (
      attempts < 240 &&
      placed.some(
        (point) => Math.hypot(point.x - x, point.y - y) < TOKEN_SCATTER_GAP,
      )
    );

    placed.push({ x, y });

    return {
      id: seed * 100 + index,
      x,
      y,
    };
  });
}

export function buildPilePosition(index: number, side: "left" | "right") {
  const column = index % 8;
  const row = Math.floor(index / 8);
  const baseX = side === "left" ? 156 : 654;

  return {
    x: baseX + column * 26,
    y: 112 + row * 18,
  };
}

export function shouldAppendPoint(current: Point[], next: Point) {
  if (current.length === 0) return true;
  const previous = current[current.length - 1];
  const distance = Math.hypot(next.x - previous.x, next.y - previous.y);
  return distance >= MIN_POINT_DISTANCE;
}

export function buildSmoothPath(points: Point[]) {
  if (points.length === 0) return "";
  if (points.length === 1) return `M ${points[0].x} ${points[0].y}`;
  if (points.length === 2) {
    return `M ${points[0].x} ${points[0].y} L ${points[1].x} ${points[1].y}`;
  }

  let path = `M ${points[0].x} ${points[0].y}`;

  for (let index = 1; index < points.length - 1; index += 1) {
    const current = points[index];
    const next = points[index + 1];
    const midX = (current.x + next.x) / 2;
    const midY = (current.y + next.y) / 2;
    path += `Q ${current.x} ${current.y} ${midX} ${midY}`;
  }

  const penultimate = points[points.length - 2];
  const last = points[points.length - 1];
  path += `Q ${penultimate.x} ${penultimate.y} ${last.x} ${last.y}`;

  return path;
}

export function getLineXAtY(points: Point[], y: number) {
  if (points.length === 0) return BOARD_WIDTH / 2;

  for (let index = 0; index < points.length - 1; index += 1) {
    const first = points[index];
    const second = points[index + 1];
    const minY = Math.min(first.y, second.y);
    const maxY = Math.max(first.y, second.y);

    if (y >= minY && y <= maxY) {
      if (second.y === first.y) {
        return (first.x + second.x) / 2;
      }

      const ratio = (y - first.y) / (second.y - first.y);
      return first.x + (second.x - first.x) * ratio;
    }
  }

  const nearest = points.reduce((closest, point) =>
    Math.abs(point.y - y) < Math.abs(closest.y - y) ? point : closest,
  );

  return nearest.x;
}

export function groupToPiles(tokens: Token[]) {
  let leftCount = 0;

  for (const token of tokens) {
    if (token.x <= BOARD_WIDTH / 2) {
      leftCount += 1;
    }
  }

  leftCount = clamp(leftCount, 1, tokens.length - 1);
  const rightCount = tokens.length - leftCount;
  const leftRemainder = remainderOf(leftCount);
  const rightRemainder = remainderOf(rightCount - 1);
  const removed = 1 + leftRemainder + rightRemainder;
  const nextCount = tokens.length - removed;

  return {
    leftCount,
    rightCount,
    leftRemainder,
    rightRemainder,
    removed,
    nextCount,
  };
}
