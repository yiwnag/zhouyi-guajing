"use client";

import type { HandLandmarker } from "@mediapipe/tasks-vision";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState, useTransition } from "react";

type ProfessionalResponse = {
  id: string;
  error?: string;
};

type BoardMode = "manual" | "camera";
type Stage = "intro" | "split" | "reveal" | "line-complete" | "finished";

type Token = {
  id: number;
  x: number;
  y: number;
};

type Point = {
  x: number;
  y: number;
};

type HandCursor = {
  x: number;
  y: number;
  visible: boolean;
};

const TOTAL_LINES = 6;
const CHANGES_PER_LINE = 3;
const BOARD_WIDTH = 1080;
const BOARD_HEIGHT = 620;
const TOKEN_SIZE = 28;
const MIN_POINT_DISTANCE = 8;
const TOKEN_SCATTER_GAP = 38;
const CAMERA_PUSH_RADIUS = 84;
const HAND_LANDMARKER_MODEL =
  "https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/latest/hand_landmarker.task";
const HAND_LANDMARKER_WASM =
  "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@latest/wasm";

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

function remainderOf(count: number) {
  return count % 4 === 0 ? 4 : count % 4;
}

function createSeededRandom(seed: number) {
  let value = seed * 9301 + 49297;

  return () => {
    value = (value * 1664525 + 1013904223) % 4294967296;
    return value / 4294967296;
  };
}

function lineLabel(value: number | null) {
  if (value === 6) return "老阴";
  if (value === 7) return "少阳";
  if (value === 8) return "少阴";
  if (value === 9) return "老阳";
  return "待成爻";
}

function buildScatterTokens(count: number, seed: number) {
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

function buildPilePosition(index: number, side: "left" | "right") {
  const column = index % 8;
  const row = Math.floor(index / 8);
  const baseX = side === "left" ? 156 : 654;

  return {
    x: baseX + column * 26,
    y: 112 + row * 18,
  };
}

function toBoardPoint(
  event: React.PointerEvent<SVGSVGElement>,
  rect: DOMRect,
): Point {
  return {
    x: ((event.clientX - rect.left) / rect.width) * BOARD_WIDTH,
    y: ((event.clientY - rect.top) / rect.height) * BOARD_HEIGHT,
  };
}

function shouldAppendPoint(current: Point[], next: Point) {
  if (current.length === 0) return true;
  const previous = current[current.length - 1];
  const distance = Math.hypot(next.x - previous.x, next.y - previous.y);
  return distance >= MIN_POINT_DISTANCE;
}

function buildSmoothPath(points: Point[]) {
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

function getLineXAtY(points: Point[], y: number) {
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

function groupToPiles(tokens: Token[]) {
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

function StageSummary({
  lineIndex,
  changeIndex,
  currentCount,
  lineValues,
  mode,
  cameraStatus,
}: {
  lineIndex: number;
  changeIndex: number;
  currentCount: number;
  lineValues: Array<number | null>;
  mode: BoardMode;
  cameraStatus: string;
}) {
  return (
    <aside className="grid content-start gap-4 rounded-[2rem] border border-[rgba(255,235,205,0.14)] bg-[linear-gradient(180deg,#33241b,#241811)] p-6 text-white shadow-[0_20px_60px_rgba(18,12,9,0.28)]">
      <div className="grid gap-2">
        <p className="text-[13px] uppercase tracking-[0.2em] text-[rgba(244,230,209,0.74)]">
          当前进度
        </p>
        <h2 className="font-serif-display text-4xl text-[rgba(255,246,233,0.98)]">
          第{lineIndex}爻 · 第{changeIndex}变
        </h2>
        <p className="text-base leading-8 text-[rgba(255,241,222,0.88)]">
          当前手中余策 {currentCount}。{mode === "manual"
            ? "请在桌面上手绘一条分界线，把棋子分成左右两堆。"
            : "摄像头模式会识别你的手指位置，你可以直接把棋子往左右两边拨。"}
        </p>
      </div>

      {mode === "camera" ? (
        <div className="rounded-[1.5rem] border border-[rgba(255,235,205,0.12)] bg-[rgba(255,255,255,0.06)] p-5">
          <p className="text-[13px] uppercase tracking-[0.16em] text-[rgba(255,236,210,0.68)]">
            摄像头状态
          </p>
          <p className="mt-2 text-[15px] leading-8 text-[rgba(255,241,222,0.9)]">
            {cameraStatus}
          </p>
        </div>
      ) : null}

      <div className="grid gap-3 rounded-[1.5rem] border border-[rgba(255,235,205,0.12)] bg-[rgba(255,255,255,0.06)] p-5">
        <div className="flex items-center justify-between text-[15px] text-[rgba(255,241,222,0.8)]">
          <span>六爻预览</span>
          <span>自下而上</span>
        </div>
        <div className="grid gap-3">
          {[...lineValues].reverse().map((value, index) => {
            const lineNo = TOTAL_LINES - index;
            const isYang = value === 7 || value === 9;

            return (
              <div key={`line-preview-${lineNo}`} className="grid gap-1.5">
                <div className="flex items-center justify-between text-[15px] text-[rgba(255,241,222,0.92)]">
                  <span>第{lineNo}爻</span>
                  <span>{lineLabel(value)}</span>
                </div>
                {value == null ? (
                  <div className="h-3 rounded-full bg-[rgba(255,255,255,0.12)]" />
                ) : isYang ? (
                  <div className="h-3 rounded-full bg-[rgba(250,240,225,0.98)] shadow-[0_0_12px_rgba(255,225,176,0.16)]" />
                ) : (
                  <div className="flex gap-3">
                    <div className="h-3 flex-1 rounded-full bg-[rgba(250,240,225,0.98)] shadow-[0_0_12px_rgba(255,225,176,0.16)]" />
                    <div className="h-3 flex-1 rounded-full bg-[rgba(250,240,225,0.98)] shadow-[0_0_12px_rgba(255,225,176,0.16)]" />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </aside>
  );
}

export function ProfessionalBoard() {
  const router = useRouter();
  const [boardMode, setBoardMode] = useState<BoardMode>("manual");
  const [question, setQuestion] = useState("");
  const [stage, setStage] = useState<Stage>("intro");
  const [lineIndex, setLineIndex] = useState(1);
  const [changeIndex, setChangeIndex] = useState(1);
  const [currentCount, setCurrentCount] = useState(49);
  const [scatterTokens, setScatterTokens] = useState<Token[]>(() =>
    buildScatterTokens(49, 1),
  );
  const [cameraTokens, setCameraTokens] = useState<Token[]>(() =>
    buildScatterTokens(49, 1),
  );
  const [manualLines, setManualLines] = useState<number[][]>(
    Array.from({ length: TOTAL_LINES }, () => []),
  );
  const [lineValues, setLineValues] = useState<Array<number | null>>(
    Array.from({ length: TOTAL_LINES }, () => null),
  );
  const [statusText, setStatusText] = useState(
    "先写下问题，再选择你要用哪种方式分策。",
  );
  const [error, setError] = useState("");
  const [strokePoints, setStrokePoints] = useState<Point[]>([]);
  const [isDrawing, setIsDrawing] = useState(false);
  const [cameraStatus, setCameraStatus] = useState(
    "切换到摄像头模式后，会请求相机权限并开始识别手指位置。",
  );
  const [cameraPermission, setCameraPermission] = useState<
    "idle" | "granted" | "denied" | "unsupported" | "missing"
  >("idle");
  const [handCursor, setHandCursor] = useState<HandCursor | null>(null);
  const [isPending, startTransition] = useTransition();

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const handLandmarkerRef = useRef<HandLandmarker | null>(null);
  const rafRef = useRef<number | null>(null);
  const lastVideoTimeRef = useRef(-1);
  const fingerRef = useRef<Point | null>(null);
  const cameraTokensRef = useRef<Token[]>(cameraTokens);

  useEffect(() => {
    cameraTokensRef.current = cameraTokens;
  }, [cameraTokens]);

  const manualPreview = useMemo(() => {
    if (strokePoints.length < 2) return null;

    let leftCount = 0;

    for (const token of scatterTokens) {
      if (token.x <= getLineXAtY(strokePoints, token.y)) {
        leftCount += 1;
      }
    }

    leftCount = clamp(leftCount, 1, currentCount - 1);
    const rightCount = currentCount - leftCount;
    const leftRemainder = remainderOf(leftCount);
    const rightRemainder = remainderOf(rightCount - 1);
    const removed = 1 + leftRemainder + rightRemainder;
    const nextCount = currentCount - removed;

    return {
      leftCount,
      rightCount,
      leftRemainder,
      rightRemainder,
      removed,
      nextCount,
    };
  }, [currentCount, scatterTokens, strokePoints]);

  const cameraPreview = useMemo(() => {
    if (cameraTokens.length < 2) return null;
    return groupToPiles(cameraTokens);
  }, [cameraTokens]);

  const activePreview = boardMode === "camera" ? cameraPreview : manualPreview;

  const displayTokens = useMemo(() => {
    const previewLeftCount = activePreview?.leftCount ?? Math.floor(currentCount / 2);
    const source = boardMode === "camera" ? cameraTokens : scatterTokens;

    return source.map((token, index) => {
      if (stage === "split") {
        return token;
      }

      const side = index < previewLeftCount ? "left" : "right";
      const pileIndex = side === "left" ? index : index - previewLeftCount;
      const pilePosition = buildPilePosition(pileIndex, side);

      return {
        ...token,
        x: pilePosition.x,
        y: pilePosition.y,
      };
    });
  }, [
    activePreview?.leftCount,
    boardMode,
    cameraTokens,
    currentCount,
    scatterTokens,
    stage,
  ]);

  const linePath = buildSmoothPath(strokePoints);

  function resetStage(count: number, nextLine: number, nextChange: number) {
    const seed = nextLine * 10 + nextChange;
    const freshTokens = buildScatterTokens(count, seed);

    setCurrentCount(count);
    setLineIndex(nextLine);
    setChangeIndex(nextChange);
    setScatterTokens(freshTokens);
    setCameraTokens(freshTokens);
    cameraTokensRef.current = freshTokens;
    setStrokePoints([]);
    setHandCursor(null);
    fingerRef.current = null;
    setStage("split");
  }

  function resetAll() {
    const freshTokens = buildScatterTokens(49, 1);

    setManualLines(Array.from({ length: TOTAL_LINES }, () => []));
    setLineValues(Array.from({ length: TOTAL_LINES }, () => null));
    setCurrentCount(49);
    setLineIndex(1);
    setChangeIndex(1);
    setScatterTokens(freshTokens);
    setCameraTokens(freshTokens);
    cameraTokensRef.current = freshTokens;
    setStrokePoints([]);
    setStage("intro");
    setStatusText("先写下问题，再选择你要用哪种方式分策。");
    setError("");
    setHandCursor(null);
    fingerRef.current = null;
  }

  function startSession(mode: BoardMode) {
    if (!question.trim()) {
      setError("请先写下你这次真正想问的那件事。");
      return;
    }

    setBoardMode(mode);
    setError("");
    setStatusText(
      mode === "manual"
        ? "请在桌面上画出一条分界线，把散落的棋子自然分到左右。"
        : "请允许摄像头权限，再用手指把棋子拨到左右两边。",
    );
    resetStage(49, 1, 1);
  }

  function clearStroke() {
    setStrokePoints([]);
  }

  function confirmSplit() {
    setError("");

    if (!activePreview) {
      setError(
        boardMode === "camera"
          ? "先用手指把棋子拨开，再确认这一变。"
          : "先画出分界线，再确认这一变。",
      );
      return;
    }

    const { leftCount, rightCount, removed, nextCount } = activePreview;

    if (![24, 28, 32, 36, 40, 44].includes(nextCount)) {
      setError(
        boardMode === "camera"
          ? "当前分堆没有形成有效余策，请继续把棋子拨开一些。"
          : "这次分策没有形成有效余策，请重画一条更清晰的分界线。",
      );
      return;
    }

    setManualLines((current) =>
      current.map((line, index) =>
        index === lineIndex - 1 ? [...line, leftCount] : line,
      ),
    );

    setStage("reveal");
    setStatusText(
      `左堆 ${leftCount}，右堆 ${rightCount}。挂一后取余，共去策 ${removed}，本变后余策 ${nextCount}。`,
    );
  }

  function moveNext() {
    const nextCount = activePreview?.nextCount;

    if (!nextCount) {
      setError("当前这一变还没有形成有效分策结果。");
      return;
    }

    if (changeIndex < CHANGES_PER_LINE) {
      resetStage(nextCount, lineIndex, changeIndex + 1);
      setStatusText(`进入第${lineIndex}爻第${changeIndex + 1}变。`);
      return;
    }

    const finalValue = nextCount / 4;

    if (![6, 7, 8, 9].includes(finalValue)) {
      setError("这一爻未能正确成形，请重新开始当前专业板。");
      return;
    }

    setLineValues((current) =>
      current.map((value, index) => (index === lineIndex - 1 ? finalValue : value)),
    );
    setStage("line-complete");
    setStatusText(`第${lineIndex}爻已成：${lineLabel(finalValue)}。`);
  }

  function moveToNextLine() {
    if (lineIndex === TOTAL_LINES) {
      setStage("finished");
      setStatusText("六爻已成，正在准备进入结果页。");
      return;
    }

    resetStage(49, lineIndex + 1, 1);
    setStatusText(`进入第${lineIndex + 1}爻第 1 变。`);
  }

  async function submitReading() {
    if (lineValues.some((value) => value == null)) {
      setError("六爻尚未完成，请先把整轮分策走完。");
      return;
    }

    startTransition(async () => {
      const response = await fetch("/api/divination", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          question: question.trim(),
          mode: "professional",
          manual_lines: manualLines,
        }),
      });

      const data = (await response.json()) as ProfessionalResponse;

      if (!response.ok || !data.id) {
        setError(data.error ?? "专业板起卦失败，请稍后再试。");
        return;
      }

      router.push(`/jieguo/${data.id}`);
    });
  }

  useEffect(() => {
    const videoNode = videoRef.current;

    if (boardMode !== "camera" || stage !== "split") {
      if (rafRef.current) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
        streamRef.current = null;
      }
      if (videoNode) {
        videoNode.srcObject = null;
      }
      setHandCursor(null);
      fingerRef.current = null;
      return;
    }

    let cancelled = false;

    async function startCameraMode() {
      if (!navigator.mediaDevices?.getUserMedia) {
        setCameraPermission("unsupported");
        setCameraStatus("当前浏览器不支持摄像头访问。");
        return;
      }

      try {
        const { FilesetResolver, HandLandmarker } = await import(
          "@mediapipe/tasks-vision"
        );

        if (cancelled) return;

        if (!handLandmarkerRef.current) {
          const vision = await FilesetResolver.forVisionTasks(HAND_LANDMARKER_WASM);
          handLandmarkerRef.current = await HandLandmarker.createFromOptions(vision, {
            baseOptions: {
              modelAssetPath: HAND_LANDMARKER_MODEL,
            },
            runningMode: "VIDEO",
            numHands: 1,
            minHandDetectionConfidence: 0.45,
            minHandPresenceConfidence: 0.45,
            minTrackingConfidence: 0.45,
          });
        }

        const stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: "user",
            width: { ideal: 1280 },
            height: { ideal: 720 },
          },
          audio: false,
        });

        if (cancelled) {
          stream.getTracks().forEach((track) => track.stop());
          return;
        }

        streamRef.current = stream;

        const video = videoRef.current;

        if (!video) {
          setCameraStatus("摄像头节点没有准备好，请刷新页面再试。");
          return;
        }

        video.srcObject = stream;
        await video.play();

        setCameraPermission("granted");
        setCameraStatus("已连接摄像头。把食指伸到画面里，推动棋子分到左右两边。");

        const tick = () => {
          if (cancelled || !videoRef.current || !handLandmarkerRef.current) {
            return;
          }

          const currentVideo = videoRef.current;

          if (currentVideo.readyState >= 2) {
            const now = performance.now();

            if (currentVideo.currentTime !== lastVideoTimeRef.current) {
              const result = handLandmarkerRef.current.detectForVideo(currentVideo, now);
              lastVideoTimeRef.current = currentVideo.currentTime;

              const landmark = result.landmarks?.[0]?.[8];

              if (landmark) {
                const fingerPoint = {
                  x: (1 - landmark.x) * BOARD_WIDTH,
                  y: landmark.y * BOARD_HEIGHT,
                };
                const previous = fingerRef.current;
                const delta = previous
                  ? {
                      x: fingerPoint.x - previous.x,
                      y: fingerPoint.y - previous.y,
                    }
                  : { x: 0, y: 0 };

                fingerRef.current = fingerPoint;
                setHandCursor({ ...fingerPoint, visible: true });

                if (Math.abs(delta.x) > 0.8 || Math.abs(delta.y) > 0.8) {
                  const updated = cameraTokensRef.current.map((token) => {
                    const distance = Math.hypot(token.x - fingerPoint.x, token.y - fingerPoint.y);

                    if (distance > CAMERA_PUSH_RADIUS) {
                      return token;
                    }

                    const push = 1 - distance / CAMERA_PUSH_RADIUS;
                    const horizontalIntent = fingerPoint.x < BOARD_WIDTH / 2 ? -1 : 1;
                    const offsetX = delta.x * 14 + horizontalIntent * (8 + push * 22);
                    const offsetY = delta.y * 10;

                    return {
                      ...token,
                      x: clamp(token.x + offsetX, 24, BOARD_WIDTH - TOKEN_SIZE - 24),
                      y: clamp(token.y + offsetY, 72, BOARD_HEIGHT - TOKEN_SIZE - 120),
                    };
                  });

                  cameraTokensRef.current = updated;
                  setCameraTokens(updated);
                }
              } else {
                fingerRef.current = null;
                setHandCursor(null);
              }
            }
          }

          rafRef.current = requestAnimationFrame(tick);
        };

        rafRef.current = requestAnimationFrame(tick);
      } catch (cameraError) {
        if (
          cameraError instanceof DOMException &&
          cameraError.name === "NotFoundError"
        ) {
          setCameraPermission("missing");
          setCameraStatus("当前设备没有可用摄像头，所以这里无法开始实时识别。");
          return;
        }

        if (
          cameraError instanceof DOMException &&
          (cameraError.name === "NotAllowedError" ||
            cameraError.name === "SecurityError")
        ) {
          setCameraPermission("denied");
          setCameraStatus("你拒绝了摄像头权限。允许访问后，再切回摄像头模式即可。");
          return;
        }

        setCameraStatus(
          cameraError instanceof Error
            ? `摄像头模式初始化失败：${cameraError.message}`
            : "摄像头模式初始化失败，请稍后再试。",
        );
      }
    }

    startCameraMode();

    return () => {
      cancelled = true;
      if (rafRef.current) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
        streamRef.current = null;
      }
      if (videoNode) {
        videoNode.srcObject = null;
      }
      setHandCursor(null);
      fingerRef.current = null;
    };
  }, [boardMode, stage]);

  return (
    <div className="mx-auto grid max-w-[min(96vw,1680px)] gap-8 px-4 py-10 md:px-6 md:py-14">
      <section className="grid gap-4">
        <Link
          href="/qigua"
          className="inline-flex w-fit items-center gap-2 rounded-full border border-[var(--line)] bg-white/80 px-4 py-2 text-sm text-[var(--ink-strong)] transition hover:bg-white"
        >
          返回起卦入口
        </Link>
        <p className="text-[13px] uppercase tracking-[0.22em] text-[var(--ink-faint)]">
          Professional Board
        </p>
        <h1 className="max-w-5xl font-serif-display text-5xl leading-tight text-[var(--ink-deep)] md:text-6xl">
          自己分策，让六爻在手里一步步成形。
        </h1>
        <p className="max-w-4xl text-base leading-8 text-[var(--ink-strong)]">
          你可以继续用手绘分界线完成分策，也可以切到“摄像头模式”，让浏览器直接识别你的手指，把棋子往左右两边拨开。
        </p>
      </section>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1.65fr)_minmax(320px,0.35fr)]">
        <section className="grid gap-5 rounded-[2.2rem] bg-[linear-gradient(180deg,#2c2018,#1b130e)] p-5 text-white shadow-[0_34px_120px_rgba(29,20,15,0.24)] md:p-6">
          <div className="grid gap-3">
            <label className="grid gap-2">
              <span className="text-[15px] font-medium text-[rgba(255,241,222,0.92)]">
                你这次想问什么
              </span>
              <textarea
                value={question}
                onChange={(event) => setQuestion(event.target.value)}
                rows={3}
                placeholder="例如：我接下来这一个月，是否适合主动推进这次合作？"
                className="rounded-[1.4rem] border border-[rgba(255,235,205,0.12)] bg-[rgba(255,255,255,0.08)] px-4 py-3 text-[16px] leading-7 text-[rgba(255,248,238,0.98)] outline-none placeholder:text-[rgba(255,241,222,0.42)]"
              />
            </label>

            <div className="flex flex-wrap items-center gap-3">
              {stage === "intro" ? (
                <>
                  <button
                    type="button"
                    onClick={() => startSession("manual")}
                    className="inline-flex h-12 items-center justify-center rounded-full bg-[var(--accent)] px-6 text-[15px] font-semibold text-[var(--ink-deep)] transition hover:brightness-105"
                  >
                    手绘分界模式
                  </button>
                  <button
                    type="button"
                    onClick={() => startSession("camera")}
                    className="inline-flex h-12 items-center justify-center rounded-full border border-[rgba(255,235,205,0.16)] px-5 text-[15px] text-[rgba(255,241,222,0.9)] transition hover:bg-white/8"
                  >
                    切换到摄像头模式
                  </button>
                </>
              ) : null}

              {stage === "split" ? (
                <>
                  <button
                    type="button"
                    onClick={confirmSplit}
                    className="inline-flex h-12 items-center justify-center rounded-full bg-[var(--accent)] px-6 text-[15px] font-semibold text-[var(--ink-deep)] transition hover:brightness-105"
                  >
                    确认这一变
                  </button>
                  {boardMode === "manual" ? (
                    <button
                      type="button"
                      onClick={clearStroke}
                      className="inline-flex h-12 items-center justify-center rounded-full border border-[rgba(255,235,205,0.16)] px-5 text-[15px] text-[rgba(255,241,222,0.9)] transition hover:bg-white/8"
                    >
                      重画分界
                    </button>
                  ) : null}
                  <button
                    type="button"
                    onClick={() =>
                      setBoardMode((current) =>
                        current === "manual" ? "camera" : "manual",
                      )
                    }
                    className="inline-flex h-12 items-center justify-center rounded-full border border-[rgba(255,235,205,0.16)] px-5 text-[15px] text-[rgba(255,241,222,0.9)] transition hover:bg-white/8"
                  >
                    {boardMode === "manual" ? "切换到摄像头模式" : "切回手绘模式"}
                  </button>
                </>
              ) : null}

              {stage === "reveal" ? (
                <button
                  type="button"
                  onClick={moveNext}
                  className="inline-flex h-12 items-center justify-center rounded-full bg-[var(--accent)] px-6 text-[15px] font-semibold text-[var(--ink-deep)] transition hover:brightness-105"
                >
                  收束到下一步
                </button>
              ) : null}

              {stage === "line-complete" ? (
                <button
                  type="button"
                  onClick={moveToNextLine}
                  className="inline-flex h-12 items-center justify-center rounded-full bg-[var(--accent)] px-6 text-[15px] font-semibold text-[var(--ink-deep)] transition hover:brightness-105"
                >
                  {lineIndex === TOTAL_LINES ? "六爻已成" : `进入第${lineIndex + 1}爻`}
                </button>
              ) : null}

              {stage === "finished" ? (
                <button
                  type="button"
                  onClick={submitReading}
                  disabled={isPending}
                  className="inline-flex h-12 items-center justify-center rounded-full bg-[var(--accent)] px-6 text-[15px] font-semibold text-[var(--ink-deep)] transition hover:brightness-105 disabled:opacity-60"
                >
                  {isPending ? "落卦中..." : "查看结果"}
                </button>
              ) : null}

              {stage !== "intro" ? (
                <button
                  type="button"
                  onClick={resetAll}
                  className="inline-flex h-12 items-center justify-center rounded-full border border-[rgba(255,235,205,0.16)] px-5 text-[15px] text-[rgba(255,241,222,0.9)] transition hover:bg-white/8"
                >
                  重新开始
                </button>
              ) : null}
            </div>

            {error ? <p className="text-sm text-[#f0b39f]">{error}</p> : null}
          </div>

          <div className="relative min-h-[72vh] overflow-hidden rounded-[1.9rem] border border-[rgba(255,235,205,0.1)] bg-[radial-gradient(circle_at_top,rgba(220,184,132,0.18),transparent_32%),radial-gradient(circle_at_bottom,rgba(84,59,41,0.28),transparent_46%),linear-gradient(180deg,#473528,#2a1d15)] shadow-[inset_0_1px_0_rgba(255,241,222,0.06),inset_0_-40px_80px_rgba(0,0,0,0.16)]">
            {boardMode === "camera" ? (
              <div className="absolute inset-0 overflow-hidden">
                <video
                  ref={videoRef}
                  muted
                  playsInline
                  className="absolute inset-0 h-full w-full object-cover opacity-30 [transform:scaleX(-1)]"
                />
                <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(180deg,rgba(20,14,10,0.18),rgba(20,14,10,0.38))]" />
              </div>
            ) : null}

            <div className="pointer-events-none absolute inset-0 opacity-30 [background-image:linear-gradient(to_right,rgba(255,255,255,0.03)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,0.03)_1px,transparent_1px)] [background-size:24px_24px]" />
            <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_20%_10%,rgba(255,246,232,0.08),transparent_22%),radial-gradient(circle_at_80%_90%,rgba(255,210,140,0.06),transparent_26%)]" />
            <div className="pointer-events-none absolute left-1/2 top-20 bottom-24 w-px bg-[linear-gradient(180deg,transparent,rgba(255,226,181,0.35),transparent)]" />

            <div className="absolute left-8 top-6 rounded-full border border-[rgba(255,235,205,0.12)] bg-[rgba(255,255,255,0.08)] px-4 py-2 text-[15px] font-medium text-[rgba(255,245,232,0.96)] shadow-[0_10px_30px_rgba(12,8,6,0.16)]">
              左堆 {stage === "intro" ? "待开始" : activePreview?.leftCount ?? "请分堆"}
            </div>
            <div className="absolute right-8 top-6 rounded-full border border-[rgba(255,235,205,0.12)] bg-[rgba(255,255,255,0.08)] px-4 py-2 text-[15px] font-medium text-[rgba(255,245,232,0.96)] shadow-[0_10px_30px_rgba(12,8,6,0.16)]">
              右堆 {stage === "intro" ? "待开始" : activePreview?.rightCount ?? "请分堆"}
            </div>
            <div className="absolute left-1/2 top-6 -translate-x-1/2 rounded-full border border-[rgba(247,211,151,0.2)] bg-[rgba(245,210,152,0.12)] px-4 py-2 text-[14px] font-medium text-[rgba(255,244,228,0.94)] shadow-[0_10px_24px_rgba(12,8,6,0.14)]">
              {boardMode === "manual" ? "手绘分界" : "摄像头实时识别"}
            </div>

            {boardMode === "manual" ? (
              <svg
                viewBox={`0 0 ${BOARD_WIDTH} ${BOARD_HEIGHT}`}
                className={`absolute inset-0 h-full w-full touch-none ${stage === "split" ? "cursor-crosshair" : "pointer-events-none"}`}
                onPointerDown={(event) => {
                  if (stage !== "split" || boardMode !== "manual") return;
                  const rect = event.currentTarget.getBoundingClientRect();
                  const point = toBoardPoint(event, rect);
                  setStrokePoints([point]);
                  setIsDrawing(true);
                  event.currentTarget.setPointerCapture(event.pointerId);
                }}
                onPointerMove={(event) => {
                  if (stage !== "split" || boardMode !== "manual" || !isDrawing) return;
                  const rect = event.currentTarget.getBoundingClientRect();
                  const point = toBoardPoint(event, rect);
                  setStrokePoints((current) =>
                    shouldAppendPoint(current, point) ? [...current, point] : current,
                  );
                }}
                onPointerUp={(event) => {
                  setIsDrawing(false);
                  if (event.currentTarget.hasPointerCapture(event.pointerId)) {
                    event.currentTarget.releasePointerCapture(event.pointerId);
                  }
                }}
              >
                {linePath ? (
                  <>
                    <path
                      d={linePath}
                      fill="none"
                      stroke="rgba(255,227,172,0.2)"
                      strokeWidth="18"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                    <path
                      d={linePath}
                      fill="none"
                      stroke="rgba(140,95,38,0.8)"
                      strokeWidth="9"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                    <path
                      d={linePath}
                      fill="none"
                      stroke="rgba(230,183,104,0.98)"
                      strokeWidth="4.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </>
                ) : null}
              </svg>
            ) : null}

            {displayTokens.map((token, index) => {
              const leftCount = activePreview?.leftCount ?? Math.floor(currentCount / 2);
              const side = index < leftCount ? "left" : "right";
              const inSplitStage = stage === "split";

              return (
                <div
                  key={token.id}
                  className={`absolute rounded-full border transition-[left,top,transform,opacity,background-color,border-color,box-shadow] duration-700 ${
                    inSplitStage
                      ? "border-[rgba(255,247,233,0.28)] bg-[radial-gradient(circle_at_32%_28%,rgba(255,249,241,0.98),rgba(226,204,173,0.92)_48%,rgba(116,80,44,0.96)_100%)] shadow-[0_12px_24px_rgba(10,7,5,0.34)]"
                      : side === "left"
                        ? "border-[rgba(255,247,233,0.34)] bg-[radial-gradient(circle_at_32%_28%,rgba(255,250,244,1),rgba(240,223,197,0.96)_52%,rgba(137,100,63,0.96)_100%)] shadow-[0_14px_28px_rgba(13,9,6,0.38)]"
                        : "border-[rgba(248,220,173,0.34)] bg-[radial-gradient(circle_at_32%_28%,rgba(247,218,157,0.98),rgba(209,154,84,0.95)_50%,rgba(108,66,28,0.96)_100%)] shadow-[0_14px_28px_rgba(13,9,6,0.38)]"
                  }`}
                  style={{
                    width: `${TOKEN_SIZE}px`,
                    height: `${TOKEN_SIZE}px`,
                    left: `${token.x}px`,
                    top: `${token.y}px`,
                    opacity: stage === "intro" ? 0.24 : 1,
                  }}
                >
                  <span className="absolute left-[20%] top-[18%] h-[24%] w-[24%] rounded-full bg-white/50 blur-[1px]" />
                  <span className="absolute inset-[12%] rounded-full border border-black/8" />
                </div>
              );
            })}

            {boardMode === "camera" && handCursor?.visible ? (
              <div
                className="pointer-events-none absolute z-20 h-10 w-10 -translate-x-1/2 -translate-y-1/2 rounded-full border border-[rgba(255,245,225,0.82)] bg-[rgba(241,196,118,0.28)] shadow-[0_0_24px_rgba(241,196,118,0.26)]"
                style={{
                  left: `${handCursor.x}px`,
                  top: `${handCursor.y}px`,
                }}
              >
                <div className="absolute inset-[9px] rounded-full bg-[rgba(255,247,235,0.82)]" />
              </div>
            ) : null}

            <div className="absolute bottom-6 left-6 right-6 grid gap-4 rounded-[1.5rem] border border-[rgba(255,235,205,0.14)] bg-[rgba(18,12,9,0.5)] p-5 shadow-[0_24px_60px_rgba(10,7,5,0.2)] backdrop-blur-sm">
              <p className="text-[16px] leading-8 text-[rgba(255,245,232,0.96)]">
                {statusText}
              </p>
              {stage !== "intro" ? (
                <div className="grid gap-3 md:grid-cols-3">
                  <div className="rounded-[1.15rem] border border-[rgba(255,235,205,0.12)] bg-[rgba(255,255,255,0.08)] px-4 py-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.04)]">
                    <p className="text-[13px] uppercase tracking-[0.14em] text-[rgba(255,236,210,0.68)]">
                      挂一后左余
                    </p>
                    <p className="mt-2 text-3xl font-semibold text-[rgba(255,248,238,0.98)]">
                      {activePreview?.leftRemainder ?? "—"}
                    </p>
                  </div>
                  <div className="rounded-[1.15rem] border border-[rgba(255,235,205,0.12)] bg-[rgba(255,255,255,0.08)] px-4 py-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.04)]">
                    <p className="text-[13px] uppercase tracking-[0.14em] text-[rgba(255,236,210,0.68)]">
                      挂一后右余
                    </p>
                    <p className="mt-2 text-3xl font-semibold text-[rgba(255,248,238,0.98)]">
                      {activePreview?.rightRemainder ?? "—"}
                    </p>
                  </div>
                  <div className="rounded-[1.15rem] border border-[rgba(255,235,205,0.12)] bg-[linear-gradient(180deg,rgba(208,161,93,0.22),rgba(255,255,255,0.08))] px-4 py-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.05)]">
                    <p className="text-[13px] uppercase tracking-[0.14em] text-[rgba(255,236,210,0.72)]">
                      本变后余策
                    </p>
                    <p className="mt-2 text-3xl font-semibold text-[rgba(255,250,241,1)]">
                      {activePreview?.nextCount ?? "—"}
                    </p>
                  </div>
                </div>
              ) : null}
            </div>
          </div>
        </section>

        <StageSummary
          lineIndex={lineIndex}
          changeIndex={changeIndex}
          currentCount={currentCount}
          lineValues={lineValues}
          mode={boardMode}
          cameraStatus={
            cameraPermission === "idle"
              ? "还没有启动摄像头。切换到摄像头模式后，会请求权限。"
              : cameraStatus
          }
        />
      </div>
    </div>
  );
}
