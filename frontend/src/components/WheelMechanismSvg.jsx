/**
 * Technical schematic SVG representing WheelSlot's rotary wheel-based parking mechanism.
 * Used both as an interactive zone selector (light theme) and as the Auth visual centerpiece (dark theme).
 */
export default function WheelMechanismSvg({
  activeCategory = 4,
  zoneStats = null,
  dark = false,
  onSelectCategory = null
}) {
  const rotation = activeCategory === 2 ? 0 : activeCategory === 3 ? -120 : -240;

  const strokePrimary = dark ? "#ebe7df" : "#15171a";
  const strokeMuted = dark ? "#3b4048" : "#cbc5b9";
  const bgRing = dark ? "#191c20" : "#f4f2ec";
  const hubFill = dark ? "#121315" : "#15171a";
  const labelMuted = dark ? "#8e9299" : "#6f747e";

  const sectors = [
    { wheels: 2, code: "A · 2W", angle: 0, label: "2-WHEEL" },
    { wheels: 3, code: "B · 3W", angle: 120, label: "3-WHEEL" },
    { wheels: 4, code: "C · 4W", angle: 240, label: "4-WHEEL" }
  ];

  function bayPoint(angleDeg, radius) {
    const rad = ((angleDeg - 90) * Math.PI) / 180;
    return [180 + Math.cos(rad) * radius, 180 + Math.sin(rad) * radius];
  }

  return (
    <svg
      viewBox="0 0 360 360"
      className="wheel-svg-box"
      role="img"
      aria-label="Wheel-based rotary parking mechanism schematic"
    >
      {/* Engineering registration marks */}
      <g stroke={strokeMuted} strokeWidth="1" opacity={dark ? 0.65 : 0.85}>
        <line x1="180" y1="8" x2="180" y2="28" />
        <line x1="180" y1="332" x2="180" y2="352" />
        <line x1="8" y1="180" x2="28" y2="180" />
        <line x1="332" y1="180" x2="352" y2="180" />
        <circle cx="180" cy="180" r="164" fill="none" strokeDasharray="3 6" />
      </g>

      {/* Fixed loading dock gate marker at 12 o'clock */}
      <g>
        <rect x="148" y="4" width="64" height="18" rx="2" fill="#f25c05" />
        <text
          x="180"
          y="16.5"
          textAnchor="middle"
          fill="#ffffff"
          fontSize="9"
          fontFamily="IBM Plex Mono, monospace"
          fontWeight="600"
          letterSpacing="1.2"
        >
          DOCK
        </text>
        <polygon points="174,25 186,25 180,33" fill="#f25c05" />
      </g>

      {/* Outer stationary bearing casing */}
      <circle cx="180" cy="180" r="144" fill={bgRing} stroke={strokeMuted} strokeWidth="2" />
      <circle cx="180" cy="180" r="134" fill="none" stroke={strokeMuted} strokeWidth="1" />

      {/* Rotating wheel deck */}
      <g className="wheel-rotor" style={{ transform: `rotate(${rotation}deg)` }}>
        {/* 3 radial structural spokes */}
        {[60, 180, 300].map(a => {
          const [x2, y2] = bayPoint(a, 134);
          return (
            <line
              key={a}
              x1="180"
              y1="180"
              x2={x2}
              y2={y2}
              stroke={strokeMuted}
              strokeWidth="2"
            />
          );
        })}

        {/* 12 indexed carrier pods around the wheel */}
        {Array.from({ length: 12 }).map((_, idx) => {
          const a = idx * 30;
          const [px, py] = bayPoint(a, 108);
          const sectorIndex = Math.floor(((a + 45) % 360) / 120);
          const sectorWheel = sectorIndex === 0 ? 2 : sectorIndex === 1 ? 3 : 4;
          const isActiveSector = sectorWheel === activeCategory;
          const stat = zoneStats?.[sectorWheel];
          const localIdx = idx % 4;

          let podFill = dark ? "#22262c" : "#ffffff";
          let podStroke = isActiveSector ? "#f25c05" : strokeMuted;
          if (stat && stat.total > 0) {
            const occupiedSlots = Math.min(4, Math.round((stat.occupied / stat.total) * 4));
            const reservedSlots = Math.min(4 - occupiedSlots, Math.round((stat.reserved / stat.total) * 4));
            if (localIdx < occupiedSlots) {
              podFill = dark ? "#3b3f46" : "#1a1d22";
              podStroke = dark ? "#7c818a" : "#1a1d22";
            } else if (localIdx < occupiedSlots + reservedSlots) {
              podFill = "#f25c05";
              podStroke = "#f25c05";
            } else {
              podFill = dark ? "#18382c" : "#e8f3ee";
              podStroke = dark ? "#2f8564" : "#166549";
            }
          } else if (isActiveSector && localIdx === 1) {
            podFill = "#f25c05";
          }

          return (
            <g
              key={idx}
              transform={`translate(${px}, ${py}) rotate(${a})`}
              style={{ cursor: onSelectCategory ? "pointer" : "default" }}
              onClick={onSelectCategory ? () => onSelectCategory(sectorWheel) : undefined}
            >
              <rect
                x="-12"
                y="-19"
                width="24"
                height="38"
                rx="2"
                fill={podFill}
                stroke={podStroke}
                strokeWidth={isActiveSector ? 1.8 : 1.2}
              />
              <line
                x1="-7"
                y1="-12"
                x2="7"
                y2="-12"
                stroke={podFill === "#f25c05" || podFill === "#1a1d22" ? "#ffffff" : strokeMuted}
                strokeWidth="1.2"
                opacity="0.7"
              />
            </g>
          );
        })}

        {/* Inner zone ring labels */}
        <circle cx="180" cy="180" r="76" fill="none" stroke={strokeMuted} strokeWidth="1.5" strokeDasharray="4 4" />
        {sectors.map(s => {
          const [lx, ly] = bayPoint(s.angle, 61);
          const isAct = s.wheels === activeCategory;
          return (
            <g
              key={s.wheels}
              transform={`translate(${lx}, ${ly}) rotate(${-rotation})`}
              style={{ cursor: onSelectCategory ? "pointer" : "default" }}
              onClick={onSelectCategory ? () => onSelectCategory(s.wheels) : undefined}
            >
              <text
                x="0"
                y="3"
                textAnchor="middle"
                fill={isAct ? "#f25c05" : labelMuted}
                fontSize="9.5"
                fontFamily="IBM Plex Mono, monospace"
                fontWeight="600"
              >
                {s.code}
              </text>
            </g>
          );
        })}
      </g>

      {/* Stationary central hub drive */}
      <circle cx="180" cy="180" r="38" fill={hubFill} stroke="#f25c05" strokeWidth="2.5" />
      <circle cx="180" cy="180" r="29" fill="none" stroke="#3c4047" strokeWidth="1" strokeDasharray="2 3" />
      <text
        x="180"
        y="177"
        textAnchor="middle"
        fill="#f25c05"
        fontSize="11"
        fontFamily="Barlow Condensed, sans-serif"
        fontWeight="700"
        letterSpacing="1.6"
      >
        {activeCategory}W ZONE
      </text>
      <text
        x="180"
        y="192"
        textAnchor="middle"
        fill="#ebe7df"
        fontSize="9"
        fontFamily="IBM Plex Mono, monospace"
      >
        {Math.abs(rotation).toString().padStart(3, "0")}°
      </text>

      {/* Corner calibration labels */}
      <text x="16" y="346" fill={labelMuted} fontSize="8.5" fontFamily="IBM Plex Mono, monospace">
        ROTARY INDEX // WS-M1
      </text>
      <text x="344" y="346" textAnchor="end" fill={labelMuted} fontSize="8.5" fontFamily="IBM Plex Mono, monospace">
        {strokePrimary ? "REV 2.4" : ""}
      </text>
    </svg>
  );
}
