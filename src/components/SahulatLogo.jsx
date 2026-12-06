export function BrandAccentBar({ className = '' }) {
  return (
    <div className={`h-1.5 w-full grid grid-cols-2 shrink-0 ${className}`} aria-hidden="true">
      <div className="bg-[#1E7A3E]" />
      <div className="bg-[#2B6CB0]" />
    </div>
  );
}

export default function SahulatLogo({ showSubtitle = true, compact = false }) {
  return (
    <div className="flex items-center gap-2.5 min-w-0">
      <svg
        viewBox="0 0 40 28"
        className={`${compact ? 'w-8 h-6' : 'w-9 h-7'} shrink-0`}
        fill="none"
        aria-hidden="true"
      >
        <circle cx="14" cy="14" r="10" fill="#1E7A3E" />
        <circle cx="25" cy="14" r="10" fill="#2B6CB0" fillOpacity="0.88" />
      </svg>

      <div className="min-w-0">
        <div
          className={`font-display font-extrabold tracking-tight leading-none whitespace-nowrap ${
            compact ? 'text-lg' : 'text-xl'
          }`}
        >
          <span className="text-[#14263A]">Sahu</span>
          <span className="text-[#1E7A3E]">lat</span>
        </div>
        {showSubtitle && (
          <p className="text-[11px] font-medium text-[#475569] mt-0.5 leading-tight truncate">
            one app for everyday services
          </p>
        )}
      </div>
    </div>
  );
}
