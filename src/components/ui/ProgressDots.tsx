interface ProgressDotsProps {
  total: number;
  current: number; // 0-based index
}

export function ProgressDots({ total, current }: ProgressDotsProps) {
  return (
    <div
      className="flex items-center justify-center gap-2"
      role="progressbar"
      aria-valuenow={Math.min(current + 1, total)}
      aria-valuemin={1}
      aria-valuemax={total}
      aria-label={`الخطوة ${Math.min(current + 1, total)} من ${total}`}
    >
      {Array.from({ length: total }).map((_, idx) => {
        const isDone = idx < current;
        const isActive = idx === current;
        return (
          <span
            key={idx}
            className={`h-2.5 rounded-full transition-all duration-300 ${
              isActive
                ? 'w-7 bg-[#0F766E]'
                : isDone
                  ? 'w-2.5 bg-[#0F766E]/60'
                  : 'w-2.5 bg-[#D6D3CD]'
            }`}
          />
        );
      })}
    </div>
  );
}
