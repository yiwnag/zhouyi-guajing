import {
  TOTAL_LINES,
  lineLabel,
  type BoardMode,
} from "@/lib/professional-board";

type ProfessionalBoardStageSummaryProps = {
  lineIndex: number;
  changeIndex: number;
  currentCount: number;
  lineValues: Array<number | null>;
  mode: BoardMode;
  cameraStatus: string;
};

export function ProfessionalBoardStageSummary({
  lineIndex,
  changeIndex,
  currentCount,
  lineValues,
  mode,
  cameraStatus,
}: ProfessionalBoardStageSummaryProps) {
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
          当前手中余策 {currentCount}。
          {mode === "manual"
            ? "请在桌面上手绘一条分界线，把棋子分成左右两堆。"
            : "摄像头模式会把中间区域变成相机画面，你可以直接用手指在视频上划出分界线。"}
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
