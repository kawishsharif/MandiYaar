// Placeholder mark. Owner's raster logo is exported from Figma node "Logo/Mark" into /public/img/logo-mark.png;
// keep it behind this one component so it can be swapped for the SVG later.
export function Logo() {
  return (
    <svg width="40" height="40" viewBox="0 0 40 40" role="img" aria-label="MandiYaar">
      <circle cx="20" cy="20" r="20" fill="var(--color-primary)" />
      <path d="M10 26c0-8 6-13 14-13-1 9-6 14-14 13z" fill="var(--color-on-primary)" />
    </svg>
  );
}
