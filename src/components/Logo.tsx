export default function Logo({ className = "" }: { className?: string }) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" className={className}>
      <defs>
        <linearGradient id="stitch-grad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" style={{ stopColor: "#00E5FF", stopOpacity: 1 }} />
          <stop offset="100%" style={{ stopColor: "#00E676", stopOpacity: 1 }} />
        </linearGradient>
      </defs>
      {/* Node circles */}
      <circle cx="30" cy="30" r="6" fill="url(#stitch-grad)" />
      <circle cx="70" cy="30" r="6" fill="url(#stitch-grad)" />
      <circle cx="30" cy="70" r="6" fill="url(#stitch-grad)" />
      <circle cx="70" cy="70" r="6" fill="url(#stitch-grad)" />
      {/* Stitching lines */}
      <path
        d="M30 30 L70 70 M70 30 L30 70"
        stroke="url(#stitch-grad)"
        strokeWidth="4"
        strokeLinecap="round"
      />
      <path
        d="M30 30 Q50 10 70 30 Q90 50 70 70 Q50 90 30 70 Q10 50 30 30"
        fill="none"
        stroke="url(#stitch-grad)"
        strokeWidth="2"
        strokeDasharray="4 2"
      />
    </svg>
  );
}
