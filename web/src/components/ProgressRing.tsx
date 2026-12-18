interface ProgressRingProps {
  percent: number;
  size?: number;
  strokeWidth?: number;
  colorHex?: string;
  label?: string;
  sublabel?: string;
}

export function ProgressRing({
  percent,
  size = 76,
  strokeWidth = 7,
  colorHex = 'var(--accent-tab)',
  label,
  sublabel,
}: ProgressRingProps) {
  const clamped = Math.max(0, Math.min(100, Math.round(percent)));
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (clamped / 100) * circumference;

  return (
    <div
      className="relative inline-flex shrink-0 items-center justify-center"
      style={{ width: size, height: size }}
      aria-label={`Progression ${clamped} %`}
    >
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="currentColor"
          strokeWidth={strokeWidth}
          className="text-slate-200 dark:text-slate-800"
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={colorHex}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          style={{ transition: 'stroke-dashoffset 450ms ease' }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center leading-none">
        <span className="text-sm font-extrabold text-slate-900 dark:text-slate-50">
          {label ?? `${clamped}%`}
        </span>
        {sublabel ? (
          <span className="mt-0.5 text-[10px] font-medium text-slate-500 dark:text-slate-400">
            {sublabel}
          </span>
        ) : null}
      </div>
    </div>
  );
}
