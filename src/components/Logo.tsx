/** soomoo-logo.svg, inlined so the wordmark uses the page's Instrument Sans and takes the text colour. */
export function Logo({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="3.5 10 154 26" role="img" aria-label="soomoo" className={`overflow-visible ${className}`}>
      <g fill="none" stroke="currentColor" strokeWidth="3.2">
        <circle cx="14" cy="24" r="8.4" />
        <circle cx="30" cy="24" r="8.4" />
      </g>
      <text x="52" y="33" fontSize="29" fontWeight="600" letterSpacing="-1.2" fill="currentColor" className="font-sans">
        soomoo
      </text>
    </svg>
  );
}
