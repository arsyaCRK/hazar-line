interface BrandLogoProps {
  size?: 'sm' | 'md';
  className?: string;
}

export function BrandLogo({ size = 'md', className = '' }: BrandLogoProps) {
  const iconSize = size === 'sm' ? 28 : 34;
  const textSize = size === 'sm' ? 'text-[15px]' : 'text-[17px]';

  return (
    <span className={`inline-flex items-center gap-2.5 select-none ${className}`}>
      <svg
        width={iconSize}
        height={iconSize}
        viewBox="0 0 36 36"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <rect
          x="0.75"
          y="0.75"
          width="34.5"
          height="34.5"
          rx="8"
          fill="#0A1633"
          stroke="rgba(159, 179, 217, 0.28)"
          strokeWidth="1.5"
        />
        {/* Left vertical route bar */}
        <path
          d="M10.5 9.5V26.5"
          stroke="#F8FAFC"
          strokeWidth="2.8"
          strokeLinecap="round"
        />
        {/* Right vertical route bar */}
        <path
          d="M25.5 9.5V26.5"
          stroke="#F8FAFC"
          strokeWidth="2.8"
          strokeLinecap="round"
        />
        {/* Diagonal / horizontal maritime bridge bar */}
        <path
          d="M10.5 18.5H20.5L25.5 13.5"
          stroke="#6BA3FF"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {/* Caspian hub node */}
        <circle cx="25.5" cy="13.5" r="3" fill="#FF6340" />
      </svg>
      <span
        className={`font-display font-extrabold uppercase tracking-[0.08em] text-[#F8FAFC] whitespace-nowrap leading-none ${textSize}`}
      >
        HAZAR <span className="text-[#9FB3D9]">LINE</span>
      </span>
    </span>
  );
}
