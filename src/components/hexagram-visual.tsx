type HexagramVisualProps = {
  lineValues: number[];
  upperLabel?: string;
  lowerLabel?: string;
  upperSymbol?: string;
  lowerSymbol?: string;
};

function LineBar({ value }: { value: number }) {
  const isYang = value === 7 || value === 9;
  const isMoving = value === 6 || value === 9;

  return (
    <div className="relative flex h-6 items-center justify-center">
      {isYang ? (
        <div className="h-3 w-full rounded-full bg-[rgba(247,233,210,0.92)] shadow-[0_0_18px_rgba(237,206,156,0.12)]" />
      ) : (
        <div className="flex w-full items-center justify-between gap-3">
          <div className="h-3 flex-1 rounded-full bg-[rgba(247,233,210,0.92)] shadow-[0_0_18px_rgba(237,206,156,0.12)]" />
          <div className="h-3 flex-1 rounded-full bg-[rgba(247,233,210,0.92)] shadow-[0_0_18px_rgba(237,206,156,0.12)]" />
        </div>
      )}
      {isMoving ? (
        <span className="absolute -right-11 inline-flex h-6 items-center justify-center rounded-full border border-[rgba(95,127,137,0.4)] bg-[rgba(95,127,137,0.18)] px-2 text-[11px] font-semibold tracking-[0.12em] text-[var(--sand)]">
          动爻
        </span>
      ) : null}
    </div>
  );
}

function MetaBlock({
  title,
  label,
  symbol,
}: {
  title: string;
  label?: string;
  symbol?: string;
}) {
  if (!label) return null;

  return (
    <div className="grid gap-2 rounded-[1.25rem] border border-white/10 bg-white/5 px-4 py-4">
      <p className="text-[11px] uppercase tracking-[0.22em] text-white/50">
        {title}
      </p>
      <div className="flex items-center justify-between gap-3">
        <span className="text-lg font-medium text-[var(--sand)]">{label}</span>
        {symbol ? (
          <span className="text-2xl text-[var(--sand)]">{symbol}</span>
        ) : null}
      </div>
    </div>
  );
}

export function HexagramVisual({
  lineValues,
  upperLabel,
  lowerLabel,
  upperSymbol,
  lowerSymbol,
}: HexagramVisualProps) {
  return (
    <div
      className="grid w-full max-w-[26rem] gap-5 md:grid-cols-2 md:items-stretch"
      aria-label="卦象图形"
    >
      <div className="flex min-h-[21rem] items-center justify-center rounded-[1.6rem] bg-black/10 px-8 py-6">
        <div className="flex w-full max-w-44 flex-col gap-4">
          {[...lineValues].reverse().map((value, index) => (
            <LineBar key={`${value}-${index}`} value={value} />
          ))}
        </div>
      </div>

      <div className="grid min-h-[21rem] content-center gap-4 rounded-[1.6rem] bg-white/4 p-5">
        <MetaBlock title="上卦" label={upperLabel} symbol={upperSymbol} />
        <MetaBlock title="下卦" label={lowerLabel} symbol={lowerSymbol} />
      </div>
    </div>
  );
}
