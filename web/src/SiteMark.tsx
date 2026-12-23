// The site's mark: three answers in a row. The first two are the pair, and the third is taller than both.
export function SiteMark({ size = 22 }: { size?: number }) {
  return (
    <svg className="sitemark" viewBox="0 0 32 32" width={size} height={size} aria-hidden="true">
      <rect x="3" y="13" width="7" height="15" rx="1.5" fill="var(--target)" /><rect x="12.5" y="19" width="7" height="9" rx="1.5" fill="var(--rival)" /><rect x="22" y="4" width="7" height="24" rx="1.5" fill="var(--third)" />
    </svg>
  );
}
