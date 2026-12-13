export function gradeTone(grade: string): string {
  if (grade.startsWith("A")) return "text-lime";
  if (grade.startsWith("B")) return "text-cyan";
  if (grade.startsWith("C") || grade.startsWith("D")) return "text-amber";
  return "text-coral";
}

export function ScoreRing({
  score,
  grade,
  compact = false,
}: {
  score: number;
  grade: string;
  compact?: boolean;
}) {
  const tone = gradeTone(grade);
  const size = compact ? "h-28 w-28" : "h-36 w-36 sm:h-40 sm:w-40";
  const gradeSize = compact ? "text-3xl" : "text-4xl";

  return (
    <div className="relative grid shrink-0 place-items-center">
      <svg viewBox="0 0 120 120" className={`${size} -rotate-90`}>
        <circle
          cx="60"
          cy="60"
          r="52"
          fill="none"
          stroke="currentColor"
          strokeWidth="9"
          className="text-line"
        />
        <circle
          cx="60"
          cy="60"
          r="52"
          fill="none"
          stroke="currentColor"
          strokeWidth="9"
          strokeLinecap="round"
          pathLength={100}
          strokeDasharray={`${score} 100`}
          className={`${tone} transition-all duration-700`}
        />
      </svg>
      <div className="absolute text-center">
        <p className={`${gradeSize} font-black leading-none tracking-tight ${tone}`}>
          {grade}
        </p>
        <p className="mt-1 font-mono text-[11px] font-bold uppercase tracking-[0.16em] text-mist">
          {score}/100
        </p>
      </div>
    </div>
  );
}
