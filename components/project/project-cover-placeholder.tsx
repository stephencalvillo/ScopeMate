/**
 * Cover art for a project with no photos: a mid-century modern house under
 * construction, drawn in the blueprint style with black strokes, hard offset
 * shadows, square corners and a grid. The flat roof overhangs a wall of
 * floor-to-ceiling glass, the right side is still open framing, and a work
 * truck is parked out front.
 */
export function ProjectCoverPlaceholder({ className }: { className?: string }) {
  const glass = [196, 220, 244];
  const studs = [312, 326, 340, 354];
  return (
    <svg
      viewBox="0 0 540 148"
      preserveAspectRatio="xMidYMid slice"
      className={className}
      aria-hidden
    >
      <defs>
        <pattern id="cover-grid" width="12" height="12" patternUnits="userSpaceOnUse">
          <path d="M12 0H0V12" fill="none" stroke="#e3e7ef" strokeWidth="1" />
        </pattern>
      </defs>
      <rect width="540" height="148" fill="#fff" />
      <rect width="540" height="148" fill="url(#cover-grid)" />

      <g stroke="#171717" strokeWidth="2" strokeLinejoin="miter" strokeLinecap="square" fill="#fff">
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

        {/* Material stack with shadow */}
        <rect x="456" y="118" width="56" height="10" fill="#000" stroke="none" />
        <rect x="452" y="114" width="56" height="14" />
        <path d="M452 121H508" fill="none" strokeWidth="1.25" />

        {/* Work truck with shadow and a ladder on the rack */}
        <path d="M44 108H104V96H128L142 110V124H44Z" fill="#000" stroke="none" />
        <path d="M40 104H100V92H124L138 106V120H40Z" />
        <path d="M104 96H121L131 106H104Z" fill="none" strokeWidth="1.25" />
        <path d="M100 92V120" fill="none" strokeWidth="1.25" />
        <path d="M46 98H96M46 98V104M96 98V104" fill="none" strokeWidth="1.25" />
        <path d="M48 88V104M98 88V92M44 88H102M44 84H102M52 84V88M62 84V88M72 84V88M82 84V88M92 84V88" fill="none" strokeWidth="1" />
        <circle cx="60" cy="121" r="7" />
        <circle cx="120" cy="121" r="7" />
        <circle cx="60" cy="121" r="2" fill="#171717" />
        <circle cx="120" cy="121" r="2" fill="#171717" />

        {/* Cone */}
        <path d="M156 128L165 106L174 128Z" fill="#1f4fd1" />
        <path d="M159.5 119H170.5" fill="none" stroke="#fff" strokeWidth="2" />
      </g>
    </svg>
  );
}
