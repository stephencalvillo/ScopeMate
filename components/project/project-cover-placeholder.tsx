/**
 * Cover art for a project with no photos: a mid-century modern house under
 * construction, drawn in the blueprint style with black strokes, hard offset
 * shadows, square corners and a grid. The flat roof overhangs a wall of
 * floor-to-ceiling glass, the right side is still open framing, and a pickup
 * truck with a ladder in the bed is parked out front.
 *
 * `transparent` drops the white fill and grid and crops to the drawing, so
 * it can sit on another background (the home page hero). `animated` draws
 * the ground, house and props in line by line on page load (as line art,
 * without fills), then the truck
 * fades in at the drawing's left edge and rolls up to the cone (styles in
 * `app/globals.css`).
 */
export function ProjectCoverPlaceholder({
  className,
  transparent = false,
  animated = false,
}: {
  className?: string;
  transparent?: boolean;
  animated?: boolean;
}) {
  const drawClass = animated ? "hero-house-draw" : undefined;
  const glass = [196, 220, 244];
  const studs = [312, 326, 340, 354];
  return (
    <svg
      viewBox={transparent ? "0 44 540 86" : "0 0 540 148"}
      preserveAspectRatio={transparent ? "xMidYMax meet" : "xMidYMid slice"}
      className={className}
      aria-hidden
    >
      {transparent ? null : (
        <>
          <defs>
            <pattern id="cover-grid" width="12" height="12" patternUnits="userSpaceOnUse">
              <path d="M12 0H0V12" fill="none" stroke="#e3e7ef" strokeWidth="1" />
            </pattern>
          </defs>
          <rect width="540" height="148" fill="#fff" />
          <rect width="540" height="148" fill="url(#cover-grid)" />
        </>
      )}

      <g stroke="#171717" strokeWidth="2" strokeLinejoin="miter" strokeLinecap="square" fill="#fff">
        <g className={drawClass}>
        {/* Ground */}
        <path d="M0 128H540" fill="none" />

        {/* House shadow: walls and roof slab */}
        <rect x="196" y="72" width="180" height="62" fill="#000" stroke="none" />
        <rect x="182" y="58" width="212" height="10" fill="#000" stroke="none" />

        {/* Walls */}
        <rect x="190" y="66" width="180" height="62" />
        {/* Floor-to-ceiling glass with mullions and a door panel */}
        {glass.map((x) => (
          <g key={x}>
            <rect x={x} y="70" width="20" height="58" />
            <path d={`M${x + 5} 84L${x + 13} 76M${x + 5} 96L${x + 17} 84`} fill="none" strokeWidth="1" />
          </g>
        ))}
        <rect x="268" y="70" width="20" height="58" fill="#171717" />
        {/* Solid feature wall between the glass and the framing */}
        <rect x="292" y="66" width="12" height="62" fill="#171717" />
        {/* Open framing on the unfinished side */}
        {studs.map((x) => (
          <path key={x} d={`M${x} 66V128`} fill="none" strokeWidth="1.25" />
        ))}
        <path d="M304 97H370" fill="none" strokeWidth="1.25" />

        {/* Flat roof slab with a deep overhang */}
        <rect x="176" y="52" width="212" height="10" />
        <path d="M176 57H388" fill="none" strokeWidth="1" />

        {/* Scaffolding */}
        <path d="M398 128V62M430 128V62M392 62H436M392 84H436M392 106H436" fill="none" />
        <path d="M398 84L430 106M430 62L398 84" fill="none" strokeWidth="1.25" />

        {/* Material stack with shadow (animated: two boards drop in below) */}
        {animated ? null : (
          <>
            <rect x="456" y="118" width="56" height="10" fill="#000" stroke="none" />
            <rect x="452" y="114" width="56" height="14" />
            <path d="M452 121H508" fill="none" strokeWidth="1.25" />
          </>
        )}
        </g>

        {animated ? (
          <g fill="none">
            <rect className="hero-board hero-board-1" x="452" y="121" width="56" height="7" />
            <rect className="hero-board hero-board-2" x="452" y="114" width="56" height="7" />
          </g>
        ) : null}

        <g className={animated ? "hero-truck-drive-in" : undefined}>
          {/* Pickup truck with shadow: cab up front, open bed with a ladder */}
          <path d="M44 104H96V90H116L126 104H142V120H44Z" fill="#000" stroke="none" />
          <path d="M40 100H92V86H112L122 100H138V116H40Z" />
          {/* Cab side window and door seam */}
          <path d="M96 90H110L117 100H96Z" fill="#171717" strokeWidth="1.25" />
          <path d="M108 100V112" fill="none" strokeWidth="1" />
          {/* Bed wall and tailgate seam */}
          <path d="M44 104H88M44 100V116" fill="none" strokeWidth="1" />
          {/* Ladder resting on the bed */}
          <path d="M34 94H90M34 97H90M40 94V97M50 94V97M60 94V97M70 94V97M80 94V97" fill="none" strokeWidth="1" />
          {/* Bumper */}
          <path d="M134 114H141" fill="none" />
          <circle cx="58" cy="119" r="9" />
          <circle cx="122" cy="119" r="9" />
          <circle cx="58" cy="119" r="3" fill="#171717" />
          <circle cx="122" cy="119" r="3" fill="#171717" />
        </g>

        {/* Cone: keeps its blue fill. Animated, it slides up out of the
            ground line, clipped so nothing shows below it. */}
        {animated ? (
          <>
            <clipPath id="hero-cone-clip">
              <rect x="150" y="96" width="30" height="33" />
            </clipPath>
            <g clipPath="url(#hero-cone-clip)">
              <g className="hero-cone-rise">
                <path d="M156 128L165 106L174 128Z" fill="#1f4fd1" />
                <path d="M159.5 119H170.5" fill="none" stroke="#fff" strokeWidth="2" />
              </g>
            </g>
          </>
        ) : (
          <>
            <path d="M156 128L165 106L174 128Z" fill="#1f4fd1" />
            <path d="M159.5 119H170.5" fill="none" stroke="#fff" strokeWidth="2" />
          </>
        )}
      </g>
    </svg>
  );
}
