/** The Makarios wordmark with a small upward "M". `reversed` is for dark surfaces. */
export const Mark = ({ reversed = false }: { reversed?: boolean }) => (
  <span className={`mk-mark${reversed ? " reversed" : ""}`}>
    <svg viewBox="0 0 32 32" aria-hidden="true">
      <rect width="32" height="32" rx="9" />
      <path d="M8 23V11l8 8 8-8v12" />
      <circle cx="24" cy="7.5" r="2" />
    </svg>
    <b>Makarios</b>
  </span>
);
