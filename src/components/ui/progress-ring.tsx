// Round progress (SVG). Color comes from the parent's text color.
export function ProgressRing({ value, size = 72, stroke = 7, className }: { value: number; size?: number; stroke?: number; className?: string }) {
  const r = (size - stroke) / 2;
  const circumference = 2 * Math.PI * r;

  return (
    <div className={className} style={{ width: size, height: size, position: "relative" }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" strokeWidth={stroke} className="stroke-surface-muted" />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="currentColor"
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={circumference * (1 - value / 100)}
        />
      </svg>
      <span
        className="absolute inset-0 flex items-center justify-center font-semibold text-foreground"
        style={{ fontSize: size < 56 ? 10 : 14 }}
      >
        {value}%
      </span>
    </div>
  );
}
