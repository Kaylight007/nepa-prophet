// Logo — a house outline with a lightning bolt on a rounded tile.
// Same drawing as public/favicon.svg; strokes are thick enough to read at 16px.
export default function Logo({ size = 32, title }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      role={title ? 'img' : undefined}
      aria-hidden={title ? undefined : 'true'}
      aria-label={title}
      focusable="false"
      className="shrink-0 block"
    >
      <rect width="64" height="64" rx="14" fill="#0F766E" />
      <path
        d="M10 31 32 12l22 19M16 26v25h32V26"
        fill="none"
        stroke="#FFFFFF"
        strokeWidth="6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path d="M35.5 22 23 39h8l-2.5 11L41 33h-8z" fill="#FFFFFF" />
    </svg>
  );
}
